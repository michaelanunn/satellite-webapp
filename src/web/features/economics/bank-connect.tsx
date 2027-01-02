import { Landmark, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useBankActions } from "@/lib/bank/bank-connect";
import { formatMoney } from "@/lib/core/economics";
import type { BankSnapshot } from "@/lib/core/spending";

export function BankConnectPanel({
  snapshot,
  hidden,
}: {
  snapshot: BankSnapshot;
  hidden: boolean;
}) {
  const bank = useBankActions(snapshot);
  const real = snapshot.items.length > 0;
  const connected = snapshot.accounts.length > 0 || real;
  const reconnect = snapshot.items.filter((item) => item.status === "reconnect");
  const show = (amount: number) => (hidden ? "••" : formatMoney(amount));
  const pending = bank.pending;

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
          <Button type="button" disabled={pending} onClick={() => bank.link.mutate(undefined)}>
            <Landmark />
            {real ? "Link another account" : "Link"}
          </Button>
        </div>
      </div>

      {bank.config?.ready && bank.config.sandbox ? (
        <p className="rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground">
          Test mode: only pretend banks work. Sign in with user_good and pass_good.
        </p>
      ) : null}

      {reconnect.map((item) => (
        <div
          key={item.item_id}
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2"
        >
          <p className="text-sm">
            {item.institution_name} needs you to sign in again to keep updating.
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => bank.link.mutate(item.item_id)}
          >
            Reconnect
          </Button>
        </div>
      ))}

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
                  {account.status === "active" ? (
                    <Badge className="border-transparent bg-positive-soft text-positive">
                      {snapshot.profile.source === "demo" ? "Sample" : "Connected"}
                    </Badge>
                  ) : (
                    <Badge variant="outline">Needs attention</Badge>
                  )}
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
            {real ? (
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => bank.sync.mutate(undefined)}
              >
                <RefreshCw />
                Refresh spending
              </Button>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => bank.unlink.mutate(undefined)}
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
