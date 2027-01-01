import { AuthPage } from "@/features/auth/sign-in-page";
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { mode?: "sign-up" } =>
    search["mode"] === "sign-up" ? { mode: "sign-up" } : {},
  beforeLoad: ({ search }) => {
    if (search.mode === "sign-up") throw redirect({ to: "/signup" });
  },
  head: () => ({
    meta: [
      { title: "Sign in — Satellite" },
      { name: "description", content: "Sign in to your private index cards with email or Google." },
      { property: "og:title", content: "Sign in — Satellite" },
      {
        property: "og:description",
        content: "Sign in to your private index cards with email or Google.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});
