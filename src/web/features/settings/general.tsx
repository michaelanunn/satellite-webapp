import { useState } from "react";
import { toast } from "sonner";
import { SettingsStack } from "@/features/settings/fields";
import { WorkspacePicture } from "@/features/settings/workspace-picture";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CURRENCIES,
  LANGUAGES,
  MONTHS,
  TIMEZONES,
  readAccountPrefs,
  writeAccountPrefs,
  type AccountPrefs,
} from "@/lib/account/account-prefs";

export function GeneralSettings() {
  const [prefs, setPrefs] = useState<AccountPrefs>(() => readAccountPrefs());

  const save = () => {
    writeAccountPrefs(prefs);
    toast.success("Settings saved");
  };

  return (
    <div className="flex flex-col gap-6">
      <WorkspacePicture />
      <Card>
        <CardHeader>
          <CardTitle>Preferences</CardTitle>
          <CardDescription>The defaults used across your workspace.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 md:grid-cols-2">
          <div className="grid content-start gap-2">
            <SettingsStack label="Language" htmlFor="settings-language">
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
            </SettingsStack>
            <p className="text-sm text-muted-foreground">
              The language used across the app interface
            </p>
          </div>
          <div className="grid content-start gap-2">
            <SettingsStack label="Currency" htmlFor="settings-currency">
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
            </SettingsStack>
            <p className="text-sm text-muted-foreground">
              Default currency used to display amounts across the app
            </p>
          </div>
          <div className="grid content-start gap-2">
            <SettingsStack label="Timezone" htmlFor="settings-timezone">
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
            </SettingsStack>
            <p className="text-sm text-muted-foreground">
              Used to display timestamps on transactions and activity
            </p>
          </div>
          <div className="grid content-start gap-2">
            <SettingsStack label="Fiscal year start" htmlFor="settings-fiscal-year">
              <Select
                value={prefs.fiscalYearStart}
                onValueChange={(fiscalYearStart) =>
                  setPrefs((prev) => ({ ...prev, fiscalYearStart }))
                }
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
            </SettingsStack>
            <p className="text-sm text-muted-foreground">
              The month your financial year begins, used for yearly reports
            </p>
          </div>
        </CardContent>
        <CardFooter className="justify-end border-t pt-6">
          <Button type="button" onClick={save}>
            Save changes
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
