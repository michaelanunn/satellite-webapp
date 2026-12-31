import { supabase } from "@/integrations/supabase/client";
import {
  BankTablesMissing,
  clearBankSnapshot,
  loadBankSnapshot,
  saveBankSnapshot,
} from "@/lib/api/bank";
import { localClearBank, localLoadBank, localSaveBank } from "@/lib/bank-local";
import { buildDemoBank } from "@/lib/core/spending-demo";
import { EMPTY_BANK_SNAPSHOT, type BankSnapshot } from "@/lib/core/spending";

let remoteReady: boolean | null = null;

async function remoteAvailable(): Promise<boolean> {
  if (remoteReady !== null) return remoteReady;
  try {
    await loadBankSnapshot(supabase);
    remoteReady = true;
  } catch (error) {
    if (error instanceof BankTablesMissing) remoteReady = false;
    else throw error;
  }
  return remoteReady;
}

export async function bankBackend(): Promise<"supabase" | "local"> {
  return (await remoteAvailable()) ? "supabase" : "local";
}

export async function loadBank(): Promise<BankSnapshot> {
  return (await remoteAvailable()) ? loadBankSnapshot(supabase) : localLoadBank();
}

export async function persistBank(snapshot: BankSnapshot): Promise<BankSnapshot> {
  return (await remoteAvailable()) ? saveBankSnapshot(supabase, snapshot) : localSaveBank(snapshot);
}

export async function connectDemoBank(): Promise<BankSnapshot> {
  return persistBank(buildDemoBank());
}

export async function disconnectBank(): Promise<BankSnapshot> {
  if (await remoteAvailable()) await clearBankSnapshot(supabase);
  else localClearBank();
  return { ...EMPTY_BANK_SNAPSHOT, profile: { ...EMPTY_BANK_SNAPSHOT.profile } };
}
