import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/PageHeader";
import { Target, Loader2, TrendingUp, Users, DollarSign, Clock, AlertTriangle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { callFunction } from "@/lib/edge";

type Result = {
  product_name: string; score: number; recommendation: "WIN" | "TEST" | "AVOID";
  demand: string; competition: string; margin_potential: string; why_now: string;
  risk_score: number; explanation: string;
};

export default function Validator() {
  const { user } = useAuth();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const run = async () => {
    if (!input.trim() || !user) return;
    setBusy(true); setResult(null);
    try {
      const r = await callFunction("validate-product", { input });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Failed");
      setResult(data.result);
      await supabase.from("analyzed_products").insert({
        user_id: user.id, input, product_name: data.result.product_name,
        score: data.result.score, recommendation: data.result.recommendation, analysis: data.result,
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally { setBusy(false); }
  };

  const recColor = result?.recommendation === "WIN" ? "bg-success text-primary-foreground"
    : result?.recommendation === "TEST" ? "bg-warning text-primary-foreground"
    : "bg-destructive text-destructive-foreground";

  return (
    <div className="container max-w-5xl mx-auto p-6 md:p-10 animate-fade-in">
      <PageHeader
        icon={Target}
        title="Product Validator"
        description="Drop a product link, name, or description. Get a WIN / TEST / AVOID score with full breakdown."
      />

      <Card className="p-6 bg-gradient-card border-border/60">
        <Textarea
          value={input} onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. https://aliexpress.com/... OR 'LED galaxy projector for bedrooms'"
          rows={4} maxLength={1500} className="bg-card border-border/60"
        />
        <Button onClick={run} disabled={busy || !input.trim()} className="mt-4 bg-gradient-primary text-primary-foreground glow">
          {busy ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Analyzing…</> : <>Validate product</>}
        </Button>
      </Card>

      {result && (
        <Card className="mt-6 p-6 bg-gradient-card border-primary/30 elegant animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold">{result.product_name}</h2>
              <p className="text-sm text-muted-foreground">AI verdict</p>
            </div>
            <div className="flex items-center gap-3">
              <Badge className={`${recColor} text-base px-4 py-1.5`}>{result.recommendation}</Badge>
              <div className="text-right">
                <p className="font-display text-4xl font-bold text-gradient">{result.score}<span className="text-lg text-muted-foreground">/10</span></p>
              </div>
            </div>
          </div>
          <Progress value={result.score * 10} className="mb-6" />

          <div className="grid sm:grid-cols-2 gap-4">
            {[
              { icon: TrendingUp, label: "Demand", value: result.demand },
              { icon: Users, label: "Competition", value: result.competition },
              { icon: DollarSign, label: "Margin potential", value: result.margin_potential },
              { icon: Clock, label: "Why now", value: result.why_now },
            ].map((b) => (
              <div key={b.label} className="rounded-lg border border-border/60 p-4 bg-card/40">
                <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-primary mb-1">
                  <b.icon className="h-3.5 w-3.5" /> {b.label}
                </div>
                <p className="text-sm">{b.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-4 flex items-start gap-3">
            <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
            <div>
              <p className="text-xs uppercase tracking-wider text-destructive font-semibold">Risk score: {result.risk_score}/10</p>
              <p className="text-sm mt-1 text-muted-foreground">{result.explanation}</p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
