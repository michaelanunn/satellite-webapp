import {
  asAccountKind,
  asBankSource,
  asSpendCategory,
  EMPTY_BANK_PROFILE,
  type BankAccount,
  type BankProfile,
  type BankSnapshot,
  type BankTransaction,
} from "@/lib/core/spending";
import type { Json } from "@/integrations/supabase/types";
import { fail, type Db } from "./client";

function missingTable(error: { message?: string; code?: string } | null): boolean {
  const message = error?.message ?? "";
  return (
    error?.code === "42P01" ||
    error?.code === "PGRST205" ||
    /bank_(profile|accounts|transactions)/i.test(message) ||
    /plaid_items/i.test(message) ||
    /schema cache/i.test(message)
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

export async function loadBankSnapshot(db: Db): Promise<BankSnapshot> {
  const profileResult = await db
    .from("bank_profile")
    .select("source,stripe_customer_id,plaid_items,last_synced_at")
    .maybeSingle();
  if (profileResult.error) {
    if (missingTable(profileResult.error)) throw new BankTablesMissing();
    fail("Could not load bank connection", profileResult.error);
  }
  const accountsResult = await db
    .from("bank_accounts")
    .select(
      "id,stripe_account_id,institution_name,display_name,last4,kind,subtype,current_balance,available_balance,currency,status",
    )
    .order("institution_name")
    .limit(50);
  if (accountsResult.error) {
    if (missingTable(accountsResult.error)) throw new BankTablesMissing();
    fail("Could not load bank accounts", accountsResult.error);
  }
  const txResult = await db
    .from("bank_transactions")
    .select(
      "id,account_id,stripe_transaction_id,amount,direction,description,merchant,category,transacted_on,pending",
    )
    .order("transacted_on", { ascending: false })
    .limit(2000);
  if (txResult.error) {
    if (missingTable(txResult.error)) throw new BankTablesMissing();
    fail("Could not load bank transactions", txResult.error);
  }

  const profile: BankProfile = profileResult.data
    ? {
        source: asBankSource(profileResult.data.source),
        stripe_customer_id: profileResult.data.stripe_customer_id,
        plaid_items: Array.isArray(profileResult.data.plaid_items)
          ? (profileResult.data.plaid_items as unknown as BankProfile["plaid_items"])
          : [],
        last_synced_at: profileResult.data.last_synced_at,
      }
    : { ...EMPTY_BANK_PROFILE };

  const accounts: BankAccount[] = (accountsResult.data ?? []).map((row) => ({
    id: row.id,
    stripe_account_id: row.stripe_account_id,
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

  const transactions: BankTransaction[] = (txResult.data ?? []).map((row) => ({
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

  return { profile, accounts, transactions };
}

export async function saveBankSnapshot(db: Db, snapshot: BankSnapshot): Promise<BankSnapshot> {
  const profileWrite = await db.from("bank_profile").upsert(
    {
      source: snapshot.profile.source,
      stripe_customer_id: snapshot.profile.stripe_customer_id,
      plaid_items: snapshot.profile.plaid_items as unknown as Json,
      last_synced_at: snapshot.profile.last_synced_at,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (profileWrite.error) {
    if (missingTable(profileWrite.error)) throw new BankTablesMissing();
    fail("Could not save bank connection", profileWrite.error);
  }

  const clearTx = await db.from("bank_transactions").delete().not("user_id", "is", null);
  if (clearTx.error) {
    if (missingTable(clearTx.error)) throw new BankTablesMissing();
    fail("Could not refresh bank transactions", clearTx.error);
  }
  const clearAccounts = await db.from("bank_accounts").delete().not("user_id", "is", null);
  if (clearAccounts.error) {
    if (missingTable(clearAccounts.error)) throw new BankTablesMissing();
    fail("Could not refresh bank accounts", clearAccounts.error);
  }

  if (snapshot.accounts.length > 0) {
    const inserted = await db
      .from("bank_accounts")
      .insert(
        snapshot.accounts.map((account) => ({
          id: account.id,
          stripe_account_id: account.stripe_account_id,
          institution_name: account.institution_name,
          display_name: account.display_name,
          last4: account.last4,
          kind: account.kind,
          subtype: account.subtype,
          current_balance: account.current_balance,
          available_balance: account.available_balance,
          currency: account.currency,
          status: account.status,
        })),
      )
      .select("id");
    if (inserted.error) {
      if (missingTable(inserted.error)) throw new BankTablesMissing();
      fail("Could not save bank accounts", inserted.error);
    }
  }

  if (snapshot.transactions.length > 0) {
    const inserted = await db.from("bank_transactions").insert(
      snapshot.transactions.map((row) => ({
        id: row.id,
        account_id: row.account_id,
        stripe_transaction_id: row.stripe_transaction_id,
        amount: row.amount,
        direction: row.direction,
        description: row.description,
        merchant: row.merchant,
        category: row.category,
        transacted_on: row.transacted_on,
        pending: row.pending,
      })),
    );
    if (inserted.error) {
      if (missingTable(inserted.error)) throw new BankTablesMissing();
      fail("Could not save bank transactions", inserted.error);
    }
  }

  return loadBankSnapshot(db);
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
