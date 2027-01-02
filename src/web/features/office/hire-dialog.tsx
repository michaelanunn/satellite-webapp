import { useState } from "react";
import { Portrait } from "@/features/office/portrait";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LOOKS } from "@/features/office/paint";
import {
  ROLES,
  WORKER_NAMES,
  WORKER_NAME_MAX,
  WORKER_TEXT_MAX,
  type Worker,
} from "@/lib/core/office";
import { cn } from "@/lib/utils";

export function HireDialog({
  candidate,
  desk,
  onClose,
  onHire,
}: {
  /** Whose card was picked, as a place in ROLES and WORKER_NAMES; null while closed. */
  candidate: number | null;
  desk: number | null;
  onClose: () => void;
  onHire: (worker: Worker) => void;
}) {
  return (
    <Dialog open={candidate !== null && desk !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        {candidate !== null && desk !== null && (
          <HireForm candidate={candidate} desk={desk} onHire={onHire} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function HireForm({
  candidate,
  desk,
  onHire,
}: {
  candidate: number;
  desk: number;
  onHire: (worker: Worker) => void;
}) {
  const [look, setLook] = useState(candidate % LOOKS.length);
  const [name, setName] = useState<string>(WORKER_NAMES[candidate] ?? "");
  const [role, setRole] = useState(ROLES[candidate]!.name);
  const [project, setProject] = useState("");
  const [task, setTask] = useState("");
  const ready = Boolean(name.trim() && project.trim());

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!ready) return;
        onHire({
          id: crypto.randomUUID(),
          name: name.trim(),
          role,
          project: project.trim(),
          task: task.trim() || ROLES.find((item) => item.name === role)!.tasks[0]!,
          status: "planning",
          progress: 0,
          desk,
          look,
        });
      }}
    >
      <DialogHeader>
        <DialogTitle>Hire someone</DialogTitle>
        <DialogDescription>
          They take the elevator up and start planning right away.
        </DialogDescription>
      </DialogHeader>
      <div role="radiogroup" aria-label="Character" className="flex flex-wrap gap-2">
        {LOOKS.map((_, index) => (
          <button
            key={index}
            type="button"
            role="radio"
            aria-checked={look === index}
            aria-label={`Character ${index + 1}`}
            onClick={() => setLook(index)}
            className={cn(
              "rounded-lg border p-1 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
              look === index && "border-primary bg-accent",
            )}
          >
            <Portrait look={index} className="bg-transparent" />
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="hire-name">Name</Label>
          <Input
            id="hire-name"
            value={name}
            maxLength={WORKER_NAME_MAX}
            autoComplete="off"
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="hire-role">Role</Label>
          <Select value={role} onValueChange={setRole}>
            <SelectTrigger id="hire-role">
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
      </div>
      <div className="grid gap-2">
        <Label htmlFor="hire-project">Project</Label>
        <Input
          id="hire-project"
          value={project}
          maxLength={WORKER_TEXT_MAX}
          autoComplete="off"
          onChange={(event) => setProject(event.target.value)}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="hire-task">First task (optional)</Label>
        <Input
          id="hire-task"
          value={task}
          maxLength={WORKER_TEXT_MAX}
          autoComplete="off"
          onChange={(event) => setTask(event.target.value)}
        />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={!ready}>
          Hire
        </Button>
      </DialogFooter>
    </form>
  );
}
