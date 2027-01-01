import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/quantified-self/macro")({
  beforeLoad: () => {
    throw redirect({ to: "/calendar" });
  },
});
