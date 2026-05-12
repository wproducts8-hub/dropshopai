import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToolShell, EmptyState } from "@/components/ToolShell";
import { Image as ImageIcon, Loader2, Download, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { callFunction } from "@/lib/edge";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const STYLES = [
  { id: "default", label: "Clean E-commerce" },
  { id: "cinematic", label: "Cinematic" },
  { id: "ugc", label: "TikTok / UGC" },
  { id: "minimalist", label: "Minimalist" },
  { id: "luxury", label: "Luxury" },
];

type ImgRow = { id: string; title: string | null; output: { url?: string; path?: string } | null; created_at: string };

export default function Images() {
  const { user } = useAuth();
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("default");
  const [busy, setBusy] = useState(false);
  const [images, setImages] = useState<ImgRow[]>([]);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from("generated_content").select("id,title,output,created_at")
      .eq("user_id", user.id).eq("kind", "image").order("created_at", { ascending: false }).limit(40);
    setImages((data ?? []) as ImgRow[]);
  };
  useEffect(() => {
    load();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [user]);

  const generate = async () => {
    if (!prompt.trim()) return;
    setBusy(true);
    try {
      const r = await callFunction("generate-image", { prompt, style });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Failed");
      if (data.url) {
        // Optimistically prepend so the new image is visible immediately
        setImages((p) => [
          { id: crypto.randomUUID(), title: prompt.slice(0, 80), output: { url: data.url, path: data.path }, created_at: new Date().toISOString() },
          ...p,
        ]);
      }
      toast.success("Image ready");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally { setBusy(false); }
  };

  const remove = async (row: ImgRow) => {
    await supabase.from("generated_content").delete().eq("id", row.id);
    if (row.output?.path) await supabase.storage.from("generated-images").remove([row.output.path]);
    load();
  };

  return (
    <ToolShell title="Image Generator" description="High-quality e-commerce ad images. Pick a style — we'll structure the prompt for you." icon={ImageIcon}>
      <Card className="p-6 bg-gradient-card border-border/60 space-y-4">
        <Input value={prompt} onChange={(e) => setPrompt(e.target.value)} maxLength={400}
          placeholder="e.g. 'matte black ceramic coffee mug on a wooden desk'"
          className="bg-card border-border/60" />
        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={style} onValueChange={setStyle}>
            <SelectTrigger className="bg-card border-border/60 sm:w-56"><SelectValue /></SelectTrigger>
            <SelectContent>{STYLES.map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent>
          </Select>
          <Button onClick={generate} disabled={busy || !prompt.trim()} className="bg-gradient-primary text-primary-foreground glow">
            {busy ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating…</> : "Generate image"}
          </Button>
        </div>
      </Card>

      <div className="mt-6">
        {images.length === 0 ? (
          <Card className="p-6 bg-gradient-card border-border/60"><EmptyState text="Your generated images will appear here." /></Card>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {images.map((row) => row.output?.url && (
              <Card key={row.id} className="overflow-hidden bg-gradient-card border-border/60 group relative">
                <img src={row.output.url} alt={row.title ?? "Generated"} className="w-full aspect-square object-cover" loading="lazy" />
                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-smooth">
                  <a href={row.output.url} download target="_blank" rel="noreferrer" className="h-8 w-8 rounded-md bg-background/80 backdrop-blur flex items-center justify-center">
                    <Download className="h-4 w-4" />
                  </a>
                  <button onClick={() => remove(row)} className="h-8 w-8 rounded-md bg-background/80 backdrop-blur flex items-center justify-center text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {row.title && <p className="absolute bottom-0 left-0 right-0 text-[10px] p-2 bg-background/80 backdrop-blur truncate">{row.title}</p>}
              </Card>
            ))}
          </div>
        )}
      </div>
    </ToolShell>
  );
}
