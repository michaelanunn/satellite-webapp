import { useServerFn } from "@tanstack/react-start";
import {
  createBankLinkToken,
  disconnectPlaidBank,
  exchangeBankPublicToken,
  getBankLinkConfig,
  syncPlaidBank,
} from "@/lib/bank.functions";
import { connectDemoBank, disconnectBank, persistBank } from "@/lib/bank-store";
import { openPlaidLink } from "@/lib/plaid-client";
import type { BankSnapshot, PlaidItemRef } from "@/lib/core/spending";

export async function readLinkReady(
  getConfig: () => Promise<{ ready: boolean }>,
): Promise<boolean> {
  try {
    const config = await getConfig();
    return config.ready;
  } catch {
    return false;
  }
}

export async function connectPlaidBank(fns: {
  createToken: () => Promise<{ linkToken: string }>;
  exchange: (input: {
    data: { publicToken: string; items: PlaidItemRef[] };
  }) => Promise<BankSnapshot>;
  existingItems: PlaidItemRef[];
}): Promise<BankSnapshot> {
  const { linkToken } = await fns.createToken();
  const publicToken = await openPlaidLink(linkToken);
  const snapshot = await fns.exchange({
    data: { publicToken, items: fns.existingItems },
  });
  return persistBank(snapshot);
}

export async function connectSampleBank(): Promise<BankSnapshot> {
  return connectDemoBank();
}

export async function disconnectLinkedBank(
  snapshot: BankSnapshot,
  disconnectRemote: (input: { data: { items: PlaidItemRef[] } }) => Promise<{ ok: boolean }>,
): Promise<BankSnapshot> {
  if (snapshot.profile.source === "plaid") {
    try {
      await disconnectRemote({ data: { items: snapshot.profile.plaid_items } });
    } catch {
      // Local unlink still proceeds if Plaid is unreachable.
    }
  }
  return disconnectBank();
}

export function useBankConnectFns() {
  return {
    getConfig: useServerFn(getBankLinkConfig),
    createToken: useServerFn(createBankLinkToken),
    exchange: useServerFn(exchangeBankPublicToken),
    sync: useServerFn(syncPlaidBank),
    disconnectRemote: useServerFn(disconnectPlaidBank),
  };
}
