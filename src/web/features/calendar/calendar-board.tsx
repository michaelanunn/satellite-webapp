import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ClientContainer } from "@/features/calendar/components/client-container";
import { CalendarProvider } from "@/features/calendar/contexts/calendar-context";
import type { IEvent } from "@/features/calendar/interfaces";
import type { TCalendarView } from "@/features/calendar/types";
import { calendarsToUsers, eventsToMacro, yearRange } from "@/lib/calendar/calendar-macro";
import {
  createAppleCalendarEvent,
  deleteAppleCalendarEvent,
  getCalendarList,
  getCalendarWeek,
  updateAppleCalendarEvent,
} from "@/lib/calendar/calendar.functions";

export function CalendarBoard({ initialView = "month" }: { initialView?: TCalendarView }) {
  const queryClient = useQueryClient();
  const [view, setView] = useState<TCalendarView>(initialView);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const range = yearRange(year);

  const fetchWeek = useServerFn(getCalendarWeek);
  const fetchCalendars = useServerFn(getCalendarList);
  const createEventFn = useServerFn(createAppleCalendarEvent);
  const updateEventFn = useServerFn(updateAppleCalendarEvent);
  const deleteEventFn = useServerFn(deleteAppleCalendarEvent);

  const calendarsQuery = useQuery({
    queryKey: ["calendar-list"],
    queryFn: () => fetchCalendars(),
  });
  const eventsQuery = useQuery({
    queryKey: ["calendar-range", range.start, range.end],
    queryFn: () => fetchWeek({ data: range }),
  });

  const users = useMemo(
    () => calendarsToUsers(calendarsQuery.data?.calendars ?? []),
    [calendarsQuery.data?.calendars],
  );
  const events = useMemo(
    () => eventsToMacro(eventsQuery.data?.events ?? [], users),
    [eventsQuery.data?.events, users],
  );

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["calendar-range"] }),
      queryClient.invalidateQueries({ queryKey: ["calendar-week"] }),
      queryClient.invalidateQueries({ queryKey: ["calendar-list"] }),
    ]);
  };

  const createEvent = async (event: Omit<IEvent, "id">) => {
    const result = await createEventFn({
      data: {
        title: event.title,
        start: event.startDate,
        end: event.endDate,
        allDay: event.allDay ?? false,
        calendarId: event.user.id,
        notes: event.description,
      },
    });
    if (!result.ok) {
      toast.error(result.message ?? "Could not create the event.");
      throw new Error(result.message ?? "Could not create the event.");
    }
    await refresh();
  };

  const saveEvent = async (event: IEvent) => {
    const result = await updateEventFn({
      data: {
        id: event.id,
        title: event.title,
        start: event.startDate,
        end: event.endDate,
        allDay: event.allDay ?? false,
        calendarId: event.user.id,
        notes: event.description,
      },
    });
    if (!result.ok) {
      toast.error(result.message ?? "Could not update the event.");
      await refresh();
      return;
    }
    await refresh();
  };

  const removeEvent = async (id: string) => {
    const result = await deleteEventFn({ data: { id } });
    if (!result.ok) {
      toast.error(result.message ?? "Could not delete the event.");
      return;
    }
    await refresh();
  };

  const unauthorized =
    (calendarsQuery.data && !calendarsQuery.data.authorized) ||
    (eventsQuery.data && !eventsQuery.data.authorized);
  const message =
    calendarsQuery.data?.message ??
    eventsQuery.data?.message ??
    "Allow Calendar access to show events.";

  if (calendarsQuery.isLoading || eventsQuery.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading Calendar…</p>;
  }

  if (unauthorized) {
    return <p className="text-sm text-muted-foreground">{message}</p>;
  }

  if (calendarsQuery.isError || eventsQuery.isError) {
    return <p className="text-sm text-muted-foreground">Could not load Calendar.</p>;
  }

  return (
    <CalendarProvider
      users={users}
      events={events}
      view={view}
      setView={setView}
      createEvent={createEvent}
      saveEvent={saveEvent}
      removeEvent={removeEvent}
      onSelectedDateChange={(date) => setYear(date.getFullYear())}
    >
      <ClientContainer view={view} />
    </CalendarProvider>
  );
}
