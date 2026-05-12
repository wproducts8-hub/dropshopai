import { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

export const ToolShell = ({
  title, description, icon, children, badge = "BETA",
}: {
  title: string; description: string; icon: React.ComponentType<{ className?: string }>;
  children: ReactNode; badge?: string;
}) => (
  <div className="container max-w-5xl mx-auto p-6 md:p-10 animate-fade-in">
    <PageHeader
      icon={icon}
      title={title}
      description={description}
      action={<Badge variant="outline" className="border-primary/40 text-primary">{badge}</Badge>}
    />
    {children}
  </div>
);

export const PreviewPanel = ({ children }: { children: ReactNode }) => (
  <Card className="p-6 bg-gradient-card border-border/60 mt-6 min-h-[200px]">{children}</Card>
);

export const EmptyState = ({ text = "Output will appear here." }: { text?: string }) => (
  <div className="flex flex-col items-center justify-center py-12 text-center">
    <div className="h-12 w-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mb-3">
      <Sparkles className="h-5 w-5 text-primary" />
    </div>
    <p className="text-sm text-muted-foreground">{text}</p>
  </div>
);
