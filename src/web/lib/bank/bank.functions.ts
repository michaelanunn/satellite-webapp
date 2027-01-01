import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  categorizeSpend,
  merchantFromDescription,
  type BankAccount,
  type BankSnapshot,
  type BankTransaction,
  type PlaidItemRef,
} from "@/lib/core/spending";

function dayOrToday(value: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : new Date().toISOString().slice(0, 10);
}

async function snapshotFromItems(items: PlaidItemRef[]): Promise<BankSnapshot> {
  const plaid = await import("@/lib/bank/plaid.server");
  const accounts: BankAccount[] = [];
  const transactions: BankTransaction[] = [];

  for (const item of items) {
    const pulled = await plaid.getAccounts(item.access_token);
    const institution = await plaid.getInstitutionName(pulled.item.institution_id);
    const idByPlaid = new Map<string, string>();
    for (const remote of pulled.accounts) {
      const accountId = crypto.randomUUID();
      idByPlaid.set(remote.account_id, accountId);
      const current = remote.balances.current ?? 0;
      const available = remote.balances.available ?? current;
      accounts.push({
        id: accountId,
        stripe_account_id: remote.account_id,
        institution_name: institution,
        display_name: remote.official_name || remote.name || "Account",
        last4: remote.mask || "",
        kind: plaid.accountKind(remote.type),
        subtype: remote.subtype || remote.type,
        current_balance: Math.abs(current),
        available_balance: available,
        currency: (remote.balances.iso_currency_code || "usd").toLowerCase(),
        status: "active",
      });
    }
    const rows = await plaid.getTransactions(item.access_token);
    for (const row of rows) {
      const accountId = idByPlaid.get(row.account_id);
      if (!accountId) continue;
      const direction = row.amount > 0 ? "out" : "in";
      const description = row.merchant_name || row.name || "Transaction";
      transactions.push({
        id: crypto.randomUUID(),
        account_id: accountId,
        stripe_transaction_id: row.transaction_id,
        amount: Math.abs(row.amount),
        direction,
        description,
        merchant: merchantFromDescription(description),
        category: categorizeSpend(description, direction),
        transacted_on: dayOrToday(row.date),
        pending: row.pending,
      });
    }
  }

  return {
    profile: {
      source: "plaid",
      stripe_customer_id: items[0]?.item_id ?? null,
      plaid_items: items,
      last_synced_at: new Date().toISOString(),
    },
    accounts,
    transactions,
  };
}

export const getBankLinkConfig = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const plaid = await import("@/lib/bank/plaid.server");
    return { ready: plaid.plaidConfigured() };
  });

export const createBankLinkToken = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const plaid = await import("@/lib/bank/plaid.server");
    if (!plaid.plaidConfigured()) {
      throw new Error("Plaid is not configured. Add PLAID_CLIENT_ID and PLAID_SECRET.");
    }
    return { linkToken: await plaid.createLinkToken(context.userId) };
  });

export const exchangeBankPublicToken = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: { publicToken: string; items: PlaidItemRef[] }) => data)
  .handler(async ({ data }): Promise<BankSnapshot> => {
    const plaid = await import("@/lib/bank/plaid.server");
    if (!plaid.plaidConfigured()) throw new Error("Plaid is not configured.");
    const exchanged = await plaid.exchangePublicToken(data.publicToken);
    const items = [
      ...data.items.filter((item) => item.item_id !== exchanged.item_id),
      { item_id: exchanged.item_id, access_token: exchanged.access_token },
    ];
    return snapshotFromItems(items);
  });

export const syncPlaidBank = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: { items: PlaidItemRef[] }) => data)
  .handler(async ({ data }): Promise<BankSnapshot> => {
    const plaid = await import("@/lib/bank/plaid.server");
    if (!plaid.plaidConfigured()) throw new Error("Plaid is not configured.");
    if (data.items.length === 0) throw new Error("No linked institutions to refresh.");
    return snapshotFromItems(data.items);
  });

export const disconnectPlaidBank = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: { items: PlaidItemRef[] }) => data)
  .handler(async ({ data }) => {
    const plaid = await import("@/lib/bank/plaid.server");
    if (!plaid.plaidConfigured()) return { ok: true };
    for (const item of data.items) {
      try {
        await plaid.removeItem(item.access_token);
      } catch {
        // Already removed Items can be ignored.
      }
    }
    return { ok: true };
  });
