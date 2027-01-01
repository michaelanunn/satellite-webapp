import { WorkspacePage } from "@/features/projects/workspace-page";
import { createFileRoute } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";

export const Route = createFileRoute("/_authenticated/workspaces/$workspaceId")({
  head: () => ({
    meta: [{ title: "Workspace — Satellite" }],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: WorkspacePage,
});
