import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { CalendarWrite } from "@/lib/calendar/calendar";

export const getCalendarWeek = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((data: { start: string; end: string }) => data)
  .handler(async ({ data }) => {
    const calendar = await import("@/lib/calendar/calendar.server");
    return calendar.readCalendarWeek(data.start, data.end);
  });

export const getCalendarList = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const calendar = await import("@/lib/calendar/calendar.server");
    return calendar.listCalendars();
  });

export const createAppleCalendarEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: CalendarWrite) => data)
  .handler(async ({ data }) => {
    const calendar = await import("@/lib/calendar/calendar.server");
    return calendar.createCalendarEvent(data);
  });

export const updateAppleCalendarEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: CalendarWrite) => data)
  .handler(async ({ data }) => {
    const calendar = await import("@/lib/calendar/calendar.server");
    return calendar.updateCalendarEvent(data);
  });

export const deleteAppleCalendarEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const calendar = await import("@/lib/calendar/calendar.server");
    return calendar.deleteCalendarEvent(data.id);
  });
