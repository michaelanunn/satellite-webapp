import { QuantifiedSelfPage } from "@/features/quantified-self/page";
import { createFileRoute } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";

export const Route = createFileRoute("/_authenticated/quantified-self/micro")({
  head: () => ({
    meta: [
      { title: "Quantified Self — Satellite" },
      {
        name: "description",
        content: "Food, actions, milestones, daily habits, and a journal.",
      },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: QuantifiedSelfPage,
});
