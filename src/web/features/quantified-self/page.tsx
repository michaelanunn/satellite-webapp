import { useEffect, useState, type FormEvent } from "react";
import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { CalendarBoard } from "@/features/calendar/calendar-board";
import { PageHeader } from "@/components/shared/route-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useRedact } from "@/hooks/use-redact";
import { useToday } from "@/hooks/use-today";
import {
  QUANTIFIED_JOURNAL_MAX,
  QUANTIFIED_LINE_MAX,
  cleanJournal,
  cleanLine,
  emptyDay,
  shiftDay,
  sleepHoursBetween,
  sleepLabel,
  type QuantifiedDay,
} from "@/lib/core/quantified-self";
import { readQuantifiedDay, writeQuantifiedDay } from "@/lib/quantified-self/quantified-self-local";

export function QuantifiedSelfPage() {
  const today = useToday();
  const redact = useRedact();
  const [view, setView] = useState<"week" | "day" | "journal">("week");
  const [date, setDate] = useState(today);
  const [day, setDay] = useState<QuantifiedDay>(() =>
    typeof localStorage === "undefined" ? emptyDay(today) : readQuantifiedDay(today),
  );

  useEffect(() => {
    setDay(readQuantifiedDay(date));
  }, [date]);

  const save = (next: QuantifiedDay) => {
    setDay(next);
    writeQuantifiedDay(next);
  };

  return (
    <>
      <PageHeader title="Quantified Self" lead="" size="sm">
        {view !== "week" && (
          <>
            <div className="flex items-center" role="group" aria-label="Move day">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Previous day"
                onClick={() => setDate((current) => shiftDay(current, -1))}
              >
                <ChevronLeft />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Next day"
                onClick={() => setDate((current) => shiftDay(current, 1))}
              >
                <ChevronRight />
              </Button>
            </div>
            <Input
              type="date"
              aria-label="Day"
              value={date}
              onChange={(event) => setDate(event.target.value || today)}
              className="h-9 w-40"
            />
          </>
        )}
      </PageHeader>

      <Tabs value={view} onValueChange={(next) => setView(next as "week" | "day" | "journal")}>
        <TabsList>
          <TabsTrigger value="week">Week</TabsTrigger>
          <TabsTrigger value="day">Day</TabsTrigger>
          <TabsTrigger value="journal">Journal</TabsTrigger>
        </TabsList>
        <TabsContent value="week" className="mt-4">
          <CalendarBoard initialView="week" />
        </TabsContent>
        <TabsContent value="day" className="mt-4">
          <div className="grid gap-4 md:grid-cols-2">
            <LogList
              title="Food eaten"
              description="What you ate today."
              items={day.food}
              placeholder="Add food"
              masked={redact.on}
              show={redact.text}
              onChange={(food) => save({ ...day, food })}
            />
            <LogList
              title="Significant actions"
              description="The actions that mattered today."
              items={day.actions}
              placeholder="Add an action"
              masked={redact.on}
              show={redact.text}
              onChange={(actions) => save({ ...day, actions })}
            />
            <LogList
              title="Milestones"
              description="Moments worth keeping."
              items={day.milestones}
              placeholder="Add a milestone"
              masked={redact.on}
              show={redact.text}
              onChange={(milestones) => save({ ...day, milestones })}
            />
            <Card>
              <CardHeader>
                <CardTitle>Habits</CardTitle>
                <CardDescription>Sleep, mood, and appearance for this day.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="qs-sleep-bed">Went to bed</Label>
                    <Input
                      id="qs-sleep-bed"
                      type="time"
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
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="qs-sleep-wake">Woke up</Label>
                    <Input
                      id="qs-sleep-wake"
                      type="time"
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
                  </div>
                </div>
                {sleepLabel(day) && (
                  <p className="text-sm text-muted-foreground">
                    {redact.on ? "••" : sleepLabel(day)}
                  </p>
                )}
                <div className="grid gap-2">
                  <Label htmlFor="qs-mood">Mood</Label>
                  <Input
                    id="qs-mood"
                    maxLength={QUANTIFIED_LINE_MAX}
                    value={redact.on ? redact.text(day.mood) : day.mood}
                    disabled={redact.on}
                    onChange={(event) => save({ ...day, mood: event.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="qs-appearance">Appearance</Label>
                  <Input
                    id="qs-appearance"
                    maxLength={QUANTIFIED_LINE_MAX}
                    value={redact.on ? redact.text(day.appearance) : day.appearance}
                    disabled={redact.on}
                    onChange={(event) => save({ ...day, appearance: event.target.value })}
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        <TabsContent value="journal" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Journal</CardTitle>
              <CardDescription>Write as much as you want about the day.</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                aria-label="Journal"
                value={redact.on ? "" : day.journal}
                disabled={redact.on}
                maxLength={QUANTIFIED_JOURNAL_MAX}
                placeholder="Write as much as you want about the day…"
                onChange={(event) => save({ ...day, journal: cleanJournal(event.target.value) })}
                className="min-h-[60vh] resize-y"
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  );
}

function LogList({
  title,
  description,
  items,
  placeholder,
  masked,
  show,
  onChange,
}: {
  title: string;
  description: string;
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
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <ul className="grid gap-2">
          {items.map((item, index) => (
            <li
              key={`${item}-${index}`}
              className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
            >
              <span className="min-w-0 flex-1">{show(item)}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove ${item}`}
                disabled={masked}
                onClick={() => onChange(items.filter((_, i) => i !== index))}
              >
                <X />
              </Button>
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
          <Button type="submit" variant="outline" disabled={masked}>
            <Plus />
            Add
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
