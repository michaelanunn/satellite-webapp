import type { IEvent, IUser } from "@/features/calendar/interfaces";
import type { TEventColor } from "@/features/calendar/types";
import type { CalendarEvent, CalendarInfo } from "@/lib/calendar/calendar";

export function colorFromHex(hex: string): TEventColor {
  const value = hex.replace("#", "");
  if (value.length < 6) return "blue";
  const r = Number.parseInt(value.slice(0, 2), 16) / 255;
  const g = Number.parseInt(value.slice(2, 4), 16) / 255;
  const b = Number.parseInt(value.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta < 0.08) return "gray";
  let hue = 0;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  hue *= 60;
  if (hue < 0) hue += 360;
  if (hue < 20 || hue >= 340) return "red";
  if (hue < 45) return "orange";
  if (hue < 70) return "yellow";
  if (hue < 160) return "green";
  if (hue < 255) return "blue";
  if (hue < 310) return "purple";
  return "red";
}

export function calendarsToUsers(calendars: CalendarInfo[]): IUser[] {
  return [...calendars]
    .sort((a, b) => Number(b.writable) - Number(a.writable) || a.title.localeCompare(b.title))
    .map((calendar) => ({
      id: calendar.id,
      name: calendar.title,
      picturePath: null,
    }));
}

export function eventsToMacro(events: CalendarEvent[], users: IUser[]): IEvent[] {
  const byId = new Map(users.map((user) => [user.id, user]));
  return events.map((event) => {
    const user =
      byId.get(event.calendarId) ??
      ({
        id: event.calendarId || event.calendar,
        name: event.calendar || "Calendar",
        picturePath: null,
      } satisfies IUser);
    return {
      id: event.id,
      title: event.title || "Untitled",
      startDate: event.start,
      endDate: event.end,
      color: colorFromHex(event.color),
      description: event.notes,
      user,
      allDay: event.allDay,
    };
  });
}

export function yearRange(year: number): { start: string; end: string } {
  return {
    start: `${year - 1}-01-01`,
    end: `${year + 2}-01-01`,
  };
}
