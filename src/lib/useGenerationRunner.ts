import { useCallback, useRef, useState } from "react";
import { createMediaUrl, fetchJobResult, fetchJobStatus, submitLipSync } from "./api";
import type { JobKind, JobRun, Resolution } from "./types";

const MAX_POLLS = 240;
const POLL_INTERVAL_MS = 5000;

export interface StartJobInput {
  kind: JobKind;
  imagePath: string;
  imagePathDurationSeconds: number;
  audioPath: string;
  audioPathDurationSeconds: number;
  resolution: Resolution;
}

export interface UseGenerationRunner {
  jobs: Record<JobKind, JobRun>;
  startJob: (input: StartJobInput) => void;
  resetJob: (kind: JobKind) => void;
  isAnyRunning: boolean;
}

function initialRun(): JobRun {
  return { phase: "idle", falRequestId: null, videoPath: null, message: "", error: null };
}

function initialJobs(): Record<JobKind, JobRun> {
  return { face_a: initialRun(), face_b: initialRun() };
}

export function useGenerationRunner(): UseGenerationRunner {
  const [jobs, setJobs] = useState<Record<JobKind, JobRun>>(initialJobs);
  const timers = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  }, []);

  const patch = useCallback((kind: JobKind, patch: Partial<JobRun>) => {
    setJobs((prev) => ({ ...prev, [kind]: { ...prev[kind], ...patch } }));
  }, []);

  const startJob = useCallback(
    (input: StartJobInput) => {
      clearTimers();
      void runJob(input);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clearTimers],
  );

  const resetJob = useCallback(
    (kind: JobKind) => {
      setJobs((prev) => ({ ...prev, [kind]: initialRun() }));
    },
    [],
  );

  const runJob = useCallback(
    async (input: StartJobInput) => {
      const kind = input.kind;
      patch(kind, { phase: "queued", error: null, message: "Reserving a slot in the provider queue…" });

      let requestId: string;
      try {
        requestId = await submitLipSync({
          imageUrl: input.imagePath,
          audioUrl: input.audioPath,
          resolution: input.resolution,
        });
      } catch (err) {
        patch(kind, {
          phase: "failed",
          error: err instanceof Error ? err.message : "Could not start the generation.",
        });
        return;
      }

      patch(kind, { falRequestId: requestId, message: "Queued with the provider." });

      for (let poll = 0; poll < MAX_POLLS; poll += 1) {
        await new Promise((resolve) => {
          const id = window.setTimeout(resolve, POLL_INTERVAL_MS);
          timers.current.push(id);
        });
        try {
          const { state, logs } = await fetchJobStatus(requestId);
          if (state === "IN_PROGRESS") {
            patch(kind, { phase: "running", message: logs[logs.length - 1] ?? "Animating the performance…" });
            continue;
          }
          if (state === "COMPLETED") {
            patch(kind, { message: "Rendering finished. Saving the clip…" });
            const { videoPath } = await fetchJobResult(requestId);
            const previewUrl = await createMediaUrl(videoPath, 3600);
            patch(kind, { phase: "succeeded", videoPath, message: "Clip ready." });
            void previewUrl;
            return;
          }
          if (state === "FAILED" || state === "ERROR") {
            patch(kind, { phase: "failed", error: "The provider reported the job failed." });
            return;
          }
          patch(kind, { message: logs[logs.length - 1] ?? "Still waiting in the queue…" });
        } catch (err) {
          patch(kind, {
            phase: "failed",
            error: err instanceof Error ? err.message : "Lost contact with the generation service.",
          });
          return;
        }
      }

      patch(kind, { phase: "failed", error: "The job took too long and was abandoned. No retry was attempted." });
    },
    [patch],
  );

  const isAnyRunning =
    jobs.face_a.phase === "queued" ||
    jobs.face_a.phase === "running" ||
    jobs.face_b.phase === "queued" ||
    jobs.face_b.phase === "running";

  return { jobs, startJob, resetJob, isAnyRunning };
}
