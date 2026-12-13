import { AlertTriangle } from "lucide-react";
import { formatUsd, type Resolution } from "../lib/types";

interface Props {
  open: boolean;
  totalCost: number;
  perClipCost: number;
  durationSeconds: number;
  resolution: Resolution;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmSpendModal({
  open,
  totalCost,
  perClipCost,
  durationSeconds,
  resolution,
  onConfirm,
  onCancel,
}: Props) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-booth-950/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-spend-title"
    >
      <div className="w-full max-w-md bg-booth-800 border border-booth-600 rounded-2xl p-6 space-y-4 shadow-booth">
        <div className="flex items-center gap-2 text-amber-400">
          <AlertTriangle size={18} />
          <h2 id="confirm-spend-title" className="font-display text-lg">
            Confirm paid generation
          </h2>
        </div>

        <p className="text-sm text-booth-300 leading-relaxed">
          Pressing confirm will spend real credits on fal.ai. This cannot be undone or refunded
          once the jobs start.
        </p>

        <dl className="rounded-xl bg-booth-900/80 border border-booth-700 p-4 text-sm space-y-1.5">
          <div className="flex justify-between">
            <dt className="text-booth-400">Clips</dt>
            <dd>2 × {durationSeconds.toFixed(0)}s lip-sync videos</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-booth-400">Quality</dt>
            <dd>{resolution}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-booth-400">Per clip</dt>
            <dd>{formatUsd(perClipCost)}</dd>
          </div>
          <div className="flex justify-between border-t border-booth-700 pt-2 font-semibold">
            <dt>Total spend</dt>
            <dd className="text-ember-300">{formatUsd(totalCost)}</dd>
          </div>
        </dl>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-lg border border-booth-500 hover:border-booth-300 text-booth-200 py-2.5 text-sm font-semibold transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 rounded-lg bg-ember-500 hover:bg-ember-400 text-booth-950 py-2.5 text-sm font-bold transition-colors"
            autoFocus
          >
            Spend {formatUsd(totalCost)} &amp; generate
          </button>
        </div>
      </div>
    </div>
  );
}
