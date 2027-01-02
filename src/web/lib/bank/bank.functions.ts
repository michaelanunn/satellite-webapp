import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface BankLinkConfig {
  ready: boolean;
  /** What is missing when Link cannot open yet. */
  missing: "keys" | "tables" | null;
  sandbox: boolean;
}

const itemInput = z.object({ itemId: z.string().min(1).optional() });

export const getBankLinkConfig = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<BankLinkConfig> => {
    const plaid = await import("@/lib/bank/plaid.server");
    const { bankTablesReady } = await import("@/lib/bank/bank-sync.server");
    const sandbox = plaid.plaidEnv() === "sandbox";
    if (!plaid.plaidConfigured()) return { ready: false, missing: "keys", sandbox };
    if (!(await bankTablesReady(context.supabase))) {
      return { ready: false, missing: "tables", sandbox };
    }
    return { ready: true, missing: null, sandbox };
  });

/** Pass an itemId to sign in again to a bank that is already linked. */
export const createBankLinkToken = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(itemInput)
  .handler(async ({ context, data }) => {
    const { linkToken } = await import("@/lib/bank/bank-sync.server");
    return { linkToken: await linkToken(context.supabase, context.userId, data.itemId) };
  });

export const exchangeBankPublicToken = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ publicToken: z.string().min(1) }))
  .handler(async ({ context, data }) => {
    const { linkBank } = await import("@/lib/bank/bank-sync.server");
    return linkBank(context.supabase, context.userId, data.publicToken);
  });

export const syncPlaidBank = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ itemIds: z.array(z.string()).optional() }))
  .handler(async ({ context, data }) => {
    const { syncBanks } = await import("@/lib/bank/bank-sync.server");
    return syncBanks(context.supabase, context.userId, data.itemIds);
  });

/** Without an itemId, every linked bank is disconnected. */
export const disconnectPlaidBank = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(itemInput)
  .handler(async ({ context, data }) => {
    const { unlinkBanks } = await import("@/lib/bank/bank-sync.server");
    await unlinkBanks(context.supabase, context.userId, data.itemId);
    return { ok: true };
  });
