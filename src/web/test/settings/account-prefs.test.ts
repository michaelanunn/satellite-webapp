import { describe, expect, it } from "vitest";
import { isSettingsSection } from "@/features/settings/sections";
import { DEFAULT_ACCOUNT_PREFS, initialsFrom, parseAccountPrefs } from "@/lib/account/account-prefs";
import { cleanProfileName, cleanProfilePhone, nameFromMetadata } from "@/lib/core/profile";

describe("account preferences", () => {
  it("falls back to defaults when stored data is missing or invalid", () => {
    expect(parseAccountPrefs(null).currency).toBe(DEFAULT_ACCOUNT_PREFS.currency);
    expect(parseAccountPrefs({ currency: "BTC", language: "en" }).currency).toBe("USD");
    expect(parseAccountPrefs({ language: "es" }).language).toBe("es");
  });

  it("does not keep demo identity fields", () => {
    expect(DEFAULT_ACCOUNT_PREFS.fullName).toBe("");
    expect(DEFAULT_ACCOUNT_PREFS.email).toBe("");
    expect(DEFAULT_ACCOUNT_PREFS.phone).toBe("");
    expect(
      parseAccountPrefs({
        fullName: "Amelia Carter",
        email: "amelia.carter@example.com",
        phone: "9876543210",
      }),
    ).toMatchObject({ fullName: "", email: "", phone: "" });
  });

  it("builds initials from a name or email", () => {
    expect(initialsFrom("Amelia Carter", "amelia@example.com")).toBe("AC");
    expect(initialsFrom("", "amelia.carter@example.com")).toBe("AC");
  });
});

describe("account profile", () => {
  it("reads a name from auth metadata and ignores demo placeholders", () => {
    expect(nameFromMetadata({ full_name: "Jordan Hale" })).toBe("Jordan Hale");
    expect(nameFromMetadata({ name: "Amelia Carter" })).toBe("");
    expect(cleanProfileName("  Jordan   Hale  ")).toBe("Jordan Hale");
    expect(cleanProfilePhone("9876543210")).toBe("");
    expect(cleanProfilePhone(" 555-0100 ")).toBe("555-0100");
  });
});

describe("settings sections", () => {
  it("accepts the account settings tabs", () => {
    expect(isSettingsSection("privacy")).toBe(true);
    expect(isSettingsSection("billing")).toBe(false);
    expect(isSettingsSection("profile")).toBe(true);
  });
});
