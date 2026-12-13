import { CheckCircle2, ShieldCheck } from "lucide-react";
import { formatUsd, RESOLUTIONS, type Resolution } from "../lib/types";

interface Props {
  resolution: Resolution;
  onResolution: (r: Resolution) => void;
  durationSeconds: number | null;
  clipCount: number;
}

export function CostPanel({ resolution, onResolution, durationSeconds, clipCount }: Props) {
  const active = RESOLUTIONS.find((r) => r.value === resolution)!;
  const duration = durationSeconds ?? 8;
  const perClip = Math.round(active.pricePerSecond * duration * 100) / 100;
  const total = Math.round(perClip * clipCount * 100) / 100;

  return (
    <section className="bg-booth-800/70 border border-booth-700 rounded-2xl p-4 space-y-4">
      <div className="flex items-center gap-2">
        <ShieldCheck size={16} className="text-ember-400" />
        <h3 className="font-display text-sm tracking-wide">Quality &amp; Cost</h3>
      </div>

      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Output resolution">
        {RESOLUTIONS.map((r) => (
          <button
            key={r.value}
            type="button"
            role="radio"
            aria-checked={resolution === r.value}
            onClick={() => onResolution(r.value)}
            className={`rounded-xl border px-2 py-3 text-left transition-colors ${
              resolution === r.value
                ? "border-ember-400 bg-ember-500/10"
                : "border-booth-600 hover:border-booth-500"
            }`}
          >
            <span className="block text-xs font-bold">{r.label}</span>
            <span className="block text-[11px] text-booth-400 mt-0.5">{formatUsd(r.pricePerSecond)}/sec</span>
          </button>
        ))}
      </div>
      <p className="text-[11px] text-booth-400 -mt-2">{active.blurb}</p>

      <dl className="space-y-1.5 text-sm">
        <div className="flex justify-between">
          <dt className="text-booth-400">Per clip ({duration.toFixed(0)}s)</dt>
          <dd className="font-semibold">{formatUsd(perClip)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-booth-400">Clips</dt>
          <dd className="font-semibold">{clipCount}</dd>
        </div>
        <div className="flex justify-between border-t border-booth-700 pt-2 text-base">
          <dt className="font-display text-ember-300">Total before generation</dt>
          <dd className="font-display text-ember-300">{formatUsd(total)}</dd>
        </div>
      </dl>

      <p className="text-[11px] text-booth-400 flex items-start gap-1.5">
        <CheckCircle2 size={12} className="mt-0.5 shrink-0 text-booth-500" />
        Estimate based on the model card's indicative rates. The exact total is shown again for
        your approval before any money is spent.
      </p>
    </section>
  );
}
