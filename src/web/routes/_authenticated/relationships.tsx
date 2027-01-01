import { RelationshipsPage } from "@/features/relationships/page";
import { createFileRoute } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";
import { SEARCH_MAX } from "@/lib/core/limits";
import { allPeopleQuery, groupsQuery, settingsQuery } from "@/lib/queries";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/_authenticated/relationships")({
  validateSearch: (s: Record<string, unknown>): { q?: string; person?: string } => {
    const q = s["q"];
    const person = s["person"];
    return {
      ...(typeof q === "string" && q ? { q: q.slice(0, SEARCH_MAX) } : {}),
      ...(typeof person === "string" && UUID.test(person) ? { person } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "Relationships — Satellite" },
      { name: "description", content: "Everyone you know, by group, at a glance." },
      { property: "og:title", content: "Relationships — Satellite" },
      { property: "og:description", content: "Everyone you know, by group, at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(allPeopleQuery()),
      context.queryClient.ensureQueryData(groupsQuery()),
      context.queryClient.ensureQueryData(settingsQuery()),
    ]),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: RelationshipsPage,
});
