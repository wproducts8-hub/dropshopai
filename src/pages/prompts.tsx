import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToolShell, EmptyState } from "@/components/ToolShell";
import { Wand2, Loader2, Copy } from "lucide-react";
import { toast } from "sonner";
import { streamChat } from "@/lib/edge";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const KINDS = [
  { id: "ad", label: "Ad copy", prompt: "Write 3 high-converting Facebook/Instagram ad copies (headline + body + CTA) for:" },
  { id: "video", label: "Video script", prompt: "Write a 30-second TikTok/Reels video script with timestamps, visual notes and on-screen text for:" },
  { id: "image", label: "Image prompts", prompt: "Write 5 detailed AI image generation prompts (lifestyle ad creatives, no text in image) for:" },
  { id: "hook", label: "Hooks", prompt: "Write 10 scroll-stopping short-form video hooks (under 8 words each) for:" },
];

export default function Prompts() {
  const { user } = useAuth();
  const [idea, setIdea] = useState("");
  const [active, setActive] = useState("ad");
  const [out, setOut] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!idea.trim() || !user) return;
    const k = KINDS.find((x) => x.id === active)!;
    setBusy(true);
    try {
      const text = await streamChat(
        "ai-chat",
        { messages: [{ role: "user", content: `${k.prompt} ${idea}` }] },
        (full) => setOut((p) => ({ ...p, [active]: full })),
      );
      await supabase.from("generated_content").insert({
        user_id: user.id, kind: `prompt_${k.id}`, title: idea.slice(0, 80),
        input: { idea, kind: k.id }, output: { text },
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally { setBusy(false); }
  };

  return (
    <ToolShell title="Prompt Generator" description="Ad copy, video scripts, hooks and image prompts in one click." icon={Wand2}>
      <Card className="p-6 bg-gradient-card border-border/60">
        <Textarea value={idea} onChange={(e) => setIdea(e.target.value)} rows={3} maxLength={800}
          placeholder="Drop your product or idea (e.g. 'self-stirring coffee mug for busy parents')…"
          className="bg-card border-border/60" />
        <Tabs value={active} onValueChange={setActive} className="mt-4">
          <TabsList className="grid grid-cols-2 sm:grid-cols-4">
            {KINDS.map((k) => <TabsTrigger key={k.id} value={k.id}>{k.label}</TabsTrigger>)}
          </TabsList>
          <Button onClick={run} disabled={busy || !idea.trim()} className="mt-4 bg-gradient-primary text-primary-foreground glow">
            {busy ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating…</> : "Generate"}
          </Button>
          {KINDS.map((k) => (
            <TabsContent key={k.id} value={k.id} className="mt-4">
              <Card className="p-5 bg-card/40 border-border/60 min-h-[200px] relative">
                {out[k.id] ? (
                  <>
                    <Button size="sm" variant="ghost" className="absolute top-2 right-2"
                      onClick={() => { navigator.clipboard.writeText(out[k.id]); toast.success("Copied"); }}>
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <pre className="whitespace-pre-wrap font-sans text-sm">{out[k.id]}</pre>
                  </>
                ) : <EmptyState text={`Your ${k.label.toLowerCase()} will appear here.`} />}
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      </Card>
    </ToolShell>
  );
}
