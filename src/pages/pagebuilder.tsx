import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { ToolShell, EmptyState } from "@/components/ToolShell";
import { FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { streamChat } from "@/lib/edge";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { usePersistentState } from "@/hooks/usePersistentState";

const SECTIONS = ["Hero", "Problem", "Solution", "Benefits", "Features", "Reviews", "FAQ", "CTA"];

import { useState } from "react";

export default function PageBuilder() {
  const { user } = useAuth();
  const [desc, setDesc] = usePersistentState<string>("pagebuilder.desc", "");
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = usePersistentState<Record<string, string> | null>("pagebuilder.output", null);

  const generate = async () => {
    if (!desc.trim() || !user) return;
    setBusy(true); setOutput(null);
    try {
      const prompt = `Write a high-converting Shopify product page for: "${desc}". Output as markdown with these exact section headings (## Hero, ## Problem, ## Solution, ## Benefits, ## Features, ## Reviews (3 fake but realistic), ## FAQ (4 Q&A), ## CTA). Be concrete, persuasive, no fluff.`;
      const full = await streamChat("ai-chat", { messages: [{ role: "user", content: prompt }] }, () => {});
      const sections: Record<string, string> = {};
      const re = /##\s+([^\n]+)\n([\s\S]*?)(?=\n##\s+|$)/g;
      let m;
      while ((m = re.exec(full)) !== null) {
        const key = m[1].split("(")[0].trim();
        sections[key] = m[2].trim();
      }
      setOutput(sections);
      await supabase.from("generated_content").insert({
        user_id: user.id, kind: "product_page", title: desc.slice(0, 80),
        input: { description: desc }, output: { sections, markdown: full },
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Generation failed");
    } finally { setBusy(false); }
  };

  return (
    <ToolShell title="Page Builder" description="Generate a full high-converting product page from a single description." icon={FileText}>
      <Card className="p-6 bg-gradient-card border-border/60">
        <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={4} maxLength={1000}
          placeholder="Describe your product (e.g. 'magnetic posture corrector for desk workers, $19 cost, $49 retail')…"
          className="bg-card border-border/60" />
        <Button onClick={generate} disabled={busy || !desc.trim()} className="mt-4 bg-gradient-primary text-primary-foreground glow">
          {busy ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Building…</> : "Generate page"}
        </Button>
      </Card>

      {output ? (
        <div className="grid gap-4 mt-6">
          {SECTIONS.map((s) => output[s] && (
            <Card key={s} className="p-5 bg-gradient-card border-border/60">
              <h3 className="font-display text-lg font-semibold text-primary uppercase tracking-wider text-xs mb-2">{s}</h3>
              <div className="prose prose-sm prose-invert max-w-none whitespace-pre-wrap">{output[s]}</div>
            </Card>
          ))}
        </div>
      ) : !busy && (
        <Card className="mt-6 p-6 bg-gradient-card border-border/60"><EmptyState text="Generated page sections will appear here." /></Card>
      )}
    </ToolShell>
  );
}
