import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { AccountSettings } from "@/components/account-settings";
import { isSettingsSection, type SettingsSection } from "@/components/account-settings/sections";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { supabase } from "@/integrations/supabase/client";

interface SettingsSearch {
  section: SettingsSection;
}

export const Route = createFileRoute("/_authenticated/settings")({
  validateSearch: (search: Record<string, unknown>): SettingsSearch => ({
    section: isSettingsSection(search["section"]) ? search["section"] : "general",
  }),
  head: () => ({
    meta: [
      { title: "Settings — Satellite" },
      {
        name: "description",
        content: "Profile, security, notifications, and privacy for your account.",
      },
      { property: "og:title", content: "Settings — Satellite" },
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

function SettingsPage() {
  const { section } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <AccountSettings
      section={section}
      onSectionChange={(next) => navigate({ to: "/settings", search: { section: next } })}
      onSignOut={() => void signOut()}
    />
  );
}
