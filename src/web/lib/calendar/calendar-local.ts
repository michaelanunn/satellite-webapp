import type { IEvent, IUser } from "@/features/calendar/interfaces";
import type { TEventColor } from "@/features/calendar/types";
import type { Company } from "@/lib/projects/companies-local";

import { spaceStorageKey } from "@/lib/projects/space-local";

const KEY = "satellite-calendar-v1";
const EVENT = "satellite-calendar";
const PERSONAL_KEY = "satellite-calendar-v2";
const PERSONAL_EVENT = "satellite-calendar-v2-change";
const COLORS: TEventColor[] = ["blue", "green", "red", "yellow", "purple", "orange", "gray"];

const PERSONAL_USER: IUser = {
  id: "satellite-calendar",
  name: "My Calendar",
  picturePath: null,
};

function storageKey(workspaceId: string): string {
  return spaceStorageKey(KEY, workspaceId);
}

function asColor(value: unknown): TEventColor {
  return COLORS.includes(value as TEventColor) ? (value as TEventColor) : "blue";
}

function asUser(value: unknown, fallback: IUser): IUser {
  if (!value || typeof value !== "object") return fallback;
  const row = value as { id?: unknown; name?: unknown; picturePath?: unknown };
  if (typeof row.id !== "string" || typeof row.name !== "string") return fallback;
  return {
    id: row.id,
    name: row.name,
    picturePath: typeof row.picturePath === "string" ? row.picturePath : null,
  };
}

function asEvent(value: unknown, fallbackUser: IUser): IEvent | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Partial<IEvent>;
  if (typeof row.id !== "string" || typeof row.title !== "string") return null;
  if (typeof row.startDate !== "string" || typeof row.endDate !== "string") return null;
  return {
    id: row.id,
    title: row.title,
    startDate: row.startDate,
    endDate: row.endDate,
    color: asColor(row.color),
    description: typeof row.description === "string" ? row.description : "",
    user: asUser(row.user, fallbackUser),
    allDay: Boolean(row.allDay),
  };
}

function read(workspaceId: string, fallbackUser: IUser): IEvent[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(storageKey(workspaceId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { events?: unknown };
    if (!Array.isArray(parsed.events)) return [];
    return parsed.events.flatMap((event) => {
      const next = asEvent(event, fallbackUser);
      return next ? [next] : [];
    });
  } catch {
    return [];
  }
}

function write(workspaceId: string, events: IEvent[]): IEvent[] {
  localStorage.setItem(storageKey(workspaceId), JSON.stringify({ events }));
  window.dispatchEvent(new Event(EVENT));
  return events;
}

export function companyCalendarUser(company: Company): IUser {
  return {
    id: company.workspace.id,
    name: company.name,
    picturePath: null,
  };
}

export function listCompanyCalendarEvents(company: Company): IEvent[] {
  return read(company.workspace.id, companyCalendarUser(company));
}

export function subscribeCompanyCalendar(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function createCompanyCalendarEvent(
  company: Company,
  event: Omit<IEvent, "id">,
): IEvent {
  const saved: IEvent = { ...event, id: crypto.randomUUID() };
  write(company.workspace.id, [saved, ...listCompanyCalendarEvents(company)]);
  return saved;
}

export function saveCompanyCalendarEvent(company: Company, event: IEvent): IEvent {
  const events = listCompanyCalendarEvents(company);
  const index = events.findIndex((item) => item.id === event.id);
  if (index === -1) throw new Error("That event is gone.");
  write(company.workspace.id, [...events.slice(0, index), event, ...events.slice(index + 1)]);
  return event;
}

export function removeCompanyCalendarEvent(company: Company, id: string): void {
  write(
    company.workspace.id,
    listCompanyCalendarEvents(company).filter((event) => event.id !== id),
  );
}

export function clearCompanyCalendar(workspaceId: string): void {
  if (typeof localStorage === "undefined") return;
  localStorage.removeItem(storageKey(workspaceId));
  window.dispatchEvent(new Event(EVENT));
}

export function companyCalendarStorageKey(workspaceId: string): string {
  return storageKey(workspaceId);
}

export function personalCalendarUser(): IUser {
  return PERSONAL_USER;
}

export function listPersonalCalendarEvents(): IEvent[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(PERSONAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { events?: unknown };
    if (!Array.isArray(parsed.events)) return [];
    return parsed.events.flatMap((value) => {
      const event = asEvent(value, PERSONAL_USER);
      return event ? [{ ...event, user: PERSONAL_USER }] : [];
    });
  } catch {
    return [];
  }
}

function writePersonalCalendarEvents(events: IEvent[]): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(PERSONAL_KEY, JSON.stringify({ events }));
  window.dispatchEvent(new Event(PERSONAL_EVENT));
}

export function subscribePersonalCalendar(onChange: () => void): () => void {
  window.addEventListener(PERSONAL_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(PERSONAL_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function savePersonalCalendarEvent(event: IEvent): void {
  const events = listPersonalCalendarEvents();
  const index = events.findIndex((item) => item.id === event.id);
  const saved = { ...event, user: PERSONAL_USER };
  writePersonalCalendarEvents(
    index < 0 ? [saved, ...events] : [...events.slice(0, index), saved, ...events.slice(index + 1)],
  );
}

export function removePersonalCalendarEvent(id: string): void {
  writePersonalCalendarEvents(listPersonalCalendarEvents().filter((event) => event.id !== id));
}
