import { ReactNode } from "react";

export const PageHeader = ({
  title, description, icon: Icon, action,
}: {
  title: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
  action?: ReactNode;
}) => (
  <div className="flex items-start justify-between gap-4 mb-8">
    <div className="flex items-start gap-4">
      {Icon && (
        <div className="h-12 w-12 rounded-xl bg-gradient-primary flex items-center justify-center glow shrink-0">
          <Icon className="h-6 w-6 text-primary-foreground" />
        </div>
      )}
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
        {description && <p className="text-muted-foreground mt-1 max-w-2xl">{description}</p>}
      </div>
    </div>
    {action}
  </div>
);
