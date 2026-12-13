# Rap Duo Studio — Bolt build brief

Build a polished, responsive app for turning a photo of two consenting friends and an 8-second rap audio hook into a funny split-screen duet lip-sync video.

## Current project state
This repository is a new empty repository. Do not assume any app code or uploaded assets exist yet.

## Main workflow
1. Upload / replace: one single-face image per performer (Face A and Face B) and one audio file. Optional full duo photo and TikTok reference clip can be uploaded for visual guidance only.
2. Preview: dark charcoal + vivid orange recording studio, microphones, waveforms.
3. Estimate cost for two separate generations and clearly show the total.
4. Explicit user confirmation before any paid request.
5. Generate two independent clips, one face image + the same audio per request.
6. Assemble a side-by-side split-screen MP4 with the audio only once, and offer individual clip downloads if assembly fails.

## Generation provider
Use fal.ai H3 Max Lip Sync image-to-video endpoint:
- Model: minimax/h3-max/lip-sync/image-to-video
- Model page: https://fal.ai/h3-max-lip-sync
- API docs: https://fal.ai/models/minimax/h3-max/lip-sync/image-to-video/api
- One image / one visible face and one audio file per call.
- Audio 5–15 seconds; our supplied hook is 8 seconds.
- Singing/rap: set enable_transcription=false.
- Default 480p, optional 768p and 1080p.
- Indicative rates (must be checked against live pricing): $0.05/output sec at 480p; $0.08/sec at 768p; $0.16/sec at 1080p. Two 8-second clips estimate $0.80 / $1.28 / $2.56 respectively.
- Pricing may change. Before submit show a cost breakdown and require explicit consent.

## Security requirements
- API key FAL_KEY must be a server-side secret only.
- Never expose secrets in client code, browser storage, logs or network responses.
- Server-side handler/edge function validates media types, duration, and size; use fal SDK server-side and private/short-lived media URLs.
- No auto-generation on upload, page load, or render.
- Never claim the clip exists until the jobs complete successfully.
- Do not automatically retry paid generation jobs.

## UI
- Mobile-first modern dark charcoal / orange production booth look.
- Face A and Face B input cards with image previews and replace controls.
- Shared audio upload/player.
- Price and resolution panel with two-clip total.
- Generate button disabled until assets, server secret and explicit cost confirmation are ready.
- Job progress for A and B, clear failure handling.
- Final split-screen preview and downloads.
- Show user consent that both people have agreed to the likeness animation and user has rights to audio.
- No publish/deploy unless explicitly requested.

## Tech
Prefer Vite + React + TypeScript + Tailwind. Keep UI accessible, add input validation, error boundaries, tests for cost calculation, asset validation and assembly.
