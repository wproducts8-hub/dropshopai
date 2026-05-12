import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Sparkles, Target, FileText, Wand2, Image as ImageIcon, Video, Gauge,
  Truck, TrendingUp, Zap, ArrowRight, Check,
} from "lucide-react";

const features = [
  { icon: Sparkles, title: "AI Co-founder", desc: "Chat with an AI trained on what actually sells." },
  { icon: Target, title: "Product Validator", desc: "WIN / TEST / AVOID scores in seconds." },
  { icon: FileText, title: "Page Builder", desc: "High-converting product pages, instantly." },
  { icon: Wand2, title: "Prompt Generator", desc: "Ad copy, hooks, scripts, image prompts." },
  { icon: ImageIcon, title: "Image Generator", desc: "Lifestyle and ad creatives that convert." },
  { icon: Video, title: "Video Generator", desc: "TikTok-style ads with hooks and captions." },
  { icon: Gauge, title: "Store Audit", desc: "Speed, UX, SEO and CRO fixes that matter." },
  { icon: Truck, title: "Supplier Finder", desc: "Best price, fastest shipping, lowest risk." },
];

const growthTools = [
  "Ad Spend Bodyguard — kill losing ads before they kill you",
  "Smart Pricing — math-backed price points",
  "Refund Risk — detect product issues early",
  "Stock Predictor — never go out of stock again",
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="sticky top-0 z-40 glass border-b border-border/60">
        <div className="container mx-auto flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg bg-gradient-primary flex items-center justify-center glow">
              <Zap className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-xl font-bold text-gradient">DROPMASTERY AI</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/auth"><Button variant="ghost" size="sm">Sign in</Button></Link>
            <Link to="/auth">
              <Button size="sm" className="bg-gradient-primary text-primary-foreground hover:opacity-90 glow">
                Get started <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-40" />
        <div className="container mx-auto relative py-24 md:py-36 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-xs font-medium text-primary mb-6 animate-fade-in">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            The all-in-one Shopify dropshipping AI platform
          </div>
          <h1 className="font-display text-5xl md:text-7xl font-bold tracking-tight max-w-4xl mx-auto leading-[1.05]">
            AI that helps you <span className="text-gradient">make money</span>,
            <br /> not just content.
          </h1>
          <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Find winning products. Build stores. Generate ads. Scale profitably.
            One AI operating system for your entire dropshipping business.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/auth">
              <Button size="lg" className="bg-gradient-primary text-primary-foreground hover:opacity-90 glow text-base h-12 px-8">
                Start free <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/auth">
              <Button size="lg" variant="outline" className="text-base h-12 px-8 border-primary/30 hover:bg-primary/10">
                See it work
              </Button>
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">No credit card. Cancel anytime.</p>
        </div>
      </section>

      {/* Features grid */}
      <section className="container mx-auto py-20">
        <div className="text-center mb-14">
          <h2 className="font-display text-4xl md:text-5xl font-bold">Your full operator stack</h2>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
            Every tool a 7-figure dropshipper uses — built into one AI-powered workspace.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f) => (
            <div key={f.title} className="group relative rounded-xl border border-border/60 bg-gradient-card p-6 hover:border-primary/50 transition-smooth hover:elegant">
              <div className="h-10 w-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-smooth">
                <f.icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-display font-semibold text-lg">{f.title}</h3>
              <p className="text-sm text-muted-foreground mt-1">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Growth tools */}
      <section className="container mx-auto py-20">
        <div className="rounded-3xl border border-primary/30 bg-gradient-card p-10 md:p-16 grid md:grid-cols-2 gap-10 items-center elegant">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-medium text-accent mb-4">
              <TrendingUp className="h-4 w-4" /> GROWTH TOOLS
            </div>
            <h2 className="font-display text-3xl md:text-4xl font-bold">Scale without burning cash.</h2>
            <p className="mt-3 text-muted-foreground">
              Real-time guardrails for your ads, pricing and inventory — so a bad week doesn't kill your store.
            </p>
            <Link to="/auth"><Button className="mt-6 bg-gradient-primary text-primary-foreground glow">Try it free</Button></Link>
          </div>
          <ul className="space-y-3">
            {growthTools.map((g) => (
              <li key={g} className="flex items-start gap-3 rounded-lg border border-border/60 p-4 bg-card/40">
                <div className="h-6 w-6 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center shrink-0">
                  <Check className="h-3.5 w-3.5 text-primary" />
                </div>
                <span className="text-sm">{g}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto py-24 text-center">
        <h2 className="font-display text-4xl md:text-6xl font-bold max-w-3xl mx-auto">
          Stop guessing. <span className="text-gradient">Start scaling.</span>
        </h2>
        <Link to="/auth">
          <Button size="lg" className="mt-8 bg-gradient-primary text-primary-foreground glow h-12 px-10 text-base">
            Launch DROPMASTERY AI <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </Link>
      </section>

      <footer className="border-t border-border/60 py-8 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} DROPMASTERY AI. Built for operators.
      </footer>
    </div>
  );
}
