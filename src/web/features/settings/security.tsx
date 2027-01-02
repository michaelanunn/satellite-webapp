import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { SettingsStack, StatusBadge } from "@/features/settings/fields";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { readAccountPrefs, writeAccountPrefs } from "@/lib/account/account-prefs";

export function SecuritySettings() {
  const prefs = readAccountPrefs();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [twoFactor, setTwoFactor] = useState(prefs.twoFactor);
  const [pinLock, setPinLock] = useState(prefs.pinLock);

  const saveFlag = (patch: { twoFactor?: boolean; pinLock?: boolean }) => {
    writeAccountPrefs({ ...readAccountPrefs(), ...patch });
  };

  const updatePassword = (e: FormEvent) => {
    e.preventDefault();
    if (next.length < 8) {
      toast.error("Use at least 8 characters.");
      return;
    }
    if (next !== confirm) {
      toast.error("The new passwords do not match.");
      return;
    }
    setCurrent("");
    setNext("");
    setConfirm("");
    toast.success("Password updated");
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Security</h1>
        <p className="text-sm text-muted-foreground">
          Keep your account protected with strong authentication.
        </p>
      </header>

      <Card>
        <form onSubmit={updatePassword}>
          <CardHeader>
            <CardTitle>Password</CardTitle>
            <CardDescription>
              Use at least 8 characters, mixing letters, numbers and symbols.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-2">
            <div className="md:col-span-2">
              <SettingsStack label="Current password" htmlFor="settings-current-password">
                <Input
                  id="settings-current-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Current password"
                  value={current}
                  onChange={(e) => setCurrent(e.target.value)}
                />
              </SettingsStack>
            </div>
            <SettingsStack label="New password" htmlFor="settings-new-password">
              <Input
                id="settings-new-password"
                type="password"
                autoComplete="new-password"
                placeholder="New password"
                value={next}
                onChange={(e) => setNext(e.target.value)}
              />
            </SettingsStack>
            <SettingsStack label="Confirm new password" htmlFor="settings-confirm-password">
              <Input
                id="settings-confirm-password"
                type="password"
                autoComplete="new-password"
                placeholder="Confirm new password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </SettingsStack>
          </CardContent>
          <CardFooter className="justify-end border-t pt-6">
            <Button type="submit">Update password</Button>
          </CardFooter>
        </form>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sign-in protection</CardTitle>
          <CardDescription>Extra steps that guard your account and this app.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <h3 className="text-sm font-medium">Two-factor authentication</h3>
              <p className="text-sm text-muted-foreground">
                {twoFactor ? "Enabled via authenticator app" : "Add a second step when you sign in"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {twoFactor ? <StatusBadge>Enabled</StatusBadge> : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const value = !twoFactor;
                  setTwoFactor(value);
                  saveFlag({ twoFactor: value });
                }}
              >
                {twoFactor ? "Disable" : "Enable"}
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
            <div className="space-y-0.5">
              <h3 className="text-sm font-medium">PIN / biometric app lock</h3>
              <p className="text-sm text-muted-foreground">
                Require a PIN or biometric unlock every time you reopen the app
              </p>
            </div>
            <Switch
              checked={pinLock}
              onCheckedChange={(value) => {
                setPinLock(value);
                saveFlag({ pinLock: value });
              }}
              aria-label="PIN / biometric app lock"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
