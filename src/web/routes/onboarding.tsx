import { OnboardingPage } from "@/features/auth/onboarding-page";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { loadAccountProfile } from "@/lib/account/profile-store";

export const Route = createFileRoute("/onboarding")({
  ssr: false,
  beforeLoad: async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) throw redirect({ to: "/auth" });
    const profile = await loadAccountProfile();
    if (profile.onboardingDone) throw redirect({ to: "/home" });
    return { profile };
  },
  head: () => ({
    meta: [
      { title: "Welcome — Satellite" },
      { name: "description", content: "Add your name to finish setting up your account." },
      { property: "og:title", content: "Welcome — Satellite" },
      {
        property: "og:description",
        content: "Add your name to finish setting up your account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OnboardingPage,
});
