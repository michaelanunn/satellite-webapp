import { CalendarPage } from "@/features/calendar/page";
import { createFileRoute } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({
    meta: [
      { title: "Calendar — Satellite" },
      {
        name: "description",
        content: "Apple Calendar in day, week, month, year, and agenda views.",
      },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: CalendarPage,
});
