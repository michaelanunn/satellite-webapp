import { useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight, NotebookPen } from "lucide-react";
import { WorkspaceDocument } from "@/components/shared/workspace-document";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { companyForSpace, subscribeActiveSpace } from "@/lib/projects/space-local";

const CONTENT_KEY = "satellite-enterprise-progress-v1";

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dateHeading(date: Date): string {
  const day = date.getDate();
  const month = new Intl.DateTimeFormat("en", { month: "long" }).format(date);
  const year = String(date.getFullYear()).slice(-2);
  return `${day} ${month} '${year}`;
}

function readPage(workspaceId: string, date: Date): string {
  if (typeof localStorage === "undefined") return "";
  return localStorage.getItem(`${CONTENT_KEY}:${workspaceId}:${dayKey(date)}`) ?? "";
}

function addDays(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

/** "Today" and its neighbours by name; other days have only their date. */
function dayLabel(date: Date): string {
  const today = new Date();
  for (const [amount, label] of [
    [0, "Today"],
    [1, "Tomorrow"],
    [-1, "Yesterday"],
  ] as const) {
    if (dayKey(addDays(today, amount)) === dayKey(date)) return label;
  }
  return new Intl.DateTimeFormat("en", { weekday: "long" }).format(date);
}

function useProgressCompany(): { workspaceId: string; companyName: string } | null {
  const company = useSyncExternalStore(
    subscribeActiveSpace,
    () => {
      const active = companyForSpace("/progress");
      return active ? `${active.workspace.id}\n${active.name}` : null;
    },
    () => null,
  );
  if (!company) return null;
  const [workspaceId = "", companyName = ""] = company.split("\n");
  return { workspaceId, companyName };
}

function NoWorkspace() {
  return (
    <div className="mx-auto max-w-3xl py-12 text-center">
      <NotebookPen className="mx-auto size-6 text-muted-foreground" />
      <h1 className="mt-4 font-display text-2xl tracking-tight">Progress belongs to a workspace</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Choose an enterprise workspace to write in it.
      </p>
    </div>
  );
}

/** One page per company workspace, the same as Economics. */
export function MilestonesPage() {
  const company = useProgressCompany();
  if (!company) return <NoWorkspace />;
  return (
    <WorkspaceDocument
      key={company.workspaceId}
      companyName={company.companyName}
      title="Milestones"
      lead={`Goals and milestones for ${company.companyName}.`}
      storageKey={`satellite-enterprise-milestones-v1:${company.workspaceId}`}
    />
  );
}

export function ProgressPage() {
  const company = useProgressCompany();
  // The left page; the right page is the day after it.
  const [date, setDate] = useState(() => new Date());
  if (!company) return <NoWorkspace />;
  const { workspaceId, companyName } = company;

  return (
    <main className="mx-auto w-full max-w-[1600px] py-2 sm:px-2">
      <div className="mb-5 flex items-center justify-between gap-4">
        <p className="min-w-0 truncate text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
          {companyName} · Progress
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous two days"
            onClick={() => setDate(addDays(date, -2))}
          >
            <ChevronLeft />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setDate(new Date())}>
            Today
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next two days"
            onClick={() => setDate(addDays(date, 2))}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      <div className="grid overflow-hidden rounded-xl border bg-card shadow-sm md:grid-cols-2 md:divide-x">
        {[date, addDays(date, 1)].map((day) => (
          <DayPage
            key={`${workspaceId}:${dayKey(day)}`}
            workspaceId={workspaceId}
            companyName={companyName}
            date={day}
          />
        ))}
      </div>
    </main>
  );
}

function DayPage({
  workspaceId,
  companyName,
  date,
}: {
  workspaceId: string;
  companyName: string;
  date: Date;
}) {
  const [page, setPage] = useState(() => readPage(workspaceId, date));
  const heading = dateHeading(date);
  return (
    <article aria-label={heading} className="flex min-w-0 flex-col">
      <div className="border-b px-7 py-8 sm:px-10">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          {dayLabel(date)}
        </p>
        <h1 className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">{heading}</h1>
      </div>
      <Textarea
        aria-label={`Progress for ${heading}`}
        value={page}
        onChange={(event) => {
          const next = event.target.value;
          setPage(next);
          localStorage.setItem(`${CONTENT_KEY}:${workspaceId}:${dayKey(date)}`, next);
        }}
        className="min-h-[40vh] flex-1 resize-none rounded-none border-0 bg-transparent px-7 py-8 text-base leading-8 shadow-none focus-visible:ring-0 sm:px-10 md:min-h-[65vh]"
      />
      <div className="border-t px-7 py-3 text-xs text-muted-foreground sm:px-10">
        {dayKey(date)} · {companyName}
      </div>
    </article>
  );
}
