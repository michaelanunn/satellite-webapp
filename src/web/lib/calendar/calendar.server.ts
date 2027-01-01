import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import type {
  CalendarEvent,
  CalendarInfo,
  CalendarListResult,
  CalendarMutationResult,
  CalendarWeekResult,
  CalendarWrite,
} from "@/lib/calendar/calendar";

const execFileAsync = promisify(execFile);
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function projectRoot(): string {
  return process.cwd();
}

function appPath(): string {
  return join(projectRoot(), "native/calendar/CalendarWeek.app");
}

function helperPath(): string {
  return join(appPath(), "Contents/MacOS/calendar-week");
}

async function ensureHelper(): Promise<string> {
  const binary = helperPath();
  if (existsSync(binary)) return binary;
  const root = projectRoot();
  await execFileAsync("zsh", [join(root, "scripts/build-calendar.sh")], {
    cwd: root,
    timeout: 60_000,
  });
  if (!existsSync(binary)) {
    throw new Error("Could not build the Calendar helper.");
  }
  return binary;
}

function asEvents(value: unknown): CalendarEvent[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    if (typeof row["id"] !== "string" || typeof row["start"] !== "string") return [];
    return [
      {
        id: row["id"],
        title: typeof row["title"] === "string" ? row["title"] : "",
        start: row["start"],
        end: typeof row["end"] === "string" ? row["end"] : row["start"],
        allDay: row["allDay"] === true,
        calendar: typeof row["calendar"] === "string" ? row["calendar"] : "",
        calendarId: typeof row["calendarId"] === "string" ? row["calendarId"] : "",
        color: typeof row["color"] === "string" ? row["color"] : "#3b82f6",
        location: typeof row["location"] === "string" ? row["location"] : null,
        notes: typeof row["notes"] === "string" ? row["notes"] : "",
      },
    ];
  });
}

function asCalendars(value: unknown): CalendarInfo[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    if (typeof row["id"] !== "string") return [];
    return [
      {
        id: row["id"],
        title: typeof row["title"] === "string" ? row["title"] : "",
        color: typeof row["color"] === "string" ? row["color"] : "#3b82f6",
        writable: row["writable"] === true,
      },
    ];
  });
}

function unsupportedWeek(): CalendarWeekResult {
  return {
    authorized: false,
    status: "unsupported",
    message: "Apple Calendar is available on this Mac.",
    events: [],
  };
}

async function runHelper(args: string[], input?: string): Promise<string> {
  await ensureHelper();
  const dir = await mkdtemp(join(tmpdir(), "calendar-week-"));
  const out = join(dir, "out.json");
  const openArgs = ["-W", "-n", appPath(), "--args", ...args, "--out", out];
  if (input) {
    const inputPath = join(dir, "in.json");
    await writeFile(inputPath, input);
    openArgs.push("--in", inputPath);
  }
  try {
    await execFileAsync("open", openArgs, { timeout: 120_000 });
    return await readFile(out, "utf8");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function readCalendarWeek(start: string, end: string): Promise<CalendarWeekResult> {
  if (!DAY.test(start) || !DAY.test(end)) {
    throw new Error("Week bounds must be YYYY-MM-DD dates.");
  }
  if (process.platform !== "darwin") return unsupportedWeek();

  try {
    const stdout = await runHelper(["--start", start, "--end", end]);
    const parsed = JSON.parse(stdout) as Record<string, unknown>;
    return {
      authorized: parsed["authorized"] === true,
      status: typeof parsed["status"] === "string" ? parsed["status"] : "unknown",
      message: typeof parsed["message"] === "string" ? parsed["message"] : null,
      events: asEvents(parsed["events"]),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read Calendar.";
    return {
      authorized: false,
      status: "error",
      message,
      events: [],
    };
  }
}

export async function listCalendars(): Promise<CalendarListResult> {
  if (process.platform !== "darwin") {
    return {
      authorized: false,
      status: "unsupported",
      message: "Apple Calendar is available on this Mac.",
      calendars: [],
    };
  }
  try {
    const stdout = await runHelper(["--calendars"]);
    const parsed = JSON.parse(stdout) as Record<string, unknown>;
    return {
      authorized: parsed["authorized"] === true,
      status: typeof parsed["status"] === "string" ? parsed["status"] : "unknown",
      message: typeof parsed["message"] === "string" ? parsed["message"] : null,
      calendars: asCalendars(parsed["calendars"]),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not list calendars.";
    return {
      authorized: false,
      status: "error",
      message,
      calendars: [],
    };
  }
}

async function mutate(args: string[], payload?: CalendarWrite): Promise<CalendarMutationResult> {
  if (process.platform !== "darwin") {
    return { ok: false, id: null, message: "Apple Calendar is available on this Mac." };
  }
  try {
    const stdout = await runHelper(args, payload ? JSON.stringify(payload) : undefined);
    const parsed = JSON.parse(stdout) as Record<string, unknown>;
    return {
      ok: parsed["ok"] === true,
      id: typeof parsed["id"] === "string" ? parsed["id"] : null,
      message: typeof parsed["message"] === "string" ? parsed["message"] : null,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update Calendar.";
    return { ok: false, id: null, message };
  }
}

export async function createCalendarEvent(payload: CalendarWrite): Promise<CalendarMutationResult> {
  return mutate(["--create"], payload);
}

export async function updateCalendarEvent(payload: CalendarWrite): Promise<CalendarMutationResult> {
  if (!payload.id) return { ok: false, id: null, message: "Missing event id." };
  return mutate(["--update"], payload);
}

export async function deleteCalendarEvent(id: string): Promise<CalendarMutationResult> {
  if (!id) return { ok: false, id: null, message: "Missing event id." };
  return mutate(["--delete", "--id", id]);
}
