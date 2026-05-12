import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type GateState =
  | { status: "loading" }
  | { status: "ok" }
  | { status: "banned" }
  | { status: "paused"; message?: string | null };

export function useToolGate(toolKey: string): GateState {
  const { user, role } = useAuth();
  const [state, setState] = useState<GateState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!user) { setState({ status: "ok" }); return; }
      // Admins always pass
      if (role === "admin") { setState({ status: "ok" }); return; }

      const [{ data: prof }, { data: tool }] = await Promise.all([
        supabase.from("profiles").select("banned").eq("id", user.id).maybeSingle(),
        supabase.from("tool_states").select("paused,message").eq("tool_key", toolKey).maybeSingle(),
      ]);
      if (cancelled) return;
      if (prof?.banned) { setState({ status: "banned" }); return; }
      if (tool?.paused) { setState({ status: "paused", message: tool.message }); return; }
      setState({ status: "ok" });
    })();
    return () => { cancelled = true; };
  }, [user, role, toolKey]);

  return state;
}
