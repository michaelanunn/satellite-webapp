import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { AppShell } from "@/features/layout/app-shell";
import { WorkSync } from "@/features/layout/work-sync";
import { PersonPanelProvider } from "@/features/relationships/person-panel";
import { supabase } from "@/integrations/supabase/client";
import { needsOnboarding } from "@/lib/account/profile-store";

// Everything under this folder needs a signed-in user. The session lives in the
// browser, so this subtree renders on the client only.
function AuthPending() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 text-sm text-muted-foreground">
      Loading Satellite…
    </div>
  );
}

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  pendingMs: 0,
  pendingComponent: AuthPending,
  beforeLoad: async () => {
    // getSession waits for client init, including the OAuth PKCE code exchange.
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) throw redirect({ to: "/auth" });
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    if (await needsOnboarding()) throw redirect({ to: "/onboarding" });
    return { user: { id: data.user.id, email: data.user.email ?? "" } };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { user } = Route.useRouteContext();
  return (
    <PersonPanelProvider>
      <WorkSync key={user.id} user={user} />
      <AppShell email={user.email}>
        <Outlet />
      </AppShell>
    </PersonPanelProvider>
  );
}
