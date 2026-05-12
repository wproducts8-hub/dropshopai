// Streaming + simple call helpers for DROPMASTERY AI edge functions
import { supabase } from "@/integrations/supabase/client";

async function authHeader(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
}

export async function callFunction(name: string, body?: unknown): Promise<Response> {
  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${name}`;
  const headers = { "Content-Type": "application/json", ...(await authHeader()) };
  return fetch(url, { method: "POST", headers, body: JSON.stringify(body ?? {}) });
}

/**
 * Stream Server-Sent Events from an edge function (Lovable AI gateway shape)
 * and call onDelta with each text chunk. Returns the assembled text.
 */
export async function streamChat(
  name: string,
  body: unknown,
  onDelta: (full: string) => void,
): Promise<string> {
  const r = await callFunction(name, body);
  if (!r.ok || !r.body) {
    if (r.status === 401) throw new Error("Please sign in again.");
    if (r.status === 429) throw new Error("Rate limit exceeded. Try again in a moment.");
    if (r.status === 402) throw new Error("AI credits exhausted.");
    throw new Error("AI request failed");
  }
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = "", full = "", done = false;
  while (!done) {
    const { done: d, value } = await reader.read();
    if (d) break;
    buf += dec.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) !== -1) {
      let line = buf.slice(0, nl); buf = buf.slice(nl + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (!line.startsWith("data: ")) continue;
      const j = line.slice(6).trim();
      if (j === "[DONE]") { done = true; break; }
      try {
        const delta = JSON.parse(j).choices?.[0]?.delta?.content;
        if (delta) { full += delta; onDelta(full); }
      } catch { buf = line + "\n" + buf; break; }
    }
  }
  return full;
}
