import { createClient } from "npm:@supabase/supabase-js@2.58.0";
import { fal } from "npm:@fal-ai/client@1.2.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const MODEL = "minimax/h3-max/lip-sync/image-to-video";
const BUCKET = "rap-duo-media";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function serviceClient() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const falKey = Deno.env.get("FAL_KEY");
    if (!falKey) {
      return json({ error: "The fal.ai API key is not configured on the server." }, 500);
    }

    fal.config({ credentials: falKey });

    const url = new URL(req.url);
    const route = url.pathname.replace(/^\/+|\/+$/g, "").replace(/^lipsync\/?/, "");

    if (req.method === "POST" && route === "submit") {
      const { image_url, audio_url, resolution } = await req.json();
      if (
        typeof image_url !== "string" || image_url.length === 0 ||
        typeof audio_url !== "string" || audio_url.length === 0 ||
        !["480P", "768P", "1080P"].includes(resolution)
      ) {
        return json({ error: "Invalid input." }, 400);
      }
      const { request_id } = await fal.queue.submit(MODEL, {
        input: {
          image_url,
          audio_url,
          resolution,
          // Rap/singing audio: transcription would invent words that were
          // never spoken and mis-guide the lip sync.
          enable_transcription: false,
        },
      });
      return json({ request_id });
    }

    if (req.method === "POST" && route === "status") {
      const { request_id } = await req.json();
      if (typeof request_id !== "string" || request_id.length === 0) {
        return json({ error: "Invalid input." }, 400);
      }
      const status = await fal.queue.status(MODEL, { requestId: request_id, logs: true });
      const logs = Array.isArray(status.logs)
        ? status.logs.map((log: { message?: string }) => log.message ?? "").filter(Boolean)
        : [];
      return json({ state: status.status, logs });
    }

    if (req.method === "POST" && route === "result") {
      const { request_id } = await req.json();
      if (typeof request_id !== "string" || request_id.length === 0) {
        return json({ error: "Invalid input." }, 400);
      }
      const result = await fal.queue.result(MODEL, { requestId: request_id });
      const videoUrl: unknown = (result.data as { video?: { url?: unknown } })?.video?.url;
      if (typeof videoUrl !== "string" || videoUrl.length === 0) {
        return json({ error: "The provider returned no video URL." }, 502);
      }

      const mediaRes = await fetch(videoUrl);
      if (!mediaRes.ok || !mediaRes.body) {
        return json({ error: "Could not download the finished video from the provider." }, 502);
      }
      const bytes = new Uint8Array(await mediaRes.arrayBuffer());

      const fileName = `${crypto.randomUUID()}.mp4`;
      const { error: uploadError } = await serviceClient().storage
        .from(BUCKET)
        .upload(fileName, bytes, { contentType: "video/mp4", upsert: true });
      if (uploadError) {
        return json({ error: `Could not store the finished video: ${uploadError.message}` }, 500);
      }
      return json({ video_path: fileName });
    }

    if (req.method === "GET" && route === "download") {
      const path = url.searchParams.get("path");
      if (!path) {
        return json({ error: "Missing path." }, 400);
      }
      const { data, error } = await serviceClient().storage
        .from(BUCKET)
        .createSignedUrl(path, 300, { download: true });
      if (error || !data) {
        return json({ error: "Could not create a download link." }, 500);
      }
      return json({ signed_url: data.signedUrl });
    }

    return json({ error: "Not found." }, 404);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error.";
    return json({ error: message }, 500);
  }
});
