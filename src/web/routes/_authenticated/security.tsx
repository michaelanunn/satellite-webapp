import { SecurityPage } from "@/features/account/security-page";
import { createFileRoute } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";

export const Route = createFileRoute("/_authenticated/security")({
  head: () => ({
    meta: [{ title: "Security — Satellite" }],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: SecurityPage,
});
