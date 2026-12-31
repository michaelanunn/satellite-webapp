import { useState, type FormEvent } from "react";
import { Laptop, Smartphone, Tablet } from "lucide-react";
import { toast } from "sonner";
import { SettingsHeading, SettingsStack, StatusBadge } from "@/components/account-settings/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { readAccountPrefs, writeAccountPrefs } from "@/lib/account-prefs";

const SESSIONS = [
  {
    id: "mac",
    name: "MacBook Pro",
    detail: "Chrome on macOS · New York, US · 192.168.1.24",
    active: "Active now",
    current: true,
    icon: Laptop,
  },
  {
    id: "iphone",
    name: "iPhone 15",
    detail: "Safari on iOS · New York, US · 192.168.1.31",
    active: "Active 2 hours ago",
    current: false,
    icon: Smartphone,
  },
  {
    id: "ipad",
    name: "iPad Air",
    detail: "Safari on iPadOS · Austin, US · 10.0.0.14",
    active: "Active 3 days ago",
    current: false,
    icon: Tablet,
  },
] as const;

const HISTORY = [
  {
    device: "MacBook Pro",
    browser: "Chrome on macOS",
    location: "New York, US",
    date: "Today, 9:14 AM",
    status: "Success" as const,
  },
  {
    device: "iPhone 15",
    browser: "Safari on iOS",
    location: "New York, US",
    date: "Yesterday, 6:02 PM",
    status: "Success" as const,
  },
  {
    device: "Unknown device",
    browser: "Firefox on Windows",
    location: "Lagos, NG",
    date: "2 days ago",
    status: "Failed" as const,
  },
];

export function SecuritySettings() {
  const prefs = readAccountPrefs();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [twoFactor, setTwoFactor] = useState(prefs.twoFactor);
  const [pinLock, setPinLock] = useState(prefs.pinLock);
  const [sessions, setSessions] = useState(() => SESSIONS.map((item) => ({ ...item })));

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
      <SettingsHeading
        title="Security"
        lead="Keep your account protected with strong authentication"
      />
      <form onSubmit={updatePassword} className="flex flex-col gap-4">
        <div>
          <h3 className="text-sm font-medium">Password</h3>
          <p className="text-sm text-muted-foreground">
            Use at least 8 characters, mixing letters, numbers and symbols
          </p>
        </div>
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
        <div>
          <Button type="submit">Update password</Button>
        </div>
      </form>
      <Separator />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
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
      <Separator />
      <div className="flex items-center justify-between gap-4">
        <div>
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
      <Separator />
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-sm font-medium">Active sessions</h3>
            <p className="text-sm text-muted-foreground">
              Devices currently signed in to your account
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSessions((prev) => prev.filter((item) => item.current));
              toast.success("Signed out other devices");
            }}
          >
            Sign out all other devices
          </Button>
        </div>
        <div className="flex flex-col gap-3">
          {sessions.map((session) => (
            <div
              key={session.id}
              className="flex items-center justify-between gap-3 rounded-lg border p-3"
            >
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
                  <session.icon className="size-5 text-muted-foreground" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">{session.name}</p>
                    {session.current ? <StatusBadge>This device</StatusBadge> : null}
                  </div>
                  <p className="text-xs text-muted-foreground">{session.detail}</p>
                  <p className="text-xs text-muted-foreground">{session.active}</p>
                </div>
              </div>
              {session.current ? null : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setSessions((prev) => prev.filter((item) => item.id !== session.id))
                  }
                >
                  Sign out
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>
      <Separator />
      <div className="flex flex-col gap-4">
        <div>
          <h3 className="text-sm font-medium">Login history</h3>
          <p className="text-sm text-muted-foreground">Recent sign-in attempts on your account</p>
        </div>
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Device</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {HISTORY.map((row) => (
                <TableRow key={row.device}>
                  <TableCell>
                    <p className="font-medium">{row.device}</p>
                    <p className="text-xs text-muted-foreground">{row.browser}</p>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{row.location}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{row.date}</TableCell>
                  <TableCell>
                    <StatusBadge tone={row.status === "Success" ? "positive" : "danger"}>
                      {row.status}
                    </StatusBadge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
