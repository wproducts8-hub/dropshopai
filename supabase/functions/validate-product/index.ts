// Product Validator — DROPMASTERY AI
import { corsHeaders, requireUser } from "../_shared/auth.ts";

const MAX_INPUT = 2000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json().catch(() => ({}));
    const input = String(body?.input ?? "").slice(0, MAX_INPUT).trim();
    if (!input) {
      return new Response(JSON.stringify({ error: "input is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const payload = {
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: "You are an expert dropshipping product validator. Analyze rigorously. Return ONLY via the validate_product tool." },
        { role: "user", content: `Analyze this product for dropshipping viability: ${input}` },
      ],
      tools: [{
        type: "function",
        function: {
          name: "validate_product",
          description: "Return a structured product validation.",
          parameters: {
            type: "object",
            properties: {
              product_name: { type: "string" },
              score: { type: "number", description: "1-10" },
              recommendation: { type: "string", enum: ["WIN", "TEST", "AVOID"] },
              demand: { type: "string" },
              competition: { type: "string" },
              margin_potential: { type: "string" },
              why_now: { type: "string" },
              risk_score: { type: "number", description: "1-10" },
              explanation: { type: "string" },
            },
            required: ["product_name","score","recommendation","demand","competition","margin_potential","why_now","risk_score","explanation"],
            additionalProperties: false,
          },
        },
      }],
      tool_choice: { type: "function", function: { name: "validate_product" } },
    };

    const r = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!r.ok) {
      const status = r.status === 429 || r.status === 402 ? r.status : 500;
      const msg = r.status === 429 ? "Rate limit exceeded." : r.status === 402 ? "AI credits exhausted." : "AI gateway error";
      return new Response(JSON.stringify({ error: msg }), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const data = await r.json();
    const args = data.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    const parsed = args ? JSON.parse(args) : null;
    return new Response(JSON.stringify({ result: parsed }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
