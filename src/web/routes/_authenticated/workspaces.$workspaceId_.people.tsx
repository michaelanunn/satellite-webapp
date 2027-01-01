import { PeoplePage } from "@/features/people/page";
import { createFileRoute } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";
import { SEARCH_MAX } from "@/lib/core/limits";

export const Route = createFileRoute("/_authenticated/workspaces/$workspaceId_/people")({
  validateSearch: (s: Record<string, unknown>): { q?: string } => {
    const q = s["q"];
    return typeof q === "string" && q ? { q: q.slice(0, SEARCH_MAX) } : {};
  },
  head: () => ({
    meta: [{ title: "People — Satellite" }],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: PeoplePage,
});
