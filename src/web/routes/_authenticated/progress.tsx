import { ProgressPage } from "@/features/progress/page";
import { createFileRoute } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";

export const Route = createFileRoute("/_authenticated/progress")({
  head: () => ({
    meta: [{ title: "Progress — Satellite" }],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ProgressPage,
});
