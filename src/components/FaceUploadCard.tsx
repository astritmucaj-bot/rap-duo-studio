import { useRef, useState } from "react";
import { ImagePlus, Loader2, RefreshCcw, X } from "lucide-react";
import { AssetValidationError, loadImageAsset } from "../lib/assets";
import type { ImageAsset } from "../lib/types";

interface Props {
  label: string;
  hint: string;
  asset: ImageAsset | null;
  accentClass: string;
  onAsset: (asset: ImageAsset | null) => void;
}

export function FaceUploadCard({ label, hint, asset, accentClass, onAsset }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const next = await loadImageAsset(file);
      if (asset) URL.revokeObjectURL(asset.previewUrl);
      onAsset(next);
    } catch (err) {
      setError(err instanceof AssetValidationError ? err.message : "That image could not be used.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="bg-booth-800/70 border border-booth-700 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className={`font-display text-sm tracking-wide ${accentClass}`}>{label}</h3>
          <p className="text-xs text-booth-400">{hint}</p>
        </div>
        {asset && (
          <button
            type="button"
            onClick={() => {
              URL.revokeObjectURL(asset.previewUrl);
              onAsset(null);
            }}
            className="p-1.5 rounded-lg text-booth-400 hover:text-booth-100 hover:bg-booth-700 transition-colors"
            aria-label={`Remove ${label}`}
          >
            <X size={16} />
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />

      {asset ? (
        <div className="relative rounded-xl overflow-hidden border border-booth-600 group">
          <img
            src={asset.previewUrl}
            alt={`${label} preview`}
            className="w-full aspect-square object-cover"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="absolute inset-x-2 bottom-2 flex items-center justify-center gap-2 rounded-lg bg-booth-950/80 backdrop-blur text-xs font-semibold text-booth-100 py-2 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
          >
            <RefreshCcw size={14} /> Replace photo
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="w-full aspect-square rounded-xl border-2 border-dashed border-booth-600 hover:border-ember-400 text-booth-400 hover:text-ember-300 flex flex-col items-center justify-center gap-2 transition-colors"
        >
          {busy ? (
            <Loader2 size={22} className="animate-spin" />
          ) : (
            <ImagePlus size={22} />
          )}
          <span className="text-xs font-medium">{busy ? "Checking photo…" : "Choose a single-face photo"}</span>
        </button>
      )}

      {error && <p className="text-xs text-red-400">{error}</p>}
      {asset && !error && (
        <p className="text-[11px] text-booth-400">
          {asset.width}×{asset.height}px · ratio {asset.aspectRatio.toFixed(2)}
        </p>
      )}
    </div>
  );
}
