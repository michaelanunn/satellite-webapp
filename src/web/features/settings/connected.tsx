import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EllipsisVertical, Landmark, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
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
import {
  connectPlaidBank,
  connectSampleBank,
  disconnectLinkedBank,
  readLinkReady,
  useBankConnectFns,
} from "@/lib/bank/bank-connect";
import type { BankAccount, BankSnapshot } from "@/lib/core/spending";
import { bankQuery } from "@/lib/queries";

interface InstitutionGroup {
  name: string;
  accounts: BankAccount[];
}

function groupInstitutions(accounts: BankAccount[]): InstitutionGroup[] {
  const groups = new Map<string, BankAccount[]>();
  for (const account of accounts) {
    const list = groups.get(account.institution_name) ?? [];
    list.push(account);
    groups.set(account.institution_name, list);
  }
  return [...groups.entries()].map(([name, grouped]) => ({ name, accounts: grouped }));
}

function accountDetail(account: BankAccount, hidden: boolean): string {
  const kind = account.subtype || account.display_name || account.kind;
  const label = kind.replace(/\b\w/g, (letter) => letter.toUpperCase());
  if (!account.last4) return label;
  return `${label} •••${hidden ? "••••" : account.last4}`;
}

function syncLabel(snapshot: BankSnapshot): string {
  if (!snapshot.profile.last_synced_at) return "Not synced yet";
  return `Last synced ${new Date(snapshot.profile.last_synced_at).toLocaleString()}`;
}

export function ConnectedAccountsSettings() {
  const redact = useRedact();
  const queryClient = useQueryClient();
  const fns = useBankConnectFns();
  const bank = useQuery(bankQuery());
  const linkReady = useQuery({
    queryKey: ["bank", "link-ready"],
    queryFn: () => readLinkReady(fns.getConfig),
  });
  const [busy, setBusy] = useState(false);
  const [autoSync, setAutoSync] = useState<Record<string, boolean>>({});

  const snapshot = bank.data;
  const institutions = useMemo(
    () => groupInstitutions(snapshot?.accounts ?? []),
    [snapshot?.accounts],
  );

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["bank"] });

  const linkAccounts = useMutation({
    mutationFn: () => {
      if (!snapshot) throw new Error("Could not load linked banks.");
      return connectPlaidBank({
        createToken: fns.createToken,
        exchange: fns.exchange,
        existingItems: snapshot.profile.source === "plaid" ? snapshot.profile.plaid_items : [],
      });
    },
    onSuccess: () => {
      refresh();
      toast.success("Accounts linked");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not link those accounts"),
  });

  const linkSample = useMutation({
    mutationFn: connectSampleBank,
    onSuccess: () => {
      refresh();
      toast.success("Sample banks loaded");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not load sample banks"),
  });

  const sync = useMutation({
    mutationFn: async () => {
      if (!snapshot) throw new Error("Could not load linked banks.");
      if (snapshot.profile.source !== "plaid" || snapshot.profile.plaid_items.length === 0) {
        return connectSampleBank();
      }
      const next = await fns.sync({ data: { items: snapshot.profile.plaid_items } });
      const { persistBank } = await import("@/lib/bank/bank-store");
      return persistBank(next);
    },
    onSuccess: () => {
      refresh();
      toast.success("Spending refreshed");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not refresh spending"),
  });

  const unlink = useMutation({
    mutationFn: () => {
      if (!snapshot) throw new Error("Could not load linked banks.");
      return disconnectLinkedBank(snapshot, fns.disconnectRemote);
    },
    onSuccess: () => {
      refresh();
      toast.success("Accounts disconnected");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not disconnect those accounts"),
  });

  const pending =
    busy || linkAccounts.isPending || linkSample.isPending || sync.isPending || unlink.isPending;

  const connectInstitution = () => {
    if (linkReady.data) {
      setBusy(true);
      linkAccounts.mutate(undefined, { onSettled: () => setBusy(false) });
      return;
    }
    linkSample.mutate();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between gap-2 max-sm:flex-col sm:items-center">
        <SettingsHeading title="Connected Accounts" lead="Institutions linked to your accounts" />
        <Button type="button" disabled={pending || bank.isLoading} onClick={connectInstitution}>
          <Plus />
          Connect Institution
        </Button>
      </div>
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
            const synced = autoSync[institution.name] ?? true;
            const needsAttention = institution.accounts.some(
              (account) => account.status && account.status !== "active",
            );
            return (
              <div
                key={institution.name}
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
                    <p className="text-xs text-muted-foreground">{syncLabel(snapshot)}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={synced}
                      onCheckedChange={(value) =>
                        setAutoSync((prev) => ({ ...prev, [institution.name]: value }))
                      }
                      aria-label={`Auto-sync ${institution.name}`}
                    />
                    <span className="text-xs text-muted-foreground">Auto-sync</span>
                  </div>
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
                      <DropdownMenuItem onClick={() => sync.mutate()}>Sync now</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => unlink.mutate()}>
                        Disconnect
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
