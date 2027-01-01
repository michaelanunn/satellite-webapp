import { ImageryPage } from "@/features/imagery/page";
import { createFileRoute } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";

export const Route = createFileRoute("/_authenticated/imagery")({
  head: () => ({
    meta: [
      { title: "Imagery — Satellite" },
      { name: "description", content: "Vivid memories, one line at a time." },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ImageryPage,
});
