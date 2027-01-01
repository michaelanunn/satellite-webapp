import { EMPTY_BANK_SNAPSHOT, type BankSnapshot } from "@/lib/core/spending";
import { spaceStorageKey } from "@/lib/projects/space-local";

const KEY = "satellite-bank-v1";

function empty(): BankSnapshot {
  return {
    profile: { ...EMPTY_BANK_SNAPSHOT.profile },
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
        plaid_items: Array.isArray(parsed.profile?.plaid_items) ? parsed.profile.plaid_items : [],
        last_synced_at: parsed.profile?.last_synced_at ?? null,
      },
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    };
  } catch {
    return empty();
  }
}

function write(snapshot: BankSnapshot, workspaceId?: string | null): BankSnapshot {
  localStorage.setItem(storageKey(workspaceId), JSON.stringify(snapshot));
  return snapshot;
}

export function localLoadBank(workspaceId?: string | null): BankSnapshot {
  return read(workspaceId);
}

export function localSaveBank(snapshot: BankSnapshot, workspaceId?: string | null): BankSnapshot {
  return write(
    {
      profile: snapshot.profile,
      accounts: snapshot.accounts,
      transactions: snapshot.transactions,
    },
    workspaceId,
  );
}

export function localClearBank(workspaceId?: string | null): void {
  localStorage.removeItem(storageKey(workspaceId));
}
