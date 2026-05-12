import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { TrendingUp, Shield, DollarSign, AlertOctagon, PackageX, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const tools = [
  {
    icon: Shield, title: "Ad Spend Bodyguard", color: "primary",
    desc: "Watches your ad accounts in real time and warns you to kill underperformers before they bleed.",
    metric: "$0 wasted today", progress: 92,
  },
  {
    icon: DollarSign, title: "Smart Pricing", color: "accent",
    desc: "Suggests an optimal price using cost, competitor data, and conversion psychology.",
    metric: "+18% projected margin", progress: 78,
  },
  {
    icon: AlertOctagon, title: "Refund Risk", color: "warning",
    desc: "Detects products likely to cause refunds (sizing, fragility, expectation gaps).",
    metric: "2 high-risk products", progress: 35,
  },
  {
    icon: PackageX, title: "Stock Predictor", color: "primary",
    desc: "Forecasts when a product will run out and pings you to reorder.",
    metric: "Reorder in ~9 days", progress: 64,
  },
];

export default function Growth() {
  const navigate = useNavigate();
  const handleConnect = async () => {
    const prompt = "Connect my Shopify store";
    try { await navigator.clipboard.writeText(prompt); } catch { /* noop */ }
    toast.success("Opening AI Assistant", {
      description: `Prompt copied — paste & send: "${prompt}"`,
      duration: 5000,
    });
    navigate("/assistant");
  };
  return (
    <div className="container max-w-6xl mx-auto p-6 md:p-10 animate-fade-in">
      <PageHeader
        icon={TrendingUp}
        title="Growth Tools"
        description="Real-time guardrails so a bad week doesn't kill your store."
        action={<Badge variant="outline" className="border-primary/40 text-primary">Connect store to activate</Badge>}
      />

      <div className="grid md:grid-cols-2 gap-4">
        {tools.map((t) => (
          <Card key={t.title} className="p-6 bg-gradient-card border-border/60 hover:border-primary/40 transition-smooth">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                <t.icon className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-display text-lg font-semibold">{t.title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{t.desc}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-primary">{t.metric}</span>
                </div>
                <Progress value={t.progress} className="mt-2" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-8 p-8 bg-gradient-card border-primary/40 elegant flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-xl font-bold">Plug in your Shopify store</h3>
          <p className="text-sm text-muted-foreground mt-1">Activate live monitoring across all four growth tools.</p>
        </div>
        <Button onClick={handleConnect} className="bg-gradient-primary text-primary-foreground glow">
          Connect Shopify <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </Card>
    </div>
  );
}
