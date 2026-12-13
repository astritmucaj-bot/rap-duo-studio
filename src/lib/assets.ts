import {
  AUDIO_ACCEPTED_TYPES,
  AUDIO_MAX_BYTES,
  AUDIO_MAX_SECONDS,
  AUDIO_MIN_SECONDS,
  IMAGE_ACCEPTED_TYPES,
  IMAGE_MAX_ASPECT,
  IMAGE_MAX_BYTES,
  IMAGE_MIN_ASPECT,
  type AudioAsset,
  type ImageAsset,
} from "./types";

import { supabase } from "./api";

export class AssetValidationError extends Error {}

export function validateImageFile(file: File): void {
  if (!IMAGE_ACCEPTED_TYPES.includes(file.type)) {
    throw new AssetValidationError("Images must be JPG, PNG, or WebP.");
  }
  if (file.size > IMAGE_MAX_BYTES) {
    throw new AssetValidationError("Images must be 10 MB or smaller.");
  }
  if (file.size === 0) {
    throw new AssetValidationError("That image file is empty.");
  }
}

export function loadImageAsset(file: File): Promise<ImageAsset> {
  return new Promise((resolve, reject) => {
    validateImageFile(file);
    const previewUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const aspectRatio = img.naturalWidth / img.naturalHeight;
      if (aspectRatio < IMAGE_MIN_ASPECT || aspectRatio > IMAGE_MAX_ASPECT) {
        URL.revokeObjectURL(previewUrl);
        reject(
          new AssetValidationError(
            "That image is too tall or too wide. The provider needs an aspect ratio between 0.4 and 2.5.",
          ),
        );
        return;
      }
      resolve({ file, previewUrl, width: img.naturalWidth, height: img.naturalHeight, aspectRatio });
    };
    img.onerror = () => {
      URL.revokeObjectURL(previewUrl);
      reject(new AssetValidationError("That file could not be read as an image."));
    };
    img.src = previewUrl;
  });
}

export function validateAudioFile(file: File): void {
  const typeOk = AUDIO_ACCEPTED_TYPES.includes(file.type) || /\.(mp3|wav|m4a|aac|ogg)$/i.test(file.name);
  if (!typeOk) {
    throw new AssetValidationError("Audio must be MP3, WAV, M4A, AAC, or OGG.");
  }
  if (file.size > AUDIO_MAX_BYTES) {
    throw new AssetValidationError("Audio must be 20 MB or smaller.");
  }
  if (file.size === 0) {
    throw new AssetValidationError("That audio file is empty.");
  }
}

export function loadAudioAsset(file: File): Promise<AudioAsset> {
  return new Promise((resolve, reject) => {
    validateAudioFile(file);
    const previewUrl = URL.createObjectURL(file);
    const audio = document.createElement("audio");
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      if (!Number.isFinite(audio.duration)) {
        URL.revokeObjectURL(previewUrl);
        reject(new AssetValidationError("That audio file's length could not be read."));
        return;
      }
      if (audio.duration < AUDIO_MIN_SECONDS) {
        URL.revokeObjectURL(previewUrl);
        reject(new AssetValidationError(`Audio must be at least ${AUDIO_MIN_SECONDS} seconds long.`));
        return;
      }
      if (audio.duration > AUDIO_MAX_SECONDS) {
        URL.revokeObjectURL(previewUrl);
        reject(new AssetValidationError(`Audio must be ${AUDIO_MAX_SECONDS} seconds or shorter.`));
        return;
      }
      resolve({ file, previewUrl, duration: audio.duration });
    };
    audio.onerror = () => {
      URL.revokeObjectURL(previewUrl);
      reject(new AssetValidationError("That file could not be read as audio."));
    };
    audio.src = previewUrl;
  });
}

export function formatDuration(seconds: number): string {
  const whole = Math.round(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export async function uploadToStorage(file: File, path: string): Promise<void> {
  const { error } = await supabase.storage
    .from("rap-duo-media")
    .upload(path, file, { contentType: file.type, upsert: true });
  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }
}

export async function createUploadUrl(path: string, expiresInSeconds = 3600): Promise<string> {
  const { data, error } = await supabase.storage
    .from("rap-duo-media")
    .createSignedUrl(path, expiresInSeconds);
  if (error || !data) {
    throw new Error("Could not prepare the uploaded file for generation.");
  }
  return data.signedUrl;
}
