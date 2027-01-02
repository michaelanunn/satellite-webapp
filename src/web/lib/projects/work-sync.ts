/**
 * Keeps projects, the project board, and companies the same in this browser and in Supabase.
 * Pages keep reading the browser copy, so they stay instant and work offline.
 */

import {
  deleteDocument,
  listDocuments,
  saveDocuments,
  type DocumentKind,
  type UserDocument,
} from "@/lib/api/documents";
import type { Db } from "@/lib/api/client";
import { mergeEdits, stableJson } from "@/lib/core/merge";
import {
  COMPANIES_KEY,
  listCompanies,
  replaceCompanies,
  type Company,
} from "@/lib/projects/companies-local";
import {
  PROJECT_BOARD_KEY,
  readProjectBoard,
  replaceProjectBoard,
  type ProjectBoard,
} from "@/lib/projects/project-board";
import {
  listProjects,
  PROJECTS_KEY,
  replaceProjects,
  type Project,
} from "@/lib/projects/projects-local";

const OWNER_KEY = "satellite-work-owner-v1";
/** What this browser and Supabase last agreed on, per account. */
const BASE_KEY = "satellite-work-base-v1:";
/** Another account's copy, set aside while someone else is signed in here. */
const STASH_KEY = "satellite-work-stash-v1:";
const DATA_KEYS = [PROJECTS_KEY, COMPANIES_KEY, PROJECT_BOARD_KEY];
const EMPTY_BOARD = stableJson({ groups: ["Projects"], rows: {} });

type Docs = Map<string, UserDocument>;

function docKey(kind: DocumentKind, id: string): string {
  return `${kind}:${id}`;
}

function toMap(docs: UserDocument[]): Docs {
  return new Map(docs.map((doc) => [docKey(doc.kind, doc.id), doc]));
}

function localDocs(): Docs {
  const board = readProjectBoard();
  return toMap([
    ...listProjects().map((data) => ({ kind: "project" as const, id: data.id, data })),
    ...listCompanies().map((data) => ({ kind: "company" as const, id: data.id, data })),
    // An untouched board is the same as none, so a new device never overwrites a real one.
    ...(stableJson(board) === EMPTY_BOARD
      ? []
      : [{ kind: "project_board" as const, id: "board", data: board }]),
  ]);
}

function applyLocally(docs: Docs): void {
  const of = (kind: DocumentKind) =>
    [...docs.values()].filter((doc) => doc.kind === kind).map((doc) => doc.data);
  const byAge = (a: { created_at: string }, b: { created_at: string }) =>
    a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0;
  replaceProjects((of("project") as Project[]).sort(byAge));
  replaceCompanies((of("company") as Company[]).sort((a, b) => byAge(b, a)));
  replaceProjectBoard((of("project_board")[0] as ProjectBoard | undefined) ?? null);
}

function readBase(userId: string): Docs {
  try {
    const docs = JSON.parse(localStorage.getItem(BASE_KEY + userId) ?? "[]") as UserDocument[];
    return toMap(docs);
  } catch {
    return new Map();
  }
}

function writeBase(userId: string, base: Docs): void {
  localStorage.setItem(BASE_KEY + userId, JSON.stringify([...base.values()]));
}

export interface UnclaimedWork {
  projects: number;
  companies: number;
}

/**
 * Makes sure the browser copy belongs to this account before anything is uploaded.
 * Returns what is here when nobody has said whose it is yet.
 */
export function claimBrowserWork(userId: string): UnclaimedWork | null {
  const owner = localStorage.getItem(OWNER_KEY);
  if (owner === userId) return null;
  if (!owner) {
    if (localDocs().size > 0) {
      return { projects: listProjects().length, companies: listCompanies().length };
    }
    localStorage.setItem(OWNER_KEY, userId);
    return null;
  }
  const mine = JSON.parse(localStorage.getItem(STASH_KEY + userId) ?? "{}") as Record<
    string,
    string | null
  >;
  const theirs = Object.fromEntries(DATA_KEYS.map((key) => [key, localStorage.getItem(key)]));
  // Set aside first: if storage is full this throws and nothing has been replaced.
  localStorage.setItem(STASH_KEY + owner, JSON.stringify(theirs));
  localStorage.setItem(OWNER_KEY, userId);
  for (const key of DATA_KEYS) {
    const value = mine[key];
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  }
  localStorage.removeItem(STASH_KEY + userId);
  return null;
}

export function adoptBrowserWork(userId: string): void {
  localStorage.setItem(OWNER_KEY, userId);
}

/** Two tabs share one browser copy, so only one may sync at a time. */
async function oneAtATime(run: () => Promise<void>): Promise<void> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    await navigator.locks.request("satellite-work-sync", run);
  } else {
    await run();
  }
}

export function syncWork(db: Db, userId: string): Promise<void> {
  return oneAtATime(async () => {
    if (localStorage.getItem(OWNER_KEY) !== userId) return;
    const remote = toMap(await listDocuments(db, userId));
    if (localStorage.getItem(OWNER_KEY) !== userId) return;

    // No waiting from here until the browser copy is written, so no edit can slip between.
    const base = readBase(userId);
    const local = localDocs();
    const merged: Docs = new Map();
    for (const key of new Set([...base.keys(), ...local.keys(), ...remote.keys()])) {
      const known = (local.get(key) ?? remote.get(key) ?? base.get(key))!;
      const data = mergeEdits(base.get(key)?.data, local.get(key)?.data, remote.get(key)?.data);
      if (data !== undefined) merged.set(key, { ...known, data });
    }
    const same = (a?: UserDocument, b?: UserDocument) =>
      stableJson(a?.data) === stableJson(b?.data);
    if (
      [...new Set([...local.keys(), ...merged.keys()])].some(
        (k) => !same(local.get(k), merged.get(k)),
      )
    ) {
      applyLocally(merged);
    }
    // Agreed so far: what Supabase holds. Anything that fails to upload below is retried.
    writeBase(userId, remote);

    await saveDocuments(
      db,
      userId,
      [...merged].filter(([key, doc]) => !same(doc, remote.get(key))).map(([, doc]) => doc),
    );
    for (const [key, doc] of remote) {
      if (!merged.has(key)) await deleteDocument(db, userId, doc.kind, doc.id);
    }
    writeBase(userId, merged);
  });
}

/** Forgets every copy and sync record in this browser. */
export function clearBrowserWork(): void {
  for (const key of [OWNER_KEY, ...DATA_KEYS]) localStorage.removeItem(key);
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(BASE_KEY) || key.startsWith(STASH_KEY)) localStorage.removeItem(key);
  }
}
