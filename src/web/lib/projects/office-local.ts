import { sampleWorkers, type Worker } from "@/lib/core/office";

/** The prototype's people, kept in this browser for each company. */
const key = (workspaceId: string) => `satellite-office-prototype-v1:${workspaceId}`;

export function readOffice(workspaceId: string): Worker[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(key(workspaceId)) ?? "null") as unknown;
    if (!Array.isArray(parsed)) return sampleWorkers();
    return (parsed as Worker[]).filter(
      (worker) =>
        typeof worker?.id === "string" &&
        typeof worker.name === "string" &&
        typeof worker.task === "string" &&
        typeof worker.project === "string" &&
        typeof worker.progress === "number" &&
        Number.isInteger(worker.look) &&
        [0, 1, 2, 3, 4, 5].includes(worker.desk) &&
        ["planning", "working", "review", "break"].includes(worker.status) &&
        [worker.queue, worker.done, worker.access].every(
          (list) =>
            list === undefined ||
            (Array.isArray(list) && list.every((item) => typeof item === "string")),
        ) &&
        (worker.note === undefined || typeof worker.note === "string"),
    );
  } catch {
    return sampleWorkers();
  }
}

export function saveOffice(workspaceId: string, workers: readonly Worker[]): void {
  try {
    localStorage.setItem(key(workspaceId), JSON.stringify(workers));
  } catch {
    // A full browser only means the office starts over next time.
  }
}
