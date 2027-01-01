import { SignupPage } from "@/features/auth/sign-up-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create your account — Satellite" },
      {
        name: "description",
        content: "Create a Satellite account with email or Google.",
      },
      { property: "og:title", content: "Create your account — Satellite" },
      {
        property: "og:description",
        content: "Create a Satellite account with email or Google.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SignupPage,
});
