import { createFileRoute } from "@tanstack/react-router";
import { CompaniesSection } from "@/components/companies-section";
import { RouteError, RouteNotFound } from "@/components/route-states";

export const Route = createFileRoute("/_authenticated/companies")({
  head: () => ({
    meta: [
      { title: "Companies — Satellite" },
      { name: "description", content: "Companies and the workspace created for each one." },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: CompaniesPage,
});

function CompaniesPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-2">
      <div>
        <h1 className="font-display text-3xl tracking-tight">Companies</h1>
      </div>
      <CompaniesSection heading={false} />
    </div>
  );
}
