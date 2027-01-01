import { createFileRoute, redirect } from "@tanstack/react-router";

// Audit is gone; its address leads to Relationships.
export const Route = createFileRoute("/_authenticated/audit")({
  beforeLoad: () => {
    throw redirect({ to: "/relationships", replace: true });
  },
});
