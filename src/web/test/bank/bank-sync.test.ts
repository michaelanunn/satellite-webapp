import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/api/client";
import { linkBank, syncBanks, unlinkBanks } from "@/lib/bank/bank-sync.server";
import { getTransactionChanges } from "@/lib/bank/plaid.server";
import { decryptToken, encryptToken } from "@/lib/bank/token-cipher.server";
import { categoryFromPlaid, itemNeedsSync, type BankItem } from "@/lib/core/spending";

type Row = Record<string, unknown>;
type Reply = { status?: number; body: unknown };

/** Just enough of the Supabase query builder for bank-sync.server.ts. */
function fakeDb() {
  const tables: Record<string, Row[]> = {
    bank_items: [],
    bank_accounts: [],
    bank_transactions: [],
    bank_profile: [],
  };
  const from = (name: string) => {
    const filters: ((row: Row) => boolean)[] = [];
    let run = (): Row[] => tables[name]!.filter((row) => filters.every((ok) => ok(row)));
    const hits = run;
    const query = {
      select: () => query,
      limit: () => query,
      eq: (key: string, value: unknown) => (filters.push((row) => row[key] === value), query),
      is: (key: string, value: unknown) => (filters.push((row) => row[key] === value), query),
      in: (key: string, values: unknown[]) => (
        filters.push((row) => values.includes(row[key])),
        query
      ),
      insert: (row: Row) => ((run = () => (tables[name]!.push({ ...row }), [row])), query),
      update: (patch: Row) => ((run = () => hits().map((row) => Object.assign(row, patch))), query),
      delete: () => {
        run = () => {
          const gone = hits();
          tables[name] = tables[name]!.filter((row) => !gone.includes(row));
          return gone;
        };
        return query;
      },
      upsert: (input: Row | Row[], options: { onConflict: string }) => {
        const keys = options.onConflict.split(",");
        run = () =>
          [input].flat().map((row) => {
            const match = tables[name]!.find((old) => keys.every((key) => old[key] === row[key]));
            if (match) return Object.assign(match, row);
            const added = { id: crypto.randomUUID(), ...row };
            tables[name]!.push(added);
            return added;
          });
        return query;
      },
      then: (done: (result: { data: Row[]; error: null }) => unknown) =>
        Promise.resolve({ data: run(), error: null }).then(done),
    };
    return query;
  };
  return { db: { from } as unknown as Db, tables };
}

const calls: { path: string; body: Row }[] = [];
let replies: Record<string, Reply[]> = {};

function plaidAnswers(next: Record<string, Reply[]>) {
  replies = next;
}

const accounts = {
  body: {
    accounts: [
      {
        account_id: "acc",
        name: "Checking",
        official_name: null,
        mask: "0000",
        type: "depository",
        subtype: "checking",
        balances: { available: 90, current: 100, iso_currency_code: "USD" },
      },
    ],
    item: { institution_id: "ins_1" },
  },
};

const txn = (id: string, amount: number, extra: Row = {}) => ({
  transaction_id: id,
  account_id: "acc",
  amount,
  date: "2026-12-30",
  name: id,
  pending: false,
  ...extra,
});

const page = (extra: Row): Reply => ({
  body: {
    added: [],
    modified: [],
    removed: [],
    next_cursor: "c1",
    has_more: false,
    transactions_update_status: "HISTORICAL_UPDATE_COMPLETE",
    ...extra,
  },
});

const linkReplies = (sync: Reply) => ({
  "/item/public_token/exchange": [{ body: { item_id: "item", access_token: "access-secret" } }],
  "/accounts/get": [accounts],
  "/institutions/get_by_id": [{ body: { institution: { name: "First Bank" } } }],
  "/transactions/sync": [sync],
  "/item/remove": [{ body: {} }],
});

beforeEach(() => {
  calls.length = 0;
  vi.stubEnv("PLAID_CLIENT_ID", "client");
  vi.stubEnv("PLAID_SECRET", "secret");
  vi.stubEnv("PLAID_ENV", "sandbox");
  vi.stubEnv("PLAID_TOKEN_KEY", btoa("k".repeat(32)));
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
    const path = new URL(url).pathname;
    calls.push({ path, body: JSON.parse(init.body) as Row });
    const queue = replies[path] ?? [];
    const reply = queue.length > 1 ? queue.shift()! : queue[0];
    if (!reply) throw new Error(`Unexpected Plaid call ${path}`);
    return new Response(JSON.stringify(reply.body), { status: reply.status ?? 200 });
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("token encryption", () => {
  it("only opens for the owner and bank it was made for", async () => {
    const sealed = await encryptToken("access-secret", "user", "item");
    expect(sealed).not.toContain("access-secret");
    expect(await decryptToken(sealed, "user", "item")).toBe("access-secret");
    await expect(decryptToken(sealed, "other", "item")).rejects.toThrow("saved connection");
    await expect(decryptToken(sealed, "user", "other")).rejects.toThrow("saved connection");
  });
});

describe("transaction changes", () => {
  it("drops a pending charge that posts on a later page", async () => {
    plaidAnswers({
      "/transactions/sync": [
        page({ added: [txn("pending", 5, { pending: true })], has_more: true }),
        page({ added: [txn("posted", 5)], removed: [{ transaction_id: "pending" }] }),
      ],
    });
    const changes = await getTransactionChanges("token", null);
    expect(changes.upserts.map((row) => row.transaction_id)).toEqual(["posted"]);
    expect(changes.removed).toEqual(["pending"]);
  });

  it("starts over from the first cursor when data moves while paging", async () => {
    plaidAnswers({
      "/transactions/sync": [
        page({ added: [txn("a", 1)], has_more: true, next_cursor: "middle" }),
        {
          status: 400,
          body: { error_code: "TRANSACTIONS_SYNC_MUTATION_DURING_PAGINATION", error_message: "x" },
        },
        page({ added: [txn("b", 1)], next_cursor: "end" }),
      ],
    });
    const changes = await getTransactionChanges("token", "start");
    expect(calls.map((call) => call.body["cursor"])).toEqual(["start", "middle", "start"]);
    expect(changes.upserts.map((row) => row.transaction_id)).toEqual(["b"]);
    expect(changes.cursor).toBe("end");
  });
});

describe("linked banks", () => {
  it("saves an encrypted token, replaces sample banks, and stores transactions", async () => {
    const { db, tables } = fakeDb();
    tables["bank_accounts"]!.push({ user_id: "user", plaid_item_id: null });
    plaidAnswers(linkReplies(page({ added: [txn("coffee", 4.5), txn("pay", -1000)] })));

    expect(await linkBank(db, "user", "public")).toEqual({ synced: true });

    expect(JSON.stringify(tables)).not.toContain("access-secret");
    expect(tables["bank_accounts"]).toHaveLength(1);
    expect(tables["bank_items"]![0]).toMatchObject({
      cursor: "c1",
      institution_name: "First Bank",
    });
    expect(tables["bank_transactions"]).toMatchObject([
      { stripe_transaction_id: "coffee", amount: 4.5, direction: "out" },
      { stripe_transaction_id: "pay", amount: 1000, direction: "in" },
    ]);
  });

  it("refuses the same bank login twice and releases the new one at Plaid", async () => {
    const { db, tables } = fakeDb();
    plaidAnswers(linkReplies(page({})));
    await linkBank(db, "user", "public");
    plaidAnswers({
      ...linkReplies(page({})),
      "/item/public_token/exchange": [{ body: { item_id: "item2", access_token: "second" } }],
    });
    await expect(linkBank(db, "user", "public")).rejects.toThrow("already linked");
    expect(tables["bank_items"]).toHaveLength(1);
    expect(calls.at(-1)).toMatchObject({ path: "/item/remove", body: { access_token: "second" } });
  });

  it("keeps the data and asks for a new sign-in when the login expires", async () => {
    const { db, tables } = fakeDb();
    plaidAnswers(linkReplies(page({ added: [txn("coffee", 4.5)] })));
    await linkBank(db, "user", "public");
    plaidAnswers({
      "/accounts/get": [{ status: 400, body: { error_code: "ITEM_LOGIN_REQUIRED" } }],
    });
    expect(await syncBanks(db, "user")).toEqual({ failed: [], reconnect: ["First Bank"] });
    expect(tables["bank_items"]![0]!["status"]).toBe("reconnect");
    expect(tables["bank_transactions"]).toHaveLength(1);
  });

  it("keeps the saved bank when Plaid could not end access", async () => {
    const { db, tables } = fakeDb();
    plaidAnswers(linkReplies(page({})));
    await linkBank(db, "user", "public");
    plaidAnswers({
      "/item/remove": [{ status: 500, body: { error_code: "INTERNAL_SERVER_ERROR" } }],
    });
    await expect(unlinkBanks(db, "user")).rejects.toThrow();
    expect(tables["bank_items"]).toHaveLength(1);

    plaidAnswers({ "/item/remove": [{ body: {} }] });
    await unlinkBanks(db, "user");
    expect(tables["bank_items"]).toHaveLength(0);
    expect(tables["bank_profile"]).toHaveLength(0);
  });
});

describe("bank rules", () => {
  it("does not count card payments as spending or income", () => {
    const payment = { primary: "LOAN_PAYMENTS", detailed: "LOAN_PAYMENTS_CREDIT_CARD_PAYMENT" };
    expect(categoryFromPlaid(payment, "Payment Thank You", "in")).toBe("Transfer");
    expect(categoryFromPlaid(payment, "Capital One Autopay", "out")).toBe("Transfer");
    expect(categoryFromPlaid(null, "Netflix", "out")).toBe("Entertainment");
  });

  it("checks again soon until the full history has arrived", () => {
    const item: BankItem = {
      item_id: "item",
      institution_name: "First Bank",
      status: "active",
      history_ready: false,
      auto_sync: true,
      last_synced_at: "2027-01-01T00:00:00Z",
    };
    const later = Date.parse("2027-01-01T00:05:00Z");
    expect(itemNeedsSync(item, later)).toBe(true);
    expect(itemNeedsSync({ ...item, history_ready: true }, later)).toBe(false);
    expect(itemNeedsSync({ ...item, auto_sync: false }, later)).toBe(false);
  });
});
