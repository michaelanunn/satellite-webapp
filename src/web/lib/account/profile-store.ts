import { supabase } from "@/integrations/supabase/client";
import { readAccountPrefs, writeAccountPrefs } from "@/lib/account/account-prefs";
import { getRemoteProfile, ProfileTableMissing, saveRemoteProfile } from "@/lib/api/profile";
import {
  cleanProfileName,
  cleanProfilePhone,
  nameFromMetadata,
  onboardingDoneFromMetadata,
  phoneFromMetadata,
  type AccountProfile,
} from "@/lib/core/profile";

let remoteReady: boolean | null = null;

async function remoteAvailable(): Promise<boolean> {
  if (remoteReady !== null) return remoteReady;
  try {
    await getRemoteProfile(supabase);
    remoteReady = true;
  } catch (error) {
    if (error instanceof ProfileTableMissing) remoteReady = false;
    else throw error;
  }
  return remoteReady;
}

function cacheProfile(profile: AccountProfile): void {
  writeAccountPrefs({
    ...readAccountPrefs(),
    fullName: profile.fullName,
    email: profile.email,
    phone: profile.phone,
  });
}

async function readAuthProfile(): Promise<AccountProfile> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    const local = readAccountPrefs();
    return {
      fullName: cleanProfileName(local.fullName),
      email: local.email,
      phone: cleanProfilePhone(local.phone),
      onboardingDone: false,
    };
  }
  const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
  const email = data.user.email ?? "";
  // What this browser remembers only counts when it is about the same account.
  const cached = readAccountPrefs();
  const local = email && cached.email === email ? cached : { fullName: "", phone: "" };
  return {
    fullName: nameFromMetadata(meta) || cleanProfileName(local.fullName),
    email,
    // An emptied phone number stays empty on every device.
    phone: "phone" in meta ? phoneFromMetadata(meta) : cleanProfilePhone(local.phone),
    onboardingDone: onboardingDoneFromMetadata(meta),
  };
}

export async function loadAccountProfile(): Promise<AccountProfile> {
  const authProfile = await readAuthProfile();
  let profile = authProfile;
  if (await remoteAvailable()) {
    const remote = await getRemoteProfile(supabase);
    if (remote) {
      profile = {
        fullName: remote.fullName || authProfile.fullName,
        email: authProfile.email,
        phone: remote.phone,
        onboardingDone: remote.onboardingDone || authProfile.onboardingDone,
      };
    }
  }
  cacheProfile(profile);
  return profile;
}

export async function needsOnboarding(): Promise<boolean> {
  const profile = await loadAccountProfile();
  return !profile.onboardingDone;
}

export async function saveAccountProfile(input: {
  fullName: string;
  phone: string;
  onboardingDone?: boolean;
}): Promise<AccountProfile> {
  const fullName = cleanProfileName(input.fullName);
  if (!fullName) throw new Error("Enter your full name.");
  const phone = cleanProfilePhone(input.phone);
  const current = await loadAccountProfile();
  const onboardingDone = input.onboardingDone ?? current.onboardingDone ?? true;

  const { data, error } = await supabase.auth.updateUser({
    data: {
      full_name: fullName,
      phone,
      onboarding_done: onboardingDone,
    },
  });
  if (error) throw new Error(error.message);

  if (await remoteAvailable()) {
    await saveRemoteProfile(supabase, { fullName, phone, onboardingDone });
  }

  const profile: AccountProfile = {
    fullName,
    email: data.user?.email ?? current.email,
    phone,
    onboardingDone,
  };
  cacheProfile(profile);
  return profile;
}
