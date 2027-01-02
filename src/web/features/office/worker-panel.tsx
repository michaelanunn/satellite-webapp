import { Check, Coffee, RotateCcw, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Portrait } from "@/features/office/portrait";
import { Status } from "@/features/office/status";
import {
  PERMISSIONS,
  ROLES,
  WORKER_NAME_MAX,
  WORKER_TEXT_MAX,
  accessOf,
  addTask,
  approve,
  askForChanges,
  dropTask,
  roleOf,
  type Worker,
} from "@/lib/core/office";
import { cn } from "@/lib/utils";

interface PanelProps {
  worker: Worker;
  show: (text: string) => string;
  /** The private view: nothing can be read or edited in full. */
  locked: boolean;
  onChange: (next: (worker: Worker) => Worker) => void;
}

/** One employee, beside whichever tab is open. */
export function WorkerPanel({
  onClose,
  onLeave,
  ...props
}: PanelProps & { onClose: () => void; onLeave: () => void }) {
  const { worker, show } = props;
  return (
    <aside
      aria-label={worker.name}
      className="flex max-h-[50%] shrink-0 flex-col gap-4 overflow-y-auto border-t bg-card p-4 md:max-h-none md:w-88 md:border-t-0 md:border-l"
    >
      <div className="flex items-start gap-3">
        <Portrait look={worker.look} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold">{worker.name}</h2>
          <p className="truncate text-sm text-muted-foreground">
            {worker.role} on {show(worker.project)}
          </p>
          <Status status={worker.status} className="mt-1" />
        </div>
        <Button size="icon" variant="ghost" className="size-8" aria-label="Close" onClick={onClose}>
          <X />
        </Button>
      </div>
      <Tabs defaultValue="work">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="work">Work</TabsTrigger>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="access">Access</TabsTrigger>
        </TabsList>
        <TabsContent value="work" className="mt-4">
          <Work {...props} />
        </TabsContent>
        <TabsContent value="profile" className="mt-4">
          <Profile {...props} onLeave={onLeave} />
        </TabsContent>
        <TabsContent value="access" className="mt-4">
          <Access {...props} />
        </TabsContent>
      </Tabs>
    </aside>
  );
}

function Work({ worker, show, locked, onChange }: PanelProps) {
  const [task, setTask] = useState("");
  const { steps } = roleOf(worker);
  const reached = Math.min(steps.length, Math.floor((worker.progress / 100) * steps.length));
  const queue = worker.queue ?? [];

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!task.trim()) return;
    onChange((current) => addTask(current, task.trim()));
    setTask("");
  };

  return (
    <div className="grid gap-5">
      <div>
        <h3 className="text-sm font-medium">{show(worker.task)}</h3>
        <div
          role="progressbar"
          aria-label="Task progress"
          aria-valuenow={Math.round(worker.progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full bg-primary" style={{ width: `${worker.progress}%` }} />
        </div>
        <ol className="mt-3 grid gap-1.5 font-mono text-xs">
          {steps.slice(0, reached + 1).map((step, index) => (
            <li
              key={step}
              className={cn("flex gap-2", index === reached && "text-muted-foreground")}
            >
              <span className={index < reached ? "text-positive" : "text-caution"}>
                {index < reached ? "✓" : "…"}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>

      {worker.status === "review" ? (
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => onChange(approve)}>
            <Check />
            Approve
          </Button>
          <Button variant="outline" onClick={() => onChange(askForChanges)}>
            <RotateCcw />
            Ask for changes
          </Button>
        </div>
      ) : (
        <Button
          size="sm"
          variant="outline"
          className="justify-self-start"
          onClick={() =>
            onChange((current) => ({
              ...current,
              status: current.status === "break" ? "working" : "break",
            }))
          }
        >
          <Coffee />
          {worker.status === "break" ? "Back to work" : "Take a break"}
        </Button>
      )}

      {queue.length > 0 && (
        <div>
          <h3 className="text-sm font-medium">Up next</h3>
          <ul className="mt-1 grid gap-1">
            {queue.map((item, index) => (
              <li key={`${index}-${item}`} className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate">{show(item)}</span>
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-7"
                  aria-label={`Remove ${show(item)}`}
                  onClick={() => onChange((current) => dropTask(current, index))}
                >
                  <X />
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!locked && (
        <form onSubmit={send} className="grid gap-2">
          <Label htmlFor="office-task">Give {worker.name} a task</Label>
          <Textarea
            id="office-task"
            value={task}
            maxLength={WORKER_TEXT_MAX}
            onChange={(event) => setTask(event.target.value)}
          />
          <Button type="submit" variant="secondary" disabled={!task.trim()}>
            Add to their list
          </Button>
        </form>
      )}
    </div>
  );
}

function Profile({
  worker,
  show,
  locked,
  onChange,
  onLeave,
}: PanelProps & { onLeave: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const [name, setName] = useState(worker.name);
  const [project, setProject] = useState(worker.project);

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">{roleOf(worker).about}</p>
      {locked ? (
        <p className="text-sm">{show(worker.note ?? "")}</p>
      ) : (
        <>
          <div className="grid gap-2">
            <Label htmlFor="worker-name">Name</Label>
            <Input
              id="worker-name"
              value={name}
              maxLength={WORKER_NAME_MAX}
              autoComplete="off"
              onChange={(event) => {
                setName(event.target.value);
                const next = event.target.value.trim();
                if (next) onChange((current) => ({ ...current, name: next }));
              }}
              onBlur={() => setName(worker.name)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="worker-role">Role</Label>
            <Select
              value={worker.role}
              onValueChange={(role) => onChange((current) => ({ ...current, role }))}
            >
              <SelectTrigger id="worker-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLES.map((item) => (
                  <SelectItem key={item.name} value={item.name}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="worker-project">Project</Label>
            <Input
              id="worker-project"
              value={project}
              maxLength={WORKER_TEXT_MAX}
              autoComplete="off"
              onChange={(event) => {
                setProject(event.target.value);
                const next = event.target.value.trim();
                if (next) onChange((current) => ({ ...current, project: next }));
              }}
              onBlur={() => setProject(worker.project)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="worker-note">Note</Label>
            <Textarea
              id="worker-note"
              value={worker.note ?? ""}
              maxLength={500}
              onChange={(event) => {
                const note = event.target.value;
                onChange((current) => ({ ...current, note }));
              }}
            />
          </div>
        </>
      )}
      <Button
        size="sm"
        variant={leaving ? "destructive" : "ghost"}
        className="justify-self-start"
        onClick={() => (leaving ? onLeave() : setLeaving(true))}
      >
        {leaving ? `Really let ${worker.name} go?` : "Let go"}
      </Button>
    </div>
  );
}

function Access({ worker, onChange }: PanelProps) {
  const access = accessOf(worker);
  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">
        What {worker.name} may do without asking. These take effect once Claude Code is connected.
      </p>
      {PERMISSIONS.map(({ id, name, about }) => (
        <div key={id} className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <Label htmlFor={`access-${id}`}>{name}</Label>
            <p className="mt-1 text-xs text-muted-foreground">{about}</p>
          </div>
          <Switch
            id={`access-${id}`}
            checked={access.includes(id)}
            onCheckedChange={(on) =>
              onChange((current) => ({
                ...current,
                access: on
                  ? [...accessOf(current), id]
                  : accessOf(current).filter((item) => item !== id),
              }))
            }
          />
        </div>
      ))}
    </div>
  );
}
