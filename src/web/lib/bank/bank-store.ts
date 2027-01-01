import { supabase } from "@/integrations/supabase/client";
import {
  BankTablesMissing,
  clearBankSnapshot,
  loadBankSnapshot,
  saveBankSnapshot,
} from "@/lib/api/bank";
import { localClearBank, localLoadBank, localSaveBank } from "@/lib/bank/bank-local";
import { buildDemoBank } from "@/lib/core/spending-demo";
import { EMPTY_BANK_SNAPSHOT, type BankSnapshot } from "@/lib/core/spending";
import { dataWorkspaceId } from "@/lib/projects/space-local";

let remoteReady: boolean | null = null;

function isolatedSpace(workspaceId?: string | null): string | null {
  return workspaceId === undefined ? dataWorkspaceId() : workspaceId;
}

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
  if (dataWorkspaceId()) return "local";
  return (await remoteAvailable()) ? "supabase" : "local";
}

export async function loadBank(workspaceId?: string | null): Promise<BankSnapshot> {
  const space = isolatedSpace(workspaceId);
  if (space) return localLoadBank(space);
  return (await remoteAvailable()) ? loadBankSnapshot(supabase) : localLoadBank(null);
}

export async function persistBank(
  snapshot: BankSnapshot,
  workspaceId?: string | null,
): Promise<BankSnapshot> {
  const space = isolatedSpace(workspaceId);
  if (space) return localSaveBank(snapshot, space);
  return (await remoteAvailable())
    ? saveBankSnapshot(supabase, snapshot)
    : localSaveBank(snapshot, null);
}

export async function connectDemoBank(workspaceId?: string | null): Promise<BankSnapshot> {
  return persistBank(buildDemoBank(), workspaceId);
}

export async function disconnectBank(workspaceId?: string | null): Promise<BankSnapshot> {
  const space = isolatedSpace(workspaceId);
  if (space) localClearBank(space);
  else if (await remoteAvailable()) await clearBankSnapshot(supabase);
  else localClearBank(null);
  return { ...EMPTY_BANK_SNAPSHOT, profile: { ...EMPTY_BANK_SNAPSHOT.profile } };
}
