import { MilestonesPage } from "@/features/progress/page";
import { createFileRoute } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";

export const Route = createFileRoute("/_authenticated/milestones")({
  head: () => ({
    meta: [{ title: "Milestones — Satellite" }],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: MilestonesPage,
});
