import { ResetPassword } from "@/features/auth/reset-password-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — Satellite" },
      { name: "description", content: "Set a new password for your Satellite account." },
      { property: "og:title", content: "Choose a new password — Satellite" },
      { property: "og:description", content: "Set a new password for your Satellite account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});
