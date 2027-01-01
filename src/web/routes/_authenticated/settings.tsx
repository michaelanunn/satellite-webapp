import { SettingsPage } from "@/features/settings/page";
import { createFileRoute } from "@tanstack/react-router";
import { isSettingsSection, type SettingsSection } from "@/features/settings/sections";
import { RouteError, RouteNotFound } from "@/components/shared/route-states";

interface SettingsSearch {
  section: SettingsSection;
}

export const Route = createFileRoute("/_authenticated/settings")({
  validateSearch: (search: Record<string, unknown>): SettingsSearch => ({
    section: isSettingsSection(search["section"]) ? search["section"] : "general",
  }),
  head: () => ({
    meta: [
      { title: "Settings" },
      {
        name: "description",
        content: "Profile, security, notifications, and privacy for your account.",
      },
      { property: "og:title", content: "Settings" },
      {
        property: "og:description",
        content: "Profile, security, notifications, and privacy for your account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: SettingsPage,
});
