/** Bank accounts, spending totals, categories, and recurring charges. No DOM or React here. */

export const BANK_ACCOUNT_KINDS = ["cash", "credit", "investment", "other"] as const;
export type BankAccountKind = (typeof BANK_ACCOUNT_KINDS)[number];

export const SPEND_CATEGORIES = [
  "Housing",
  "Groceries",
  "Dining",
  "Shopping",
  "Transport",
  "Entertainment",
  "Bills",
  "Health",
  "Travel",
  "Income",
  "Transfer",
  "Other",
] as const;
export type SpendCategory = (typeof SPEND_CATEGORIES)[number];

export const BANK_SOURCES = ["plaid", "demo"] as const;
export type BankSource = (typeof BANK_SOURCES)[number];

/** One linked institution. The access token never leaves the server. */
export interface BankItem {
  item_id: string;
  institution_name: string;
  status: "active" | "reconnect";
  history_ready: boolean;
  auto_sync: boolean;
  last_synced_at: string | null;
}

export interface BankProfile {
  source: BankSource | null;
  stripe_customer_id: string | null;
  last_synced_at: string | null;
}

export interface BankAccount {
  id: string;
  stripe_account_id: string | null;
  plaid_item_id: string | null;
  institution_name: string;
  display_name: string;
  last4: string;
  kind: BankAccountKind;
  subtype: string;
  current_balance: number;
  available_balance: number;
  currency: string;
  status: string;
}

export interface BankTransaction {
  id: string;
  account_id: string;
  stripe_transaction_id: string | null;
  amount: number;
  direction: "in" | "out";
  description: string;
  merchant: string;
  category: SpendCategory;
  transacted_on: string;
  pending: boolean;
}

export interface BankSnapshot {
  profile: BankProfile;
  items: BankItem[];
  accounts: BankAccount[];
  transactions: BankTransaction[];
}

export interface CategorySpend {
  category: SpendCategory;
  amount: number;
  share: number;
}

export interface RecurringCharge {
  merchant: string;
  category: SpendCategory;
  amount: number;
  cadence: "monthly";
  last_on: string;
  next_on: string;
}

export interface MonthSpend {
  month: string;
  income: number;
  spent: number;
  left: number;
}

export const EMPTY_BANK_PROFILE: BankProfile = {
  source: null,
  stripe_customer_id: null,
  last_synced_at: null,
};

export const EMPTY_BANK_SNAPSHOT: BankSnapshot = {
  profile: { ...EMPTY_BANK_PROFILE },
  items: [],
  accounts: [],
  transactions: [],
};

const CATEGORY_RULES: { category: SpendCategory; pattern: RegExp }[] = [
  {
    category: "Income",
    pattern: /\b(payroll|salary|direct dep|paycheck|deposit|interest paid)\b/i,
  },
  { category: "Transfer", pattern: /\b(transfer|xfer|zelle|venmo|paypal|cash app|withdrawal)\b/i },
  { category: "Housing", pattern: /\b(rent|mortgage|hoa|apartment|landlord)\b/i },
  {
    category: "Groceries",
    pattern: /\b(grocery|groceries|whole foods|trader joe|safeway|kroger|aldi|costco|wegmans)\b/i,
  },
  {
    category: "Dining",
    pattern:
      /\b(restaurant|cafe|coffee|starbucks|mcdonald|chipotle|doordash|uber eats|grubhub|sweetgreen)\b/i,
  },
  {
    category: "Transport",
    pattern: /\b(uber|lyft|shell|chevron|exxon|bp |gas |parking|transit|metro|clipper)\b/i,
  },
  {
    category: "Entertainment",
    pattern: /\b(netflix|spotify|hulu|disney|youtube|steam|cinema|amc |concert)\b/i,
  },
  {
    category: "Bills",
    pattern:
      /\b(verizon|at&t|t-mobile|comcast|xfinity|pg&e|electric|water bill|insurance|geico|state farm)\b/i,
  },
  {
    category: "Health",
    pattern: /\b(pharmacy|cvs|walgreens|clinic|dental|hospital|fitness|gym)\b/i,
  },
  {
    category: "Travel",
    pattern: /\b(airline|united|delta|airbnb|hotel|marriott|hilton|expedia)\b/i,
  },
  {
    category: "Shopping",
    pattern: /\b(amazon|target|walmart|apple\.com|best buy|ikea|nike|nordstrom)\b/i,
  },
];

export function cleanMerchant(value: string): string {
  return value.replace(/\s+/g, " ").trim().slice(0, 120);
}

export function merchantFromDescription(description: string): string {
  const cleaned = cleanMerchant(description)
    .replace(/^(pos|debit|checkcard|purchase|payment to|ach)\s+/i, "")
    .replace(/\s+#?\d{3,}.*$/, "")
    .replace(/\s+\d{2}\/\d{2}.*$/, "");
  return cleaned || "Unknown";
}

export function categorizeSpend(description: string, direction: "in" | "out"): SpendCategory {
  if (direction === "in") {
    if (CATEGORY_RULES[1]?.pattern.test(description)) return "Transfer";
    return "Income";
  }
  for (const rule of CATEGORY_RULES) {
    if (rule.category === "Income") continue;
    if (rule.pattern.test(description)) return rule.category;
  }
  return "Other";
}

const PLAID_CATEGORIES: Record<string, SpendCategory> = {
  INCOME: "Income",
  LOAN_DISBURSEMENTS: "Transfer",
  LOAN_PAYMENTS: "Bills",
  TRANSFER_IN: "Transfer",
  TRANSFER_OUT: "Transfer",
  BANK_FEES: "Bills",
  ENTERTAINMENT: "Entertainment",
  FOOD_AND_DRINK: "Dining",
  GENERAL_MERCHANDISE: "Shopping",
  HOME_IMPROVEMENT: "Housing",
  MEDICAL: "Health",
  PERSONAL_CARE: "Health",
  GENERAL_SERVICES: "Other",
  GOVERNMENT_AND_NON_PROFIT: "Other",
  TRANSPORTATION: "Transport",
  TRAVEL: "Travel",
  RENT_AND_UTILITIES: "Bills",
};

const PLAID_DETAILED: Record<string, SpendCategory> = {
  // Paying a card moves money between accounts. The purchases were already counted.
  LOAN_PAYMENTS_CREDIT_CARD_PAYMENT: "Transfer",
  LOAN_PAYMENTS_MORTGAGE_PAYMENT: "Housing",
  FOOD_AND_DRINK_GROCERIES: "Groceries",
  GENERAL_SERVICES_INSURANCE: "Bills",
  RENT_AND_UTILITIES_RENT: "Housing",
};

/** Plaid's own category when it has one, otherwise a guess from the description. */
export function categoryFromPlaid(
  category: { primary?: string | null; detailed?: string | null } | null | undefined,
  description: string,
  direction: "in" | "out",
): SpendCategory {
  return (
    PLAID_DETAILED[category?.detailed ?? ""] ??
    PLAID_CATEGORIES[category?.primary ?? ""] ??
    categorizeSpend(description, direction)
  );
}

const SYNC_EVERY_MS = 6 * 60 * 60 * 1000;
const HISTORY_RETRY_MS = 60 * 1000;

/** Older transactions arrive a minute or so after linking, so check sooner until they do. */
export function itemNeedsSync(item: BankItem, now: number): boolean {
  if (!item.auto_sync || item.status === "reconnect") return false;
  if (!item.last_synced_at) return true;
  const age = now - Date.parse(item.last_synced_at);
  return age > (item.history_ready ? SYNC_EVERY_MS : HISTORY_RETRY_MS);
}

export function monthFromDay(day: string): string {
  return day.slice(0, 7);
}

export function addCalendarMonths(month: string, delta: number): string {
  const year = Number(month.slice(0, 4));
  const index = Number(month.slice(5, 7)) - 1 + delta;
  const nextYear = year + Math.floor(index / 12);
  const nextMonth = ((index % 12) + 12) % 12;
  return `${nextYear}-${String(nextMonth + 1).padStart(2, "0")}`;
}

export function currentMonth(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function transactionsInMonth(
  transactions: readonly BankTransaction[],
  month: string,
): BankTransaction[] {
  return transactions
    .filter((row) => monthFromDay(row.transacted_on) === month && !row.pending)
    .sort((a, b) =>
      a.transacted_on < b.transacted_on ? 1 : a.transacted_on > b.transacted_on ? -1 : 0,
    );
}

export function monthSpend(transactions: readonly BankTransaction[], month: string): MonthSpend {
  let income = 0;
  let spent = 0;
  for (const row of transactionsInMonth(transactions, month)) {
    if (row.category === "Transfer") continue;
    if (row.direction === "in") income += row.amount;
    else spent += row.amount;
  }
  return { month, income, spent, left: income - spent };
}

export function categorySpend(
  transactions: readonly BankTransaction[],
  month: string,
): CategorySpend[] {
  const map = new Map<SpendCategory, number>();
  for (const row of transactionsInMonth(transactions, month)) {
    if (row.direction !== "out" || row.category === "Transfer") continue;
    map.set(row.category, (map.get(row.category) ?? 0) + row.amount);
  }
  const total = [...map.values()].reduce((sum, amount) => sum + amount, 0);
  return [...map.entries()]
    .map(([category, amount]) => ({
      category,
      amount,
      share: total > 0 ? amount / total : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function netWorth(accounts: readonly BankAccount[]): {
  cash: number;
  investments: number;
  credit: number;
  net: number;
} {
  let cash = 0;
  let investments = 0;
  let credit = 0;
  for (const account of accounts) {
    if (account.kind === "credit") credit += Math.abs(account.current_balance);
    else if (account.kind === "investment") investments += account.current_balance;
    else cash += account.current_balance;
  }
  return { cash, investments, credit, net: cash + investments - credit };
}

function daysBetween(a: string, b: string): number {
  const start = Date.parse(`${a}T00:00:00Z`);
  const end = Date.parse(`${b}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
  return Math.round((end - start) / 86_400_000);
}

function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function recurringCharges(transactions: readonly BankTransaction[]): RecurringCharge[] {
  const groups = new Map<string, BankTransaction[]>();
  for (const row of transactions) {
    if (row.direction !== "out" || row.pending || row.category === "Transfer") continue;
    const key = row.merchant.toLowerCase();
    const list = groups.get(key) ?? [];
    list.push(row);
    groups.set(key, list);
  }
  const found: RecurringCharge[] = [];
  for (const rows of groups.values()) {
    const ordered = [...rows].sort((a, b) => (a.transacted_on < b.transacted_on ? -1 : 1));
    if (ordered.length < 2) continue;
    const amounts = ordered.map((row) => row.amount);
    const avg = amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length;
    if (avg <= 0) continue;
    const similar = amounts.every((amount) => Math.abs(amount - avg) / avg <= 0.18);
    if (!similar) continue;
    const gaps: number[] = [];
    for (let i = 1; i < ordered.length; i++) {
      const prev = ordered[i - 1];
      const next = ordered[i];
      if (!prev || !next) continue;
      gaps.push(daysBetween(prev.transacted_on, next.transacted_on));
    }
    const monthly = gaps.filter((gap) => gap >= 25 && gap <= 35);
    if (monthly.length < 1 || monthly.length < gaps.length - 1) continue;
    const last = ordered[ordered.length - 1];
    if (!last) continue;
    found.push({
      merchant: last.merchant,
      category: last.category,
      amount: Math.round(avg * 100) / 100,
      cadence: "monthly",
      last_on: last.transacted_on,
      next_on: addDays(last.transacted_on, 30),
    });
  }
  return found.sort((a, b) => b.amount - a.amount);
}

export function recentTransactions(
  transactions: readonly BankTransaction[],
  limit = 12,
): BankTransaction[] {
  return [...transactions]
    .sort((a, b) =>
      a.transacted_on < b.transacted_on ? 1 : a.transacted_on > b.transacted_on ? -1 : 0,
    )
    .slice(0, limit);
}

export function asAccountKind(value: string): BankAccountKind {
  return BANK_ACCOUNT_KINDS.some((kind) => kind === value) ? (value as BankAccountKind) : "other";
}

export function asSpendCategory(value: string): SpendCategory {
  return SPEND_CATEGORIES.some((category) => category === value)
    ? (value as SpendCategory)
    : "Other";
}

export function asBankSource(value: string | null): BankSource | null {
  return value === "plaid" || value === "demo" ? value : null;
}

export function signedAmount(row: Pick<BankTransaction, "amount" | "direction">): number {
  return row.direction === "out" ? -row.amount : row.amount;
}
