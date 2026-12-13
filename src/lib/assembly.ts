import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";

export interface AssembleInput {
  videoAUrl: string;
  videoBUrl: string;
  audioUrl: string;
  onProgress?: (ratio: number) => void;
}

export interface AssembleResult {
  blob: Blob;
  fileName: string;
}

const CORE_VERSION = "0.12.6";
const CORE_BASE = `https://unpkg.com/@ffmpeg/core@${CORE_VERSION}/dist/umd`;

let ffmpegInstance: FFmpeg | null = null;
let ffmpegReady: Promise<FFmpeg> | null = null;

async function getFFmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance) return ffmpegInstance;
  if (ffmpegReady) return ffmpegReady;
  ffmpegReady = (async () => {
    const ffmpeg = new FFmpeg();
    await ffmpeg.load({
      coreURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.js`, "text/javascript"),
      wasmURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.wasm`, "application/wasm"),
    });
    ffmpegInstance = ffmpeg;
    return ffmpeg;
  })();
  try {
    return await ffmpegReady;
  } catch (err) {
    ffmpegReady = null;
    throw err;
  }
}

/**
 * Splits two lip-synced clips side by side and lays the shared audio track
 * over them exactly once. Runs entirely in the browser via ffmpeg.wasm.
 */
export async function assembleSplitScreen(input: AssembleInput): Promise<AssembleResult> {
  const ffmpeg = await getFFmpeg();

  const [videoA, videoB, audio] = await Promise.all([
    fetchFile(input.videoAUrl),
    fetchFile(input.videoBUrl),
    fetchFile(input.audioUrl),
  ]);

  await ffmpeg.writeFile("clip_a.mp4", videoA);
  await ffmpeg.writeFile("clip_b.mp4", videoB);
  await ffmpeg.writeFile("hook.audio", audio);

  if (input.onProgress) {
    input.onProgress(0);
    ffmpeg.on("progress", ({ progress }) => {
      input.onProgress?.(Math.min(1, Math.max(0, progress)));
    });
  }

  try {
    await ffmpeg.exec([
      "-i", "clip_a.mp4",
      "-i", "clip_b.mp4",
      "-i", "hook.audio",
      "-filter_complex",
      "[0:v][1:v]hstack=inputs=2[v]",
      "-map", "[v]",
      "-map", "2:a",
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-crf", "23",
      "-c:a", "aac",
      "-b:a", "160k",
      "-shortest",
      "-movflags", "+faststart",
      "duet.mp4",
    ]);

    const data = await ffmpeg.readFile("duet.mp4");
    if (!(data instanceof Uint8Array) || data.length === 0) {
      throw new Error("Assembly produced an empty file.");
    }
    const buffer = new Uint8Array(data.length);
    buffer.set(data);
    return {
      blob: new Blob([buffer.buffer as ArrayBuffer], { type: "video/mp4" }),
      fileName: "rap-duo-split-screen.mp4",
    };
  } finally {
    ffmpeg.off("progress");
    await ffmpeg.deleteFile("clip_a.mp4").catch(() => undefined);
    await ffmpeg.deleteFile("clip_b.mp4").catch(() => undefined);
    await ffmpeg.deleteFile("hook.audio").catch(() => undefined);
    await ffmpeg.deleteFile("duet.mp4").catch(() => undefined);
  }
}
