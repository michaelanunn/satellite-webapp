import { Landing } from "@/features/landing/page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Satellite — the people in your orbit" },
      {
        name: "description",
        content:
          "A private place for the people you keep, the work you share, a year of time and money, daily habits, and the memories worth holding.",
      },
      {
        property: "og:title",
        content: "Satellite — the people in your orbit",
      },
      {
        property: "og:description",
        content:
          "A private place for the people you keep, the work you share, a year of time and money, daily habits, and the memories worth holding.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Landing,
});
