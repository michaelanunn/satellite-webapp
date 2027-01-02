/** Links, refreshes, and removes banks. Tokens are decrypted here and go only to Plaid. */

import { fail, type Db } from "@/lib/api/client";
import * as plaid from "@/lib/bank/plaid.server";
import { decryptToken, encryptToken } from "@/lib/bank/token-cipher.server";
import { categoryFromPlaid, merchantFromDescription } from "@/lib/core/spending";

const UPSERT_CHUNK = 500;
const DELETE_CHUNK = 100;

interface ItemRow {
  item_id: string;
  access_token_cipher: string;
  institution_name: string;
  cursor: string | null;
  status: string;
}

function chunks<T>(rows: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
  return out;
}

async function loadItems(db: Db, userId: string, itemId?: string): Promise<ItemRow[]> {
  let query = db
    .from("bank_items")
    .select("item_id,access_token_cipher,institution_name,cursor,status")
    .eq("user_id", userId);
  if (itemId) query = query.eq("item_id", itemId);
  const { data, error } = await query;
  if (error) fail("Could not load linked banks", error);
  return data;
}

export async function bankTablesReady(db: Db): Promise<boolean> {
  const { error } = await db.from("bank_items").select("item_id").limit(1);
  return !error;
}

export async function linkToken(db: Db, userId: string, itemId?: string): Promise<string> {
  if (!itemId) return plaid.createLinkToken(userId);
  const [item] = await loadItems(db, userId, itemId);
  if (!item) throw new Error("That bank is no longer linked.");
  return plaid.createLinkToken(
    userId,
    await decryptToken(item.access_token_cipher, userId, item.item_id),
  );
}

/** Linking the same login twice would count every balance and purchase twice. */
async function assertNotLinked(
  db: Db,
  userId: string,
  institutionId: string | null,
  accounts: plaid.PlaidAccount[],
): Promise<void> {
  if (!institutionId) return;
  const items = await db
    .from("bank_items")
    .select("item_id,institution_name")
    .eq("user_id", userId)
    .eq("institution_id", institutionId);
  if (items.error) fail("Could not check linked banks", items.error);
  if (items.data.length === 0) return;
  const existing = await db
    .from("bank_accounts")
    .select("display_name,last4")
    .in(
      "plaid_item_id",
      items.data.map((item) => item.item_id),
    );
  if (existing.error) fail("Could not check linked accounts", existing.error);
  const key = (name: string, last4: string) => `${name}\n${last4}`;
  const known = new Set(existing.data.map((row) => key(row.display_name, row.last4)));
  if (accounts.some((row) => known.has(key(accountName(row), row.mask ?? "")))) {
    throw new Error(
      `${items.data[0]?.institution_name ?? "That bank"} is already linked. Refresh or reconnect it instead.`,
    );
  }
}

function accountName(account: plaid.PlaidAccount): string {
  return account.official_name || account.name || "Account";
}

export async function linkBank(
  db: Db,
  userId: string,
  publicToken: string,
): Promise<{ synced: boolean }> {
  const { item_id, access_token } = await plaid.exchangePublicToken(publicToken);
  let item: ItemRow;
  try {
    const { accounts, item: remote } = await plaid.getAccounts(access_token);
    const institutionId = remote.institution_id ?? null;
    await assertNotLinked(db, userId, institutionId, accounts);
    item = {
      item_id,
      access_token_cipher: await encryptToken(access_token, userId, item_id),
      institution_name: await plaid.getInstitutionName(institutionId),
      cursor: null,
      status: "active",
    };
    const saved = await db
      .from("bank_items")
      .insert({ ...item, user_id: userId, institution_id: institutionId });
    if (saved.error) fail("Could not save that bank", saved.error);
  } catch (error) {
    // Without a saved token nobody could ever disconnect this bank, so undo it at Plaid now.
    await plaid.removeItem(access_token).catch(() => undefined);
    throw error;
  }

  // Sample banks would mix with real ones.
  const samples = await db
    .from("bank_accounts")
    .delete()
    .eq("user_id", userId)
    .is("plaid_item_id", null);
  if (samples.error) fail("Could not clear sample banks", samples.error);
  await touchProfile(db, userId);

  try {
    return { synced: await syncItem(db, userId, item) };
  } catch (error) {
    // The bank is linked and saved. The next refresh picks up from here.
    console.error("First bank sync failed", error instanceof Error ? error.message : error);
    return { synced: false };
  }
}

async function touchProfile(db: Db, userId: string): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await db
    .from("bank_profile")
    .upsert(
      { user_id: userId, source: "plaid", last_synced_at: now, updated_at: now },
      { onConflict: "user_id" },
    );
  if (error) fail("Could not save bank connection", error);
}

async function markReconnect(db: Db, userId: string, itemId: string): Promise<void> {
  const item = await db
    .from("bank_items")
    .update({ status: "reconnect" })
    .eq("user_id", userId)
    .eq("item_id", itemId);
  if (item.error) fail("Could not update that bank", item.error);
  const accounts = await db
    .from("bank_accounts")
    .update({ status: "reconnect" })
    .eq("user_id", userId)
    .eq("plaid_item_id", itemId);
  if (accounts.error) fail("Could not update bank accounts", accounts.error);
}

/** Returns false when the bank wants the person to sign in again. */
async function syncItem(db: Db, userId: string, item: ItemRow): Promise<boolean> {
  const token = await decryptToken(item.access_token_cipher, userId, item.item_id);
  let accounts: plaid.PlaidAccount[];
  let changes: plaid.TransactionChanges;
  try {
    ({ accounts } = await plaid.getAccounts(token));
    changes = await plaid.getTransactionChanges(token, item.cursor);
  } catch (error) {
    if (error instanceof plaid.PlaidError && error.code === "ITEM_LOGIN_REQUIRED") {
      await markReconnect(db, userId, item.item_id);
      return false;
    }
    throw error;
  }

  const savedAccounts = await db
    .from("bank_accounts")
    .upsert(
      accounts.map((account) => {
        const current = account.balances.current ?? account.balances.available ?? 0;
        return {
          user_id: userId,
          plaid_item_id: item.item_id,
          stripe_account_id: account.account_id,
          institution_name: item.institution_name,
          display_name: accountName(account),
          last4: account.mask ?? "",
          kind: plaid.accountKind(account.type),
          subtype: account.subtype || account.type,
          current_balance: current,
          available_balance: account.balances.available ?? current,
          currency: (account.balances.iso_currency_code ?? "usd").toLowerCase(),
          status: "active",
        };
      }),
      { onConflict: "user_id,stripe_account_id" },
    )
    .select("id,stripe_account_id");
  if (savedAccounts.error) fail("Could not save bank accounts", savedAccounts.error);
  const accountIds = new Map(savedAccounts.data.map((row) => [row.stripe_account_id, row.id]));

  const rows = changes.upserts.flatMap((row) => {
    const accountId = accountIds.get(row.account_id);
    if (!accountId) return [];
    // Plaid amounts are positive when money leaves the account.
    const direction = row.amount > 0 ? ("out" as const) : ("in" as const);
    const description = row.merchant_name || row.name || "Transaction";
    return [
      {
        user_id: userId,
        account_id: accountId,
        stripe_transaction_id: row.transaction_id,
        amount: Math.abs(row.amount),
        direction,
        description,
        merchant: merchantFromDescription(description),
        category: categoryFromPlaid(row.personal_finance_category, description, direction),
        transacted_on: row.date,
        pending: row.pending,
      },
    ];
  });
  for (const part of chunks(rows, UPSERT_CHUNK)) {
    const { error } = await db
      .from("bank_transactions")
      .upsert(part, { onConflict: "user_id,stripe_transaction_id" });
    if (error) fail("Could not save bank transactions", error);
  }
  for (const part of chunks(changes.removed, DELETE_CHUNK)) {
    const { error } = await db
      .from("bank_transactions")
      .delete()
      .eq("user_id", userId)
      .in("stripe_transaction_id", part);
    if (error) fail("Could not update bank transactions", error);
  }

  // Last, so a failure above repeats the same changes next time instead of skipping them.
  const saved = await db
    .from("bank_items")
    .update({
      cursor: changes.cursor,
      history_ready: changes.historyReady,
      status: "active",
      last_synced_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .eq("item_id", item.item_id);
  if (saved.error) fail("Could not finish refreshing that bank", saved.error);
  return true;
}

/** One bank failing does not stop the others. */
export async function syncBanks(
  db: Db,
  userId: string,
  itemIds?: string[],
): Promise<{ failed: string[]; reconnect: string[] }> {
  const failed: string[] = [];
  const reconnect: string[] = [];
  const items = await loadItems(db, userId);
  for (const item of items) {
    if (itemIds && !itemIds.includes(item.item_id)) continue;
    try {
      if (!(await syncItem(db, userId, item))) reconnect.push(item.institution_name);
    } catch (error) {
      console.error("Bank sync failed", error instanceof Error ? error.message : error);
      failed.push(item.institution_name);
    }
  }
  if (items.length > 0) await touchProfile(db, userId);
  return { failed, reconnect };
}

/** Ends access at Plaid first, then deletes the bank's accounts and transactions. */
export async function unlinkBanks(db: Db, userId: string, itemId?: string): Promise<void> {
  for (const item of await loadItems(db, userId, itemId)) {
    await plaid.removeItem(await decryptToken(item.access_token_cipher, userId, item.item_id));
    const { error } = await db
      .from("bank_items")
      .delete()
      .eq("user_id", userId)
      .eq("item_id", item.item_id);
    if (error) fail("Could not remove that bank", error);
  }
  if ((await loadItems(db, userId)).length > 0) return;
  const { error } = await db.from("bank_profile").delete().eq("user_id", userId);
  if (error) fail("Could not clear bank connection", error);
}
