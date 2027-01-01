import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function SettingsHeading({ title, lead }: { title: string; lead: string }) {
  return (
    <div>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="text-sm text-muted-foreground">{lead}</p>
    </div>
  );
}

export function SettingsField({
  label,
  description,
  htmlFor,
  children,
  className,
}: {
  label: string;
  description?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 @md/settings-panel:flex-row @md/settings-panel:items-center @md/settings-panel:justify-between",
        className,
      )}
    >
      <div className="min-w-0 flex-1 leading-snug">
        <Label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
        </Label>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      <div className="w-full shrink-0 @md/settings-panel:w-64">{children}</div>
    </div>
  );
}

export function SettingsStack({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

export function StatusBadge({
  children,
  tone = "positive",
}: {
  children: ReactNode;
  tone?: "positive" | "caution" | "danger";
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-sm px-2 py-0.5 text-xs font-medium",
        tone === "positive" && "bg-positive-soft text-positive",
        tone === "caution" && "bg-caution-soft text-caution",
        tone === "danger" && "bg-destructive/10 text-destructive",
      )}
    >
      {children}
    </span>
  );
}
