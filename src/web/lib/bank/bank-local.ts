import { EMPTY_BANK_SNAPSHOT, type BankSnapshot } from "@/lib/core/spending";
import { spaceStorageKey } from "@/lib/projects/space-local";

const KEY = "satellite-bank-v1";

function empty(): BankSnapshot {
  return {
    profile: { ...EMPTY_BANK_SNAPSHOT.profile },
    items: [],
    accounts: [],
    transactions: [],
  };
}

function storageKey(workspaceId?: string | null): string {
  return workspaceId === undefined ? spaceStorageKey(KEY) : spaceStorageKey(KEY, workspaceId);
}

function read(workspaceId?: string | null): BankSnapshot {
  if (typeof localStorage === "undefined") return empty();
  const raw = localStorage.getItem(storageKey(workspaceId));
  if (!raw) return empty();
  try {
    const parsed = JSON.parse(raw) as Partial<BankSnapshot>;
    return {
      profile: {
        source:
          parsed.profile?.source === "plaid" || parsed.profile?.source === "demo"
            ? parsed.profile.source
            : null,
        stripe_customer_id: parsed.profile?.stripe_customer_id ?? null,
        last_synced_at: parsed.profile?.last_synced_at ?? null,
      },
      items: [],
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    };
  } catch {
    return empty();
  }
}

export function localLoadBank(workspaceId?: string | null): BankSnapshot {
  return read(workspaceId);
}

export function localClearBank(workspaceId?: string | null): void {
  localStorage.removeItem(storageKey(workspaceId));
}
