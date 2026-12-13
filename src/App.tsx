import { useCallback, useEffect, useMemo, useState } from "react";
import { Flame, Mic2, Sparkles, Loader2, Download, Scissors, Film } from "lucide-react";
import { FaceUploadCard } from "./components/FaceUploadCard";
import { AudioUploadCard } from "./components/AudioUploadCard";
import { CostPanel } from "./components/CostPanel";
import { ConfirmSpendModal } from "./components/ConfirmSpendModal";
import { JobStatusCard } from "./components/JobStatusCard";
import { assessReadiness, type Consent } from "./lib/readiness";
import { buildPendingJobs, priceJobs } from "./lib/generation";
import { uploadToStorage, createUploadUrl } from "./lib/assets";
import { createMediaUrl } from "./lib/api";
import { useGenerationRunner } from "./lib/useGenerationRunner";
import { useAssembler } from "./lib/useAssembler";
import { formatUsd, type AudioAsset, type ImageAsset, type Resolution } from "./lib/types";

export default function App() {
  const [faceA, setFaceA] = useState<ImageAsset | null>(null);
  const [faceB, setFaceB] = useState<ImageAsset | null>(null);
  const [audio, setAudio] = useState<AudioAsset | null>(null);
  const [resolution, setResolution] = useState<Resolution>("480P");
  const [consent, setConsent] = useState<Consent>({ likenessConsent: false, audioRights: false });

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [startingJobs, setStartingJobs] = useState(false);
  const [fatal, setFatal] = useState<string | null>(null);

  const runner = useGenerationRunner();
  const assembler = useAssembler();

  const [previewA, setPreviewA] = useState<string | null>(null);
  const [previewB, setPreviewB] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        if (runner.jobs.face_a.videoPath) {
          const url = await createMediaUrl(runner.jobs.face_a.videoPath);
          if (!cancelled) setPreviewA(url);
        } else {
          setPreviewA(null);
        }
        if (runner.jobs.face_b.videoPath) {
          const url = await createMediaUrl(runner.jobs.face_b.videoPath);
          if (!cancelled) setPreviewB(url);
        } else {
          setPreviewB(null);
        }
      } catch {
        if (!cancelled) {
          setPreviewA(null);
          setPreviewB(null);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [runner.jobs.face_a.videoPath, runner.jobs.face_b.videoPath]);

  const issues = useMemo(
    () => assessReadiness({ faceA, faceB, audio, resolution, consent }),
    [faceA, faceB, audio, resolution, consent],
  );
  const ready = issues.length === 0;

  const duration = audio?.duration ?? 8;
  const priced = useMemo(
    () =>
      priceJobs(
        buildPendingJobs({ faceAPath: "a", faceBPath: "b", audioPath: "c", resolution }),
        duration,
      ),
    [resolution, duration],
  );
  const totalCost = Math.round(priced.reduce((sum, j) => sum + j.cost, 0) * 100) / 100;

  const bothDone =
    runner.jobs.face_a.phase === "succeeded" &&
    runner.jobs.face_b.phase === "succeeded" &&
    Boolean(runner.jobs.face_a.videoPath) &&
    Boolean(runner.jobs.face_b.videoPath);

  const generate = useCallback(async () => {
    if (!faceA || !faceB || !audio) return;
    setStartingJobs(true);
    setFatal(null);
    assembler.reset();
    try {
      const stamp = Date.now();
      const audioPath = `audio/hook-${stamp}.${audio.file.name.split(".").pop() ?? "mp3"}`;
      const faceAPath = `faces/face-a-${stamp}.${faceA.file.name.split(".").pop() ?? "jpg"}`;
      const faceBPath = `faces/face-b-${stamp}.${faceB.file.name.split(".").pop() ?? "jpg"}`;

      await Promise.all([
        uploadToStorage(faceA.file, faceAPath),
        uploadToStorage(faceB.file, faceBPath),
        uploadToStorage(audio.file, audioPath),
      ]);

      const [signedAudio, signedFaceA, signedFaceB] = await Promise.all([
        createUploadUrl(audioPath),
        createUploadUrl(faceAPath),
        createUploadUrl(faceBPath),
      ]);

      runner.startJob({ kind: "face_a", imagePath: signedFaceA, imagePathDurationSeconds: 0, audioPath: signedAudio, audioPathDurationSeconds: 0, resolution });
      runner.startJob({ kind: "face_b", imagePath: signedFaceB, imagePathDurationSeconds: 0, audioPath: signedAudio, audioPathDurationSeconds: 0, resolution });
    } catch (err) {
      setFatal(err instanceof Error ? err.message : "Uploads failed before generation could start.");
    } finally {
      setStartingJobs(false);
    }
  }, [faceA, faceB, audio, resolution, runner, assembler]);

  const assemble = useCallback(async () => {
    if (!audio) return;
    await assembler.assemble(runner.jobs, audio.previewUrl);
  }, [assembler, audio, runner.jobs]);

  return (
    <div className="min-h-screen bg-booth-950">
      <div
        className="pointer-events-none fixed inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(60% 40% at 50% 0%, rgba(249,115,22,0.14), transparent 70%), radial-gradient(40% 30% at 15% 85%, rgba(249,115,22,0.08), transparent 70%)",
        }}
        aria-hidden
      />

      <header className="relative border-b border-booth-800">
        <div className="max-w-6xl mx-auto px-4 py-5 flex items-center gap-3">
          <span className="h-10 w-10 rounded-xl bg-ember-500 text-booth-950 flex items-center justify-center shadow-booth">
            <Mic2 size={20} />
          </span>
          <div>
            <h1 className="font-display text-xl tracking-tight">Rap Duo Studio</h1>
            <p className="text-xs text-booth-400">
              Two photos + one hook = a split-screen lip-sync duet
            </p>
          </div>
        </div>
      </header>

      <main className="relative max-w-6xl mx-auto px-4 py-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <FaceUploadCard
              label="Face A"
              hint="Left performer · single face, JPG/PNG/WebP"
              asset={faceA}
              accentClass="text-ember-300"
              onAsset={setFaceA}
            />
            <FaceUploadCard
              label="Face B"
              hint="Right performer · single face, JPG/PNG/WebP"
              asset={faceB}
              accentClass="text-ember-200"
              onAsset={setFaceB}
            />
          </div>

          <AudioUploadCard asset={audio} onAsset={setAudio} />

          <section className="bg-booth-800/70 border border-booth-700 rounded-2xl p-4 space-y-3">
            <h3 className="font-display text-sm tracking-wide flex items-center gap-2">
              <Sparkles size={16} className="text-ember-400" /> Consent
            </h3>
            <label className="flex items-start gap-3 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={consent.likenessConsent}
                onChange={(e) => setConsent((c) => ({ ...c, likenessConsent: e.target.checked }))}
                className="mt-0.5 h-4 w-4 accent-ember-500"
              />
              <span className="text-booth-200">
                Both people in the photos have agreed to have their likeness animated.
              </span>
            </label>
            <label className="flex items-start gap-3 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={consent.audioRights}
                onChange={(e) => setConsent((c) => ({ ...c, audioRights: e.target.checked }))}
                className="mt-0.5 h-4 w-4 accent-ember-500"
              />
              <span className="text-booth-200">
                I have the rights to use this audio track.
              </span>
            </label>
          </section>

          {fatal && (
            <div className="rounded-xl border border-red-900/70 bg-red-950/30 text-red-200 text-sm p-4">
              {fatal}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <JobStatusCard
              kind="face_a"
              label="Clip A"
              run={runner.jobs.face_a}
              previewUrl={previewA}
              onRetryDismiss={() => runner.resetJob("face_a")}
            />
            <JobStatusCard
              kind="face_b"
              label="Clip B"
              run={runner.jobs.face_b}
              previewUrl={previewB}
              onRetryDismiss={() => runner.resetJob("face_b")}
            />
          </div>

          {bothDone && (
            <section className="bg-booth-800/70 border border-booth-700 rounded-2xl p-4 space-y-4">
              <div className="flex items-center gap-2">
                <Scissors size={16} className="text-ember-400" />
                <h3 className="font-display text-sm tracking-wide">Split-Screen Duet</h3>
              </div>

              {assembler.state.status === "ready" && assembler.state.blobUrl && (
                <video
                  src={assembler.state.blobUrl}
                  controls
                  className="w-full rounded-xl border border-booth-600"
                />
              )}

              {assembler.state.status === "assembling" && (
                <div className="space-y-2">
                  <div className="h-2 rounded-full bg-booth-700 overflow-hidden">
                    <div
                      className="h-full bg-ember-400 transition-all"
                      style={{ width: `${Math.round(assembler.state.progress * 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-booth-400 flex items-center gap-2">
                    <Loader2 size={12} className="animate-spin" />
                    Stitching the two clips side by side in your browser…
                  </p>
                </div>
              )}

              {assembler.state.status === "failed" && (
                <div className="rounded-xl border border-amber-900/60 bg-amber-950/20 text-amber-200 text-xs p-3">
                  {assembler.state.error} Both individual clips above are still downloadable.
                </div>
              )}

              {assembler.state.status === "idle" && (
                <button
                  type="button"
                  onClick={() => void assemble()}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-booth-700 hover:bg-booth-600 text-booth-100 text-sm font-semibold py-2.5 transition-colors"
                >
                  <Film size={14} /> Assemble split-screen MP4
                </button>
              )}

              {assembler.state.status === "ready" && assembler.state.blobUrl && (
                <a
                  href={assembler.state.blobUrl}
                  download="rap-duo-split-screen.mp4"
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-ember-500 hover:bg-ember-400 text-booth-950 text-sm font-bold py-3 transition-colors"
                >
                  <Download size={16} /> Download split-screen MP4
                </a>
              )}
            </section>
          )}
        </section>

        <aside className="space-y-6 lg:sticky lg:top-6 h-fit">
          <CostPanel
            resolution={resolution}
            onResolution={setResolution}
            durationSeconds={audio?.duration ?? null}
            clipCount={2}
          />

          {issues.length > 0 && (
            <ul className="rounded-xl border border-booth-700 bg-booth-900/60 p-4 space-y-1.5 text-xs text-booth-400">
              {issues.map((issue) => (
                <li key={issue.id} className="flex gap-2">
                  <span className="text-ember-400">•</span> {issue.message}
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            disabled={!ready || runner.isAnyRunning || startingJobs || bothDone}
            onClick={() => setConfirmOpen(true)}
            className="w-full rounded-xl bg-ember-500 hover:bg-ember-400 disabled:bg-booth-700 disabled:text-booth-500 text-booth-950 font-display text-sm tracking-wide py-4 transition-colors flex items-center justify-center gap-2"
          >
            {(startingJobs || runner.isAnyRunning) && <Loader2 size={16} className="animate-spin" />}
            <Flame size={16} />
            {runner.isAnyRunning
              ? "Generating…"
              : startingJobs
                ? "Uploading assets…"
                : `Generate duet · ${formatUsd(totalCost)}`}
          </button>

          <p className="text-[11px] text-booth-500 text-center">
            Nothing is charged until you confirm in the popup.
          </p>
        </aside>
      </main>

      <ConfirmSpendModal
        open={confirmOpen}
        totalCost={totalCost}
        perClipCost={priced[0]?.cost ?? 0}
        durationSeconds={duration}
        resolution={resolution}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          void generate();
        }}
      />
    </div>
  );
}
