import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sparkles, Send, Loader2, Plus, Trash2, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { callFunction } from "@/lib/edge";

type Msg = { role: "user" | "assistant"; content: string };
type Conv = { id: string; title: string; created_at: string };

const SUGGESTIONS = [
  "Rewrite my product page hero for higher CTR",
  "Give me 5 TikTok hook angles for a posture corrector",
  "Audit ideas for a new pet store launch",
  "Best pricing strategy for a $9 cost product?",
];

export default function Assistant() {
  const { user } = useAuth();
  const [convs, setConvs] = useState<Conv[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const loadConvs = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("conversations").select("id,title,created_at")
      .eq("user_id", user.id).order("updated_at", { ascending: false });
    setConvs(data ?? []);
  };

  useEffect(() => { loadConvs(); }, [user]);

  useEffect(() => {
    if (!activeId) { setMessages([]); return; }
    (async () => {
      const { data } = await supabase
        .from("messages").select("role,content")
        .eq("conversation_id", activeId).order("created_at", { ascending: true });
      setMessages((data ?? []).map((m) => ({ role: m.role as "user" | "assistant", content: m.content })));
    })();
  }, [activeId]);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages]);

  const newChat = () => { setActiveId(null); setMessages([]); };

  const deleteConv = async (id: string) => {
    await supabase.from("conversations").delete().eq("id", id);
    if (activeId === id) newChat();
    loadConvs();
  };

  const send = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || !user || busy) return;
    setInput("");
    setBusy(true);

    let convId = activeId;
    if (!convId) {
      const { data, error } = await supabase
        .from("conversations").insert({ user_id: user.id, title: content.slice(0, 60) })
        .select("id").single();
      if (error || !data) {
        console.error("conversation insert error", error);
        toast.error(error?.message || "Could not start chat");
        setBusy(false); return;
      }
      convId = data.id; setActiveId(convId); loadConvs();
    }

    const userMsg: Msg = { role: "user", content };
    setMessages((p) => [...p, userMsg, { role: "assistant", content: "" }]);
    await supabase.from("messages").insert({ conversation_id: convId, user_id: user.id, role: "user", content });

    try {
      const resp = await callFunction("ai-chat", { messages: [...messages, userMsg] });
      if (!resp.ok || !resp.body) {
        let errMsg = "AI failed to respond.";
        try { const ej = await resp.json(); errMsg = ej.error || errMsg; } catch { /* ignore */ }
        if (resp.status === 429) errMsg = "Rate limit exceeded. Try again in a moment.";
        else if (resp.status === 402) errMsg = "AI credits exhausted. Add credits in Settings.";
        else if (resp.status === 401) errMsg = "Session expired. Please sign in again.";
        toast.error(errMsg);
        setMessages((p) => {
          const next = [...p];
          next[next.length - 1] = { role: "assistant", content: `⚠️ ${errMsg}` };
          return next;
        });
        setBusy(false); return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantText = "";
      let done = false;

      while (!done) {
        const { done: d, value } = await reader.read();
        if (d) break;
        buffer += decoder.decode(value, { stream: true });

        let nl: number;
        while ((nl = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, nl);
          buffer = buffer.slice(nl + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line || line.startsWith(":") || !line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") { done = true; break; }
          try {
            const parsed = JSON.parse(json);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              assistantText += delta;
              setMessages((p) => {
                const next = [...p];
                next[next.length - 1] = { role: "assistant", content: assistantText };
                return next;
              });
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }

      if (assistantText) {
        await supabase.from("messages").insert({
          conversation_id: convId, user_id: user.id, role: "assistant", content: assistantText,
        });
        await supabase.from("activity_logs").insert({ user_id: user.id, action: "ai_chat", metadata: { len: assistantText.length } });
      }
    } catch (e) {
      console.error(e);
      toast.error("Stream interrupted.");
      setMessages((p) => p.slice(0, -1));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] flex">
      {/* Conversation list */}
      <aside className="hidden md:flex w-64 flex-col border-r border-border/60 bg-sidebar/40">
        <div className="p-3 border-b border-border/60">
          <Button onClick={newChat} className="w-full bg-gradient-primary text-primary-foreground glow gap-2">
            <Plus className="h-4 w-4" /> New chat
          </Button>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {convs.length === 0 && (
              <p className="text-xs text-muted-foreground p-3">No conversations yet.</p>
            )}
            {convs.map((c) => (
              <div
                key={c.id}
                className={`group flex items-center gap-2 rounded-md px-3 py-2 cursor-pointer text-sm transition-smooth ${
                  activeId === c.id ? "bg-primary/15 text-foreground" : "hover:bg-secondary/60"
                }`}
                onClick={() => setActiveId(c.id)}
              >
                <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-60" />
                <span className="truncate flex-1">{c.title}</span>
                <button
                  onClick={(e) => { e.stopPropagation(); deleteConv(c.id); }}
                  className="opacity-0 group-hover:opacity-100 transition-smooth"
                  aria-label="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                </button>
              </div>
            ))}
          </div>
        </ScrollArea>
      </aside>

      {/* Chat panel */}
      <div className="flex-1 flex flex-col min-w-0">
        <ScrollArea className="flex-1" ref={scrollRef as never}>
          <div className="max-w-3xl mx-auto p-6">
            {messages.length === 0 ? (
              <div className="text-center py-16 animate-fade-in">
                <div className="h-16 w-16 mx-auto rounded-2xl bg-gradient-primary flex items-center justify-center glow mb-4 animate-float">
                  <Sparkles className="h-8 w-8 text-primary-foreground" />
                </div>
                <h2 className="font-display text-3xl font-bold">Your AI co-founder is here.</h2>
                <p className="text-muted-foreground mt-2">Ask for winning products, ad ideas, store advice — anything.</p>
                <div className="grid sm:grid-cols-2 gap-2 mt-8 max-w-xl mx-auto">
                  {SUGGESTIONS.map((s) => (
                    <Card
                      key={s}
                      className="p-4 text-left text-sm bg-gradient-card border-border/60 hover:border-primary/50 cursor-pointer transition-smooth"
                      onClick={() => send(s)}
                    >
                      {s}
                    </Card>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {messages.map((m, i) => (
                  <div key={i} className={`flex gap-3 animate-fade-in ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                    <div className={`h-8 w-8 rounded-lg shrink-0 flex items-center justify-center ${
                      m.role === "user" ? "bg-secondary" : "bg-gradient-primary glow"
                    }`}>
                      {m.role === "user" ? <span className="text-xs font-semibold">You</span> : <Sparkles className="h-4 w-4 text-primary-foreground" />}
                    </div>
                    <Card className={`p-4 max-w-[85%] ${
                      m.role === "user" ? "bg-secondary border-border/40" : "bg-gradient-card border-primary/20"
                    }`}>
                      {m.content ? (
                        <div className="prose prose-sm prose-invert max-w-none prose-p:my-2 prose-headings:text-foreground prose-strong:text-foreground prose-a:text-primary">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                        </div>
                      ) : (
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      )}
                    </Card>
                  </div>
                ))}
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Composer */}
        <div className="border-t border-border/60 p-4 bg-background/80 backdrop-blur">
          <div className="max-w-3xl mx-auto flex gap-2 items-end">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="Ask DROPMASTERY AI anything…"
              rows={1}
              maxLength={4000}
              className="resize-none min-h-[48px] max-h-40 bg-card border-border/60"
            />
            <Button onClick={() => send()} disabled={busy || !input.trim()}
              className="h-12 w-12 p-0 bg-gradient-primary text-primary-foreground glow shrink-0">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground text-center mt-2">DROPMASTERY AI can make mistakes — verify before spending money.</p>
        </div>
      </div>
    </div>
  );
}
