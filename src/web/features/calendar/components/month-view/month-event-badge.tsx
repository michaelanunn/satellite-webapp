import { cva } from "class-variance-authority";
import { endOfDay, format, isSameDay, parseISO, startOfDay } from "date-fns";
import { useCalendar } from "@/features/calendar/contexts/calendar-context";
import { DraggableEvent } from "@/features/calendar/components/dnd/draggable-event";
import { EventDetailsDialog } from "@/features/calendar/components/dialogs/event-details-dialog";
import { cn } from "@/lib/utils";
import type { IEvent } from "@/features/calendar/interfaces";
import type { VariantProps } from "class-variance-authority";

const eventBadgeVariants = cva(
  "mx-1 flex size-auto h-7 select-none items-center justify-between gap-1.5 truncate whitespace-nowrap rounded-md border px-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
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
        "yellow-dot": "bg-card [&_.event-dot]:fill-caution",
        "purple-dot": "bg-card [&_.event-dot]:fill-note-4",
        "orange-dot": "bg-card [&_.event-dot]:fill-note-5",
        "gray-dot": "bg-card [&_.event-dot]:fill-muted-foreground",
      },
      multiDayPosition: {
        first: "relative z-10 mr-0 w-[calc(100%_-_3px)] rounded-r-none border-r-0 [&>span]:mr-2.5",
        middle: "relative z-10 mx-0 w-[calc(100%_+_1px)] rounded-none border-x-0",
        last: "ml-0 rounded-l-none border-l-0",
        none: "",
      },
    },
    defaultVariants: {
      color: "blue-dot",
    },
  },
);

interface IProps extends Omit<
  VariantProps<typeof eventBadgeVariants>,
  "color" | "multiDayPosition"
> {
  event: IEvent;
  cellDate: Date;
  eventCurrentDay?: number;
  eventTotalDays?: number;
  className?: string;
  position?: "first" | "middle" | "last" | "none";
}

export function MonthEventBadge({
  event,
  cellDate,
  eventCurrentDay,
  eventTotalDays,
  className,
  position: propPosition,
}: IProps) {
  const { badgeVariant } = useCalendar();

  const itemStart = startOfDay(parseISO(event.startDate));
  const itemEnd = endOfDay(parseISO(event.endDate));

  if (cellDate < itemStart || cellDate > itemEnd) return null;

  let position: "first" | "middle" | "last" | "none" | undefined;

  if (propPosition) {
    position = propPosition;
  } else if (eventCurrentDay && eventTotalDays) {
    position = "none";
  } else if (isSameDay(itemStart, itemEnd)) {
    position = "none";
  } else if (isSameDay(cellDate, itemStart)) {
    position = "first";
  } else if (isSameDay(cellDate, itemEnd)) {
    position = "last";
  } else {
    position = "middle";
  }

  const renderBadgeText = ["first", "none"].includes(position);

  const color = (badgeVariant === "dot" ? `${event.color}-dot` : event.color) as VariantProps<
    typeof eventBadgeVariants
  >["color"];

  const eventBadgeClasses = cn(
    eventBadgeVariants({ color, multiDayPosition: position, className }),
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
        <div role="button" tabIndex={0} className={eventBadgeClasses} onKeyDown={handleKeyDown}>
          <div className="flex items-center gap-1.5 truncate">
            {!["middle", "last"].includes(position) && ["mixed", "dot"].includes(badgeVariant) && (
              <svg width="8" height="8" viewBox="0 0 8 8" className="event-dot shrink-0">
                <circle cx="4" cy="4" r="4" />
              </svg>
            )}

            {renderBadgeText && (
              <p className="flex-1 truncate font-semibold">
                {eventCurrentDay && (
                  <span className="text-xs">
                    Day {eventCurrentDay} of {eventTotalDays} •{" "}
                  </span>
                )}
                {event.title}
              </p>
            )}
          </div>

          {renderBadgeText && <span>{format(new Date(event.startDate), "h:mm a")}</span>}
        </div>
      </EventDetailsDialog>
    </DraggableEvent>
  );
}
