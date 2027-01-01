import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { AccountSettings } from "@/features/settings/account-settings";
import { supabase } from "@/integrations/supabase/client";

const routeApi = getRouteApi("/_authenticated/settings");

export function SettingsPage() {
  const { section } = routeApi.useSearch();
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
