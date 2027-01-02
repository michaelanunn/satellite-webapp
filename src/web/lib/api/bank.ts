import {
  asAccountKind,
  asBankSource,
  asSpendCategory,
  EMPTY_BANK_PROFILE,
  type BankAccount,
  type BankItem,
  type BankProfile,
  type BankSnapshot,
  type BankTransaction,
} from "@/lib/core/spending";
import { fail, type Db } from "./client";

function missingTable(error: { message?: string; code?: string } | null): boolean {
  return (
    ["42P01", "42703", "PGRST204", "PGRST205"].includes(error?.code ?? "") ||
    /schema cache/i.test(error?.message ?? "")
  );
}

export class BankTablesMissing extends Error {
  constructor() {
    super("Bank tables are not in the database yet.");
    this.name = "BankTablesMissing";
  }
}

function asDirection(value: string): "in" | "out" {
  return value === "in" ? "in" : "out";
}

const TX_PAGE = 1000;
const TX_MAX = 10_000;

/** The database returns at most 1000 rows per request, so read in pages. */
async function loadTransactionRows(db: Db) {
  const rows = [];
  for (let from = 0; from < TX_MAX; from += TX_PAGE) {
    const page = await db
      .from("bank_transactions")
      .select(
        "id,account_id,stripe_transaction_id,amount,direction,description,merchant,category,transacted_on,pending",
      )
      .order("transacted_on", { ascending: false })
      .order("id")
      .range(from, from + TX_PAGE - 1);
    if (page.error) {
      if (missingTable(page.error)) throw new BankTablesMissing();
      fail("Could not load bank transactions", page.error);
    }
    rows.push(...page.data);
    if (page.data.length < TX_PAGE) break;
  }
  return rows;
}

export async function setBankItemAutoSync(db: Db, itemId: string, on: boolean): Promise<void> {
  const { error } = await db.from("bank_items").update({ auto_sync: on }).eq("item_id", itemId);
  if (error) fail("Could not change auto-sync", error);
}

export async function loadBankSnapshot(db: Db): Promise<BankSnapshot> {
  const profileResult = await db
    .from("bank_profile")
    .select("source,stripe_customer_id,last_synced_at")
    .maybeSingle();
  if (profileResult.error) {
    if (missingTable(profileResult.error)) throw new BankTablesMissing();
    fail("Could not load bank connection", profileResult.error);
  }
  const itemsResult = await db
    .from("bank_items")
    .select("item_id,institution_name,status,history_ready,auto_sync,last_synced_at")
    .order("created_at");
  if (itemsResult.error) {
    if (missingTable(itemsResult.error)) throw new BankTablesMissing();
    fail("Could not load linked banks", itemsResult.error);
  }
  const accountsResult = await db
    .from("bank_accounts")
    .select(
      "id,stripe_account_id,plaid_item_id,institution_name,display_name,last4,kind,subtype,current_balance,available_balance,currency,status",
    )
    .order("institution_name")
    .limit(50);
  if (accountsResult.error) {
    if (missingTable(accountsResult.error)) throw new BankTablesMissing();
    fail("Could not load bank accounts", accountsResult.error);
  }
  const txRows = await loadTransactionRows(db);

  const profile: BankProfile = profileResult.data
    ? {
        source: asBankSource(profileResult.data.source),
        stripe_customer_id: profileResult.data.stripe_customer_id,
        last_synced_at: profileResult.data.last_synced_at,
      }
    : { ...EMPTY_BANK_PROFILE };

  const accounts: BankAccount[] = (accountsResult.data ?? []).map((row) => ({
    id: row.id,
    stripe_account_id: row.stripe_account_id,
    plaid_item_id: row.plaid_item_id,
    institution_name: row.institution_name,
    display_name: row.display_name,
    last4: row.last4,
    kind: asAccountKind(row.kind),
    subtype: row.subtype,
    current_balance: Number(row.current_balance),
    available_balance: Number(row.available_balance),
    currency: row.currency,
    status: row.status,
  }));

  const transactions: BankTransaction[] = txRows.map((row) => ({
    id: row.id,
    account_id: row.account_id,
    stripe_transaction_id: row.stripe_transaction_id,
    amount: Number(row.amount),
    direction: asDirection(row.direction),
    description: row.description,
    merchant: row.merchant,
    category: asSpendCategory(row.category),
    transacted_on: row.transacted_on,
    pending: row.pending,
  }));

  const items: BankItem[] = (itemsResult.data ?? []).map((row) => ({
    ...row,
    status: row.status === "reconnect" ? "reconnect" : "active",
  }));

  return { profile, items, accounts, transactions };
}

export async function clearBankSnapshot(db: Db): Promise<void> {
  const tx = await db.from("bank_transactions").delete().not("user_id", "is", null);
  if (tx.error) {
    if (missingTable(tx.error)) throw new BankTablesMissing();
    fail("Could not clear bank transactions", tx.error);
  }
  const accounts = await db.from("bank_accounts").delete().not("user_id", "is", null);
  if (accounts.error) {
    if (missingTable(accounts.error)) throw new BankTablesMissing();
    fail("Could not clear bank accounts", accounts.error);
  }
  const profile = await db.from("bank_profile").delete().not("user_id", "is", null);
  if (profile.error) {
    if (missingTable(profile.error)) throw new BankTablesMissing();
    fail("Could not clear bank connection", profile.error);
  }
}
