import { CheckCircle2, Loader2, XCircle, Download, Film } from "lucide-react";
import { downloadVideo } from "../lib/useAssembler";
import type { JobKind, JobRun } from "../lib/types";

interface Props {
  kind: JobKind;
  label: string;
  run: JobRun;
  previewUrl: string | null;
  onRetryDismiss: () => void;
}

const PHASE_LABEL: Record<JobRun["phase"], string> = {
  idle: "Waiting",
  queued: "Queued",
  running: "Generating",
  succeeded: "Ready",
  failed: "Failed",
};

export function JobStatusCard({ kind, label, run, previewUrl, onRetryDismiss }: Props) {
  const running = run.phase === "queued" || run.phase === "running";

  return (
    <div
      className={`rounded-2xl border p-4 space-y-3 transition-colors ${
        run.phase === "failed"
          ? "border-red-900/70 bg-red-950/20"
          : run.phase === "succeeded"
            ? "border-emerald-900/70 bg-emerald-950/20"
            : "border-booth-700 bg-booth-800/70"
      }`}
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {run.phase === "succeeded" ? (
            <CheckCircle2 size={16} className="text-emerald-400" />
          ) : run.phase === "failed" ? (
            <XCircle size={16} className="text-red-400" />
          ) : running ? (
            <Loader2 size={16} className="animate-spin text-ember-400" />
          ) : (
            <Film size={16} className="text-booth-500" />
          )}
          <h3 className="font-display text-sm">{label}</h3>
        </div>
        <span
          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
            run.phase === "succeeded"
              ? "bg-emerald-500/15 text-emerald-300"
              : run.phase === "failed"
                ? "bg-red-500/15 text-red-300"
                : "bg-booth-700 text-booth-300"
          }`}
        >
          {PHASE_LABEL[run.phase]}
        </span>
      </div>

      {previewUrl ? (
        <video src={previewUrl} controls className="w-full rounded-xl border border-booth-600" />
      ) : (
        <div className="aspect-video rounded-xl border border-booth-700 bg-booth-900/60 flex items-center justify-center text-xs text-booth-500">
          {running ? run.message || "Working…" : "No clip yet"}
        </div>
      )}

      {run.error && (
        <div className="space-y-2">
          <p className="text-xs text-red-300">{run.error}</p>
          <button
            type="button"
            onClick={onRetryDismiss}
            className="text-xs underline underline-offset-2 text-booth-300 hover:text-booth-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {run.phase === "succeeded" && run.videoPath && (
        <button
          type="button"
          onClick={() => void downloadVideo(run.videoPath!, `rap-duo-${kind}.mp4`)}
          className="w-full flex items-center justify-center gap-2 rounded-lg border border-booth-600 hover:border-ember-400 hover:text-ember-300 text-sm font-semibold py-2 transition-colors"
        >
          <Download size={14} /> Download this clip
        </button>
      )}
    </div>
  );
}
