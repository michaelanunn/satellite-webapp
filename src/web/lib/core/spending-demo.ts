/** Sample banks and spending so Economics can look like a money app before Link is connected. */

import {
  categorizeSpend,
  merchantFromDescription,
  type BankAccount,
  type BankSnapshot,
  type BankTransaction,
} from "@/lib/core/spending";

function isoDay(now: Date, daysAgo: number): string {
  const date = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  date.setUTCDate(date.getUTCDate() - daysAgo);
  return date.toISOString().slice(0, 10);
}

function tx(
  id: string,
  accountId: string,
  daysAgo: number,
  amount: number,
  direction: "in" | "out",
  description: string,
  now: Date,
): BankTransaction {
  const merchant = merchantFromDescription(description);
  return {
    id,
    account_id: accountId,
    stripe_transaction_id: null,
    amount,
    direction,
    description,
    merchant,
    category: categorizeSpend(description, direction),
    transacted_on: isoDay(now, daysAgo),
    pending: false,
  };
}

export function buildDemoBank(now = new Date()): BankSnapshot {
  const checking = "demo-checking";
  const savings = "demo-savings";
  const credit = "demo-credit";
  const accounts: BankAccount[] = [
    {
      id: checking,
      stripe_account_id: null,
      plaid_item_id: null,
      institution_name: "Bank of America",
      display_name: "Advantage Debit",
      last4: "4242",
      kind: "cash",
      subtype: "checking",
      current_balance: 4820.44,
      available_balance: 4820.44,
      currency: "usd",
      status: "active",
    },
    {
      id: savings,
      stripe_account_id: null,
      plaid_item_id: null,
      institution_name: "Ally",
      display_name: "Online Savings",
      last4: "1881",
      kind: "cash",
      subtype: "savings",
      current_balance: 12640.12,
      available_balance: 12640.12,
      currency: "usd",
      status: "active",
    },
    {
      id: credit,
      stripe_account_id: null,
      plaid_item_id: null,
      institution_name: "Capital One",
      display_name: "Venture Card",
      last4: "1005",
      kind: "credit",
      subtype: "credit card",
      current_balance: 864.2,
      available_balance: 4135.8,
      currency: "usd",
      status: "active",
    },
  ];

  const transactions: BankTransaction[] = [
    tx("d1", checking, 2, 3200, "in", "Payroll Direct Dep", now),
    tx("d2", checking, 3, 1850, "out", "Rent Apartment", now),
    tx("d3", checking, 4, 86.42, "out", "Whole Foods", now),
    tx("d4", credit, 5, 14.8, "out", "Starbucks", now),
    tx("d5", credit, 6, 42.19, "out", "Uber Eats", now),
    tx("d6", checking, 7, 54.1, "out", "Shell Gas", now),
    tx("d7", credit, 8, 15.49, "out", "Netflix", now),
    tx("d8", credit, 9, 11.99, "out", "Spotify", now),
    tx("d9", checking, 10, 92.33, "out", "Verizon Wireless", now),
    tx("d10", credit, 11, 63.2, "out", "Amazon", now),
    tx("d11", checking, 12, 28.5, "out", "CVS Pharmacy", now),
    tx("d12", credit, 14, 36.75, "out", "Chipotle", now),
    tx("d13", checking, 16, 120, "out", "Transfer to Ally Savings", now),
    tx("d14", savings, 16, 120, "in", "Transfer from Checking", now),
    tx("d15", checking, 32, 3200, "in", "Payroll Direct Dep", now),
    tx("d16", checking, 33, 1850, "out", "Rent Apartment", now),
    tx("d17", credit, 38, 15.49, "out", "Netflix", now),
    tx("d18", credit, 39, 11.99, "out", "Spotify", now),
    tx("d19", checking, 40, 91.8, "out", "Verizon Wireless", now),
    tx("d20", credit, 41, 78.4, "out", "Trader Joe's", now),
    tx("d21", checking, 44, 48.6, "out", "Lyft", now),
    tx("d22", credit, 47, 129.0, "out", "Delta Airline", now),
    tx("d23", checking, 62, 3200, "in", "Payroll Direct Dep", now),
    tx("d24", checking, 63, 1850, "out", "Rent Apartment", now),
    tx("d25", credit, 68, 15.49, "out", "Netflix", now),
    tx("d26", credit, 69, 11.99, "out", "Spotify", now),
    tx("d27", checking, 70, 90.15, "out", "Verizon Wireless", now),
    tx("d28", credit, 72, 22.4, "out", "Sweetgreen", now),
    tx("d29", checking, 75, 210.55, "out", "Geico Insurance", now),
    tx("d30", credit, 78, 54.0, "out", "Target", now),
  ];

  return {
    profile: {
      source: "demo",
      stripe_customer_id: null,
      last_synced_at: now.toISOString(),
    },
    items: [],
    accounts,
    transactions,
  };
}
