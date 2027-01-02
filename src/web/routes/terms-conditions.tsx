import { PolicyPage } from "@/features/landing/policy-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/terms-conditions")({
  head: () => ({ meta: [{ title: "Terms and Conditions — Satellite" }] }),
  component: () => <PolicyPage kind="terms" />,
});
