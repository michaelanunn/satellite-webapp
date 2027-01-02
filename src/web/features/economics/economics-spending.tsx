import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useQuery } from "@tanstack/react-query";
import { BankConnectPanel } from "@/features/economics/bank-connect";
import { Button } from "@/components/ui/button";
import { useRedact } from "@/hooks/use-redact";
import { formatMoney } from "@/lib/core/economics";
import { useBankAutoSync } from "@/lib/bank/bank-connect";
import { bankQuery } from "@/lib/queries";
import {
  addCalendarMonths,
  categorySpend,
  currentMonth,
  monthSpend,
  netWorth,
  recentTransactions,
  recurringCharges,
  signedAmount,
  transactionsInMonth,
} from "@/lib/core/spending";
import { cn } from "@/lib/utils";

const CATEGORY_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--primary)",
  "var(--caution)",
  "var(--positive)",
];

function monthTitle(month: string): string {
  const date = new Date(`${month}-01T00:00:00`);
  return date.toLocaleString("en-US", { month: "long", year: "numeric" });
}

export function EconomicsSpending() {
  const redact = useRedact();
  const bank = useQuery(bankQuery());
  const [month, setMonth] = useState(() => currentMonth());
  const snapshot = bank.data;
  useBankAutoSync(snapshot);
  const hidden = redact.on;
  const show = (amount: number) => (hidden ? "••" : formatMoney(amount));

  const totals = useMemo(
    () => (snapshot ? monthSpend(snapshot.transactions, month) : null),
    [snapshot, month],
  );
  const previous = useMemo(
    () => (snapshot ? monthSpend(snapshot.transactions, addCalendarMonths(month, -1)) : null),
    [snapshot, month],
  );
  const categories = useMemo(
    () => (snapshot ? categorySpend(snapshot.transactions, month) : []),
    [snapshot, month],
  );
  const worth = useMemo(() => (snapshot ? netWorth(snapshot.accounts) : null), [snapshot]);
  const recurring = useMemo(
    () => (snapshot ? recurringCharges(snapshot.transactions) : []),
    [snapshot],
  );
  const monthRows = useMemo(
    () => (snapshot ? transactionsInMonth(snapshot.transactions, month) : []),
    [snapshot, month],
  );
  const recent = snapshot ? recentTransactions(snapshot.transactions, 8) : [];
  const spentDelta =
    totals && previous && previous.spent > 0
      ? ((totals.spent - previous.spent) / previous.spent) * 100
      : null;

  if (bank.isLoading || !snapshot) {
    return (
      <div className="px-4 py-10 text-sm text-muted-foreground md:px-8">Loading spending…</div>
    );
  }

  if (snapshot.accounts.length === 0) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10 md:px-8">
        <div>
          <p className="text-sm text-muted-foreground">Economics</p>
          <h1 className="mt-1 font-display text-4xl tracking-tight">Spending</h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Connect a bank in Settings to see cash, cards, categories, and recurring charges in one
            place.
          </p>
        </div>
        <BankConnectPanel snapshot={snapshot} hidden={hidden} />
        <Button asChild variant="outline" className="w-fit">
          <Link to="/settings" search={{ section: "connected" }}>
            Open Connected Accounts
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 pb-16 md:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Economics</p>
          <h1 className="mt-1 font-display text-4xl tracking-tight">Spending</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {snapshot.profile.source === "demo"
              ? "Sample banks are connected. Use Link in Settings to connect Capital One, Bank of America, and other cards."
              : "Balances and transactions from your linked banks."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMonth((value) => addCalendarMonths(value, -1))}
          >
            Previous
          </Button>
          <p className="min-w-36 text-center text-sm font-medium">{monthTitle(month)}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMonth((value) => addCalendarMonths(value, 1))}
            disabled={month >= currentMonth()}
          >
            Next
          </Button>
        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Net worth"
          value={show(worth?.net ?? 0)}
          hint="Cash and investments minus cards"
        />
        <StatCard
          label="Spent this month"
          value={show(totals?.spent ?? 0)}
          hint={
            spentDelta == null
              ? "No prior month to compare"
              : `${spentDelta > 0 ? "+" : ""}${spentDelta.toFixed(0)}% vs last month`
          }
        />
        <StatCard
          label="Earned this month"
          value={show(totals?.income ?? 0)}
          hint="Deposits and pay"
        />
        <StatCard
          label="Left this month"
          value={show(totals?.left ?? 0)}
          hint="Earned minus spent"
          tone={(totals?.left ?? 0) >= 0 ? "positive" : "danger"}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-xl border bg-card p-5">
          <h2 className="text-sm font-medium">Spending by category</h2>
          {categories.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">No spending in this month yet.</p>
          ) : (
            <div className="mt-4 grid gap-4 md:grid-cols-[12rem_1fr] md:items-center">
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categories}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={48}
                      outerRadius={72}
                    >
                      {categories.map((row, index) => (
                        <Cell
                          key={row.category}
                          fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => show(Number(value))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="grid gap-2">
                {categories.map((row, index) => (
                  <li key={row.category} className="grid gap-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <span
                          className="size-2.5 rounded-full"
                          style={{ background: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }}
                        />
                        {row.category}
                      </span>
                      <span>{show(row.amount)}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(4, row.share * 100)}%`,
                          background: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="rounded-xl border bg-card p-5">
          <h2 className="text-sm font-medium">Accounts</h2>
          <ul className="mt-4 grid gap-3">
            {snapshot.accounts.map((account) => (
              <li key={account.id} className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">{account.display_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {account.institution_name}
                    {account.last4 ? ` · ••${account.last4}` : ""}
                  </p>
                </div>
                <p className="text-sm">{show(account.current_balance)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-5 grid grid-cols-3 gap-2 border-t pt-4 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Cash</dt>
              <dd className="mt-1">{show(worth?.cash ?? 0)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Invested</dt>
              <dd className="mt-1">{show(worth?.investments ?? 0)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Cards</dt>
              <dd className="mt-1">{show(worth?.credit ?? 0)}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border bg-card p-5">
          <h2 className="text-sm font-medium">Cash flow</h2>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[
                  { name: "Earned", amount: totals?.income ?? 0 },
                  { name: "Spent", amount: totals?.spent ?? 0 },
                ]}
              >
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => (hidden ? "••" : `$${value}`)}
                />
                <Tooltip formatter={(value) => show(Number(value))} />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                  <Cell fill="var(--positive)" />
                  <Cell fill="var(--danger)" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <h2 className="text-sm font-medium">Recurring</h2>
          {recurring.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">No repeating charges found yet.</p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {recurring.map((row) => (
                <li key={row.merchant} className="flex items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-medium">{row.merchant}</p>
                    <p className="text-xs text-muted-foreground">
                      {row.category} · next around {row.next_on}
                    </p>
                  </div>
                  <p>{show(row.amount)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="rounded-xl border bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-medium">Transactions</h2>
          <p className="text-xs text-muted-foreground">{monthRows.length} this month</p>
        </div>
        <ul className="mt-4 divide-y">
          {(monthRows.length > 0 ? monthRows : recent).map((row) => {
            const account = snapshot.accounts.find((item) => item.id === row.account_id);
            return (
              <li key={row.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{hidden ? "Hidden" : row.merchant}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {row.transacted_on} · {row.category}
                    {account ? ` · ${account.display_name}` : ""}
                    {row.pending ? " · Pending" : ""}
                  </p>
                </div>
                <p
                  className={cn(
                    "shrink-0 text-sm",
                    row.direction === "in" ? "text-positive" : "text-foreground",
                  )}
                >
                  {hidden ? "••" : formatMoney(signedAmount(row))}
                </p>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "positive" | "danger";
}) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-2 font-display text-3xl tracking-tight",
          tone === "positive" && "text-positive",
          tone === "danger" && "text-danger",
        )}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
