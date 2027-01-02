// What was written about a person today becomes a dated quote once the day is over.
// No DOM or React here.

/** What is still open for editing today, inside one person's notes. */
export interface OpenDraft {
  /** The day it was written, as yyyy-MM-dd. */
  day: string;
  /** Where today's writing starts; everything before it was there already. */
  start: number;
  /** The whole notes text when it was last typed in. */
  text: string;
}

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

/** Today's date (yyyy-MM-dd) in an IANA time zone. */
export function dayInZone(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Dates read like 31 Dec '26. */
export function formatFossilDay(day: string): string {
  const [year = "", month = "", date = ""] = day.split("-");
  return `${Number(date)} ${MONTHS[Number(month) - 1] ?? ""} '${year.slice(2)}`;
}

/** Follows one edit, so that fixing older text is never mistaken for writing something new. */
export function trackDraft(
  draft: OpenDraft | null,
  before: string,
  after: string,
  today: string,
): OpenDraft {
  const start = draft && draft.text === before ? draft.start : before.length;
  const day = draft && draft.text === before ? draft.day : today;
  const shorter = Math.min(before.length, after.length);
  let prefix = 0;
  while (prefix < shorter && before[prefix] === after[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < shorter - prefix &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
  )
    suffix++;
  if (prefix >= start) return { day, start, text: after };
  const editEnd = before.length - suffix;
  return {
    day,
    start: editEnd <= start ? start + after.length - before.length : prefix,
    text: after,
  };
}

/** The notes with a finished day's writing dated and quoted, or null when there is nothing to do. */
export function fossilize(notes: string, draft: OpenDraft, max: number): string | null {
  if (!notes.startsWith(draft.text)) return null;
  const older = draft.text.slice(0, draft.start);
  const written = draft.text.slice(draft.start);
  const body = written.trim();
  if (!body) return null;
  const lead = written.slice(0, written.length - written.trimStart().length);
  const gap = older && !/\n$/.test(older) && !lead.includes("\n") ? "\n" : lead;
  const tail = written.slice(written.trimEnd().length);
  const next = `${older}${gap}${formatFossilDay(draft.day)} "${body}"${tail}${notes.slice(draft.text.length)}`;
  return next.length > max ? null : next;
}
