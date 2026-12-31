import { createFileRoute, redirect } from "@tanstack/react-router";

// Debrief is gone; its address leads to Relationships.
export const Route = createFileRoute("/_authenticated/debrief")({
  beforeLoad: () => {
    throw redirect({ to: "/relationships", replace: true });
  },
});
