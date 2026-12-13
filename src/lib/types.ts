export type Resolution = "480P" | "768P" | "1080P";

export type JobKind = "face_a" | "face_b";

export type JobPhase = "idle" | "queued" | "running" | "succeeded" | "failed";

export interface ImageAsset {
  file: File;
  previewUrl: string;
  width: number;
  height: number;
  aspectRatio: number;
}

export interface AudioAsset {
  file: File;
  previewUrl: string;
  duration: number;
}

export interface JobRun {
  phase: JobPhase;
  falRequestId: string | null;
  videoPath: string | null;
  message: string;
  error: string | null;
}

export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
export const AUDIO_MAX_BYTES = 20 * 1024 * 1024;

export const IMAGE_ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** fal.ai H3 Max Lip Sync accepts 5-15 seconds of audio. */
export const AUDIO_MIN_SECONDS = 5;
export const AUDIO_MAX_SECONDS = 15;

export const IMAGE_MIN_ASPECT = 0.4;
export const IMAGE_MAX_ASPECT = 2.5;

export const AUDIO_ACCEPTED_TYPES = ["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/mp4", "audio/aac", "audio/ogg"];

export const STORAGE_BUCKET = "rap-duo-media";

export const RESOLUTIONS: {
  value: Resolution;
  label: string;
  pricePerSecond: number;
  blurb: string;
}[] = [
  { value: "480P", label: "480p Draft", pricePerSecond: 0.05, blurb: "Standard definition, fastest queue" },
  { value: "768P", label: "768p Standard", pricePerSecond: 0.08, blurb: "Balanced quality and price" },
  { value: "1080P", label: "1080p Premium", pricePerSecond: 0.16, blurb: "Sharpest detail, highest cost" },
];

/** Indicative rates from the model card. Live pricing may differ; shown before every paid run. */
export const INDICATIVE_PRICE_PER_SECOND: Record<Resolution, number> = {
  "480P": 0.05,
  "768P": 0.08,
  "1080P": 0.16,
};

export function estimateCost(resolution: Resolution, durationSeconds: number): number {
  const perSecond = INDICATIVE_PRICE_PER_SECOND[resolution];
  return Math.round(perSecond * durationSeconds * 100) / 100;
}

export function formatUsd(amount: number): string {
  return `$${amount.toFixed(2)}`;
}
