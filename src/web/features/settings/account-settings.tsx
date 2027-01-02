import { LockKeyhole, Plug, Settings } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConnectedAccountsSettings } from "@/features/settings/connected";
import { GeneralSettings } from "@/features/settings/general";
import { PrivacySettings } from "@/features/settings/privacy";
import { isSettingsSection, type SettingsSection } from "@/features/settings/sections";

const SETTINGS_SECTIONS = [
  { id: "general", label: "General", icon: Settings },
  { id: "connected", label: "Connected Accounts", icon: Plug },
  { id: "privacy", label: "Privacy & Data", icon: LockKeyhole },
] as const satisfies readonly {
  id: SettingsSection;
  label: string;
  icon: typeof Settings;
}[];

export function AccountSettings({
  title = "Workspace settings",
  section,
  onSectionChange,
  onSignOut,
}: {
  title?: string;
  section: SettingsSection;
  onSectionChange: (section: SettingsSection) => void;
  onSignOut: () => void;
}) {
  return (
    <main className="w-full space-y-6 py-2">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">
          Manage preferences and connected accounts for this workspace.
        </p>
      </header>

      <Tabs
        value={section}
        onValueChange={(value) => {
          if (isSettingsSection(value)) onSectionChange(value);
        }}
        className="space-y-5"
      >
        <TabsList className="grid h-auto w-full grid-cols-3 sm:inline-flex sm:w-auto">
          {SETTINGS_SECTIONS.map((item) => (
            <TabsTrigger
              key={item.id}
              value={item.id}
              className="h-auto min-h-9 gap-2 px-2 py-2 text-xs sm:px-3 sm:text-sm"
            >
              <item.icon className="size-4 shrink-0" />
              <span className="whitespace-normal">{item.label}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="general">
          <GeneralSettings />
        </TabsContent>
        <TabsContent value="connected">
          <Card>
            <div className="p-6">
              <ConnectedAccountsSettings />
            </div>
          </Card>
        </TabsContent>
        <TabsContent value="privacy">
          <Card>
            <div className="p-6">
              <PrivacySettings onDeleted={onSignOut} />
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </main>
  );
}
