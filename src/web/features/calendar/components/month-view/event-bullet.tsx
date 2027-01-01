import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";
import type { TEventColor } from "@/features/calendar/types";

const eventBulletVariants = cva("size-2 rounded-full", {
  variants: {
    color: {
      blue: "bg-primary",
      green: "bg-positive",
      red: "bg-danger",
      yellow: "bg-caution",
      purple: "bg-note-4",
      gray: "bg-muted-foreground",
      orange: "bg-note-5",
    },
  },
  defaultVariants: {
    color: "blue",
  },
});

export function EventBullet({ color, className }: { color: TEventColor; className: string }) {
  return <div className={cn(eventBulletVariants({ color, className }))} />;
}
