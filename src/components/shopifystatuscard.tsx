import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingBag, ExternalLink, RefreshCw, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

type Status = {
  connected: boolean;
  shop_domain?: string;
  primary_domain?: string | null;
  name?: string | null;
  plan_display_name?: string | null;
  plan_name?: string | null;
  trial_ends_on?: string | null;
  error?: string;
};

export function ShopifyStatusCard() {
  const [status, setStatus] = useState<Status | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("shopify-status");
    if (error) {
      setStatus({ connected: false, error: "Shopify connection failed. Please reconnect your store." });
    } else {
      setStatus(data as Status);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const reconnect = async () => {
    const prompt = "Reconnect my Shopify account";
    try { await navigator.clipboard.writeText(prompt); } catch { /* noop */ }
    toast.success("Opening AI Assistant", {
      description: `Prompt copied — paste & send: "${prompt}"`,
      duration: 5000,
    });
    navigate("/assistant");
  };

  const connected = status?.connected;
  const trial = status?.trial_ends_on ? new Date(status.trial_ends_on) : null;
  const daysLeft = trial ? Math.max(0, Math.ceil((trial.getTime() - Date.now()) / 86400000)) : null;

  return (
    <Card className="p-6 bg-gradient-card border-border/60 mb-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-4">
          <div className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${connected ? "bg-success/15 border border-success/30" : "bg-destructive/15 border border-destructive/30"}`}>
            {connected ? <ShoppingBag className="h-5 w-5 text-success" /> : <AlertTriangle className="h-5 w-5 text-destructive" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-lg font-semibold">Shopify store</h3>
              {loading ? (
                <Badge variant="outline" className="text-[10px]">Checking…</Badge>
              ) : connected ? (
                <Badge className="bg-success/20 text-success border-success/40 text-[10px]">Connected</Badge>
              ) : (
                <Badge className="bg-destructive/20 text-destructive border-destructive/40 text-[10px]">Not connected</Badge>
              )}
            </div>
            {connected ? (
              <div className="text-sm text-muted-foreground mt-1 space-y-0.5">
                <p className="font-mono text-xs">{status?.shop_domain}</p>
                {status?.plan_display_name && <p>Plan: <span className="text-foreground">{status.plan_display_name}</span></p>}
                {trial && (
                  <p>Trial ends: <span className="text-foreground">{trial.toLocaleDateString()}</span>
                    {daysLeft !== null && <span className="text-muted-foreground"> ({daysLeft} days left)</span>}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground mt-1">{status?.error ?? "Shopify connection failed. Please reconnect your store."}</p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={load} disabled={loading} className="gap-1">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={reconnect} className="gap-1">
            <ExternalLink className="h-3.5 w-3.5" /> Reconnect Shopify
          </Button>
        </div>
      </div>
    </Card>
  );
}
