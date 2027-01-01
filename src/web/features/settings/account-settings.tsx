import { LockKeyhole, Plug, Settings } from "lucide-react";
import { ConnectedAccountsSettings } from "@/features/settings/connected";
import { GeneralSettings } from "@/features/settings/general";
import { PrivacySettings } from "@/features/settings/privacy";
import {
  SETTINGS_SECTION_IDS,
  type SettingsSection,
} from "@/features/settings/sections";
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
  { id: "connected", label: "Connected Accounts", icon: Plug },
  { id: "privacy", label: "Privacy & Data", icon: LockKeyhole },
] as const satisfies readonly {
  id: (typeof SETTINGS_SECTION_IDS)[number];
  label: string;
  icon: typeof Settings;
}[];

export function AccountSettings({
  title = "Settings",
  section,
  onSectionChange,
  onSignOut,
}: {
  title?: string;
  section: SettingsSection;
  onSectionChange: (section: SettingsSection) => void;
  onSignOut: () => void;
}) {
  const sections = SETTINGS_SECTIONS;
  const current =
    sections.find((item) => item.id === section) ?? sections[0] ?? SETTINGS_SECTIONS[0];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <section className="py-3">
        <div className="@container mx-auto max-w-7xl overflow-hidden rounded-xl border bg-background">
          <div className="flex items-center justify-between gap-2 border-b px-4 py-3.5 sm:px-6">
            <h1 className="text-lg font-semibold">{title}</h1>
          </div>
          <div className="flex flex-col @xl:flex-row">
            <nav className="hidden w-64 shrink-0 flex-col gap-0.5 border-r p-3 @xl:flex">
              {sections.map((item) => {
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
            <div className="border-b p-3 @xl:hidden">
              <Select
                value={section}
                onValueChange={(value) => onSectionChange(value as SettingsSection)}
              >
                <SelectTrigger aria-label={`${title} section`}>
                  <SelectValue>
                    <span className="inline-flex items-center gap-2.5">
                      <current.icon className="size-4" />
                      {current.label}
                    </span>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {sections.map((item) => (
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
            <div className="@container/settings-panel min-w-0 flex-1 p-4 sm:p-6">
              {section === "general" ? <GeneralSettings /> : null}
              {section === "connected" ? <ConnectedAccountsSettings /> : null}
              {section === "privacy" ? <PrivacySettings onDeleted={onSignOut} /> : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
