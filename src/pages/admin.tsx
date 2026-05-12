import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/PageHeader";
import { Shield, Trash2, Ban, CheckCircle, Search, PauseCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type ProfileRow = { id: string; email: string | null; display_name: string | null; banned: boolean; created_at: string };
type LogRow = { id: string; user_id: string | null; action: string; metadata: unknown; created_at: string };
type ToolRow = { tool_key: string; paused: boolean; message: string | null };

export default function Admin() {
  const [users, setUsers] = useState<ProfileRow[]>([]);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [tools, setTools] = useState<ToolRow[]>([]);
  const [q, setQ] = useState("");

  const load = async () => {
    const [u, l, t] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("tool_states").select("tool_key,paused,message").order("tool_key"),
    ]);
    setUsers(u.data ?? []);
    setLogs(l.data ?? []);
    setTools(t.data ?? []);
  };
  useEffect(() => { load(); }, []);

  const togglePause = async (t: ToolRow) => {
    const { error } = await supabase.from("tool_states").update({ paused: !t.paused, updated_at: new Date().toISOString() }).eq("tool_key", t.tool_key);
    if (error) toast.error(error.message); else { toast.success(`${t.tool_key} ${t.paused ? "resumed" : "paused"}`); load(); }
  };

  const toggleBan = async (u: ProfileRow) => {
    const { error } = await supabase.from("profiles").update({ banned: !u.banned }).eq("id", u.id);
    if (error) toast.error(error.message); else { toast.success(u.banned ? "Unbanned" : "Banned"); load(); }
  };
  const remove = async (u: ProfileRow) => {
    if (!confirm(`Delete ${u.email}? Their data will be removed.`)) return;
    const { error } = await supabase.from("profiles").delete().eq("id", u.id);
    if (error) toast.error(error.message); else { toast.success("Removed"); load(); }
  };

  const filtered = users.filter((u) => !q || (u.email ?? "").toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="container max-w-7xl mx-auto p-6 md:p-10 animate-fade-in">
      <PageHeader icon={Shield} title="Admin Panel" description="Manage users, monitor activity, control DROPMASTERY AI."
        action={<Badge className="bg-primary/15 text-primary border-primary/30">{users.length} users</Badge>} />

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-6">
          <Card className="p-6 bg-gradient-card border-border/60">
            <div className="flex items-center gap-2 mb-4">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by email…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm bg-card border-border/60" />
            </div>
            <div className="rounded-lg border border-border/60 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-mono text-xs">{u.email}</TableCell>
                      <TableCell>{u.display_name ?? "—"}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        {u.banned
                          ? <Badge className="bg-destructive/20 text-destructive border-destructive/40">Banned</Badge>
                          : <Badge className="bg-success/20 text-success border-success/40">Active</Badge>}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => toggleBan(u)} className="gap-1">
                            {u.banned ? <><CheckCircle className="h-3 w-3" /> Unban</> : <><Ban className="h-3 w-3" /> Ban</>}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => remove(u)} className="text-destructive">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filtered.length === 0 && (
                    <TableRow><TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">No users found.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="activity" className="mt-6">
          <Card className="p-6 bg-gradient-card border-border/60">
            <div className="space-y-2">
              {logs.length === 0 && <p className="text-sm text-muted-foreground">No activity yet.</p>}
              {logs.map((l) => (
                <div key={l.id} className="flex items-center justify-between rounded-md border border-border/60 px-4 py-2 text-sm">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="border-primary/30 text-primary text-[10px]">{l.action}</Badge>
                    <span className="font-mono text-xs text-muted-foreground">{l.user_id?.slice(0, 8)}…</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{new Date(l.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="mt-6">
          <Card className="p-6 bg-gradient-card border-border/60">
            <div className="flex items-center gap-2 mb-4">
              <PauseCircle className="h-4 w-4 text-primary" />
              <h3 className="font-display text-lg font-semibold">Tool controls</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-4">Pause any tool globally. Banned and non-admin users will see a friendly block screen.</p>
            <div className="space-y-2">
              {tools.map((t) => (
                <div key={t.tool_key} className="flex items-center justify-between rounded-md border border-border/60 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium capitalize">{t.tool_key.replace("-", " ")}</p>
                    <p className="text-xs text-muted-foreground">{t.paused ? "Paused" : "Active"}</p>
                  </div>
                  <Switch checked={t.paused} onCheckedChange={() => togglePause(t)} />
                </div>
              ))}
              {tools.length === 0 && <p className="text-sm text-muted-foreground">No tools configured.</p>}
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
