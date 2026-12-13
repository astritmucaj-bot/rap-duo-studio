import { describe, expect, it } from "vitest";
import { validateGenerationPayload } from "../src/lib/generation";
import type { AudioAsset, ImageAsset } from "../src/lib/types";

function fakeImage(aspectRatio: number, sizeBytes = 1000): ImageAsset {
  return {
    file: new File(["x"], "face.jpg", { type: "image/jpeg" }),
    previewUrl: "blob:x",
    width: 100,
    height: Math.round(100 / aspectRatio),
    aspectRatio,
  };
}

Object.defineProperty(fakeImage("", 0).file, "size", { value: 1000 });

function withSize(file: File, size: number): File {
  Object.defineProperty(file, "size", { value: size });
  return file;
}

function fakeImageSized(aspectRatio: number, size: number): ImageAsset {
  const file = withSize(new File([new ArrayBuffer(size)], "face.jpg", { type: "image/jpeg" }), size);
  return { file, previewUrl: "blob:x", width: 100, height: 100, aspectRatio };
}

function fakeAudio(duration: number, size = 5000): AudioAsset {
  const file = withSize(new File([new ArrayBuffer(size)], "hook.mp3", { type: "audio/mpeg" }), size);
  return { file, previewUrl: "blob:x", duration };
}

const valid = {
  faceA: fakeImageSized(1, 1000),
  faceB: fakeImageSized(1, 1000),
  audio: fakeAudio(8),
  resolution: "480P" as const,
};

describe("validateGenerationPayload", () => {
  it("accepts a complete valid payload", () => {
    expect(validateGenerationPayload(valid).ready).toBe(true);
  });

  it("rejects missing faces or audio", () => {
    expect(validateGenerationPayload({ ...valid, faceA: null }).ready).toBe(false);
    expect(validateGenerationPayload({ ...valid, faceB: null }).ready).toBe(false);
    expect(validateGenerationPayload({ ...valid, audio: null }).ready).toBe(false);
    expect(validateGenerationPayload({ ...valid, faceA: null }).faceA).toBe(false);
  });

  it("rejects audio outside 5-15 seconds", () => {
    expect(validateGenerationPayload({ ...valid, audio: fakeAudio(3) }).audio).toBe(false);
    expect(validateGenerationPayload({ ...valid, audio: fakeAudio(20) }).audio).toBe(false);
    expect(validateGenerationPayload({ ...valid, audio: fakeAudio(8) }).audio).toBe(true);
  });

  it("rejects oversized files", () => {
    const oversized = validateGenerationPayload({
      ...valid,
      faceA: fakeImageSized(1, 11 * 1024 * 1024),
    });
    expect(oversized.faceA).toBe(false);

    const bigAudio = validateGenerationPayload({
      ...valid,
      audio: fakeAudio(8, 21 * 1024 * 1024),
    });
    expect(bigAudio.audio).toBe(false);
  });

  it("rejects aspect ratios outside provider bounds", () => {
    expect(validateGenerationPayload({ ...valid, faceA: fakeImageSized(0.3, 1000) }).faceA).toBe(false);
    expect(validateGenerationPayload({ ...valid, faceA: fakeImageSized(3, 1000) }).faceA).toBe(false);
  });

  it("rejects unsupported resolutions", () => {
    expect(
      validateGenerationPayload({ ...valid, resolution: "4K" as never }).resolution,
    ).toBe(false);
  });
});
