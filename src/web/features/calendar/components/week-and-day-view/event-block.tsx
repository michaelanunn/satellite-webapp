import { cva } from "class-variance-authority";
import { format, differenceInMinutes, parseISO } from "date-fns";
import { useCalendar } from "@/features/calendar/contexts/calendar-context";
import { DraggableEvent } from "@/features/calendar/components/dnd/draggable-event";
import { EventDetailsDialog } from "@/features/calendar/components/dialogs/event-details-dialog";
import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";
import type { IEvent } from "@/features/calendar/interfaces";
import type { VariantProps } from "class-variance-authority";

const calendarWeekEventCardVariants = cva(
  "flex select-none flex-col gap-0.5 truncate whitespace-nowrap rounded-md border px-2 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
  {
    variants: {
      color: {
        // Colored and mixed variants
        blue: "border-primary/40 bg-primary/15 text-primary [&_.event-dot]:fill-primary",
        green: "border-positive/40 bg-positive-soft text-positive [&_.event-dot]:fill-positive",
        red: "border-danger/40 bg-danger-soft text-danger [&_.event-dot]:fill-danger",
        yellow: "border-caution/40 bg-caution-soft text-caution [&_.event-dot]:fill-caution",
        purple: "border-note-4/50 bg-note-4/40 text-foreground [&_.event-dot]:fill-note-4",
        orange: "border-note-5/50 bg-note-5/40 text-foreground [&_.event-dot]:fill-note-5",
        gray: "border-border bg-muted text-foreground [&_.event-dot]:fill-muted-foreground",

        // Dot variants
        "blue-dot": "bg-card [&_.event-dot]:fill-primary",
        "green-dot": "bg-card [&_.event-dot]:fill-positive",
        "red-dot": "bg-card [&_.event-dot]:fill-danger",
        "orange-dot": "bg-card [&_.event-dot]:fill-note-5",
        "purple-dot": "bg-card [&_.event-dot]:fill-note-4",
        "yellow-dot": "bg-card [&_.event-dot]:fill-caution",
        "gray-dot": "bg-card [&_.event-dot]:fill-muted-foreground",
      },
    },
    defaultVariants: {
      color: "blue-dot",
    },
  },
);

interface IProps
  extends
    HTMLAttributes<HTMLDivElement>,
    Omit<VariantProps<typeof calendarWeekEventCardVariants>, "color"> {
  event: IEvent;
}

export function EventBlock({ event, className }: IProps) {
  const { badgeVariant } = useCalendar();

  const start = parseISO(event.startDate);
  const end = parseISO(event.endDate);
  const durationInMinutes = differenceInMinutes(end, start);
  const heightInPixels = (durationInMinutes / 60) * 96 - 8;

  const color = (badgeVariant === "dot" ? `${event.color}-dot` : event.color) as VariantProps<
    typeof calendarWeekEventCardVariants
  >["color"];

  const calendarWeekEventCardClasses = cn(
    calendarWeekEventCardVariants({ color, className }),
    durationInMinutes < 35 && "py-0 justify-center",
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (e.currentTarget instanceof HTMLElement) e.currentTarget.click();
    }
  };

  return (
    <DraggableEvent event={event}>
      <EventDetailsDialog event={event}>
        <div
          role="button"
          tabIndex={0}
          className={calendarWeekEventCardClasses}
          style={{ height: `${heightInPixels}px` }}
          onKeyDown={handleKeyDown}
        >
          <div className="flex items-center gap-1.5 truncate">
            {["mixed", "dot"].includes(badgeVariant) && (
              <svg width="8" height="8" viewBox="0 0 8 8" className="event-dot shrink-0">
                <circle cx="4" cy="4" r="4" />
              </svg>
            )}

            <p className="truncate font-semibold">{event.title}</p>
          </div>

          {durationInMinutes > 25 && (
            <p>
              {format(start, "h:mm a")} - {format(end, "h:mm a")}
            </p>
          )}
        </div>
      </EventDetailsDialog>
    </DraggableEvent>
  );
}
