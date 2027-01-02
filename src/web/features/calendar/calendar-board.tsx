import { useEffect, useMemo, useState } from "react";
import { ClientContainer } from "@/features/calendar/components/client-container";
import { CalendarProvider } from "@/features/calendar/contexts/calendar-context";
import type { IEvent } from "@/features/calendar/interfaces";
import type { TCalendarView } from "@/features/calendar/types";
import {
  listPersonalCalendarEvents,
  personalCalendarUser,
  removePersonalCalendarEvent,
  savePersonalCalendarEvent,
  subscribePersonalCalendar,
} from "@/lib/calendar/calendar-local";

const CALENDAR_USER = personalCalendarUser();

export function CalendarBoard({ initialView = "month" }: { initialView?: TCalendarView }) {
  const [view, setView] = useState<TCalendarView>(initialView);
  const users = useMemo(() => [CALENDAR_USER], []);
  const [events, setEvents] = useState<IEvent[]>([]);

  useEffect(() => {
    const syncEvents = () => setEvents(listPersonalCalendarEvents());
    syncEvents();
    return subscribePersonalCalendar(syncEvents);
  }, []);

  const createEvent = async (event: Omit<IEvent, "id">) => {
    savePersonalCalendarEvent({ ...event, id: crypto.randomUUID(), user: CALENDAR_USER });
  };

  const saveEvent = async (event: IEvent) => {
    savePersonalCalendarEvent({ ...event, user: CALENDAR_USER });
  };

  const removeEvent = async (id: string) => {
    removePersonalCalendarEvent(id);
  };

  return (
    <CalendarProvider
      users={users}
      events={events}
      view={view}
      setView={setView}
      createEvent={createEvent}
      saveEvent={saveEvent}
      removeEvent={removeEvent}
    >
      <ClientContainer view={view} />
    </CalendarProvider>
  );
}
