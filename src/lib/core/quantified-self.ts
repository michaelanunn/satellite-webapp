import { QUANTIFIED_JOURNAL_MAX, QUANTIFIED_LINE_MAX } from "./limits";

export { QUANTIFIED_JOURNAL_MAX, QUANTIFIED_LINE_MAX };

export interface QuantifiedDay {
  date: string;
  food: string[];
  actions: string[];
  milestones: string[];
  sleepHours: number | null;
  sleepBed: string;
  sleepWake: string;
  mood: string;
  appearance: string;
  journal: string;
}

export function emptyDay(date: string): QuantifiedDay {
  return {
    date,
    food: [],
    actions: [],
    milestones: [],
    sleepHours: null,
    sleepBed: "",
    sleepWake: "",
    mood: "",
    appearance: "",
    journal: "",
  };
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function cleanTime(value: string): string {
  return TIME.test(value) ? value : "";
}

/** Hours from bedtime to waking, wrapping past midnight. */
export function sleepHoursBetween(bed: string, wake: string): number | null {
  const start = cleanTime(bed);
  const end = cleanTime(wake);
  if (!start || !end) return null;
  const [bedH, bedM] = start.split(":").map(Number);
  const [wakeH, wakeM] = end.split(":").map(Number);
  let minutes = (wakeH ?? 0) * 60 + (wakeM ?? 0) - ((bedH ?? 0) * 60 + (bedM ?? 0));
  if (minutes < 0) minutes += 24 * 60;
  return Math.round((minutes / 60) * 10) / 10;
}

export function sleepLabel(day: QuantifiedDay): string | null {
  if (day.sleepBed && day.sleepWake) {
    const hours = sleepHoursBetween(day.sleepBed, day.sleepWake);
    return hours == null
      ? `${day.sleepBed}–${day.sleepWake}`
      : `${day.sleepBed}–${day.sleepWake} · ${hours}h`;
  }
  if (day.sleepHours != null) return `${day.sleepHours}h sleep`;
  return null;
}

export function cleanLine(value: string): string {
  return value.replace(/\s+/g, " ").trim().slice(0, QUANTIFIED_LINE_MAX);
}

export function cleanJournal(value: string): string {
  return value.replace(/\r\n/g, "\n").slice(0, QUANTIFIED_JOURNAL_MAX);
}

function isoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function weekFrom(iso: string, startWeekday: number): string[] {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
  const weekday = date.getDay();
  const offset = (weekday - startWeekday + 7) % 7;
  date.setDate(date.getDate() - offset);
  return Array.from({ length: 7 }, (_, index) => {
    const next = new Date(date);
    next.setDate(date.getDate() + index);
    return isoDate(next);
  });
}

/** Monday-start week containing `iso`, as seven YYYY-MM-DD dates. */
export function weekDates(iso: string): string[] {
  return weekFrom(iso, 1);
}

/** Sunday-start week containing `iso`, matching Apple Calendar in the US. */
export function calendarWeekDates(iso: string): string[] {
  return weekFrom(iso, 0);
}

export function shiftWeek(iso: string, delta: number): string {
  return shiftDay(iso, delta * 7);
}

export function shiftDay(iso: string, delta: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year ?? 1970, (month ?? 1) - 1, (day ?? 1) + delta);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
