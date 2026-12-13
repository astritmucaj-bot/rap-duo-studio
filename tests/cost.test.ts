import { describe, expect, it } from "vitest";
import { estimateCost, formatUsd, RESOLUTIONS } from "../src/lib/types";
import { buildPendingJobs, priceJobs } from "../src/lib/generation";
import { imageAspectInRange, audioInRange } from "../src/lib/readiness";

describe("cost calculation", () => {
  it("prices one 8-second clip at indicative rates (total doubles for two)", () => {
    expect(estimateCost("480P", 8)).toBeCloseTo(0.4);
    expect(estimateCost("768P", 8)).toBeCloseTo(0.64);
    expect(estimateCost("1080P", 8)).toBeCloseTo(1.28);
    expect(estimateCost("480P", 8) * 2).toBeCloseTo(0.8);
    expect(estimateCost("768P", 8) * 2).toBeCloseTo(1.28);
    expect(estimateCost("1080P", 8) * 2).toBeCloseTo(2.56);
  });

  it("rounds to whole cents", () => {
    expect(estimateCost("480P", 7.7)).toBe(0.39);
  });

  it("formats money for display", () => {
    expect(formatUsd(0.8)).toBe("$0.80");
    expect(formatUsd(2.56)).toBe("$2.56");
  });

  it("prices each resolution from its own rate", () => {
    for (const r of RESOLUTIONS) {
      expect(r.pricePerSecond).toBeGreaterThan(0);
    }
  });
});

describe("pending job pricing", () => {
  it("builds one job per face with the shared audio", () => {
    const jobs = buildPendingJobs({
      faceAPath: "faces/a.jpg",
      faceBPath: "faces/b.jpg",
      audioPath: "audio/hook.mp3",
      resolution: "768P",
    });
    expect(jobs).toHaveLength(2);
    expect(jobs[0].kind).toBe("face_a");
    expect(jobs[1].kind).toBe("face_b");
    expect(jobs[0].audioPath).toBe(jobs[1].audioPath);
  });

  it("totals both clips for the confirmation modal", () => {
    const jobs = buildPendingJobs({
      faceAPath: "faces/a.jpg",
      faceBPath: "faces/b.jpg",
      audioPath: "audio/hook.mp3",
      resolution: "480P",
    });
    const priced = priceJobs(jobs, 8);
    const total = priced.reduce((sum, j) => sum + j.cost, 0);
    expect(total).toBeCloseTo(0.8);
  });
});

describe("media range checks", () => {
  it("accepts the 5-15 second audio window", () => {
    expect(audioInRange(8)).toBe(true);
    expect(audioInRange(5)).toBe(true);
    expect(audioInRange(15)).toBe(true);
    expect(audioInRange(4.9)).toBe(false);
    expect(audioInRange(15.1)).toBe(false);
  });

  it("accepts provider aspect ratio bounds", () => {
    expect(imageAspectInRange(1)).toBe(true);
    expect(imageAspectInRange(0.4)).toBe(true);
    expect(imageAspectInRange(2.5)).toBe(true);
    expect(imageAspectInRange(0.39)).toBe(false);
    expect(imageAspectInRange(2.51)).toBe(false);
  });
});
