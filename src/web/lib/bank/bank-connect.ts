import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  createBankLinkToken,
  disconnectPlaidBank,
  exchangeBankPublicToken,
  getBankLinkConfig,
  syncPlaidBank,
} from "@/lib/bank/bank.functions";
import { disconnectBank, setAutoSync } from "@/lib/bank/bank-store";
import { openPlaidLink } from "@/lib/bank/plaid-client";
import { itemNeedsSync, type BankSnapshot } from "@/lib/core/spending";
import { dataWorkspaceId } from "@/lib/projects/space-local";

interface SyncResult {
  failed: string[];
  reconnect: string[];
}

function reportSync({ failed, reconnect }: SyncResult): void {
  if (failed.length > 0) toast.error(`Could not refresh ${failed.join(", ")}`);
  if (reconnect.length > 0) toast.warning(`Sign in again to ${reconnect.join(", ")}`);
  if (failed.length === 0 && reconnect.length === 0) toast.success("Spending refreshed");
}

const message = (fallback: string) => (error: unknown) => {
  toast.error(error instanceof Error ? error.message : fallback);
};

/** Link, refresh, and disconnect actions shared by Settings and Economics. */
export function useBankActions(snapshot: BankSnapshot | undefined) {
  const queryClient = useQueryClient();
  const getConfig = useServerFn(getBankLinkConfig);
  const createToken = useServerFn(createBankLinkToken);
  const exchange = useServerFn(exchangeBankPublicToken);
  const syncRemote = useServerFn(syncPlaidBank);
  const disconnectRemote = useServerFn(disconnectPlaidBank);
  const onSettled = () => queryClient.invalidateQueries({ queryKey: ["bank"] });

  const config = useQuery({ queryKey: ["bank-link-config"], queryFn: () => getConfig() });

  /** Pass an item id to sign in again to a bank that is already linked. */
  const link = useMutation({
    mutationFn: async (itemId: string | undefined) => {
      if (dataWorkspaceId()) {
        throw new Error("Switch to your personal space to link a bank.");
      }
      if (config.data && !config.data.ready) {
        throw new Error("Bank linking is not available right now.");
      }
      const { linkToken } = await createToken({ data: itemId ? { itemId } : {} });
      const publicToken = await openPlaidLink(linkToken);
      if (itemId) {
        // Signing in again keeps the same access token, so there is nothing to exchange.
        const result = await syncRemote({ data: { itemIds: [itemId] } });
        return result.failed.length === 0 && result.reconnect.length === 0;
      }
      return (await exchange({ data: { publicToken } })).synced;
    },
    onSuccess: (synced) =>
      synced
        ? toast.success("Accounts linked")
        : toast.warning("Bank linked, but its transactions have not loaded yet. Try Refresh soon."),
    onError: message("Could not link those accounts"),
    onSettled,
  });

  const sync = useMutation({
    mutationFn: (itemId: string | undefined): Promise<SyncResult> =>
      syncRemote({ data: itemId ? { itemIds: [itemId] } : {} }),
    onSuccess: reportSync,
    onError: message("Could not refresh spending"),
    onSettled,
  });

  const unlink = useMutation({
    mutationFn: async (itemId: string | undefined) => {
      if (snapshot?.items.length) await disconnectRemote({ data: itemId ? { itemId } : {} });
      else await disconnectBank();
    },
    onSuccess: () => toast.success("Accounts disconnected"),
    onError: message("Could not disconnect those accounts"),
    onSettled,
  });

  const autoSync = useMutation({
    mutationFn: ({ itemId, on }: { itemId: string; on: boolean }) => setAutoSync(itemId, on),
    onError: message("Could not change auto-sync"),
    onSettled,
  });

  return {
    config: config.data,
    link,
    sync,
    unlink,
    autoSync,
    pending: [link, sync, unlink, autoSync].some((action) => action.isPending),
  };
}

const CHECK_EVERY_MS = 60_000;
let lastAutoSync = 0;

/** Quietly refreshes banks that are out of date while a spending page is open. */
export function useBankAutoSync(snapshot: BankSnapshot | undefined): void {
  const queryClient = useQueryClient();
  const syncRemote = useServerFn(syncPlaidBank);
  const items = snapshot?.items;

  useEffect(() => {
    if (!items?.length) return;
    const check = async () => {
      const now = Date.now();
      const due = items.filter((item) => itemNeedsSync(item, now)).map((item) => item.item_id);
      if (due.length === 0 || now - lastAutoSync < CHECK_EVERY_MS) return;
      lastAutoSync = now;
      try {
        await syncRemote({ data: { itemIds: due } });
        await queryClient.invalidateQueries({ queryKey: ["bank"] });
      } catch (error) {
        // Nobody asked for this refresh. The button reports errors when it is used.
        console.warn("Automatic bank refresh failed", error);
      }
    };
    void check();
    const timer = setInterval(() => void check(), CHECK_EVERY_MS);
    return () => clearInterval(timer);
  }, [items, queryClient, syncRemote]);
}
