import { Link, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { PROFILE_NAME_MAX, PROFILE_PHONE_MAX } from "@/lib/core/profile";
import { loadAccountProfile, saveAccountProfile } from "@/lib/profile-store";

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

function OnboardingPage() {
  const navigate = useNavigate();
  const { profile } = Route.useRouteContext();
  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setFullName(profile.fullName);
    setPhone(profile.phone);
  }, [profile.fullName, profile.phone]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveAccountProfile({ fullName, phone, onboardingDone: true });
      navigate({ to: "/home", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save your profile.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-12">
      <Link to="/" aria-label="Satellite" className="mb-6 flex items-center justify-center">
        <BrandMark className="h-10 w-auto" />
      </Link>
      <div className="index-card p-6">
        <h1 className="font-display text-2xl">Welcome</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Tell us your name so your account shows the right details. Phone is optional.
        </p>
        <form onSubmit={onSubmit} className="mt-5 grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="onboarding-full-name">Full name</Label>
            <Input
              id="onboarding-full-name"
              autoComplete="name"
              required
              maxLength={PROFILE_NAME_MAX}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="bg-card"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="onboarding-email">Email</Label>
            <Input
              id="onboarding-email"
              type="email"
              value={profile.email}
              readOnly
              className="bg-card"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="onboarding-phone">Phone (optional)</Label>
            <Input
              id="onboarding-phone"
              type="tel"
              autoComplete="tel"
              maxLength={PROFILE_PHONE_MAX}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="bg-card"
            />
          </div>
          <Button type="submit" disabled={busy}>
            {busy ? "One moment…" : "Continue"}
          </Button>
        </form>
      </div>
    </main>
  );
}
