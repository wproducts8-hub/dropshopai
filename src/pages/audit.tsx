import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ToolShell, EmptyState } from "@/components/ToolShell";
import { Gauge, Loader2, Zap, Eye, Search, TrendingUp, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { streamChat } from "@/lib/edge";

const urlSchema = z.string().trim().url({ message: "Enter a valid URL" });

type Audit = {
  scores: { speed: number; ux: number; seo: number; cro: number };
  issues: { area: string; severity: "low" | "med" | "high"; problem: string; fix: string }[];
};

export default function Audit() {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [audit, setAudit] = useState<Audit | null>(null);

  const run = async () => {
    const v = urlSchema.safeParse(url);
    if (!v.success) { toast.error(v.error.issues[0].message); return; }
    setBusy(true); setAudit(null);
    try {
      const prompt = `Audit this Shopify store: ${url}. Return ONLY JSON matching:
{ "scores": { "speed": 0-100, "ux": 0-100, "seo": 0-100, "cro": 0-100 },
  "issues": [ { "area": "Speed|UX|SEO|CRO", "severity": "low|med|high", "problem": "...", "fix": "..." } ] }
Generate 6-10 specific, actionable issues. JSON only, no prose.`;
      const full = await streamChat("ai-chat", { messages: [{ role: "user", content: prompt }] }, () => {});
      const match = full.match(/\{[\s\S]*\}/);
      if (match) {
        try { setAudit(JSON.parse(match[0])); }
        catch { toast.error("Could not parse audit"); }
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
    finally { setBusy(false); }
  };

  const sevColor: Record<string, string> = {
    high: "text-destructive border-destructive/40 bg-destructive/10",
    med: "text-warning border-warning/40 bg-warning/10",
    low: "text-accent border-accent/40 bg-accent/10",
  };

  const cards = audit ? [
    { label: "Speed", value: audit.scores.speed, icon: Zap },
    { label: "UX", value: audit.scores.ux, icon: Eye },
    { label: "SEO", value: audit.scores.seo, icon: Search },
    { label: "CRO", value: audit.scores.cro, icon: TrendingUp },
  ] : [];

  return (
    <ToolShell title="Store Audit" description="Speed, UX, SEO and conversion analysis with prioritized fixes." icon={Gauge}>
      <Card className="p-6 bg-gradient-card border-border/60">
        <div className="flex flex-col sm:flex-row gap-3">
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://yourstore.myshopify.com" maxLength={500} className="bg-card border-border/60" />
          <Button onClick={run} disabled={busy || !url.trim()} className="bg-gradient-primary text-primary-foreground glow">
            {busy ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Auditing…</> : "Run audit"}
          </Button>
        </div>
      </Card>

      {audit ? (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {cards.map((s) => (
              <Card key={s.label} className="p-5 bg-gradient-card border-border/60">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs uppercase tracking-wider text-muted-foreground">{s.label}</span>
                  <s.icon className="h-4 w-4 text-primary" />
                </div>
                <p className="font-display text-3xl font-bold">{s.value}<span className="text-sm text-muted-foreground">/100</span></p>
                <Progress value={s.value} className="mt-2" />
              </Card>
            ))}
          </div>

          <div>
            <h3 className="font-display text-lg font-semibold mb-3 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-primary" /> Priority fixes
            </h3>
            <div className="space-y-3">
              {audit.issues.map((i, idx) => (
                <Card key={idx} className="p-5 bg-gradient-card border-border/60">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <span className="text-xs uppercase tracking-wider text-primary">{i.area}</span>
                    <span className={`text-[10px] uppercase tracking-wider border px-2 py-0.5 rounded ${sevColor[i.severity]}`}>{i.severity}</span>
                  </div>
                  <p className="font-medium text-sm">{i.problem}</p>
                  <p className="text-sm text-muted-foreground mt-1"><span className="text-primary font-medium">Fix:</span> {i.fix}</p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      ) : !busy && (
        <Card className="mt-6 p-6 bg-gradient-card border-border/60"><EmptyState text="Drop your store URL to get a full audit." /></Card>
      )}
    </ToolShell>
  );
}
