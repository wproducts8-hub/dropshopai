import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Sparkles, Target, FileText, Wand2, Image as ImageIcon, Video,
  Gauge, Truck, TrendingUp, ArrowRight, Activity, Package, MessageSquare,
} from "lucide-react";
import { ShopifyStatusCard } from "@/components/ShopifyStatusCard";

const tools = [
  { title: "AI Assistant", desc: "Talk to your AI co-founder.", url: "/assistant", icon: Sparkles, accent: true },
  { title: "Product Validator", desc: "WIN / TEST / AVOID in seconds.", url: "/validator", icon: Target },
  { title: "Page Builder", desc: "High-converting product pages.", url: "/page-builder", icon: FileText },
  { title: "Prompt Generator", desc: "Ads, hooks, scripts.", url: "/prompts", icon: Wand2 },
  { title: "Image Generator", desc: "Lifestyle ad creatives.", url: "/images", icon: ImageIcon },
  { title: "Video Generator", desc: "Short-form ad videos.", url: "/videos", icon: Video },
  { title: "Store Audit", desc: "Speed, UX, SEO, CRO.", url: "/audit", icon: Gauge },
  { title: "Supplier Finder", desc: "Best price, fastest ship.", url: "/suppliers", icon: Truck },
  { title: "Growth Tools", desc: "Bodyguard, pricing, stock.", url: "/growth", icon: TrendingUp },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ products: 0, content: 0, chats: 0 });

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [p, c, ch] = await Promise.all([
        supabase.from("analyzed_products").select("id", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("generated_content").select("id", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("conversations").select("id", { count: "exact", head: true }).eq("user_id", user.id),
      ]);
      setStats({ products: p.count ?? 0, content: c.count ?? 0, chats: ch.count ?? 0 });
    })();
  }, [user]);

  const greeting = user?.email?.split("@")[0] ?? "operator";

  return (
    <div className="container max-w-7xl mx-auto p-6 md:p-10 animate-fade-in">
      <div className="mb-10">
        <p className="text-sm text-muted-foreground">Welcome back,</p>
        <h1 className="font-display text-4xl md:text-5xl font-bold mt-1">
          <span className="text-gradient">{greeting}</span>. Let's make money.
        </h1>
      </div>

      <ShopifyStatusCard />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        {[
          { label: "Products analyzed", value: stats.products, icon: Package },
          { label: "Content generated", value: stats.content, icon: FileText },
          { label: "AI conversations", value: stats.chats, icon: MessageSquare },
        ].map((s) => (
          <Card key={s.label} className="p-5 bg-gradient-card border-border/60">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">{s.label}</p>
                <p className="font-display text-3xl font-bold mt-1">{s.value}</p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                <s.icon className="h-5 w-5 text-primary" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Featured CTA */}
      <Card className="mb-10 p-8 bg-gradient-card border-primary/40 elegant relative overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-20" />
        <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-xl bg-gradient-primary flex items-center justify-center glow shrink-0">
              <Sparkles className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold">Talk to your AI co-founder</h2>
              <p className="text-muted-foreground mt-1">Ask anything. Get product ideas, ad strategies and store advice instantly.</p>
            </div>
          </div>
          <Link to="/assistant">
            <Button size="lg" className="bg-gradient-primary text-primary-foreground glow">
              Open Assistant <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </Card>

      {/* Tool grid */}
      <div className="flex items-center gap-2 mb-4">
        <Activity className="h-4 w-4 text-primary" />
        <h2 className="font-display text-lg font-semibold uppercase tracking-wider">Tools</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tools.map((t) => (
          <Link key={t.title} to={t.url}>
            <Card className={`group p-5 h-full bg-gradient-card border-border/60 hover:border-primary/50 transition-smooth hover:elegant ${t.accent ? "border-primary/40" : ""}`}>
              <div className="flex items-start gap-4">
                <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${t.accent ? "bg-gradient-primary glow" : "bg-primary/10 border border-primary/20"}`}>
                  <t.icon className={`h-5 w-5 ${t.accent ? "text-primary-foreground" : "text-primary"}`} />
                </div>
                <div className="flex-1">
                  <h3 className="font-display font-semibold flex items-center gap-2">
                    {t.title}
                    <ArrowRight className="h-3.5 w-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-smooth text-primary" />
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">{t.desc}</p>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
