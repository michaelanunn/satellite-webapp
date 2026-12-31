import { createFileRoute } from "@tanstack/react-router";
import { QuantifiedSelfMacro } from "@/components/quantified-self-macro";
import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";

export const Route = createFileRoute("/_authenticated/quantified-self/macro")({
  head: () => ({
    meta: [
      { title: "Macro — Quantified Self — Satellite" },
      {
        name: "description",
        content: "Apple Calendar in day, week, month, year, and agenda views.",
      },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: MacroPage,
});

function MacroPage() {
  return (
    <>
      <PageHeader title="Macro" lead="" size="sm" />
      <QuantifiedSelfMacro />
    </>
  );
}
