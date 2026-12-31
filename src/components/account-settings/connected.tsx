import { useQuery } from "@tanstack/react-query";
import { BankConnectPanel } from "@/components/bank-connect";
import { SettingsHeading } from "@/components/account-settings/fields";
import { useRedact } from "@/hooks/use-redact";
import { bankQuery } from "@/lib/queries";

export function ConnectedAccountsSettings() {
  const redact = useRedact();
  const bank = useQuery(bankQuery());

  return (
    <div className="flex flex-col gap-6">
      <SettingsHeading
        title="Connected Accounts"
        lead="Use Link to connect Capital One, Bank of America, debit cards, and credit cards"
      />
      {bank.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading linked banks…</p>
      ) : bank.data ? (
        <BankConnectPanel snapshot={bank.data} hidden={redact.on} />
      ) : (
        <p className="text-sm text-muted-foreground">Could not load linked banks.</p>
      )}
    </div>
  );
}
