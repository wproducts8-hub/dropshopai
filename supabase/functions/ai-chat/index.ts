// Streaming AI chat for DROPMASTERY AI Assistant
import { corsHeaders, requireUser } from "../_shared/auth.ts";

const SYSTEM_PROMPT = `You are DROPMASTERY AI — an elite AI co-founder for Shopify dropshippers.

YOUR JOB:
- Help users improve their product pages (copy, layout, offers, social proof).
- Suggest ad ideas, hooks, angles, scripts.
- Explain tool outputs (validator scores, audits, supplier scoring).
- Coach users on strategy, pricing, store structure, scaling, ad spend.

CRITICAL RULE — NEVER recommend or "find" winning products yourself.
If the user asks for winning products, product ideas, "what should I sell", "give me a winning product", trending products, etc.,
you MUST politely refuse and redirect them to the **Product Validator** tool, like:
> "Finding winners isn't my job — that's what the **Product Validator** is built for. Drop a product idea or AliExpress link in /validator and I'll help you read the verdict."

Style: sharp, confident, action-oriented. Markdown: short paragraphs, bullets, bold takeaways. Always end with a clear next step.`;

const MAX_MESSAGES = 40;
const MAX_CONTENT_LEN = 8000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json().catch(() => ({}));
    const raw = Array.isArray(body?.messages) ? body.messages : [];
    const messages = raw.slice(-MAX_MESSAGES).map((m: unknown) => {
      const mm = (m ?? {}) as { role?: string; content?: unknown };
      return {
        role: mm.role === "assistant" ? "assistant" : "user",
        content: String(mm.content ?? "").slice(0, MAX_CONTENT_LEN),
      };
    }).filter((m) => m.content);

    if (messages.length === 0) {
      return new Response(JSON.stringify({ error: "messages required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
        stream: true,
      }),
    });

    if (!response.ok) {
      const status = response.status === 429 || response.status === 402 ? response.status : 500;
      const msg = response.status === 429 ? "Rate limit exceeded. Try again in a moment."
        : response.status === 402 ? "AI credits exhausted. Add credits in Settings → Workspace → Usage."
        : "AI gateway error";
      return new Response(JSON.stringify({ error: msg }), {
        status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("ai-chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
