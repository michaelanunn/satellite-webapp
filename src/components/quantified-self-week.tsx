import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getCalendarWeek } from "@/lib/calendar.functions";
import type { CalendarEvent } from "@/lib/calendar";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const HOUR_PX = 48;

export function QuantifiedSelfWeek({
  days,
  today,
  selected,
  show,
  onOpen,
  onShift,
}: {
  days: string[];
  today: string;
  selected: string;
  show: (value: string) => string;
  onOpen: (date: string) => void;
  onShift: (delta: number) => void;
}) {
  const first = days[0] ?? "";
  const last = days[6] ?? "";
  const end = nextDay(last);
  const fetchWeek = useServerFn(getCalendarWeek);
  const calendar = useQuery({
    queryKey: ["calendar-week", first, end],
    queryFn: () => fetchWeek({ data: { start: first, end } }),
    enabled: Boolean(first && end),
  });

  const events = calendar.data?.events ?? [];
  const allDay = events.filter((event) => event.allDay);
  const timed = events.filter((event) => !event.allDay);

  return (
    <section aria-label="Calendar week" className="grid gap-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous week"
          onClick={() => onShift(-1)}
          className="rounded-sm p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
        </button>
        <p className="font-mono text-xs text-muted-foreground">{weekLabel(first, last)}</p>
        <button
          type="button"
          aria-label="Next week"
          onClick={() => onShift(1)}
          className="rounded-sm p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      {calendar.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading Calendar…</p>
      ) : calendar.data && !calendar.data.authorized ? (
        <p className="text-sm text-muted-foreground">
          {calendar.data.message ?? "Allow Calendar access to show this week."}
        </p>
      ) : calendar.isError ? (
        <p className="text-sm text-muted-foreground">Could not load Calendar.</p>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-border">
        <div className="grid grid-cols-[3.5rem_repeat(7,minmax(0,1fr))] border-b border-border">
          <div />
          {days.map((iso, index) => (
            <button
              key={iso}
              type="button"
              onClick={() => onOpen(iso)}
              aria-label={`${WEEKDAYS[index]} ${iso}`}
              className={cn(
                "border-l border-border px-2 py-3 text-left hover:bg-accent/40",
                iso === today && "bg-accent/30",
                iso === selected && "ring-1 ring-inset ring-ring",
              )}
            >
              <p className="text-xs text-muted-foreground">{WEEKDAYS[index]}</p>
              <p className="mt-1 font-display text-2xl tracking-tight">{iso.slice(8)}</p>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-[3.5rem_repeat(7,minmax(0,1fr))] border-b border-border">
          <div className="px-2 py-2 text-xs text-muted-foreground">all-day</div>
          {days.map((iso) => (
            <div key={iso} className="min-h-12 border-l border-border p-1">
              {allDay
                .filter((event) => eventOnDay(event, iso))
                .map((event) => (
                  <EventChip key={event.id} event={event} show={show} />
                ))}
            </div>
          ))}
        </div>

        <div className="max-h-[70vh] overflow-auto">
          <div
            className="relative grid grid-cols-[3.5rem_repeat(7,minmax(0,1fr))]"
            style={{ height: HOURS.length * HOUR_PX }}
          >
            <div>
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  className="border-t border-border/70 px-2 font-mono text-[10px] text-muted-foreground"
                  style={{ height: HOUR_PX }}
                >
                  {hourLabel(hour)}
                </div>
              ))}
            </div>
            {days.map((iso) => (
              <div key={iso} className="relative border-l border-border">
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    className="border-t border-border/70"
                    style={{ height: HOUR_PX }}
                  />
                ))}
                {timed
                  .filter((event) => eventOnDay(event, iso))
                  .map((event) => (
                    <TimedEvent key={`${event.id}-${iso}`} event={event} day={iso} show={show} />
                  ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function EventChip({ event, show }: { event: CalendarEvent; show: (value: string) => string }) {
  return (
    <p
      className="mb-1 truncate rounded-sm px-1.5 py-0.5 text-[11px] text-white"
      style={{ backgroundColor: event.color }}
      title={show(event.title)}
    >
      {show(event.title) || "Untitled"}
    </p>
  );
}

function TimedEvent({
  event,
  day,
  show,
}: {
  event: CalendarEvent;
  day: string;
  show: (value: string) => string;
}) {
  const start = new Date(event.start);
  const end = new Date(event.end);
  const dayStart = new Date(`${day}T00:00:00`);
  const dayEnd = new Date(`${day}T23:59:59`);
  const clippedStart = start < dayStart ? dayStart : start;
  const clippedEnd = end > dayEnd ? dayEnd : end;
  const top = ((clippedStart.getHours() * 60 + clippedStart.getMinutes()) / 60) * HOUR_PX;
  const minutes = Math.max(20, (clippedEnd.getTime() - clippedStart.getTime()) / 60_000);
  const height = (minutes / 60) * HOUR_PX;
  return (
    <div
      className="absolute inset-x-1 overflow-hidden rounded-sm px-1.5 py-0.5 text-[11px] text-white"
      style={{ top, height, backgroundColor: event.color }}
      title={show(event.title)}
    >
      <p className="truncate font-medium">{show(event.title) || "Untitled"}</p>
      {event.location ? <p className="truncate opacity-80">{show(event.location)}</p> : null}
    </div>
  );
}

function eventOnDay(event: CalendarEvent, iso: string): boolean {
  const start = new Date(event.start);
  const end = new Date(event.end);
  const dayStart = new Date(`${iso}T00:00:00`);
  const dayEnd = new Date(`${iso}T23:59:59.999`);
  return start <= dayEnd && end > dayStart;
}

function nextDay(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year ?? 1970, (month ?? 1) - 1, (day ?? 1) + 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function hourLabel(hour: number): string {
  if (hour === 0) return "12 AM";
  if (hour === 12) return "12 PM";
  return hour < 12 ? `${hour} AM` : `${hour - 12} PM`;
}

function weekLabel(first: string, last: string): string {
  const startMonth = monthName(first);
  const endMonth = monthName(last);
  const startDay = Number(first.slice(8));
  const endDay = Number(last.slice(8));
  const startYear = `'${first.slice(2, 4)}`;
  const endYear = `'${last.slice(2, 4)}`;
  if (startMonth === endMonth && startYear === endYear)
    return `${startDay}-${endDay} ${startMonth} ${startYear}`;
  if (startYear === endYear)
    return `${startDay} ${startMonth} - ${endDay} ${endMonth} ${startYear}`;
  return `${startDay} ${startMonth} ${startYear} - ${endDay} ${endMonth} ${endYear}`;
}

function monthName(iso: string): string {
  const month = Number(iso.slice(5, 7));
  return (
    [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ][month - 1] ?? ""
  );
}
