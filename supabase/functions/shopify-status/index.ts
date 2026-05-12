import { corsHeaders, requireUser } from "../_shared/auth.ts";

const SHOP_DOMAIN = "dropai-growth-suite-i89nx.myshopify.com";
const API_VERSION = "2025-07";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  // Require auth — store metadata is not public
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;

  const token = Deno.env.get("SHOPIFY_ACCESS_TOKEN");
  if (!token) {
    return new Response(
      JSON.stringify({ connected: false, error: "Shopify not connected. Please reconnect your store." }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 },
    );
  }

  try {
    const r = await fetch(`https://${SHOP_DOMAIN}/admin/api/${API_VERSION}/shop.json`, {
      headers: { "X-Shopify-Access-Token": token, "Content-Type": "application/json" },
    });
    if (!r.ok) {
      return new Response(
        JSON.stringify({ connected: false, error: "Shopify connection failed. Please reconnect your store.", status: r.status }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 },
      );
    }
    const data = await r.json();
    const shop = data.shop ?? {};
    return new Response(
      JSON.stringify({
        connected: true,
        shop_domain: shop.myshopify_domain ?? SHOP_DOMAIN,
        primary_domain: shop.domain ?? null,
        name: shop.name ?? null,
        plan_name: shop.plan_name ?? null,
        plan_display_name: shop.plan_display_name ?? null,
        trial_ends_on: shop.trial_ends_on ?? null,
        country: shop.country_name ?? null,
        currency: shop.currency ?? null,
        created_at: shop.created_at ?? null,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 },
    );
  } catch (_e) {
    return new Response(
      JSON.stringify({ connected: false, error: "Shopify connection failed. Please reconnect your store." }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 },
    );
  }
});
