// Admin passkey set/verify for DROPMASTERY AI
import { corsHeaders, requireUser } from "../_shared/auth.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

async function sha256Hex(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { user } = auth;

  // Use service role to bypass RLS so we can also bootstrap the very first admin record
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  // Confirm role
  const { data: roles } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id);
  const isAdmin = (roles ?? []).some((r) => r.role === "admin");
  if (!isAdmin) {
    return new Response(JSON.stringify({ error: "Admins only" }), {
      status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");
    const passkey = String(body?.passkey ?? "").slice(0, 256);

    if (action === "verify") {
      if (!passkey) return new Response(JSON.stringify({ ok: false }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const { data: row } = await admin.from("admin_settings").select("passkey_hash").eq("user_id", user.id).maybeSingle();
      if (!row?.passkey_hash) {
        return new Response(JSON.stringify({ ok: false, needs_setup: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const incoming = await sha256Hex(passkey);
      return new Response(JSON.stringify({ ok: incoming === row.passkey_hash }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "set") {
      if (passkey.length < 6) {
        return new Response(JSON.stringify({ error: "Passkey must be at least 6 characters" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const hash = await sha256Hex(passkey);
      await admin.from("admin_settings").upsert({ user_id: user.id, passkey_hash: hash, updated_at: new Date().toISOString() });
      return new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "status") {
      const { data: row } = await admin.from("admin_settings").select("passkey_hash").eq("user_id", user.id).maybeSingle();
      return new Response(JSON.stringify({ configured: !!row?.passkey_hash }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
