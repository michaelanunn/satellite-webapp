import { useNavigate } from "@tanstack/react-router";
import { KeyRound, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OfficeFloor } from "@/features/office/floor";
import { HireDialog } from "@/features/office/hire-dialog";
import { EmployeesTab, HiringTab, TalkTab, TasksTab } from "@/features/office/tabs";
import { WorkerPanel } from "@/features/office/worker-panel";
import { useRedact } from "@/hooks/use-redact";
import { freeDesk, tickWorker, type Worker } from "@/lib/core/office";
import { readOffice, saveOffice } from "@/lib/projects/office-local";
import { companyForSpace } from "@/lib/projects/space-local";

const TABS = [
  ["office", "Office"],
  ["employees", "Employees"],
  ["tasks", "Tasks"],
  ["hiring", "Hiring"],
  ["talk", "Who talks to whom"],
] as const;
const PAGE = "mt-0 min-h-0 min-w-0 flex-1 overflow-y-auto p-4 md:p-6";
type Tab = (typeof TABS)[number][0];

export function OfficePage() {
  const navigate = useNavigate();
  const company = typeof localStorage === "undefined" ? null : companyForSpace("/office");

  useEffect(() => {
    if (!companyForSpace("/office")) void navigate({ to: "/home", replace: true });
  }, [navigate]);

  if (!company) return null;
  return <Office key={company.workspace.id} workspaceId={company.workspace.id} />;
}

export function Office({ workspaceId }: { workspaceId: string }) {
  const redact = useRedact();
  const [workers, setWorkers] = useState<Worker[]>(() => readOffice(workspaceId));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("office");
  const [candidate, setCandidate] = useState<number | null>(null);
  const [connecting, setConnecting] = useState(false);
  const selected = workers.find((worker) => worker.id === selectedId) ?? null;
  const waiting = workers.filter((worker) => worker.status === "review");
  const desk = freeDesk(workers);

  useEffect(() => saveOffice(workspaceId, workers), [workspaceId, workers]);
  useEffect(() => {
    // Pretend work, until real sessions report their own progress.
    const timer = setInterval(
      () => setWorkers((all) => all.map((worker) => tickWorker(worker, 1 + Math.random() * 2))),
      1500,
    );
    return () => clearInterval(timer);
  }, []);

  const change = (id: string, next: (worker: Worker) => Worker) =>
    setWorkers((all) => all.map((worker) => (worker.id === id ? next(worker) : worker)));

  const shared = {
    workers,
    selectedId,
    onSelect: setSelectedId,
    show: redact.text,
    locked: redact.on,
  };

  return (
    <Tabs
      value={tab}
      onValueChange={(next) => setTab(next as Tab)}
      className="flex h-[calc(100dvh-var(--shell-top,0px))] min-h-[26rem] flex-col"
    >
      <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2">
        <h1 className="sr-only">Office</h1>
        <div className="max-w-full overflow-x-auto">
          <TabsList>
            {TABS.map(([id, label]) => (
              <TabsTrigger key={id} value={id}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <span className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
          Prototype, sample activity
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {waiting.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              className="border-caution text-caution hover:text-caution"
              onClick={() => {
                const at = waiting.findIndex((worker) => worker.id === selectedId);
                setSelectedId(waiting[(at + 1) % waiting.length]!.id);
              }}
            >
              {waiting.length} {waiting.length === 1 ? "needs" : "need"} you
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => setConnecting(true)}>
            <KeyRound />
            Connect Claude Code
          </Button>
          <Button size="sm" onClick={() => setTab("hiring")}>
            <Plus />
            Hire
          </Button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Kept alive behind the other tabs, so people are where you left them. */}
        <TabsContent
          value="office"
          forceMount
          className="mt-0 min-h-0 min-w-0 flex-1 bg-[#121822] p-2 data-[state=inactive]:hidden"
        >
          <OfficeFloor {...shared} />
        </TabsContent>
        <TabsContent value="employees" className={PAGE}>
          <EmployeesTab {...shared} />
        </TabsContent>
        <TabsContent value="tasks" className={PAGE}>
          <TasksTab {...shared} onChange={change} />
        </TabsContent>
        <TabsContent value="hiring" className={PAGE}>
          <HiringTab workers={workers} onPick={setCandidate} />
        </TabsContent>
        <TabsContent value="talk" className={PAGE}>
          <TalkTab {...shared} />
        </TabsContent>
        {selected && (
          <WorkerPanel
            key={selected.id}
            worker={selected}
            show={redact.text}
            locked={redact.on}
            onClose={() => setSelectedId(null)}
            onChange={(next) => change(selected.id, next)}
            onLeave={() => {
              setWorkers((all) => all.filter((worker) => worker.id !== selected.id));
              setSelectedId(null);
            }}
          />
        )}
      </div>

      <HireDialog
        candidate={candidate}
        desk={desk}
        onClose={() => setCandidate(null)}
        onHire={(worker) => {
          setWorkers((all) => [...all, worker]);
          setCandidate(null);
          setSelectedId(worker.id);
          // Back to the floor, to see them step out of the elevator.
          setTab("office");
        }}
      />
      <Dialog open={connecting} onOpenChange={setConnecting}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Connect Claude Code</DialogTitle>
            <DialogDescription>
              This will link your Claude Code account so each person here runs a real session on one
              of your projects. It is not built yet, so there is nowhere safe to put a key. Please
              don’t paste one anywhere in the office for now.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </Tabs>
  );
}
