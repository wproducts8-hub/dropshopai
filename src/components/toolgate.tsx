import { ReactNode } from "react";
import { useToolGate } from "@/hooks/useToolGate";
import { Card } from "@/components/ui/card";
import { Loader2, Ban, PauseCircle } from "lucide-react";

export function ToolGate({ toolKey, children }: { toolKey: string; children: ReactNode }) {
  const gate = useToolGate(toolKey);

  if (gate.status === "loading") {
    return <div className="min-h-[40vh] flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }
  if (gate.status === "banned") {
    return (
      <div className="container max-w-2xl mx-auto p-6 md:p-10">
        <Card className="p-8 bg-gradient-card border-destructive/40 text-center">
          <Ban className="h-10 w-10 mx-auto text-destructive mb-3" />
          <h2 className="font-display text-xl font-bold">Account suspended</h2>
          <p className="text-sm text-muted-foreground mt-2">Your account has been banned by an admin. Contact support to appeal.</p>
        </Card>
      </div>
    );
  }
  if (gate.status === "paused") {
    return (
      <div className="container max-w-2xl mx-auto p-6 md:p-10">
        <Card className="p-8 bg-gradient-card border-primary/30 text-center">
          <PauseCircle className="h-10 w-10 mx-auto text-primary mb-3" />
          <h2 className="font-display text-xl font-bold">Tool temporarily paused</h2>
          <p className="text-sm text-muted-foreground mt-2">{gate.message || "An admin has paused this tool. Please check back soon."}</p>
        </Card>
      </div>
    );
  }
  return <>{children}</>;
}
