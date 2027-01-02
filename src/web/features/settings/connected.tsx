import { useQuery } from "@tanstack/react-query";
import { EllipsisVertical, Landmark, Plus } from "lucide-react";
import { useMemo } from "react";
import { SettingsHeading, StatusBadge } from "@/features/settings/fields";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { useRedact } from "@/hooks/use-redact";
import { useBankActions } from "@/lib/bank/bank-connect";
import type { BankAccount, BankItem, BankSnapshot } from "@/lib/core/spending";
import { bankQuery } from "@/lib/queries";

interface InstitutionGroup {
  key: string;
  name: string;
  /** Missing for sample banks. */
  item: BankItem | null;
  accounts: BankAccount[];
}

function groupInstitutions(snapshot: BankSnapshot): InstitutionGroup[] {
  if (snapshot.items.length > 0) {
    return snapshot.items.map((item) => ({
      key: item.item_id,
      name: item.institution_name,
      item,
      accounts: snapshot.accounts.filter((account) => account.plaid_item_id === item.item_id),
    }));
  }
  const names = [...new Set(snapshot.accounts.map((account) => account.institution_name))];
  return names.map((name) => ({
    key: name,
    name,
    item: null,
    accounts: snapshot.accounts.filter((account) => account.institution_name === name),
  }));
}

function accountDetail(account: BankAccount, hidden: boolean): string {
  const kind = account.subtype || account.display_name || account.kind;
  const label = kind.replace(/\b\w/g, (letter) => letter.toUpperCase());
  if (!account.last4) return label;
  return `${label} •••${hidden ? "••••" : account.last4}`;
}

function syncLabel(at: string | null): string {
  return at ? `Last synced ${new Date(at).toLocaleString()}` : "Not synced yet";
}

export function ConnectedAccountsSettings() {
  const redact = useRedact();
  const bank = useQuery(bankQuery());
  const snapshot = bank.data;
  const actions = useBankActions(snapshot);
  const pending = actions.pending;
  const institutions = useMemo(() => (snapshot ? groupInstitutions(snapshot) : []), [snapshot]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between gap-2 max-sm:flex-col sm:items-center">
        <SettingsHeading title="Connected Accounts" lead="Institutions linked to your accounts" />
        <Button
          type="button"
          disabled={pending || !snapshot}
          onClick={() => actions.link.mutate(undefined)}
        >
          <Plus />
          Connect Institution
        </Button>
      </div>
      {actions.config?.ready && actions.config.sandbox ? (
        <p className="rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground">
          Test mode: only pretend banks work. Sign in with user_good and pass_good.
        </p>
      ) : null}
      {bank.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading linked banks…</p>
      ) : !snapshot ? (
        <p className="text-sm text-muted-foreground">Could not load linked banks.</p>
      ) : institutions.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-10 text-center">
          <Landmark className="mb-3 size-6 text-muted-foreground" />
          <p className="text-sm font-medium">No institutions connected</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Connect a bank, debit card, or credit card to track spending.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {institutions.map((institution) => {
            const item = institution.item;
            const needsAttention = item?.status === "reconnect";
            return (
              <div
                key={institution.key}
                className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full border">
                    <Landmark className="size-5 text-muted-foreground" />
                  </span>
                  <div className="min-w-0">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium">{institution.name}</p>
                      <StatusBadge tone={needsAttention ? "caution" : "positive"}>
                        {needsAttention
                          ? "Needs attention"
                          : snapshot.profile.source === "demo"
                            ? "Sample"
                            : "Connected"}
                      </StatusBadge>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {institution.accounts
                        .map((account) => accountDetail(account, redact.on))
                        .join(" · ")}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {syncLabel(item ? item.last_synced_at : snapshot.profile.last_synced_at)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  {item ? (
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={item.auto_sync}
                        disabled={pending}
                        onCheckedChange={(on) =>
                          actions.autoSync.mutate({ itemId: item.item_id, on })
                        }
                        aria-label={`Auto-sync ${institution.name}`}
                      />
                      <span className="text-xs text-muted-foreground">Auto-sync</span>
                    </div>
                  ) : null}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Institution actions"
                        disabled={pending}
                      >
                        <EllipsisVertical />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {needsAttention ? (
                        <DropdownMenuItem onClick={() => actions.link.mutate(item?.item_id)}>
                          Reconnect
                        </DropdownMenuItem>
                      ) : item ? (
                        <DropdownMenuItem onClick={() => actions.sync.mutate(item.item_id)}>
                          Sync now
                        </DropdownMenuItem>
                      ) : null}
                      <DropdownMenuItem onClick={() => actions.unlink.mutate(item?.item_id)}>
                        {item ? "Disconnect" : "Remove sample banks"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
