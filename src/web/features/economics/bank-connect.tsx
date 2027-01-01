import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Landmark, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  connectPlaidBank,
  connectSampleBank,
  disconnectLinkedBank,
  readLinkReady,
  useBankConnectFns,
} from "@/lib/bank/bank-connect";
import { formatMoney } from "@/lib/core/economics";
import type { BankSnapshot } from "@/lib/core/spending";

export function BankConnectPanel({
  snapshot,
  hidden,
}: {
  snapshot: BankSnapshot;
  hidden: boolean;
}) {
  const queryClient = useQueryClient();
  const fns = useBankConnectFns();
  const linkReady = useQuery({
    queryKey: ["bank", "link-ready"],
    queryFn: () => readLinkReady(fns.getConfig),
  });
  const [busy, setBusy] = useState(false);
  const connected = snapshot.accounts.length > 0;
  const show = (amount: number) => (hidden ? "••" : formatMoney(amount));

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["bank"] });

  const linkAccounts = useMutation({
    mutationFn: () =>
      connectPlaidBank({
        createToken: fns.createToken,
        exchange: fns.exchange,
        existingItems: snapshot.profile.source === "plaid" ? snapshot.profile.plaid_items : [],
      }),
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
    mutationFn: () => disconnectLinkedBank(snapshot, fns.disconnectRemote),
    onSuccess: () => {
      refresh();
      toast.success("Accounts disconnected");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not disconnect those accounts"),
  });

  const pending =
    busy || linkAccounts.isPending || linkSample.isPending || sync.isPending || unlink.isPending;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-sm font-medium">Banks and cards</h3>
          <p className="text-sm text-muted-foreground">
            Use Link to connect Capital One, Bank of America, debit cards, and credit cards
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {linkReady.data ? (
            <Button
              type="button"
              disabled={pending}
              onClick={() => {
                setBusy(true);
                linkAccounts.mutate(undefined, { onSettled: () => setBusy(false) });
              }}
            >
              <Landmark />
              {connected && snapshot.profile.source === "plaid" ? "Link another account" : "Link"}
            </Button>
          ) : null}
          <Button
            type="button"
            variant={linkReady.data ? "outline" : "default"}
            disabled={pending}
            onClick={() => linkSample.mutate()}
          >
            Use sample banks
          </Button>
        </div>
      </div>

      {!linkReady.data ? (
        <p className="rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground">
          Link keys are not on this server yet. Add PLAID_CLIENT_ID and PLAID_SECRET to connect
          Capital One, Bank of America, and other cards. Sample banks still fill the Economics
          spending view.
        </p>
      ) : null}

      {connected ? (
        <div className="flex flex-col gap-3">
          {snapshot.accounts.map((account) => (
            <div
              key={account.id}
              className="flex flex-col gap-2 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">
                    {account.institution_name} · {account.display_name}
                  </p>
                  <Badge className="border-transparent bg-positive-soft text-positive">
                    {snapshot.profile.source === "demo" ? "Sample" : "Connected"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {account.subtype || account.kind}
                  {account.last4 ? ` · ••${account.last4}` : ""}
                </p>
              </div>
              <p className="font-display text-xl tracking-tight">{show(account.current_balance)}</p>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => sync.mutate()}
            >
              <RefreshCw />
              Refresh spending
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => unlink.mutate()}
            >
              Disconnect accounts
            </Button>
          </div>
          {snapshot.profile.last_synced_at ? (
            <p className="text-xs text-muted-foreground">
              Last synced {new Date(snapshot.profile.last_synced_at).toLocaleString()}
            </p>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-10 text-center">
          <Landmark className="mb-3 size-6 text-muted-foreground" />
          <p className="text-sm font-medium">No banks or cards connected</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Link a debit card, credit card, checking account, or savings account to track spending
            on Economics.
          </p>
        </div>
      )}
    </div>
  );
}
