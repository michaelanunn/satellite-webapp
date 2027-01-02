import type { OpenDraft } from "@/lib/core/fossil";

/** Which part of each person's notes was written today. Browser-only, like the other prefs. */
export const NOTE_DRAFTS_KEY = "satellite-note-drafts-v1";

function readAll(): Record<string, OpenDraft> {
  try {
    const parsed = JSON.parse(localStorage.getItem(NOTE_DRAFTS_KEY) ?? "{}") as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, OpenDraft>) : {};
  } catch {
    return {};
  }
}

export function readNoteDraft(personId: string): OpenDraft | null {
  const row = readAll()[personId];
  return row &&
    typeof row.day === "string" &&
    typeof row.start === "number" &&
    typeof row.text === "string"
    ? row
    : null;
}

export function writeNoteDraft(personId: string, draft: OpenDraft | null): void {
  const all = readAll();
  if (draft) all[personId] = draft;
  else delete all[personId];
  try {
    localStorage.setItem(NOTE_DRAFTS_KEY, JSON.stringify(all));
  } catch {
    // Without storage the notes still save; they just stay undated.
  }
}
