import { PolicyPage } from "@/features/landing/policy-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({ meta: [{ title: "Privacy Policy — Satellite" }] }),
  component: () => <PolicyPage kind="privacy" />,
});
