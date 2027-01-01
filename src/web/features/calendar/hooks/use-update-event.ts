import { useCalendar } from "@/features/calendar/contexts/calendar-context";
import type { IEvent } from "@/features/calendar/interfaces";

export function useUpdateEvent() {
  const { saveEvent, setLocalEvents } = useCalendar();

  const updateEvent = (event: IEvent) => {
    const newEvent: IEvent = {
      ...event,
      startDate: new Date(event.startDate).toISOString(),
      endDate: new Date(event.endDate).toISOString(),
    };
    setLocalEvents((prev) => {
      const index = prev.findIndex((item) => item.id === event.id);
      if (index === -1) return prev;
      return [...prev.slice(0, index), newEvent, ...prev.slice(index + 1)];
    });
    void saveEvent(newEvent);
  };

  return { updateEvent };
}
