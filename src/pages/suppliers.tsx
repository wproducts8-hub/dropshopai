import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ToolShell, EmptyState } from "@/components/ToolShell";
import { Truck, Loader2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { streamChat } from "@/lib/edge";

type Supplier = { name: string; price_usd: string; shipping_days: string; rating: string; notes: string };

export default function Suppliers() {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [list, setList] = useState<Supplier[] | null>(null);

  const run = async () => {
    if (!q.trim()) return;
    setBusy(true); setList(null);
    try {
      const prompt = `Suggest 5 realistic dropshipping supplier options for "${q}" (mix of AliExpress, CJ, Zendrop, US warehouses). Return ONLY JSON: [{ "name": "...", "price_usd": "$X-Y", "shipping_days": "X-Y days", "rating": "X.X/5", "notes": "..." }]`;
      const full = await streamChat("ai-chat", { messages: [{ role: "user", content: prompt }] }, () => {});
      const match = full.match(/\[[\s\S]*\]/);
      if (match) try { setList(JSON.parse(match[0])); } catch { toast.error("Parse failed"); }
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
    finally { setBusy(false); }
  };

  return (
    <ToolShell title="Supplier Finder" description="Best supplier options with price comparison and shipping times." icon={Truck}>
      <Card className="p-6 bg-gradient-card border-border/60">
        <div className="flex flex-col sm:flex-row gap-3">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Product name (e.g. 'magnetic phone stand')" maxLength={200} className="bg-card border-border/60" />
          <Button onClick={run} disabled={busy || !q.trim()} className="bg-gradient-primary text-primary-foreground glow">
            {busy ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Searching…</> : "Find suppliers"}
          </Button>
        </div>
      </Card>

      {list ? (
        <div className="mt-6 grid gap-3">
          {list.map((s, i) => (
            <Card key={i} className="p-5 bg-gradient-card border-border/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-display font-semibold">{s.name}</h3>
                  <span className="text-xs text-primary">{s.rating}</span>
                </div>
                <p className="text-sm text-muted-foreground">{s.notes}</p>
              </div>
              <div className="flex items-center gap-6 text-sm">
                <div><p className="text-xs text-muted-foreground">Price</p><p className="font-display font-bold text-gradient">{s.price_usd}</p></div>
                <div><p className="text-xs text-muted-foreground">Shipping</p><p className="font-medium">{s.shipping_days}</p></div>
                <Button size="sm" variant="outline" className="border-primary/30">Open <ExternalLink className="ml-1 h-3 w-3" /></Button>
              </div>
            </Card>
          ))}
        </div>
      ) : !busy && (
        <Card className="mt-6 p-6 bg-gradient-card border-border/60"><EmptyState text="Search to find supplier options." /></Card>
      )}
    </ToolShell>
  );
}
