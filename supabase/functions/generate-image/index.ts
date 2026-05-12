// DROPMASTERY AI — Image generation. Builds a structured prompt, calls AI Gateway,
// uploads to storage, saves to generated_content, returns public URL.
import { corsHeaders, requireUser } from "../_shared/auth.ts";

const MAX_PROMPT = 600;

const STYLE_PRESETS: Record<string, string> = {
  cinematic: "cinematic lighting, shallow depth of field, dramatic key light, color-graded like a Sony A7 still, 4k, photoreal",
  ugc: "raw iPhone photo, natural daylight, slight motion blur, hand-held angle, real-world setting, authentic UGC TikTok ad style",
  minimalist: "clean studio backdrop in soft neutral color, single soft key light, geometric composition, minimal e-commerce aesthetic, 4k",
  luxury: "high-end product photography, marble or velvet surface, golden rim light, premium magazine ad, ultra-sharp, 4k",
  default: "professional e-commerce product photography, soft studio lighting, neutral background, sharp focus on product, 4k, hyper-realistic",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { user, supabase } = auth;

  try {
    const body = await req.json().catch(() => ({}));
    const raw = String(body?.prompt ?? "").slice(0, MAX_PROMPT).trim();
    const style = String(body?.style ?? "default").toLowerCase();
    if (!raw) {
      return new Response(JSON.stringify({ error: "prompt is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const styleHint = STYLE_PRESETS[style] ?? STYLE_PRESETS.default;
    const structured = `Subject: ${raw}.
Style: ${styleHint}.
Composition: product is the clear hero, well lit, no text, no watermark, no logos, no on-image typography.
Quality: 4k, ultra-sharp, realistic, color accurate.`;

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const r = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image",
        messages: [{ role: "user", content: structured }],
        modalities: ["image", "text"],
      }),
    });
    if (!r.ok) {
      const status = r.status === 429 || r.status === 402 ? r.status : 500;
      const msg = r.status === 429 ? "Rate limit exceeded."
        : r.status === 402 ? "AI credits exhausted."
        : "Image gateway error";
      return new Response(JSON.stringify({ error: msg }), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const data = await r.json();
    const dataUrl: string | undefined = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    if (!dataUrl?.startsWith("data:image/")) {
      return new Response(JSON.stringify({ error: "No image returned" }), { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // upload
    const [meta, b64] = dataUrl.split(",");
    const mime = meta.match(/data:(image\/[^;]+)/)?.[1] ?? "image/png";
    const ext = mime.split("/")[1] || "png";
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const path = `${user.id}/${crypto.randomUUID()}.${ext}`;

    const { error: upErr } = await supabase.storage.from("generated-images").upload(path, bin, {
      contentType: mime,
      upsert: false,
    });
    if (upErr) {
      console.error("upload error", upErr);
      return new Response(JSON.stringify({ error: "Upload failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const { data: pub } = supabase.storage.from("generated-images").getPublicUrl(path);
    const url = pub.publicUrl;

    await supabase.from("generated_content").insert({
      user_id: user.id, kind: "image", title: raw.slice(0, 80),
      input: { prompt: raw, style },
      output: { url, path, structured_prompt: structured },
    });
    await supabase.from("activity_logs").insert({ user_id: user.id, action: "image_generated", metadata: { style } });

    return new Response(JSON.stringify({ url, path }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
