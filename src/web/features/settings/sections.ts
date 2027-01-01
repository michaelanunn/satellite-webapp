export const SETTINGS_SECTION_IDS = ["general", "connected", "privacy"] as const;

export type SettingsSection = (typeof SETTINGS_SECTION_IDS)[number];

export function isSettingsSection(value: unknown): value is SettingsSection {
  return SETTINGS_SECTION_IDS.some((id) => id === value);
}
