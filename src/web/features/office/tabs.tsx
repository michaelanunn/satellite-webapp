import { X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Portrait } from "@/features/office/portrait";
import { Status } from "@/features/office/status";
import {
  DESKS,
  ROLES,
  WORKER_NAMES,
  WORKER_TEXT_MAX,
  addTask,
  dropTask,
  freeDesk,
  teammates,
  type Worker,
} from "@/lib/core/office";
import { cn } from "@/lib/utils";

interface TabProps {
  workers: readonly Worker[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  show: (text: string) => string;
  locked: boolean;
}

const FOCUS =
  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden hover:bg-accent";

export function EmployeesTab({ workers, selectedId, onSelect, show }: TabProps) {
  if (workers.length === 0)
    return <p className="text-sm text-muted-foreground">Nobody works here yet.</p>;
  return (
    <ul className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,19rem),1fr))]">
      {workers.map((worker) => {
        const selected = worker.id === selectedId;
        return (
          <li key={worker.id}>
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(selected ? null : worker.id)}
              className={cn(
                "flex size-full gap-3 rounded-xl border bg-card p-4 text-left",
                FOCUS,
                selected && "border-primary",
              )}
            >
              <Portrait look={worker.look} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold">{worker.name}</span>
                  <Status status={worker.status} className="shrink-0" />
                </span>
                <span className="block truncate text-sm text-muted-foreground">
                  {worker.role} on {show(worker.project)}
                </span>
                <span className="mt-2 block truncate text-sm">{show(worker.task)}</span>
                <span className="mt-2 block h-1 overflow-hidden rounded-full bg-muted">
                  <span
                    className="block h-full bg-primary"
                    style={{ width: `${worker.progress}%` }}
                  />
                </span>
                <span className="mt-2 block text-xs text-muted-foreground">
                  {worker.done?.length ?? 0} done, {worker.queue?.length ?? 0} up next
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function TasksTab({
  workers,
  onSelect,
  show,
  locked,
  onChange,
}: TabProps & { onChange: (id: string, next: (worker: Worker) => Worker) => void }) {
  const [task, setTask] = useState("");
  const [chosen, setChosen] = useState("");
  const assignee = workers.find((worker) => worker.id === chosen) ?? workers[0];

  const add = (event: FormEvent) => {
    event.preventDefault();
    if (!task.trim() || !assignee) return;
    onChange(assignee.id, (worker) => addTask(worker, task.trim()));
    setTask("");
  };

  const card = (worker: Worker, title: string, key: string, extra?: ReactNode) => (
    <li key={key} className="relative">
      <button
        type="button"
        onClick={() => onSelect(worker.id)}
        className={cn("w-full rounded-lg border bg-card p-3 text-left", FOCUS)}
      >
        <span className={cn("block text-sm font-medium break-words", extra && "pr-7")}>
          {show(title)}
        </span>
        <span className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
          <Portrait look={worker.look} className="size-7" />
          <span className="truncate">
            {worker.name}, {show(worker.project)}
          </span>
        </span>
      </button>
      {extra}
    </li>
  );
  const current = (waiting: boolean) =>
    workers
      .filter((worker) => (worker.status === "review") === waiting)
      .map((worker) => card(worker, worker.task, worker.id));

  const columns = [
    {
      name: "To do",
      dot: "bg-muted-foreground",
      cards: workers.flatMap((worker) =>
        (worker.queue ?? []).map((title, index) =>
          card(
            worker,
            title,
            `${worker.id}-${index}`,
            <Button
              size="icon"
              variant="ghost"
              className="absolute top-1.5 right-1.5 size-7"
              aria-label={`Remove ${show(title)}`}
              onClick={() => onChange(worker.id, (now) => dropTask(now, index))}
            >
              <X />
            </Button>,
          ),
        ),
      ),
    },
    { name: "Doing", dot: "bg-primary", cards: current(false) },
    { name: "Needs you", dot: "bg-caution", cards: current(true) },
    {
      name: "Done",
      dot: "bg-positive",
      cards: workers.flatMap((worker) =>
        (worker.done ?? []).map((title, index) => card(worker, title, `${worker.id}-${index}`)),
      ),
    },
  ];

  return (
    <div className="grid gap-4">
      {!locked && assignee && (
        <form onSubmit={add} className="flex flex-wrap gap-2">
          <Input
            aria-label="New task"
            value={task}
            maxLength={WORKER_TEXT_MAX}
            autoComplete="off"
            className="min-w-48 flex-1"
            onChange={(event) => setTask(event.target.value)}
          />
          <Select value={assignee.id} onValueChange={setChosen}>
            <SelectTrigger aria-label="Who does it" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {workers.map((worker) => (
                <SelectItem key={worker.id} value={worker.id}>
                  {worker.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="submit" disabled={!task.trim()}>
            Add task
          </Button>
        </form>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {columns.map(({ name, dot, cards }) => (
          <section key={name} aria-label={name} className="min-h-40 rounded-xl bg-muted/50 p-3">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <span className={cn("size-2 rounded-full", dot)} />
              {name}
              <span className="font-normal text-muted-foreground">{cards.length}</span>
            </h2>
            <ul className="grid gap-2">{cards}</ul>
          </section>
        ))}
      </div>
    </div>
  );
}

export function HiringTab({
  workers,
  onPick,
}: {
  workers: readonly Worker[];
  onPick: (candidate: number) => void;
}) {
  const full = freeDesk(workers) === null;
  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">
        {full
          ? "Every desk is taken. Let someone go to make room."
          : `${DESKS.length - workers.length} of ${DESKS.length} desks free.`}
      </p>
      <ul className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,17rem),1fr))]">
        {ROLES.map((role, index) => {
          const name = WORKER_NAMES[index]!;
          const here = workers.some((worker) => worker.name === name);
          return (
            <li key={role.name} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
              <div className="flex items-center gap-3">
                <Portrait look={index} />
                <div className="min-w-0">
                  <h2 className="truncate font-semibold">{name}</h2>
                  <p className="text-sm text-muted-foreground">{role.name}</p>
                  {here && <p className="text-xs text-positive">On the team</p>}
                </div>
              </div>
              <p className="flex-1 text-sm">{role.about}</p>
              <Button
                variant={here ? "outline" : "default"}
                disabled={full}
                aria-label={here ? `Hire another ${role.name}` : `Hire ${name}`}
                onClick={() => onPick(index)}
              >
                {here ? "Hire another" : "Hire"}
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function TalkTab({ workers, selectedId, onSelect, show }: TabProps) {
  const places = new Map(
    workers.map((worker, index) => {
      const angle = (index / workers.length) * Math.PI * 2 - Math.PI / 2;
      return [worker.id, { x: 50 + Math.cos(angle) * 36, y: 48 + Math.sin(angle) * 36 }];
    }),
  );
  const pairs = teammates(workers);
  return (
    <div className="relative h-full min-h-[26rem] overflow-hidden rounded-xl border bg-muted/30">
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full"
      >
        {workers.map((worker) => {
          const at = places.get(worker.id)!;
          const tasks = 1 + (worker.done?.length ?? 0) + (worker.queue?.length ?? 0);
          return (
            <line
              key={worker.id}
              x1={50}
              y1={48}
              x2={at.x}
              y2={at.y}
              vectorEffect="non-scaling-stroke"
              strokeWidth={Math.min(8, 1 + tasks)}
              className="stroke-muted-foreground/40"
            />
          );
        })}
        {pairs.map(([a, b]) => {
          const from = places.get(a.id)!;
          const to = places.get(b.id)!;
          return (
            <line
              key={`${a.id}-${b.id}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              vectorEffect="non-scaling-stroke"
              strokeWidth={2}
              strokeDasharray="6 5"
              className="stroke-primary"
            />
          );
        })}
      </svg>
      <div className="absolute top-[48%] left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1">
        <Portrait look="you" className="size-20 rounded-full border-2 border-primary bg-card p-1" />
        <span className="rounded bg-background/80 px-1.5 text-sm font-semibold">You</span>
      </div>
      {workers.map((worker) => {
        const at = places.get(worker.id)!;
        return (
          <button
            key={worker.id}
            type="button"
            aria-pressed={worker.id === selectedId}
            onClick={() => onSelect(worker.id === selectedId ? null : worker.id)}
            style={{ left: `${at.x}%`, top: `${at.y}%` }}
            className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
          >
            <Portrait
              look={worker.look}
              className={cn(
                "rounded-full border-2 bg-card p-1 group-hover:border-primary",
                worker.id === selectedId && "border-primary",
              )}
            />
            <span className="rounded bg-background/80 px-1.5 text-sm font-medium">
              {worker.name}
            </span>
          </button>
        );
      })}
      <ul className="sr-only">
        {pairs.map(([a, b]) => (
          <li key={`${a.id}-${b.id}`}>{`${a.name} and ${b.name}, ${show(a.project)}`}</li>
        ))}
      </ul>
      <p className="absolute bottom-3 left-3 flex flex-wrap gap-x-4 gap-y-1 rounded-lg border bg-card px-3 py-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="w-5 border-t-2 border-muted-foreground/60" />
          Tasks with you
        </span>
        <span className="flex items-center gap-2">
          <span className="w-5 border-t-2 border-dashed border-primary" />
          Same project
        </span>
      </p>
    </div>
  );
}
