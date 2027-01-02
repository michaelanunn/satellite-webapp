import { cleanProfileEmail, cleanProfileName, cleanProfilePhone } from "@/lib/core/profile";
import { spaceStorageKey } from "@/lib/projects/space-local";

/** Browser-only account preferences that are not stored on the server. */

export const ACCOUNT_PREFS_KEY = "satellite-account-prefs-v2";
export const ACCOUNT_PHOTO_KEY = "satellite-account-photo-v1";
export const ACCOUNT_PREFS_EVENT = "satellite-account-prefs";

export const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
] as const;

export const CURRENCIES = [
  { value: "USD", label: "US Dollar (USD)" },
  { value: "EUR", label: "Euro (EUR)" },
  { value: "GBP", label: "British Pound (GBP)" },
  { value: "CAD", label: "Canadian Dollar (CAD)" },
] as const;

export const TIMEZONES = [
  {
    value: "utc-8",
    label: "(UTC-08:00) Pacific Time — Los Angeles",
    zone: "America/Los_Angeles",
  },
  {
    value: "utc-7",
    label: "(UTC-07:00) Mountain Time — Denver",
    zone: "America/Denver",
  },
  {
    value: "utc-6",
    label: "(UTC-06:00) Central Time — Chicago",
    zone: "America/Chicago",
  },
  {
    value: "utc-5",
    label: "(UTC-05:00) Eastern Time — New York",
    zone: "America/New_York",
  },
  {
    value: "utc+0",
    label: "(UTC+00:00) Greenwich Mean Time — London",
    zone: "Europe/London",
  },
  {
    value: "utc+1",
    label: "(UTC+01:00) Central European Time — Paris",
    zone: "Europe/Paris",
  },
] as const;

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const RISK_PROFILES = [
  { value: "conservative", label: "Conservative" },
  { value: "moderate", label: "Moderate" },
  { value: "aggressive", label: "Aggressive" },
] as const;

export interface AccountPrefs {
  language: string;
  currency: string;
  timezone: string;
  fiscalYearStart: string;
  fullName: string;
  email: string;
  phone: string;
  riskProfile: string;
  twoFactor: boolean;
  pinLock: boolean;
  dataSharing: boolean;
}

export const DEFAULT_ACCOUNT_PREFS: AccountPrefs = {
  language: "en",
  currency: "USD",
  timezone: "utc-5",
  fiscalYearStart: "January",
  fullName: "",
  email: "",
  phone: "",
  riskProfile: "moderate",
  twoFactor: true,
  pinLock: false,
  dataSharing: true,
};

function asString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function parseAccountPrefs(raw: unknown): AccountPrefs {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_ACCOUNT_PREFS };
  const row = raw as Partial<AccountPrefs>;
  return {
    language: LANGUAGES.some((item) => item.value === row.language)
      ? (row.language as string)
      : DEFAULT_ACCOUNT_PREFS.language,
    currency: CURRENCIES.some((item) => item.value === row.currency)
      ? (row.currency as string)
      : DEFAULT_ACCOUNT_PREFS.currency,
    timezone: TIMEZONES.some((item) => item.value === row.timezone)
      ? (row.timezone as string)
      : DEFAULT_ACCOUNT_PREFS.timezone,
    fiscalYearStart: MONTHS.includes(row.fiscalYearStart as (typeof MONTHS)[number])
      ? (row.fiscalYearStart as string)
      : DEFAULT_ACCOUNT_PREFS.fiscalYearStart,
    fullName: cleanProfileName(asString(row.fullName, DEFAULT_ACCOUNT_PREFS.fullName)),
    email: cleanProfileEmail(asString(row.email, DEFAULT_ACCOUNT_PREFS.email)),
    phone: cleanProfilePhone(asString(row.phone, DEFAULT_ACCOUNT_PREFS.phone)),
    riskProfile: RISK_PROFILES.some((item) => item.value === row.riskProfile)
      ? (row.riskProfile as string)
      : DEFAULT_ACCOUNT_PREFS.riskProfile,
    twoFactor: asBool(row.twoFactor, DEFAULT_ACCOUNT_PREFS.twoFactor),
    pinLock: asBool(row.pinLock, false),
    dataSharing: asBool(row.dataSharing, DEFAULT_ACCOUNT_PREFS.dataSharing),
  };
}

function readPrefsKey(key: string): AccountPrefs {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return parseAccountPrefs(null);
    return parseAccountPrefs(JSON.parse(raw));
  } catch {
    return parseAccountPrefs(null);
  }
}

export function readAccountPrefs(): AccountPrefs {
  const personal = readPrefsKey(ACCOUNT_PREFS_KEY);
  const spaceKey = spaceStorageKey(ACCOUNT_PREFS_KEY);
  if (spaceKey === ACCOUNT_PREFS_KEY) return personal;
  const space = localStorage.getItem(spaceKey) ? readPrefsKey(spaceKey) : personal;
  return {
    ...personal,
    language: space.language,
    currency: space.currency,
    timezone: space.timezone,
    fiscalYearStart: space.fiscalYearStart,
    dataSharing: space.dataSharing,
  };
}

/** The time zone chosen in Settings, by name so that daylight saving is followed. */
export function accountTimeZone(): string {
  const chosen = readAccountPrefs().timezone;
  return TIMEZONES.find((item) => item.value === chosen)?.zone ?? "America/New_York";
}

export function writeAccountPrefs(prefs: AccountPrefs): void {
  const next = parseAccountPrefs(prefs);
  const personal = readPrefsKey(ACCOUNT_PREFS_KEY);
  const spaceKey = spaceStorageKey(ACCOUNT_PREFS_KEY);
  localStorage.setItem(
    ACCOUNT_PREFS_KEY,
    JSON.stringify(
      parseAccountPrefs({
        ...personal,
        fullName: next.fullName,
        email: next.email,
        phone: next.phone,
        riskProfile: next.riskProfile,
        twoFactor: next.twoFactor,
        pinLock: next.pinLock,
        ...(spaceKey === ACCOUNT_PREFS_KEY
          ? {
              language: next.language,
              currency: next.currency,
              timezone: next.timezone,
              fiscalYearStart: next.fiscalYearStart,
              dataSharing: next.dataSharing,
            }
          : {}),
      }),
    ),
  );
  if (spaceKey !== ACCOUNT_PREFS_KEY) {
    localStorage.setItem(
      spaceKey,
      JSON.stringify(
        parseAccountPrefs({
          ...next,
          fullName: personal.fullName,
          email: personal.email,
          phone: personal.phone,
        }),
      ),
    );
  }
  window.dispatchEvent(new Event(ACCOUNT_PREFS_EVENT));
}

export function readAccountPhoto(): string | null {
  try {
    const raw = localStorage.getItem(ACCOUNT_PHOTO_KEY);
    return raw && raw.startsWith("data:image/") ? raw : null;
  } catch {
    return null;
  }
}

export function initialsFrom(name: string, email: string): string {
  const source = name.trim() || email.trim();
  if (!source) return "S";
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  const letters = (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "");
  return letters.toUpperCase() || source[0]!.toUpperCase();
}
