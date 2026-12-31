import { useState } from "react";
import { toast } from "sonner";
import { SettingsField, SettingsHeading } from "@/components/account-settings/fields";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  CURRENCIES,
  LANGUAGES,
  MONTHS,
  TIMEZONES,
  readAccountPrefs,
  writeAccountPrefs,
  type AccountPrefs,
} from "@/lib/account-prefs";

export function GeneralSettings() {
  const [prefs, setPrefs] = useState<AccountPrefs>(() => readAccountPrefs());

  const save = () => {
    writeAccountPrefs(prefs);
    toast.success("Settings saved");
  };

  return (
    <div className="flex flex-col gap-6">
      <SettingsHeading title="General" lead="Manage the defaults used across your workspace" />
      <div className="flex flex-col gap-4">
        <SettingsField
          label="Language"
          description="The language used across the app interface"
          htmlFor="settings-language"
        >
          <Select
            value={prefs.language}
            onValueChange={(language) => setPrefs((prev) => ({ ...prev, language }))}
          >
            <SelectTrigger id="settings-language">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsField>
        <Separator />
        <SettingsField
          label="Currency"
          description="Default currency used to display amounts across the app"
          htmlFor="settings-currency"
        >
          <Select
            value={prefs.currency}
            onValueChange={(currency) => setPrefs((prev) => ({ ...prev, currency }))}
          >
            <SelectTrigger id="settings-currency">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CURRENCIES.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsField>
        <SettingsField
          label="Timezone"
          description="Used to display timestamps on transactions and activity"
          htmlFor="settings-timezone"
        >
          <Select
            value={prefs.timezone}
            onValueChange={(timezone) => setPrefs((prev) => ({ ...prev, timezone }))}
          >
            <SelectTrigger id="settings-timezone">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TIMEZONES.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsField>
        <Separator />
        <SettingsField
          label="Fiscal year start"
          description="The month your financial year begins, used for yearly reports"
          htmlFor="settings-fiscal-year"
        >
          <Select
            value={prefs.fiscalYearStart}
            onValueChange={(fiscalYearStart) => setPrefs((prev) => ({ ...prev, fiscalYearStart }))}
          >
            <SelectTrigger id="settings-fiscal-year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTHS.map((month) => (
                <SelectItem key={month} value={month}>
                  {month}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsField>
      </div>
      <div className="flex justify-end">
        <Button type="button" onClick={save}>
          Save Changes
        </Button>
      </div>
    </div>
  );
}
