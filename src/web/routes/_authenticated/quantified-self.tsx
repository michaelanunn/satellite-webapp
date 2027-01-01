import { createFileRoute, Outlet } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";

export const Route = createFileRoute("/_authenticated/quantified-self")({
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: QuantifiedSelfLayout,
});

function QuantifiedSelfLayout() {
  return <Outlet />;
}
