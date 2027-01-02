import { HomePage } from "@/features/home/page";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";
import { allPeopleQuery, quotesQuery, thoughtsQuery } from "@/lib/queries";
import { companyForSpace } from "@/lib/projects/space-local";

export const Route = createFileRoute("/_authenticated/home")({
  beforeLoad: () => {
    if (companyForSpace("/home")) throw redirect({ to: "/calendar" });
  },
  head: () => ({
    meta: [
      { title: "Home — Satellite" },
      {
        name: "description",
        content: "Unfinished conversations, someone to think of, and your quotes.",
      },
      { property: "og:title", content: "Home — Satellite" },
      {
        property: "og:description",
        content: "Unfinished conversations and the principles you keep in view.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(allPeopleQuery()),
      context.queryClient.ensureQueryData(thoughtsQuery()),
      context.queryClient.ensureQueryData(quotesQuery()),
    ]),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: HomePage,
});
