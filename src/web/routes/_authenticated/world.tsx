import { WorldPage } from "@/features/world/page";
import { createFileRoute } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";
import {
  allPeopleQuery,
  connectionsQuery,
  goalsQuery,
  groupsQuery,
  settingsQuery,
  spotsQuery,
  terrainQuery,
} from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/world")({
  head: () => ({
    meta: [
      { title: "World — Satellite" },
      {
        name: "description",
        content: "The ecosystems of people you know, and how they connect.",
      },
      { property: "og:title", content: "World — Satellite" },
      {
        property: "og:description",
        content: "The ecosystems of people you know, and how they connect.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(allPeopleQuery()),
      context.queryClient.ensureQueryData(groupsQuery()),
      context.queryClient.ensureQueryData(connectionsQuery()),
      context.queryClient.ensureQueryData(goalsQuery()),
      context.queryClient.ensureQueryData(terrainQuery()),
      context.queryClient.ensureQueryData(spotsQuery()),
      context.queryClient.ensureQueryData(settingsQuery()),
    ]),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: WorldPage,
});
