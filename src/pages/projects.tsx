import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/PageHeader";
import { FolderOpen, Trash2, MessageSquare, Target, FileText, Wand2, Image as ImageIcon, Truck } from "lucide-react";
import { toast } from "sonner";

type Content = { id: string; kind: string; title: string | null; output: any; created_at: string };
type Validation = { id: string; product_name: string | null; recommendation: string | null; score: number | null; created_at: string };
type Conv = { id: string; title: string; created_at: string };

export default function Projects() {
  const { user } = useAuth();
  const [content, setContent] = useState<Content[]>([]);
  const [validations, setValidations] = useState<Validation[]>([]);
  const [convs, setConvs] = useState<Conv[]>([]);

  const load = async () => {
    if (!user) return;
    const [c, v, ch] = await Promise.all([
      supabase.from("generated_content").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("analyzed_products").select("id,product_name,recommendation,score,created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("conversations").select("id,title,created_at").eq("user_id", user.id).order("updated_at", { ascending: false }),
    ]);
    setContent((c.data ?? []) as Content[]);
    setValidations((v.data ?? []) as Validation[]);
    setConvs((ch.data ?? []) as Conv[]);
  };
  useEffect(() => {
    load();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [user]);

  const del = async (table: string, id: string) => {
    const { error } = await supabase.from(table as any).delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Deleted"); load(); }
  };

  const kindIcon: Record<string, typeof MessageSquare> = {
    image: ImageIcon, product_page: FileText, supplier_search: Truck,
    prompt_ad: Wand2, prompt_video: Wand2, prompt_image: Wand2, prompt_hook: Wand2,
  };

  const images = content.filter((c) => c.kind === "image");
  const pages = content.filter((c) => c.kind === "product_page");
  const prompts = content.filter((c) => c.kind.startsWith("prompt_"));

  return (
    <div className="container max-w-7xl mx-auto p-6 md:p-10 animate-fade-in">
      <PageHeader icon={FolderOpen} title="My Projects" description="Everything you've generated, analyzed, and chatted about — saved automatically." />

      <Tabs defaultValue="all">
        <TabsList className="flex-wrap">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="images">Images ({images.length})</TabsTrigger>
          <TabsTrigger value="pages">Pages ({pages.length})</TabsTrigger>
          <TabsTrigger value="prompts">Prompts ({prompts.length})</TabsTrigger>
          <TabsTrigger value="validations">Validations ({validations.length})</TabsTrigger>
          <TabsTrigger value="chats">Chats ({convs.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-6 space-y-3">
          {[...content, ...validations.map((v) => ({ id: v.id, kind: "validation", title: v.product_name, output: { score: v.score, rec: v.recommendation }, created_at: v.created_at })) as any]
            .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at)).slice(0, 50)
            .map((row: any) => {
              const Icon = kindIcon[row.kind] ?? Target;
              return (
                <Card key={`${row.kind}-${row.id}`} className="p-4 bg-gradient-card border-border/60 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{row.title || row.kind}</p>
                    <p className="text-xs text-muted-foreground">{row.kind} · {new Date(row.created_at).toLocaleString()}</p>
                  </div>
                  <Badge variant="outline" className="border-primary/30 text-primary text-[10px]">{row.kind}</Badge>
                </Card>
              );
            })}
          {content.length + validations.length === 0 && <p className="text-sm text-muted-foreground">Nothing saved yet — start using a tool.</p>}
        </TabsContent>

        <TabsContent value="images" className="mt-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {images.map((i) => i.output?.url && (
              <Card key={i.id} className="overflow-hidden bg-gradient-card border-border/60 group relative">
                <img src={i.output.url} alt={i.title ?? ""} className="aspect-square object-cover" />
                <button onClick={() => del("generated_content", i.id)} className="absolute top-2 right-2 h-8 w-8 rounded-md bg-background/80 backdrop-blur opacity-0 group-hover:opacity-100 flex items-center justify-center text-destructive">
                  <Trash2 className="h-4 w-4" />
                </button>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="pages" className="mt-6 space-y-3">
          {pages.map((p) => (
            <Card key={p.id} className="p-4 bg-gradient-card border-border/60 flex items-center gap-3">
              <FileText className="h-4 w-4 text-primary" />
              <span className="text-sm flex-1 truncate">{p.title}</span>
              <Button size="sm" variant="ghost" onClick={() => del("generated_content", p.id)} className="text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="prompts" className="mt-6 space-y-3">
          {prompts.map((p) => (
            <Card key={p.id} className="p-4 bg-gradient-card border-border/60 flex items-center gap-3">
              <Wand2 className="h-4 w-4 text-primary" />
              <span className="text-sm flex-1 truncate">{p.title}</span>
              <Badge variant="outline" className="text-[10px]">{p.kind.replace("prompt_", "")}</Badge>
              <Button size="sm" variant="ghost" onClick={() => del("generated_content", p.id)} className="text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="validations" className="mt-6 space-y-3">
          {validations.map((v) => (
            <Card key={v.id} className="p-4 bg-gradient-card border-border/60 flex items-center gap-3">
              <Target className="h-4 w-4 text-primary" />
              <span className="text-sm flex-1 truncate">{v.product_name}</span>
              <Badge>{v.recommendation}</Badge>
              <span className="text-xs text-primary font-bold">{v.score}/10</span>
              <Button size="sm" variant="ghost" onClick={() => del("analyzed_products", v.id)} className="text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="chats" className="mt-6 space-y-2">
          {convs.map((c) => (
            <Link key={c.id} to="/assistant">
              <Card className="p-4 bg-gradient-card border-border/60 hover:border-primary/40 flex items-center gap-3">
                <MessageSquare className="h-4 w-4 text-primary" />
                <span className="text-sm flex-1 truncate">{c.title}</span>
                <span className="text-xs text-muted-foreground">{new Date(c.created_at).toLocaleDateString()}</span>
              </Card>
            </Link>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
