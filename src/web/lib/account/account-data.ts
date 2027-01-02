import { supabase } from "@/integrations/supabase/client";
import { loadBankSnapshot } from "@/lib/api/bank";
import { disconnectPlaidBank } from "@/lib/bank/bank.functions";
import { loadBank } from "@/lib/bank/bank-store";
import { listEconomyEntries, listEconomySpans } from "@/lib/api/economics";
import { listGoalThoughts } from "@/lib/api/goal-thoughts";
import { listGoals } from "@/lib/api/goals";
import { listConnections, listGroups } from "@/lib/api/groups";
import { listAllInteractions } from "@/lib/api/interactions";
import { listAllPeople } from "@/lib/api/people";
import { listQuotes } from "@/lib/api/quotes";
import { getNotesDoc, getSettings } from "@/lib/api/settings";
import { listSpots } from "@/lib/api/spots";
import { listTerrain } from "@/lib/api/terrain";
import { listThoughts } from "@/lib/api/thoughts";
import { readAccountPrefs } from "@/lib/account/account-prefs";
import { loadAccountPhoto, removeAccountPhoto } from "@/lib/account/profile-photo";
import { clearBrowserWork } from "@/lib/projects/work-sync";
import { fail, type Db } from "@/lib/api/client";

const LOCAL_KEYS = [
  "satellite-account-prefs-v1",
  "satellite-account-prefs-v2",
  "satellite-account-photo-v1",
  "satellite-account-photo-v2",
  "satellite-quantified-self-v1",
  "satellite-economics-v1",
  "satellite-bank-v1",
  "satellite-projects-v1",
  "satellite-companies-v1",
  "satellite-project-board-v1",
  "satellite-imagery-v1",
  "satellite-note-drafts-v1",
  "satellite-workspace-photos-v1",
  "index-cards:private-view",
] as const;

function localDump(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of LOCAL_KEYS) {
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    try {
      out[key] = JSON.parse(raw);
    } catch {
      out[key] = raw;
    }
  }
  return out;
}

async function safe<T>(label: string, load: () => Promise<T>): Promise<T | { error: string }> {
  try {
    return await load();
  } catch (e) {
    return { error: e instanceof Error ? e.message : `Could not load ${label}` };
  }
}

/** A JSON snapshot of the signed-in owner's Satellite data. */
export async function exportAccountData(): Promise<unknown> {
  const db = supabase;
  const { data: userData } = await db.auth.getUser();
  return {
    exported_at: new Date().toISOString(),
    account: {
      id: userData.user?.id ?? null,
      email: userData.user?.email ?? null,
      prefs: readAccountPrefs(),
      photo: await safe("photo", () => loadAccountPhoto()),
    },
    settings: await safe("settings", () => getSettings(db)),
    notes: await safe("notes", () => getNotesDoc(db)),
    people: await safe("people", () => listAllPeople(db)),
    interactions: await safe("interactions", () => listAllInteractions(db)),
    groups: await safe("groups", () => listGroups(db)),
    connections: await safe("connections", () => listConnections(db)),
    goals: await safe("goals", () => listGoals(db)),
    thoughts: await safe("thoughts", () => listThoughts(db)),
    quotes: await safe("quotes", () => listQuotes(db)),
    goal_thoughts: await safe("goal thoughts", () => listGoalThoughts(db)),
    economics: {
      entries: await safe("economy entries", () => listEconomyEntries(db)),
      spans: await safe("economy spans", () => listEconomySpans(db)),
    },
    banks: await safe("banks", () => loadBankSnapshot(db)),
    world: {
      spots: await safe("spots", () => listSpots(db)),
      terrain: await safe("terrain", () => listTerrain(db)),
    },
    local: localDump(),
  };
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function wipe(db: Db, table: keyof typeof TABLES): Promise<void> {
  const { error } = await db.from(table).delete().not("user_id", "is", null);
  if (!error) return;
  const missing =
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /schema cache/i.test(error.message) ||
    /bank_(profile|items|accounts|transactions)/i.test(error.message) ||
    /profiles/i.test(error.message);
  if (missing && (table.startsWith("bank_") || table === "profiles" || table === "user_documents")) return;
  fail(`Could not clear ${table.replaceAll("_", " ")}`, error);
}

const TABLES = {
  interactions: true,
  person_thoughts: true,
  quotes: true,
  goal_thoughts: true,
  goal_people: true,
  goals: true,
  connections: true,
  people: true,
  groups: true,
  economy_entries: true,
  economy_spans: true,
  economy_profile: true,
  bank_transactions: true,
  bank_accounts: true,
  bank_items: true,
  bank_profile: true,
  world_spots: true,
  terrain_strokes: true,
  user_settings: true,
  profiles: true,
  user_documents: true,
} as const;

/** Removes the owner's rows the browser is allowed to delete, then local copies. */
export async function clearAccountRecords(): Promise<void> {
  const db = supabase;
  // First, while the tokens still exist: Plaid keeps access to a bank until told to stop.
  if ((await loadBank(null)).items.length > 0) await disconnectPlaidBank({ data: {} });
  for (const table of Object.keys(TABLES) as (keyof typeof TABLES)[]) {
    await wipe(db, table);
  }
  await removeAccountPhoto();
  clearLocalAccountData();
}

export function clearLocalAccountData(): void {
  for (const key of LOCAL_KEYS) localStorage.removeItem(key);
  clearBrowserWork();
}

export function clearLocalHistory(): void {
  localStorage.removeItem("satellite-quantified-self-v1");
}
