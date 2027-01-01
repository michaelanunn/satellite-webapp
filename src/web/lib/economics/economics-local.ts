import type {
  EconomyEntry,
  EconomyEntryInput,
  EconomyProfile,
  EconomySpan,
} from "@/lib/core/economics";
import { ECONOMY_NOTE_MAX, ECONOMY_SOURCE_MAX } from "@/lib/core/limits";
import {
  EMPTY_PROFILE,
  cleanAmount,
  cleanMonthValue,
  cleanSource,
  cleanYearNote,
  spanKey,
} from "@/lib/core/economics";
import { isMonth } from "@/lib/core/world";
import { spaceStorageKey } from "@/lib/projects/space-local";

const KEY = "satellite-economics-v1";

function storageKey(): string {
  return spaceStorageKey(KEY);
}

interface LocalState {
  entries: EconomyEntry[];
  spans: EconomySpan[];
  profile: EconomyProfile;
  yearNotes: Record<string, string>;
  monthNotes: Record<string, string>;
  monthValues: Record<string, string>;
}

function empty(): LocalState {
  return {
    entries: [],
    spans: [],
    profile: { ...EMPTY_PROFILE },
    yearNotes: {},
    monthNotes: {},
    monthValues: {},
  };
}

function readYearNotes(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  const notes: Record<string, string> = {};
  for (const [year, note] of Object.entries(value as Record<string, unknown>)) {
    if (!/^\d{4}$/.test(year) || typeof note !== "string") continue;
    notes[year] = cleanYearNote(note);
  }
  return notes;
}

function readMonthNotes(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  const notes: Record<string, string> = {};
  for (const [month, note] of Object.entries(value as Record<string, unknown>)) {
    if (!isMonth(month) || typeof note !== "string") continue;
    notes[month] = cleanYearNote(note);
  }
  return notes;
}

function readMonthValues(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  const values: Record<string, string> = {};
  for (const [month, entry] of Object.entries(value as Record<string, unknown>)) {
    if (!isMonth(month) || typeof entry !== "string") continue;
    const stored = entry.slice(0, ECONOMY_SOURCE_MAX);
    if (cleanMonthValue(stored)) values[month] = stored;
  }
  return values;
}

function read(): LocalState {
  try {
    const raw = localStorage.getItem(storageKey());
    if (!raw) return empty();
    const parsed = JSON.parse(raw) as LocalState;
    return {
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      spans: Array.isArray(parsed.spans)
        ? parsed.spans.map((span) => ({
            ...span,
            goal_id: span.goal_id ?? null,
            person_id: span.person_id ?? null,
          }))
        : [],
      profile: parsed.profile ? { ...EMPTY_PROFILE, ...parsed.profile } : { ...EMPTY_PROFILE },
      yearNotes: readYearNotes(parsed.yearNotes),
      monthNotes: readMonthNotes(parsed.monthNotes),
      monthValues: readMonthValues(parsed.monthValues),
    };
  } catch {
    return empty();
  }
}

function write(state: LocalState) {
  localStorage.setItem(storageKey(), JSON.stringify(state));
}

export function localListEntries(): EconomyEntry[] {
  return read().entries;
}

export function localGetProfile(): EconomyProfile {
  return read().profile;
}

export function localSaveProfile(profile: EconomyProfile): EconomyProfile {
  const state = read();
  state.profile = profile;
  write(state);
  return profile;
}

export function localListSpans(): EconomySpan[] {
  return read().spans;
}

export function localAddEntry(input: EconomyEntryInput): EconomyEntry {
  if (!isMonth(input.month)) throw new Error("Pick a month for that entry.");
  const entry: EconomyEntry = {
    id: crypto.randomUUID(),
    month: input.month,
    kind: input.kind,
    amount: cleanAmount(input.amount),
    source: cleanSource(input.source),
    goal_id: input.goal_id,
    note: input.note.trim().slice(0, ECONOMY_NOTE_MAX),
    created_at: new Date().toISOString(),
  };
  const state = read();
  state.entries = [entry, ...state.entries];
  write(state);
  return entry;
}

export function localRemoveEntry(id: string) {
  const state = read();
  state.entries = state.entries.filter((entry) => entry.id !== id);
  write(state);
}

export function localSaveSpan(span: Omit<EconomySpan, "id"> & { id?: string }): EconomySpan {
  if (!isMonth(span.start_month) || !isMonth(span.end_month) || span.end_month < span.start_month) {
    throw new Error("A project span needs a start month and an end month.");
  }
  const state = read();
  const key = spanKey(span);
  const existing = state.spans.find((row) => spanKey(row) === key);
  const saved: EconomySpan = {
    id: span.id ?? existing?.id ?? crypto.randomUUID(),
    goal_id: span.goal_id ?? null,
    person_id: span.person_id ?? null,
    start_month: span.start_month,
    end_month: span.end_month,
    layer: span.layer,
    color: span.color,
  };
  state.spans = [...state.spans.filter((row) => spanKey(row) !== key), saved];
  write(state);
  return saved;
}

export function localRemoveSpan(key: string) {
  const state = read();
  state.spans = state.spans.filter((span) => spanKey(span) !== key && span.goal_id !== key);
  write(state);
}

export function localGetYearNote(year: number): string {
  return read().yearNotes[String(year)] ?? "";
}

export function localSaveYearNote(year: number, note: string): string {
  const state = read();
  const cleaned = cleanYearNote(note);
  if (cleaned) state.yearNotes[String(year)] = cleaned;
  else delete state.yearNotes[String(year)];
  write(state);
  return cleaned;
}

export function localGetMonthNote(month: string): string {
  return read().monthNotes[month] ?? "";
}

export function localSaveMonthNote(month: string, note: string): string {
  if (!isMonth(month)) throw new Error("Pick a month for that note.");
  const state = read();
  const cleaned = cleanYearNote(note);
  if (cleaned) state.monthNotes[month] = cleaned;
  else delete state.monthNotes[month];
  write(state);
  return cleaned;
}

export function localGetMonthValue(month: string): string {
  return read().monthValues[month] ?? "";
}

export function localSaveMonthValue(month: string, value: string): string {
  if (!isMonth(month)) throw new Error("Pick a month for that value.");
  const state = read();
  const stored = value.slice(0, ECONOMY_SOURCE_MAX);
  if (cleanMonthValue(stored)) state.monthValues[month] = stored;
  else delete state.monthValues[month];
  write(state);
  return stored;
}
