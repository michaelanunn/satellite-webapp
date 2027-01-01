import { OfficePage } from "@/features/office/page";
import { createFileRoute } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";

export const Route = createFileRoute("/_authenticated/office")({
  head: () => ({
    meta: [{ title: "Office — Satellite" }],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: OfficePage,
});
