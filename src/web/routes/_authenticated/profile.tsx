import { ProfilePage } from "@/features/account/profile-page";
import { createFileRoute } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [{ title: "Profile — Satellite" }],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ProfilePage,
});
