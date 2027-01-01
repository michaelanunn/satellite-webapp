import { format, parseISO } from "date-fns";
import { cva } from "class-variance-authority";
import { Clock, Text, User } from "lucide-react";
import { useCalendar } from "@/features/calendar/contexts/calendar-context";
import { EventDetailsDialog } from "@/features/calendar/components/dialogs/event-details-dialog";
import type { IEvent } from "@/features/calendar/interfaces";
import type { VariantProps } from "class-variance-authority";

const agendaEventCardVariants = cva(
  "flex select-none items-center justify-between gap-3 rounded-md border p-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
  {
    variants: {
      color: {
        // Colored variants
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

interface IProps {
  event: IEvent;
  eventCurrentDay?: number;
  eventTotalDays?: number;
}

export function AgendaEventCard({ event, eventCurrentDay, eventTotalDays }: IProps) {
  const { badgeVariant } = useCalendar();

  const startDate = parseISO(event.startDate);
  const endDate = parseISO(event.endDate);

  const color = (badgeVariant === "dot" ? `${event.color}-dot` : event.color) as VariantProps<
    typeof agendaEventCardVariants
  >["color"];

  const agendaEventCardClasses = agendaEventCardVariants({ color });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (e.currentTarget instanceof HTMLElement) e.currentTarget.click();
    }
  };

  return (
    <EventDetailsDialog event={event}>
      <div role="button" tabIndex={0} className={agendaEventCardClasses} onKeyDown={handleKeyDown}>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1.5">
            {["mixed", "dot"].includes(badgeVariant) && (
              <svg width="8" height="8" viewBox="0 0 8 8" className="event-dot shrink-0">
                <circle cx="4" cy="4" r="4" />
              </svg>
            )}

            <p className="font-medium">
              {eventCurrentDay && eventTotalDays && (
                <span className="mr-1 text-xs">
                  Day {eventCurrentDay} of {eventTotalDays} •{" "}
                </span>
              )}
              {event.title}
            </p>
          </div>

          <div className="mt-1 flex items-center gap-1">
            <User className="size-3 shrink-0" />
            <p className="text-xs text-foreground">{event.user.name}</p>
          </div>

          <div className="flex items-center gap-1">
            <Clock className="size-3 shrink-0" />
            <p className="text-xs text-foreground">
              {format(startDate, "h:mm a")} - {format(endDate, "h:mm a")}
            </p>
          </div>

          <div className="flex items-center gap-1">
            <Text className="size-3 shrink-0" />
            <p className="text-xs text-foreground">{event.description}</p>
          </div>
        </div>
      </div>
    </EventDetailsDialog>
  );
}
