import { useRef, useState } from "react";
import { AudioLines, Loader2, Pause, Play, X } from "lucide-react";
import { AssetValidationError, formatDuration, loadAudioAsset } from "../lib/assets";
import type { AudioAsset } from "../lib/types";

interface Props {
  asset: AudioAsset | null;
  onAsset: (asset: AudioAsset | null) => void;
}

export function AudioUploadCard({ asset, onAsset }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const next = await loadAudioAsset(file);
      if (asset) URL.revokeObjectURL(asset.previewUrl);
      setPlaying(false);
      onAsset(next);
    } catch (err) {
      setError(err instanceof AssetValidationError ? err.message : "That audio could not be used.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
    } else {
      void el.play();
    }
  };

  return (
    <div className="bg-booth-800/70 border border-booth-700 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-sm tracking-wide text-booth-100">Shared Rap Hook</h3>
          <p className="text-xs text-booth-400">5-15 seconds · used by both clips</p>
        </div>
        {asset && (
          <button
            type="button"
            onClick={() => {
              URL.revokeObjectURL(asset.previewUrl);
              setPlaying(false);
              onAsset(null);
            }}
            className="p-1.5 rounded-lg text-booth-400 hover:text-booth-100 hover:bg-booth-700 transition-colors"
            aria-label="Remove audio"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />

      {asset ? (
        <div className="flex items-center gap-3 rounded-xl bg-booth-900/80 border border-booth-600 p-3">
          <button
            type="button"
            onClick={togglePlay}
            className="shrink-0 h-11 w-11 rounded-full bg-ember-500 hover:bg-ember-400 text-booth-950 flex items-center justify-center transition-colors"
            aria-label={playing ? "Pause audio" : "Play audio"}
          >
            {playing ? <Pause size={18} /> : <Play size={18} className="translate-x-[1px]" />}
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">{asset.file.name}</p>
            <p className="text-xs text-booth-400">{formatDuration(asset.duration)}</p>
            <audio
              ref={audioRef}
              src={asset.previewUrl}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => setPlaying(false)}
              className="w-full mt-1.5 h-8"
              controls
            />
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="w-full rounded-xl border-2 border-dashed border-booth-600 hover:border-ember-400 text-booth-400 hover:text-ember-300 flex items-center justify-center gap-2 py-6 transition-colors"
        >
          {busy ? <Loader2 size={18} className="animate-spin" /> : <AudioLines size={18} />}
          <span className="text-xs font-medium">
            {busy ? "Checking audio…" : "Choose an MP3, WAV, or M4A hook"}
          </span>
        </button>
      )}

      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
