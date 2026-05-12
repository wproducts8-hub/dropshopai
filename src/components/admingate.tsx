import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader2, Shield, KeyRound } from "lucide-react";
import { callFunction } from "@/lib/edge";
import { toast } from "sonner";

const STORAGE_KEY = "dropmastery_admin_unlocked";

export default function AdminGate({ children }: { children: React.ReactNode }) {
  const { role, loading } = useAuth();
  const [unlocked, setUnlocked] = useState<boolean>(() => sessionStorage.getItem(STORAGE_KEY) === "1");
  const [needsSetup, setNeedsSetup] = useState(false);
  const [passkey, setPasskey] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (loading || role !== "admin" || unlocked) { setChecking(false); return; }
    (async () => {
      const r = await callFunction("admin-passkey", { action: "status" });
      const d = await r.json().catch(() => ({}));
      setNeedsSetup(!d.configured);
      setChecking(false);
    })();
  }, [role, loading, unlocked]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const action = needsSetup ? "set" : "verify";
      const r = await callFunction("admin-passkey", { action, passkey });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Failed");
      if (needsSetup) {
        toast.success("Admin passkey set");
        sessionStorage.setItem(STORAGE_KEY, "1"); setUnlocked(true);
      } else if (d.ok) {
        sessionStorage.setItem(STORAGE_KEY, "1"); setUnlocked(true);
      } else {
        toast.error("Wrong passkey");
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
    finally { setBusy(false); }
  };

  if (loading || checking) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }
  if (unlocked) return <>{children}</>;

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Card className="w-full max-w-md p-8 bg-gradient-card border-primary/40 elegant">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-lg bg-gradient-primary flex items-center justify-center glow"><Shield className="h-5 w-5 text-primary-foreground" /></div>
          <div>
            <h1 className="font-display text-xl font-bold">Admin verification</h1>
            <p className="text-xs text-muted-foreground">{needsSetup ? "Set your admin passkey (first time only)" : "Enter your admin passkey to continue"}</p>
          </div>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <Label htmlFor="pk" className="flex items-center gap-2"><KeyRound className="h-3.5 w-3.5" /> Passkey</Label>
          <Input id="pk" type="password" value={passkey} onChange={(e) => setPasskey(e.target.value)} minLength={6} maxLength={128} required autoFocus className="bg-card border-border/60" />
          <Button type="submit" disabled={busy || passkey.length < 6} className="w-full bg-gradient-primary text-primary-foreground glow">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : needsSetup ? "Save passkey" : "Unlock"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
