import { Bell, LockKeyhole, Plug, Settings, ShieldCheck, User } from "lucide-react";
import { ConnectedAccountsSettings } from "@/components/account-settings/connected";
import { GeneralSettings } from "@/components/account-settings/general";
import { NotificationSettings } from "@/components/account-settings/notifications";
import { PrivacySettings } from "@/components/account-settings/privacy";
import { ProfileSettings } from "@/components/account-settings/profile";
import { SecuritySettings } from "@/components/account-settings/security";
import { SETTINGS_SECTION_IDS, type SettingsSection } from "@/components/account-settings/sections";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const SETTINGS_SECTIONS = [
  { id: "general", label: "General", icon: Settings },
  { id: "profile", label: "Profile", icon: User },
  { id: "security", label: "Security", icon: ShieldCheck },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "connected", label: "Connected Accounts", icon: Plug },
  { id: "privacy", label: "Privacy & Data", icon: LockKeyhole },
] as const satisfies readonly {
  id: (typeof SETTINGS_SECTION_IDS)[number];
  label: string;
  icon: typeof Settings;
}[];

export function AccountSettings({
  section,
  onSectionChange,
  onSignOut,
}: {
  section: SettingsSection;
  onSectionChange: (section: SettingsSection) => void;
  onSignOut: () => void;
}) {
  const current = SETTINGS_SECTIONS.find((item) => item.id === section) ?? SETTINGS_SECTIONS[0];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <section className="py-3">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-xl border bg-background">
          <div className="flex items-center justify-between gap-2 border-b px-4 py-3.5 sm:px-6">
            <h1 className="text-lg font-semibold">Settings</h1>
          </div>
          <div className="flex flex-col lg:flex-row">
            <nav className="hidden w-64 shrink-0 flex-col gap-0.5 border-r p-3 lg:flex">
              {SETTINGS_SECTIONS.map((item) => {
                const active = item.id === section;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSectionChange(item.id)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                      active
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <item.icon className="size-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="border-b p-3 lg:hidden">
              <Select
                value={section}
                onValueChange={(value) => onSectionChange(value as SettingsSection)}
              >
                <SelectTrigger aria-label="Settings section">
                  <SelectValue>
                    <span className="inline-flex items-center gap-2.5">
                      <current.icon className="size-4" />
                      {current.label}
                    </span>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {SETTINGS_SECTIONS.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      <span className="inline-flex items-center gap-2.5">
                        <item.icon className="size-4" />
                        {item.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-0 flex-1 p-4 sm:p-6">
              {section === "general" ? <GeneralSettings /> : null}
              {section === "profile" ? <ProfileSettings /> : null}
              {section === "security" ? <SecuritySettings /> : null}
              {section === "notifications" ? <NotificationSettings /> : null}
              {section === "connected" ? <ConnectedAccountsSettings /> : null}
              {section === "privacy" ? <PrivacySettings onDeleted={onSignOut} /> : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
