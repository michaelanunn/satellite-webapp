import { useState } from "react";
import { Bell, Mail, Smartphone } from "lucide-react";
import { SettingsHeading } from "@/components/account-settings/fields";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  NOTIFY_CATEGORIES,
  NOTIFY_CHANNELS,
  readAccountPrefs,
  writeAccountPrefs,
  type AccountPrefs,
  type NotifyCategoryId,
  type NotifyChannel,
} from "@/lib/account-prefs";

const CHANNEL_LABEL: Record<NotifyChannel, string> = {
  email: "Email",
  push: "Push",
  sms: "SMS",
};

const CHANNEL_ICON = {
  email: Mail,
  push: Bell,
  sms: Smartphone,
} as const;

export function NotificationSettings() {
  const [prefs, setPrefs] = useState<AccountPrefs>(() => readAccountPrefs());

  const persist = (next: AccountPrefs) => {
    setPrefs(next);
    writeAccountPrefs(next);
  };

  const setChannel = (category: NotifyCategoryId, channel: NotifyChannel, value: boolean) => {
    persist({
      ...prefs,
      notifications: {
        ...prefs.notifications,
        [category]: { ...prefs.notifications[category], [channel]: value },
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <SettingsHeading
        title="Notifications"
        lead="Choose how you want to be notified about account activity"
      />
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Category</TableHead>
              {NOTIFY_CHANNELS.map((channel) => {
                const Icon = CHANNEL_ICON[channel];
                return (
                  <TableHead key={channel} className="text-center">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon className="size-4" />
                      {CHANNEL_LABEL[channel]}
                    </span>
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {NOTIFY_CATEGORIES.map((category) => (
              <TableRow key={category.id}>
                <TableCell>
                  <p className="font-medium">{category.label}</p>
                  <p className="text-sm text-muted-foreground">{category.description}</p>
                </TableCell>
                {NOTIFY_CHANNELS.map((channel) => (
                  <TableCell key={channel} className="text-center">
                    <Switch
                      checked={prefs.notifications[category.id][channel]}
                      onCheckedChange={(value) => setChannel(category.id, channel, value)}
                      aria-label={`${CHANNEL_LABEL[channel]} notifications for ${category.label}`}
                    />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Separator />
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-medium">Quiet hours</h3>
          <p className="text-sm text-muted-foreground">
            Mute push and SMS notifications during this time window
          </p>
        </div>
        <Switch
          checked={prefs.quietHours}
          onCheckedChange={(quietHours) => persist({ ...prefs, quietHours })}
          aria-label="Quiet hours"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="settings-quiet-from">From</Label>
        <div className="flex w-full items-center gap-3">
          <Input
            id="settings-quiet-from"
            type="time"
            value={prefs.quietFrom}
            onChange={(e) => persist({ ...prefs, quietFrom: e.target.value })}
          />
          <span className="text-sm text-muted-foreground">to</span>
          <Input
            id="settings-quiet-to"
            type="time"
            aria-label="To"
            value={prefs.quietTo}
            onChange={(e) => persist({ ...prefs, quietTo: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}
