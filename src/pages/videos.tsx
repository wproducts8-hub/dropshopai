import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ToolShell, EmptyState } from "@/components/ToolShell";
import { Video, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { streamChat } from "@/lib/edge";

export default function Videos() {
  const [idea, setIdea] = useState("");
  const [captions, setCaptions] = useState(true);
  const [hooks, setHooks] = useState(true);
  const [music, setMusic] = useState(true);
  const [busy, setBusy] = useState(false);
  const [script, setScript] = useState<string | null>(null);

  const run = async () => {
    if (!idea.trim()) return;
    setBusy(true); setScript(null);
    try {
      const opts = [captions && "with on-screen captions", hooks && "with strong opening hook", music && "with trending music cue suggestions"].filter(Boolean).join(", ");
      const prompt = `Write a complete short-form video ad shoot script (15-30s) for: "${idea}", ${opts}. Format: timestamp, visual, voiceover/text. Then list 3 alt hooks.`;
      await streamChat("ai-chat", { messages: [{ role: "user", content: prompt }] }, (full) => setScript(full));
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
    finally { setBusy(false); }
  };

  return (
    <ToolShell title="Video Generator" description="Short ad scripts with hooks, captions and music — ready to shoot." icon={Video}>
      <Card className="p-6 bg-gradient-card border-border/60">
        <Textarea value={idea} onChange={(e) => setIdea(e.target.value)} rows={3} maxLength={800}
          placeholder="What product / angle should the video sell?"
          className="bg-card border-border/60" />
        <div className="flex flex-wrap gap-6 mt-4">
          <div className="flex items-center gap-2"><Switch checked={captions} onCheckedChange={setCaptions} id="cap" /><Label htmlFor="cap">Captions</Label></div>
          <div className="flex items-center gap-2"><Switch checked={hooks} onCheckedChange={setHooks} id="hk" /><Label htmlFor="hk">Hooks</Label></div>
          <div className="flex items-center gap-2"><Switch checked={music} onCheckedChange={setMusic} id="mu" /><Label htmlFor="mu">Music cues</Label></div>
        </div>
        <Button onClick={run} disabled={busy || !idea.trim()} className="mt-4 bg-gradient-primary text-primary-foreground glow">
          {busy ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Writing script…</> : "Generate video script"}
        </Button>
      </Card>

      <Card className="mt-6 p-6 bg-gradient-card border-border/60 min-h-[240px]">
        {script ? (
          <pre className="whitespace-pre-wrap font-sans text-sm">{script}</pre>
        ) : <EmptyState text="Your video script will appear here." />}
      </Card>
    </ToolShell>
  );
}
