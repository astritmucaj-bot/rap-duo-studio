import { AUDIO_MAX_BYTES, AUDIO_MAX_SECONDS, AUDIO_MIN_SECONDS, IMAGE_MAX_BYTES, RESOLUTIONS, type AudioAsset, type ImageAsset, type JobKind, type Resolution } from "./types";

export interface GeneratedStages {
  audioValidated: boolean;
  faceAValidated: boolean;
  faceBValidated: boolean;
}

export interface ValidationInput {
  faceA: ImageAsset | null;
  faceB: ImageAsset | null;
  audio: AudioAsset | null;
  resolution: Resolution;
}

export interface ValidationOutcome {
  faceA: boolean;
  faceB: boolean;
  audio: boolean;
  resolution: boolean;
  ready: boolean;
}

/**
 * Pure validation used before submit and covered by tests. Mirrors the
 * rules enforced on the fal.ai request: one face image each, 5-15s audio,
 * and a supported resolution.
 */
export function validateGenerationPayload(input: ValidationInput): ValidationOutcome {
  const faceA = Boolean(
    input.faceA &&
      input.faceA.file.size > 0 &&
      input.faceA.file.size <= IMAGE_MAX_BYTES &&
      input.faceA.aspectRatio > 0 &&
      input.faceA.aspectRatio >= 0.4 &&
      input.faceA.aspectRatio <= 2.5,
  );
  const faceB = Boolean(
    input.faceB &&
      input.faceB.file.size > 0 &&
      input.faceB.file.size <= IMAGE_MAX_BYTES &&
      input.faceB.aspectRatio > 0 &&
      input.faceB.aspectRatio >= 0.4 &&
      input.faceB.aspectRatio <= 2.5,
  );
  const audio = Boolean(
    input.audio &&
      input.audio.file.size > 0 &&
      input.audio.file.size <= AUDIO_MAX_BYTES &&
      input.audio.duration >= AUDIO_MIN_SECONDS &&
      input.audio.duration <= AUDIO_MAX_SECONDS,
  );
  const resolution = RESOLUTIONS.some((r) => r.value === input.resolution);
  return { faceA, faceB, audio, resolution, ready: faceA && faceB && audio && resolution };
}

export interface PendingJob {
  kind: JobKind;
  imagePath: string;
  audioPath: string;
  resolution: Resolution;
}

export function buildPendingJobs(input: {
  faceAPath: string;
  faceBPath: string;
  audioPath: string;
  resolution: Resolution;
}): PendingJob[] {
  return [
    { kind: "face_a", imagePath: input.faceAPath, audioPath: input.audioPath, resolution: input.resolution },
    { kind: "face_b", imagePath: input.faceBPath, audioPath: input.audioPath, resolution: input.resolution },
  ];
}

export interface PricedJob {
  kind: JobKind;
  cost: number;
}

export function priceJobs(jobs: PendingJob[], durationSeconds: number): PricedJob[] {
  return jobs.map((job) => {
    const rate = RESOLUTIONS.find((r) => r.value === job.resolution)?.pricePerSecond ?? 0;
    return {
      kind: job.kind,
      cost: Math.round(rate * durationSeconds * 100) / 100,
    };
  });
}
