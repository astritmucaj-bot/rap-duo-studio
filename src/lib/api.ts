import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

const FUNCTION_BASE = `${supabaseUrl}/functions/v1/lipsync`;

async function callFunction<T>(
  route: string,
  init?: { method?: "GET" | "POST"; body?: unknown; timeoutMs?: number },
): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), init?.timeoutMs ?? 120_000);
  try {
    const response = await fetch(`${FUNCTION_BASE}/${route}`, {
      method: init?.method ?? "GET",
      headers: {
        Authorization: `Bearer ${supabaseAnonKey}`,
        ...(init?.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: controller.signal,
    });
    const text = await response.text();
    let parsed: unknown = null;
    try {
      parsed = text.length > 0 ? JSON.parse(text) : null;
    } catch {
      throw new Error("The server returned an unexpected response.");
    }
    if (!response.ok || (parsed && typeof parsed === "object" && "error" in parsed)) {
      const message =
        parsed && typeof parsed === "object" && "error" in parsed
          ? String((parsed as { error: unknown }).error)
          : `Request failed with status ${response.status}.`;
      throw new Error(message);
    }
    return parsed as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function submitLipSync(input: {
  imageUrl: string;
  audioUrl: string;
  resolution: string;
}): Promise<string> {
  const result = await callFunction<{ request_id: string }>("submit", {
    method: "POST",
    body: {
      image_url: input.imageUrl,
      audio_url: input.audioUrl,
      resolution: input.resolution,
    },
    timeoutMs: 120_000,
  });
  if (!result || typeof result.request_id !== "string" || result.request_id.length === 0) {
    throw new Error("The generation service did not return a job id.");
  }
  return result.request_id;
}

export async function fetchJobStatus(
  requestId: string,
): Promise<{ state: string; logs: string[] }> {
  const result = await callFunction<{ state: string; logs: string[] }>("status", {
    method: "POST",
    body: { request_id: requestId },
    timeoutMs: 60_000,
  });
  if (!result || typeof result.state !== "string") {
    throw new Error("The generation service returned an unexpected status.");
  }
  return { state: result.state, logs: Array.isArray(result.logs) ? result.logs : [] };
}

export async function fetchJobResult(requestId: string): Promise<{ videoPath: string }> {
  const result = await callFunction<{ video_path: string }>("result", {
    method: "POST",
    body: { request_id: requestId },
    timeoutMs: 300_000,
  });
  if (!result || typeof result.video_path !== "string" || result.video_path.length === 0) {
    throw new Error("The generation service returned no finished video.");
  }
  return { videoPath: result.video_path };
}

export async function getDownloadUrl(videoPath: string): Promise<string> {
  const result = await callFunction<{ signed_url: string }>(
    `download?path=${encodeURIComponent(videoPath)}`,
    { timeoutMs: 60_000 },
  );
  if (!result || typeof result.signed_url !== "string" || result.signed_url.length === 0) {
    throw new Error("Could not create a download link.");
  }
  return result.signed_url;
}

export async function createMediaUrl(path: string, expiresInSeconds = 3600): Promise<string> {
  const { data, error } = await supabase.storage
    .from("rap-duo-media")
    .createSignedUrl(path, expiresInSeconds);
  if (error || !data) {
    throw new Error("Could not open the stored video.");
  }
  return data.signedUrl;
}
