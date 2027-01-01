import { cleanProfileName, cleanProfilePhone, type AccountProfile } from "@/lib/core/profile";
import { fail, type Db } from "./client";

function missingTable(error: { message?: string; code?: string } | null): boolean {
  const message = error?.message ?? "";
  return (
    error?.code === "42P01" ||
    error?.code === "PGRST205" ||
    /profiles/i.test(message) ||
    /schema cache/i.test(message)
  );
}

export class ProfileTableMissing extends Error {
  constructor() {
    super("Profile table is not in the database yet.");
    this.name = "ProfileTableMissing";
  }
}

export async function getRemoteProfile(
  db: Db,
): Promise<Pick<AccountProfile, "fullName" | "phone" | "onboardingDone"> | null> {
  const { data, error } = await db
    .from("profiles")
    .select("full_name,phone,onboarding_done")
    .maybeSingle();
  if (error) {
    if (missingTable(error)) throw new ProfileTableMissing();
    fail("Could not load your profile", error);
  }
  if (!data) return null;
  return {
    fullName: cleanProfileName(data.full_name),
    phone: cleanProfilePhone(data.phone),
    onboardingDone: data.onboarding_done === true,
  };
}

export async function saveRemoteProfile(
  db: Db,
  profile: Pick<AccountProfile, "fullName" | "phone" | "onboardingDone">,
): Promise<void> {
  const { error } = await db.from("profiles").upsert(
    {
      full_name: cleanProfileName(profile.fullName),
      phone: cleanProfilePhone(profile.phone),
      onboarding_done: profile.onboardingDone,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) {
    if (missingTable(error)) throw new ProfileTableMissing();
    fail("Could not save your profile", error);
  }
}
