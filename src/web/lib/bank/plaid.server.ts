/** Plaid REST helpers for Link, accounts, and transactions. Server-only. */

export interface PlaidAccount {
  account_id: string;
  name: string;
  official_name: string | null;
  mask: string | null;
  type: string;
  subtype: string | null;
  balances: {
    available: number | null;
    current: number | null;
    iso_currency_code: string | null;
  };
}

export interface PlaidTransaction {
  transaction_id: string;
  account_id: string;
  amount: number;
  date: string;
  name: string;
  merchant_name?: string | null;
  pending: boolean;
  personal_finance_category?: { primary?: string | null; detailed?: string | null } | null;
}

export interface TransactionChanges {
  upserts: PlaidTransaction[];
  removed: string[];
  cursor: string | null;
  historyReady: boolean;
}

export class PlaidError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
    this.name = "PlaidError";
  }
}

/** Plaid can only go back this far if it is asked when the bank is first linked. */
const HISTORY_DAYS = 365;

export function plaidEnv(): "sandbox" | "production" {
  const value = process.env["PLAID_ENV"]?.trim().toLowerCase();
  if (!value || value === "sandbox") return "sandbox";
  if (value === "production") return "production";
  throw new Error('PLAID_ENV must be "sandbox" or "production".');
}

export function plaidConfigured(): boolean {
  return ["PLAID_CLIENT_ID", "PLAID_SECRET", "PLAID_TOKEN_KEY"].every((name) =>
    Boolean(process.env[name]?.trim()),
  );
}

async function plaidRequest<T>(path: string, body: Record<string, unknown>): Promise<T> {
  if (!plaidConfigured()) {
    throw new Error(
      "Plaid is not configured. Add PLAID_CLIENT_ID, PLAID_SECRET, and PLAID_TOKEN_KEY.",
    );
  }
  const response = await fetch(`https://${plaidEnv()}.plaid.com${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env["PLAID_CLIENT_ID"]?.trim(),
      secret: process.env["PLAID_SECRET"]?.trim(),
      ...body,
    }),
  });
  const payload = (await response.json().catch(() => ({}))) as T & {
    error_message?: string;
    error_code?: string;
    display_message?: string | null;
  };
  if (!response.ok) {
    throw new PlaidError(
      payload.display_message || payload.error_message || "Plaid request failed.",
      payload.error_code ?? `HTTP_${response.status}`,
    );
  }
  return payload;
}

/** With an access token, Link opens in update mode so the person can sign in to that bank again. */
export async function createLinkToken(userId: string, accessToken?: string): Promise<string> {
  const created = await plaidRequest<{ link_token: string }>("/link/token/create", {
    user: { client_user_id: userId },
    client_name: "Satellite",
    country_codes: ["US"],
    language: "en",
    ...(accessToken
      ? { access_token: accessToken }
      : {
          products: ["transactions"],
          transactions: { days_requested: HISTORY_DAYS },
          account_filters: {
            depository: { account_subtypes: ["checking", "savings"] },
            credit: { account_subtypes: ["credit card"] },
          },
        }),
  });
  return created.link_token;
}

export async function exchangePublicToken(
  publicToken: string,
): Promise<{ item_id: string; access_token: string }> {
  return plaidRequest("/item/public_token/exchange", { public_token: publicToken });
}

export async function getAccounts(accessToken: string): Promise<{
  accounts: PlaidAccount[];
  item: { institution_id?: string | null };
}> {
  return plaidRequest("/accounts/get", { access_token: accessToken });
}

export async function getInstitutionName(
  institutionId: string | null | undefined,
): Promise<string> {
  if (!institutionId) return "Bank";
  try {
    const result = await plaidRequest<{ institution: { name: string } }>(
      "/institutions/get_by_id",
      { institution_id: institutionId, country_codes: ["US"] },
    );
    return result.institution.name || "Bank";
  } catch {
    return "Bank";
  }
}

interface SyncPage {
  added: PlaidTransaction[];
  modified: PlaidTransaction[];
  removed: { transaction_id: string }[];
  next_cursor: string;
  has_more: boolean;
  transactions_update_status?: string;
}

/** Everything that changed since `cursor`. A null cursor reads the full history. */
export async function getTransactionChanges(
  accessToken: string,
  cursor: string | null,
): Promise<TransactionChanges> {
  for (let attempt = 1; ; attempt++) {
    const upserts = new Map<string, PlaidTransaction>();
    const removed = new Set<string>();
    let next = cursor;
    try {
      for (;;) {
        const page: SyncPage = await plaidRequest("/transactions/sync", {
          access_token: accessToken,
          count: 500,
          ...(next ? { cursor: next } : {}),
        });
        for (const row of [...page.added, ...page.modified]) {
          upserts.set(row.transaction_id, row);
          removed.delete(row.transaction_id);
        }
        for (const row of page.removed) {
          upserts.delete(row.transaction_id);
          removed.add(row.transaction_id);
        }
        next = page.next_cursor || null;
        if (!page.has_more) {
          return {
            upserts: [...upserts.values()],
            removed: [...removed],
            cursor: next,
            historyReady: page.transactions_update_status === "HISTORICAL_UPDATE_COMPLETE",
          };
        }
      }
    } catch (error) {
      // The data moved while paging. Plaid requires starting over from the first page.
      const moved =
        error instanceof PlaidError &&
        error.code === "TRANSACTIONS_SYNC_MUTATION_DURING_PAGINATION";
      if (!moved || attempt === 3) throw error;
    }
  }
}

export async function removeItem(accessToken: string): Promise<void> {
  try {
    await plaidRequest("/item/remove", { access_token: accessToken });
  } catch (error) {
    // Already gone, or made in Plaid's other environment. Either way there is nothing to remove.
    const gone =
      error instanceof PlaidError &&
      ["ITEM_NOT_FOUND", "INVALID_ACCESS_TOKEN"].includes(error.code);
    if (!gone) throw error;
  }
}

export function accountKind(type: string): "cash" | "credit" | "investment" | "other" {
  if (type === "depository") return "cash";
  if (type === "credit") return "credit";
  if (type === "investment") return "investment";
  return "other";
}
