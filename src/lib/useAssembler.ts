import { useCallback, useRef, useState } from "react";
import { assembleSplitScreen } from "./assembly";
import { createMediaUrl, getDownloadUrl } from "./api";
import type { JobRun } from "./types";
import type { JobKind } from "./types";

export interface AssemblyState {
  status: "idle" | "assembling" | "ready" | "failed";
  progress: number;
  blobUrl: string | null;
  error: string | null;
}

export interface UseAssembler {
  state: AssemblyState;
  assemble: (jobs: Record<JobKind, JobRun>, audioUrl: string) => Promise<void>;
  reset: () => void;
}

export function useAssembler(): UseAssembler {
  const [state, setState] = useState<AssemblyState>({
    status: "idle",
    progress: 0,
    blobUrl: null,
    error: null,
  });
  const blobUrlRef = useRef<string | null>(null);

  const reset = useCallback(() => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    setState({ status: "idle", progress: 0, blobUrl: null, error: null });
  }, []);

  const assemble = useCallback(async (jobs: Record<JobKind, JobRun>, audioUrl: string) => {
    const pathA = jobs.face_a.videoPath;
    const pathB = jobs.face_b.videoPath;
    if (!pathA || !pathB) {
      setState((s) => ({ ...s, status: "failed", error: "Both clips must finish before assembly." }));
      return;
    }
    setState({ status: "assembling", progress: 0, blobUrl: null, error: null });
    try {
      const [urlA, urlB] = await Promise.all([createMediaUrl(pathA), createMediaUrl(pathB)]);
      const { blob } = await assembleSplitScreen({
        videoAUrl: urlA,
        videoBUrl: urlB,
        audioUrl,
        onProgress: (ratio) => setState((s) => ({ ...s, progress: ratio })),
      });
      const blobUrl = URL.createObjectURL(blob);
      blobUrlRef.current = blobUrl;
      setState({ status: "ready", progress: 1, blobUrl, error: null });
    } catch (err) {
      setState({
        status: "failed",
        progress: 0,
        blobUrl: null,
        error:
          err instanceof Error
            ? err.message
            : "The split-screen assembly failed. You can still download each clip individually.",
      });
    }
  }, []);

  return { state, assemble, reset };
}

export async function downloadVideo(path: string, fileName: string): Promise<void> {
  const url = await getDownloadUrl(path);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}
