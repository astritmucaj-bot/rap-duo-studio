/*
# Rap Duo Studio: generation jobs table + private media bucket

1. Purpose
   Single-tenant (no sign-in) persistence for lip-sync generation jobs and
   private storage for uploaded faces/audio plus finished videos.

2. New Tables
   - `generation_jobs`
     - `id` (uuid, primary key) job identifier
     - `kind` (text, 'face_a' | 'face_b') which performer this job animates
     - `status` (text, 'queued' | 'running' | 'succeeded' | 'failed')
     - `image_path` (text) storage path of the performer face image
     - `audio_path` (text) storage path of the shared rap audio
     - `resolution` (text) 480P | 768P | 1080P
     - `fal_request_id` (text) provider queue request id
     - `video_path` (text) storage path of finished clip
     - `error_message` (text) failure reason, if any
     - `created_at`, `updated_at` (timestamptz)

3. New Storage
   - Private bucket `rap-duo-media` (no public reads; short-lived signed URLs).

4. Security
   - RLS enabled on `generation_jobs`.
   - Policies TO anon, authenticated (single-tenant, intentionally shared):
     SELECT/INSERT/UPDATE/DELETE allowed for the studio UI.
   - Grants to anon, authenticated, service_role for the columns used.
   - Storage objects in the bucket readable/writable only through policies;
     no public access.
*/

CREATE TABLE IF NOT EXISTS public.generation_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('face_a', 'face_b')),
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'succeeded', 'failed')),
  image_path text NOT NULL,
  audio_path text NOT NULL,
  resolution text NOT NULL DEFAULT '480P' CHECK (resolution IN ('480P', '768P', '1080P')),
  fal_request_id text,
  video_path text,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.generation_jobs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.generation_jobs TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Anyone can view jobs" ON public.generation_jobs;
CREATE POLICY "Anyone can view jobs"
ON public.generation_jobs FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Anyone can create jobs" ON public.generation_jobs;
CREATE POLICY "Anyone can create jobs"
ON public.generation_jobs FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can update jobs" ON public.generation_jobs;
CREATE POLICY "Anyone can update jobs"
ON public.generation_jobs FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can delete jobs" ON public.generation_jobs;
CREATE POLICY "Anyone can delete jobs"
ON public.generation_jobs FOR DELETE
TO anon, authenticated
USING (true);

INSERT INTO storage.buckets (id, name, public)
VALUES ('rap-duo-media', 'rap-duo-media', false)
ON CONFLICT (id) DO NOTHING;
