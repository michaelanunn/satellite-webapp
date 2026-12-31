import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/quantified-self/")({
  beforeLoad: () => {
    throw redirect({ to: "/quantified-self/micro" });
  },
});
