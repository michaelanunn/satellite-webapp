import { ProjectsPage } from "@/features/projects/page";
import { createFileRoute } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";
import { allPeopleQuery, goalsQuery, goalThoughtsQuery, settingsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/projects")({
  head: () => ({
    meta: [
      { title: "Projects — Satellite" },
      { name: "description", content: "The dreams you have and the people you build them with." },
      { property: "og:title", content: "Projects — Satellite" },
      {
        property: "og:description",
        content: "The dreams you have and the people you build them with.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(goalsQuery()),
      context.queryClient.ensureQueryData(allPeopleQuery()),
      context.queryClient.ensureQueryData(settingsQuery()),
      context.queryClient.ensureQueryData(goalThoughtsQuery()),
    ]),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ProjectsPage,
});
