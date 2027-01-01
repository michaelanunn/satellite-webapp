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
  { value: "utc-8", label: "(UTC-08:00) Pacific Time — Los Angeles" },
  { value: "utc-7", label: "(UTC-07:00) Mountain Time — Denver" },
  { value: "utc-6", label: "(UTC-06:00) Central Time — Chicago" },
  { value: "utc-5", label: "(UTC-05:00) Eastern Time — New York" },
  { value: "utc+0", label: "(UTC+00:00) Greenwich Mean Time — London" },
  { value: "utc+1", label: "(UTC+01:00) Central European Time — Paris" },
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

export const NOTIFY_CHANNELS = ["email", "push", "sms"] as const;
export type NotifyChannel = (typeof NOTIFY_CHANNELS)[number];

export const NOTIFY_CATEGORIES = [
  {
    id: "transactions",
    label: "Transactions",
    description: "New charges, transfers and pending payments",
  },
  {
    id: "budgets",
    label: "Budgets & Goals",
    description: "Budget limits reached and savings goal milestones",
  },
  {
    id: "security",
    label: "Security Alerts",
    description: "Suspicious activity and new device sign-ins",
  },
  {
    id: "bills",
    label: "Bill Reminders",
    description: "Upcoming and overdue bill payments",
  },
  {
    id: "product",
    label: "Product Updates",
    description: "New features, tips and product announcements",
  },
] as const;

export type NotifyCategoryId = (typeof NOTIFY_CATEGORIES)[number]["id"];

export interface ChannelPrefs {
  email: boolean;
  push: boolean;
  sms: boolean;
}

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
  quietHours: boolean;
  quietFrom: string;
  quietTo: string;
  notifications: Record<NotifyCategoryId, ChannelPrefs>;
}

const DEFAULT_CHANNELS: Record<NotifyCategoryId, ChannelPrefs> = {
  transactions: { email: true, push: true, sms: false },
  budgets: { email: true, push: true, sms: false },
  security: { email: true, push: true, sms: true },
  bills: { email: true, push: false, sms: false },
  product: { email: false, push: false, sms: false },
};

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
  quietHours: true,
  quietFrom: "22:00",
  quietTo: "07:00",
  notifications: DEFAULT_CHANNELS,
};

function asString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function asChannels(value: unknown, fallback: ChannelPrefs): ChannelPrefs {
  if (!value || typeof value !== "object") return fallback;
  const row = value as Partial<ChannelPrefs>;
  return {
    email: asBool(row.email, fallback.email),
    push: asBool(row.push, fallback.push),
    sms: asBool(row.sms, fallback.sms),
  };
}

export function parseAccountPrefs(raw: unknown): AccountPrefs {
  if (!raw || typeof raw !== "object")
    return { ...DEFAULT_ACCOUNT_PREFS, notifications: { ...DEFAULT_CHANNELS } };
  const row = raw as Partial<AccountPrefs>;
  const notes = row.notifications && typeof row.notifications === "object" ? row.notifications : {};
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
    quietHours: asBool(row.quietHours, DEFAULT_ACCOUNT_PREFS.quietHours),
    quietFrom: asString(row.quietFrom, DEFAULT_ACCOUNT_PREFS.quietFrom).slice(0, 5),
    quietTo: asString(row.quietTo, DEFAULT_ACCOUNT_PREFS.quietTo).slice(0, 5),
    notifications: {
      transactions: asChannels(
        (notes as Record<string, unknown>)["transactions"],
        DEFAULT_CHANNELS.transactions,
      ),
      budgets: asChannels((notes as Record<string, unknown>)["budgets"], DEFAULT_CHANNELS.budgets),
      security: asChannels(
        (notes as Record<string, unknown>)["security"],
        DEFAULT_CHANNELS.security,
      ),
      bills: asChannels((notes as Record<string, unknown>)["bills"], DEFAULT_CHANNELS.bills),
      product: asChannels((notes as Record<string, unknown>)["product"], DEFAULT_CHANNELS.product),
    },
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

export function writeAccountPhoto(dataUrl: string | null): void {
  if (!dataUrl) localStorage.removeItem(ACCOUNT_PHOTO_KEY);
  else localStorage.setItem(ACCOUNT_PHOTO_KEY, dataUrl);
}

export function initialsFrom(name: string, email: string): string {
  const source = name.trim() || email.trim();
  if (!source) return "S";
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  const letters = (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "");
  return letters.toUpperCase() || source[0]!.toUpperCase();
}
