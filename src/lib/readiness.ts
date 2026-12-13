import {
  AUDIO_MAX_SECONDS,
  AUDIO_MIN_SECONDS,
  IMAGE_MAX_ASPECT,
  IMAGE_MIN_ASPECT,
  type AudioAsset,
  type ImageAsset,
  type Resolution,
} from "./types";

export interface Consent {
  likenessConsent: boolean;
  audioRights: boolean;
}

export interface ReadinessInput {
  faceA: ImageAsset | null;
  faceB: ImageAsset | null;
  audio: AudioAsset | null;
  resolution: Resolution;
  consent: Consent;
}

export interface ReadinessIssue {
  id: "face_a" | "face_b" | "audio" | "resolution" | "consent_likeness" | "consent_audio";
  message: string;
}

export function assessReadiness(input: ReadinessInput): ReadinessIssue[] {
  const issues: ReadinessIssue[] = [];
  if (!input.faceA) issues.push({ id: "face_a", message: "Upload Face A (first performer photo)." });
  if (!input.faceB) issues.push({ id: "face_b", message: "Upload Face B (second performer photo)." });
  if (!input.audio) issues.push({ id: "audio", message: "Upload the 5-15 second rap audio." });
  if (!input.consent.likenessConsent) {
    issues.push({ id: "consent_likeness", message: "Both people must agree to the likeness animation." });
  }
  if (!input.consent.audioRights) {
    issues.push({ id: "consent_audio", message: "You must confirm you have the rights to the audio." });
  }
  return issues;
}

export function isGenerationReady(issues: ReadinessIssue[]): boolean {
  return issues.length === 0;
}

export function audioInRange(duration: number): boolean {
  return duration >= AUDIO_MIN_SECONDS && duration <= AUDIO_MAX_SECONDS;
}

export function imageAspectInRange(aspectRatio: number): boolean {
  return aspectRatio >= IMAGE_MIN_ASPECT && aspectRatio <= IMAGE_MAX_ASPECT;
}
