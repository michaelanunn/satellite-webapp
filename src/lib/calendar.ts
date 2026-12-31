export interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  calendar: string;
  calendarId: string;
  color: string;
  location: string | null;
  notes: string;
}

export interface CalendarWeekResult {
  authorized: boolean;
  status: string;
  message: string | null;
  events: CalendarEvent[];
}

export interface CalendarInfo {
  id: string;
  title: string;
  color: string;
  writable: boolean;
}

export interface CalendarListResult {
  authorized: boolean;
  status: string;
  message: string | null;
  calendars: CalendarInfo[];
}

export interface CalendarWrite {
  id?: string;
  title: string;
  start: string;
  end: string;
  allDay?: boolean;
  calendarId?: string;
  notes?: string;
  location?: string | null;
}

export interface CalendarMutationResult {
  ok: boolean;
  id: string | null;
  message: string | null;
}
