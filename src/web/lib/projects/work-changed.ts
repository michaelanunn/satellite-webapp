/** Fired when someone edits a project, the board, or a company, but not when a sync does. */
export const WORK_CHANGED = "satellite-work-changed";

export function announceWorkChange(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(WORK_CHANGED));
}
