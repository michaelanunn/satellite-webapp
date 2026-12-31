import { createFileRoute, redirect } from "@tanstack/react-router";

// Queue is gone; its address leads to Relationships.
export const Route = createFileRoute("/_authenticated/queue")({
  beforeLoad: () => {
    throw redirect({ to: "/relationships", replace: true });
  },
});
