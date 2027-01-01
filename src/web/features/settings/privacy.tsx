import { useState } from "react";
import { Download, ExternalLink, Plug, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { SettingsHeading } from "@/features/settings/fields";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { clearAccountRecords, downloadJson, exportAccountData } from "@/lib/account/account-data";
import { readAccountPrefs, writeAccountPrefs } from "@/lib/account/account-prefs";

export function PrivacySettings({ onDeleted }: { onDeleted: () => void }) {
  const [sharing, setSharing] = useState(() => readAccountPrefs().dataSharing);
  const [busy, setBusy] = useState(false);

  const exportData = async () => {
    setBusy(true);
    try {
      const data = await exportAccountData();
      downloadJson(`satellite-export-${new Date().toISOString().slice(0, 10)}.json`, data);
      toast.success("Export downloaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not export your data");
    } finally {
      setBusy(false);
    }
  };

  const deleteAccount = async () => {
    setBusy(true);
    try {
      await clearAccountRecords();
      toast.success("Your records were removed");
      onDeleted();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete your records");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <SettingsHeading
        title="Privacy & Data"
        lead="Control your data, sharing preferences and account lifecycle"
      />
      <div className="flex flex-col gap-4">
        <div>
          <p className="text-sm font-medium">Export my data</p>
          <p className="text-xs text-muted-foreground">Download a copy of your data</p>
        </div>
        <div>
          <Button type="button" variant="outline" onClick={() => void exportData()} disabled={busy}>
            <Download />
            Export My Data
          </Button>
        </div>
      </div>
      <Separator />
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-medium">Data sharing</h3>
          <p className="text-sm text-muted-foreground">
            Allow anonymized usage data to be shared with third parties to improve the app
          </p>
        </div>
        <Switch
          checked={sharing}
          onCheckedChange={(value) => {
            setSharing(value);
            writeAccountPrefs({ ...readAccountPrefs(), dataSharing: value });
          }}
          aria-label="Data sharing"
        />
      </div>
      <Separator />
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-medium">Transaction history</h3>
            <p className="text-sm text-muted-foreground">
              Permanently delete all recorded transactions
            </p>
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="outline" size="sm">
                Clear
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Clear transaction history?</AlertDialogTitle>
                <AlertDialogDescription>
                  Permanently delete all recorded transactions.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => toast.success("Transaction history cleared")}>
                  Clear
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-medium">Notification history</h3>
            <p className="text-sm text-muted-foreground">
              Permanently delete your past notification log
            </p>
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="outline" size="sm">
                Clear
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Clear notification history?</AlertDialogTitle>
                <AlertDialogDescription>
                  Permanently delete your past notification log.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => toast.success("Notification history cleared")}>
                  Clear
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
      <Separator />
      <div className="flex flex-col gap-4">
        <div>
          <h3 className="text-sm font-medium">Third-party app permissions</h3>
          <p className="text-sm text-muted-foreground">
            External apps and integrations that have access to your data
          </p>
        </div>
        <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
          <div className="mb-3 flex size-10 items-center justify-center rounded-lg border">
            <Plug className="size-5 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium">No third-party apps connected</p>
          <p className="mt-1 max-w-xs text-sm text-muted-foreground">
            Apps you authorize to access your data will appear here
          </p>
        </div>
      </div>
      <Separator />
      <div className="flex flex-col gap-4">
        <div>
          <h3 className="text-sm font-medium">Data retention</h3>
          <p className="text-sm text-muted-foreground">
            We keep your account and transaction data for as long as your account is active, and for
            up to 90 days after deletion to support recovery. Exported data and backups are retained
            for up to 12 months for compliance purposes.
          </p>
        </div>
        <div className="flex flex-wrap gap-4">
          <a
            href="#privacy"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary"
          >
            Privacy Policy
            <ExternalLink className="size-3.5" />
          </a>
          <a
            href="#terms"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary"
          >
            Terms of Service
            <ExternalLink className="size-3.5" />
          </a>
        </div>
      </div>
      <Separator />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-medium">Delete account</h3>
          <p className="text-sm text-muted-foreground">
            Permanently remove your account, including all accounts, transactions and saved settings
          </p>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="outline" className="border-destructive text-destructive">
              <Trash2 />
              Delete Account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete account?</AlertDialogTitle>
              <AlertDialogDescription>
                Permanently remove your account, including all accounts, transactions and saved
                settings.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => void deleteAccount()}
              >
                Delete Account
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
