/** Identity fields collected at onboarding and shown in Settings. */

export const PROFILE_NAME_MAX = 120;
export const PROFILE_PHONE_MAX = 40;

const DEMO_FULL_NAME = "Amelia Carter";
const DEMO_EMAIL = "amelia.carter@example.com";
const DEMO_PHONE = "9876543210";

export interface AccountProfile {
  fullName: string;
  email: string;
  phone: string;
  onboardingDone: boolean;
}

export function cleanProfileName(value: unknown): string {
  if (typeof value !== "string") return "";
  const name = value.replace(/\s+/g, " ").trim().slice(0, PROFILE_NAME_MAX);
  return name === DEMO_FULL_NAME ? "" : name;
}

export function cleanProfileEmail(value: unknown): string {
  if (typeof value !== "string") return "";
  const email = value.trim().slice(0, 120);
  return email === DEMO_EMAIL ? "" : email;
}

export function cleanProfilePhone(value: unknown): string {
  if (typeof value !== "string") return "";
  const phone = value.trim().slice(0, PROFILE_PHONE_MAX);
  return phone === DEMO_PHONE ? "" : phone;
}

export function nameFromMetadata(meta: Record<string, unknown> | null | undefined): string {
  if (!meta) return "";
  return (
    cleanProfileName(meta["full_name"]) ||
    cleanProfileName(meta["name"]) ||
    cleanProfileName(meta["fullName"])
  );
}

export function phoneFromMetadata(meta: Record<string, unknown> | null | undefined): string {
  if (!meta) return "";
  return cleanProfilePhone(meta["phone"]);
}

export function onboardingDoneFromMetadata(
  meta: Record<string, unknown> | null | undefined,
): boolean {
  return meta?.["onboarding_done"] === true;
}
