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
  merchant_name: string | null;
  pending: boolean;
  personal_finance_category?: { primary?: string | null } | null;
}

export interface PlaidItemTokens {
  item_id: string;
  access_token: string;
}

function plaidEnv(): "sandbox" | "development" | "production" {
  const value = process.env["PLAID_ENV"]?.trim().toLowerCase();
  if (value === "production" || value === "development") return value;
  return "sandbox";
}

function plaidHost(): string {
  const env = plaidEnv();
  if (env === "production") return "https://production.plaid.com";
  if (env === "development") return "https://development.plaid.com";
  return "https://sandbox.plaid.com";
}

export function plaidConfigured(): boolean {
  return Boolean(process.env["PLAID_CLIENT_ID"]?.trim() && process.env["PLAID_SECRET"]?.trim());
}

async function plaidRequest<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const clientId = process.env["PLAID_CLIENT_ID"]?.trim() ?? "";
  const secret = process.env["PLAID_SECRET"]?.trim() ?? "";
  if (!clientId || !secret) {
    throw new Error("Plaid is not configured. Add PLAID_CLIENT_ID and PLAID_SECRET.");
  }
  const response = await fetch(`${plaidHost()}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: clientId, secret, ...body }),
  });
  const payload = (await response.json()) as T & {
    error_message?: string;
    error_code?: string;
    display_message?: string;
  };
  if (!response.ok) {
    throw new Error(
      payload.display_message ||
        payload.error_message ||
        payload.error_code ||
        "Plaid request failed.",
    );
  }
  return payload;
}

export async function createLinkToken(userId: string): Promise<string> {
  const created = await plaidRequest<{ link_token: string }>("/link/token/create", {
    user: { client_user_id: userId },
    client_name: "Satellite",
    products: ["transactions"],
    country_codes: ["US"],
    language: "en",
    account_filters: {
      depository: { account_subtypes: ["checking", "savings"] },
      credit: { account_subtypes: ["credit card"] },
    },
  });
  return created.link_token;
}

export async function exchangePublicToken(publicToken: string): Promise<PlaidItemTokens> {
  return plaidRequest<PlaidItemTokens>("/item/public_token/exchange", {
    public_token: publicToken,
  });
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
      {
        institution_id: institutionId,
        country_codes: ["US"],
      },
    );
    return result.institution.name || "Bank";
  } catch {
    return "Bank";
  }
}

function isoDaysAgo(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

export async function getTransactions(accessToken: string): Promise<PlaidTransaction[]> {
  const start = isoDaysAgo(90);
  const end = new Date().toISOString().slice(0, 10);
  const out: PlaidTransaction[] = [];
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      let offset = 0;
      let total = Infinity;
      while (offset < total && offset < 2000) {
        const page = await plaidRequest<{
          transactions: PlaidTransaction[];
          total_transactions: number;
        }>("/transactions/get", {
          access_token: accessToken,
          start_date: start,
          end_date: end,
          options: { count: 500, offset },
        });
        out.push(...page.transactions);
        total = page.total_transactions;
        offset += page.transactions.length;
        if (page.transactions.length === 0) break;
      }
      return out;
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (!/PRODUCT_NOT_READY|not ready/i.test(message) || attempt === 5) throw error;
      await new Promise((resolve) => setTimeout(resolve, 800));
    }
  }
  return out;
}

export async function removeItem(accessToken: string): Promise<void> {
  await plaidRequest("/item/remove", { access_token: accessToken });
}

export function accountKind(type: string): "cash" | "credit" | "investment" | "other" {
  if (type === "depository") return "cash";
  if (type === "credit") return "credit";
  if (type === "investment") return "investment";
  return "other";
}
