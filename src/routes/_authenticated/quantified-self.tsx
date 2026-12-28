import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useRedact } from "@/hooks/use-redact";
import { useToday } from "@/hooks/use-today";
import { cn } from "@/lib/utils";
import {
  QUANTIFIED_JOURNAL_MAX,
  QUANTIFIED_LINE_MAX,
  cleanJournal,
  cleanLine,
  emptyDay,
  shiftDay,
  shiftWeek,
  sleepHoursBetween,
  sleepLabel,
  weekDates,
  type QuantifiedDay,
} from "@/lib/core/quantified-self";
import {
  readQuantifiedDay,
  readQuantifiedDays,
  writeQuantifiedDay,
} from "@/lib/quantified-self-local";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const Route = createFileRoute("/_authenticated/quantified-self")({
  head: () => ({
    meta: [
      { title: "Quantified Self — Satellite" },
      {
        name: "description",
        content: "Food, actions, milestones, daily habits, and a journal.",
      },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: QuantifiedSelfPage,
});

function QuantifiedSelfPage() {
  const today = useToday();
  const redact = useRedact();
  const [view, setView] = useState<"week" | "day" | "journal">("day");
  const [date, setDate] = useState(today);
  const [day, setDay] = useState<QuantifiedDay>(() =>
    typeof localStorage === "undefined" ? emptyDay(today) : readQuantifiedDay(today),
  );
  const days = weekDates(date);
  const week = typeof localStorage === "undefined" ? days.map(emptyDay) : readQuantifiedDays(days);

  useEffect(() => {
    setDay(readQuantifiedDay(date));
  }, [date]);

  const save = (next: QuantifiedDay) => {
    setDay(next);
    writeQuantifiedDay(next);
  };

  const openDay = (next: string) => {
    setDate(next);
    setView("day");
  };

  return (
    <>
      <PageHeader title="Quantified Self" lead="" size="sm">
        <div className="flex rounded-md border border-border p-0.5" role="group" aria-label="View">
          <button
            type="button"
            aria-pressed={view === "week"}
            onClick={() => setView("week")}
            className={cn(
              "rounded-sm px-3 py-1 text-sm",
              view === "week" ? "bg-accent font-medium" : "text-muted-foreground",
            )}
          >
            Week
          </button>
          <button
            type="button"
            aria-pressed={view === "day"}
            onClick={() => setView("day")}
            className={cn(
              "rounded-sm px-3 py-1 text-sm",
              view === "day" ? "bg-accent font-medium" : "text-muted-foreground",
            )}
          >
            Day
          </button>
          <button
            type="button"
            aria-pressed={view === "journal"}
            onClick={() => setView("journal")}
            className={cn(
              "rounded-sm px-3 py-1 text-sm",
              view === "journal" ? "bg-accent font-medium" : "text-muted-foreground",
            )}
          >
            Journal
          </button>
        </div>
        <div className="flex items-center" role="group" aria-label="Move day">
          <button
            type="button"
            aria-label="Previous day"
            onClick={() => setDate((current) => shiftDay(current, -1))}
            className="rounded-sm p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Next day"
            onClick={() => setDate((current) => shiftDay(current, 1))}
            className="rounded-sm p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        {(view === "day" || view === "journal") && (
          <Input
            type="date"
            aria-label="Day"
            value={date}
            onChange={(event) => setDate(event.target.value || today)}
            className="h-9 w-40"
          />
        )}
      </PageHeader>

      {view === "week" ? (
        <WeekGlance
          days={days}
          week={week}
          today={today}
          selected={date}
          show={redact.text}
          onOpen={openDay}
          onShift={(delta) => setDate((current) => shiftWeek(current, delta))}
        />
      ) : view === "journal" ? (
        <section aria-label="Journal" className="grid gap-3">
          <h2 className="font-display text-2xl tracking-tight">Journal</h2>
          <Textarea
            aria-label="Journal"
            value={redact.on ? "" : day.journal}
            disabled={redact.on}
            maxLength={QUANTIFIED_JOURNAL_MAX}
            placeholder="Write as much as you want about the day…"
            onChange={(event) => save({ ...day, journal: cleanJournal(event.target.value) })}
            className="min-h-[60vh] resize-y text-base leading-7"
          />
        </section>
      ) : (
        <div className="grid gap-8 lg:grid-cols-2">
          <LogList
            title="Food eaten"
            items={day.food}
            placeholder="Add food"
            masked={redact.on}
            show={redact.text}
            onChange={(food) => save({ ...day, food })}
          />
          <LogList
            title="Significant actions"
            items={day.actions}
            placeholder="Add an action"
            masked={redact.on}
            show={redact.text}
            onChange={(actions) => save({ ...day, actions })}
          />
          <LogList
            title="Milestones"
            items={day.milestones}
            placeholder="Add a milestone"
            masked={redact.on}
            show={redact.text}
            onChange={(milestones) => save({ ...day, milestones })}
          />
          <section aria-label="Habits" className="grid gap-3">
            <h2 className="font-display text-2xl tracking-tight">Habits</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                Went to bed
                <Input
                  type="time"
                  aria-label="Went to bed"
                  value={redact.on ? "" : day.sleepBed}
                  disabled={redact.on}
                  onChange={(event) => {
                    const sleepBed = event.target.value;
                    save({
                      ...day,
                      sleepBed,
                      sleepHours: sleepHoursBetween(sleepBed, day.sleepWake),
                    });
                  }}
                />
              </label>
              <label className="grid gap-1 text-sm">
                Woke up
                <Input
                  type="time"
                  aria-label="Woke up"
                  value={redact.on ? "" : day.sleepWake}
                  disabled={redact.on}
                  onChange={(event) => {
                    const sleepWake = event.target.value;
                    save({
                      ...day,
                      sleepWake,
                      sleepHours: sleepHoursBetween(day.sleepBed, sleepWake),
                    });
                  }}
                />
              </label>
            </div>
            {sleepLabel(day) && (
              <p className="font-mono text-xs text-muted-foreground">
                {redact.on ? "••" : sleepLabel(day)}
              </p>
            )}
            <label className="grid gap-1 text-sm">
              Mood
              <Input
                aria-label="Mood"
                maxLength={QUANTIFIED_LINE_MAX}
                value={redact.on ? redact.text(day.mood) : day.mood}
                disabled={redact.on}
                onChange={(event) => save({ ...day, mood: event.target.value })}
              />
            </label>
            <label className="grid gap-1 text-sm">
              Appearance
              <Input
                aria-label="Appearance"
                maxLength={QUANTIFIED_LINE_MAX}
                value={redact.on ? redact.text(day.appearance) : day.appearance}
                disabled={redact.on}
                onChange={(event) => save({ ...day, appearance: event.target.value })}
              />
            </label>
          </section>
        </div>
      )}
    </>
  );
}

function WeekGlance({
  days,
  week,
  today,
  selected,
  show,
  onOpen,
  onShift,
}: {
  days: string[];
  week: QuantifiedDay[];
  today: string;
  selected: string;
  show: (value: string) => string;
  onOpen: (date: string) => void;
  onShift: (delta: number) => void;
}) {
  const first = days[0] ?? "";
  const last = days[6] ?? "";
  return (
    <section aria-label="Week at a glance" className="grid gap-3">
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
      <div className="grid gap-2 md:grid-cols-7 md:gap-0 md:overflow-hidden md:rounded-xl md:border md:border-border">
        {week.map((entry, index) => {
          const iso = days[index] ?? entry.date;
          const lines = [...entry.food, ...entry.actions, ...entry.milestones].slice(0, 4);
          const quiet = lines.length === 0 && !sleepLabel(entry) && !entry.mood;
          return (
            <button
              key={iso}
              type="button"
              onClick={() => onOpen(iso)}
              aria-label={`${WEEKDAYS[index]} ${iso}`}
              className={cn(
                "flex min-h-28 flex-col gap-3 rounded-xl border border-border px-3 py-4 text-left hover:bg-accent/40 md:min-h-64 md:rounded-none md:border-0 md:border-l md:first:border-l-0",
                iso === today && "bg-accent/30",
                iso === selected && "ring-1 ring-inset ring-ring",
              )}
            >
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                  {WEEKDAYS[index]}
                </p>
                <p className="mt-1 font-display text-2xl tracking-tight">{iso.slice(8)}</p>
              </div>
              {sleepLabel(entry) && (
                <p className="font-mono text-[11px] text-muted-foreground">{sleepLabel(entry)}</p>
              )}
              {entry.mood && <p className="truncate text-sm text-foreground">{show(entry.mood)}</p>}
              <ul className="grid gap-1">
                {lines.map((line) => (
                  <li key={line} className="truncate text-xs text-muted-foreground">
                    {show(line)}
                  </li>
                ))}
              </ul>
              {quiet && <p className="text-xs text-muted-foreground/70">—</p>}
            </button>
          );
        })}
      </div>
    </section>
  );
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

function LogList({
  title,
  items,
  placeholder,
  masked,
  show,
  onChange,
}: {
  title: string;
  items: string[];
  placeholder: string;
  masked: boolean;
  show: (value: string) => string;
  onChange: (items: string[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const add = (event: FormEvent) => {
    event.preventDefault();
    const next = cleanLine(draft);
    if (!next) return;
    onChange([...items, next]);
    setDraft("");
  };
  return (
    <section aria-label={title} className="grid gap-3">
      <h2 className="font-display text-2xl tracking-tight">{title}</h2>
      <ul className="grid gap-1">
        {items.map((item, index) => (
          <li key={`${item}-${index}`} className="flex items-center gap-2 text-sm">
            <span className="min-w-0 flex-1">{show(item)}</span>
            <button
              type="button"
              aria-label={`Remove ${item}`}
              disabled={masked}
              onClick={() => onChange(items.filter((_, i) => i !== index))}
              className="rounded-sm p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </li>
        ))}
        {items.length === 0 && (
          <li className="text-sm text-muted-foreground">Nothing logged yet.</li>
        )}
      </ul>
      <form onSubmit={add} className="flex gap-2">
        <Input
          value={draft}
          maxLength={QUANTIFIED_LINE_MAX}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          disabled={masked}
        />
        <Button type="submit" variant="ghost" disabled={masked}>
          <Plus />
          Add
        </Button>
      </form>
    </section>
  );
}
