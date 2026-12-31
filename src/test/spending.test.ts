import { describe, expect, it } from "vitest";
import { buildDemoBank } from "@/lib/core/spending-demo";
import {
  categorizeSpend,
  categorySpend,
  currentMonth,
  monthSpend,
  netWorth,
  recurringCharges,
} from "@/lib/core/spending";

describe("spending", () => {
  it("categorizes merchants from a bank description", () => {
    expect(categorizeSpend("Whole Foods", "out")).toBe("Groceries");
    expect(categorizeSpend("Payroll Direct Dep", "in")).toBe("Income");
    expect(categorizeSpend("Netflix", "out")).toBe("Entertainment");
  });

  it("rolls sample banks into net worth, monthly spend, and recurring charges", () => {
    const snapshot = buildDemoBank(new Date("2026-12-31T12:00:00Z"));
    const month = currentMonth(new Date("2026-12-31T12:00:00Z"));
    expect(
      snapshot.accounts.some((account) => account.institution_name === "Bank of America"),
    ).toBe(true);
    expect(snapshot.accounts.some((account) => account.institution_name === "Capital One")).toBe(
      true,
    );
    const worth = netWorth(snapshot.accounts);
    expect(worth.cash).toBeGreaterThan(10000);
    expect(worth.credit).toBeGreaterThan(0);
    expect(worth.net).toBe(worth.cash + worth.investments - worth.credit);

    const totals = monthSpend(snapshot.transactions, month);
    expect(totals.spent).toBeGreaterThan(0);
    expect(totals.income).toBeGreaterThan(0);

    const categories = categorySpend(snapshot.transactions, month);
    expect(categories.some((row) => row.category === "Housing")).toBe(true);

    const recurring = recurringCharges(snapshot.transactions);
    expect(recurring.some((row) => row.merchant === "Netflix")).toBe(true);
    expect(recurring.some((row) => row.merchant === "Spotify")).toBe(true);
  });
});
