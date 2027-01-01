import { EconomicsRoute } from "@/features/economics/page";
import { createFileRoute } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";
import {
  allPeopleQuery,
  economyEntriesQuery,
  economyProfileQuery,
  economySpansQuery,
  bankQuery,
  goalsQuery,
  groupsQuery,
} from "@/lib/queries";

type EconomicsView = "spending" | "rings";

interface EconomicsSearch {
  view: EconomicsView;
}

export const Route = createFileRoute("/_authenticated/economics")({
  validateSearch: (search: Record<string, unknown>): EconomicsSearch => ({
    view: search["view"] === "rings" ? "rings" : "spending",
  }),
  head: () => ({
    meta: [
      { title: "Economics — Satellite" },
      {
        name: "description",
        content: "Spending from linked banks, plus year rings for projects and people.",
      },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(economySpansQuery()),
      context.queryClient.ensureQueryData(economyEntriesQuery()),
      context.queryClient.ensureQueryData(economyProfileQuery()),
      context.queryClient.ensureQueryData(allPeopleQuery()),
      context.queryClient.ensureQueryData(groupsQuery()),
      context.queryClient.ensureQueryData(goalsQuery()),
      context.queryClient.ensureQueryData(bankQuery()),
    ]),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: EconomicsRoute,
});
