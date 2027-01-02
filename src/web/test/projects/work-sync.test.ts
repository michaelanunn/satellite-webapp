import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/api/client";
import { mergeEdits } from "@/lib/core/merge";
import {
  addWorkspacePerson,
  createCompany,
  deleteCompany,
  listCompanies,
} from "@/lib/projects/companies-local";
import { readProjectBoard, writeProjectBoard } from "@/lib/projects/project-board";
import { createProject, deleteProject, listProjects } from "@/lib/projects/projects-local";
import { adoptBrowserWork, claimBrowserWork, syncWork } from "@/lib/projects/work-sync";

interface Row {
  user_id: string;
  kind: string;
  id: string;
  data: unknown;
}

let rows: Row[] = [];
let failWrites = false;

/** Just enough of the Supabase query builder for lib/api/documents.ts. */
const db = {
  from: () => {
    const filters: [keyof Row, unknown][] = [];
    const hit = (row: Row) => filters.every(([key, value]) => row[key] === value);
    let run = (): unknown => structuredClone(rows.filter(hit));
    const query = {
      select: () => query,
      order: () => query,
      range: () => query,
      eq: (key: keyof Row, value: unknown) => (filters.push([key, value]), query),
      delete: () => ((run = () => void (rows = rows.filter((row) => !hit(row)))), query),
      upsert: (input: Row[]) => {
        run = () => {
          const key = (row: Row) => `${row.user_id}:${row.kind}:${row.id}`;
          const next = new Map(rows.map((row) => [key(row), row]));
          for (const row of structuredClone(input)) next.set(key(row), row);
          rows = [...next.values()];
        };
        if (failWrites) run = () => undefined;
        return query;
      },
      then: (done: (result: unknown) => unknown) => {
        const data = run();
        const error = failWrites && data === undefined ? { message: "offline" } : null;
        return Promise.resolve({ data, error }).then(done);
      },
    };
    return query;
  },
} as unknown as Db;

function browser(): Storage {
  const store = new Map<string, string>();
  return new Proxy({} as Storage, {
    get: (_target, prop) =>
      ({
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, value),
        removeItem: (key: string) => void store.delete(key),
      })[prop as "getItem"],
    ownKeys: () => [...store.keys()],
    getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
  });
}

function openBrowser(storage: Storage) {
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
}

async function syncOn(storage: Storage, user = "me") {
  openBrowser(storage);
  claimBrowserWork(user);
  await syncWork(db, user);
}

const titles = () => listProjects().map((project) => project.title);

describe("project and company sync", () => {
  let laptop: Storage;
  let phone: Storage;

  beforeEach(() => {
    rows = [];
    failWrites = false;
    laptop = browser();
    phone = browser();
    openBrowser(laptop);
  });

  it("asks before uploading what was already in the browser", async () => {
    createProject({ title: "Book" });
    createCompany("North");
    expect(claimBrowserWork("me")).toEqual({ projects: 1, companies: 1 });
    await syncWork(db, "me");
    expect(rows).toEqual([]);

    adoptBrowserWork("me");
    await syncWork(db, "me");
    expect(rows.map((row) => row.kind).sort()).toEqual(["company", "project"]);
  });

  it("brings everything to a new device without overwriting the board", async () => {
    await syncOn(laptop);
    createProject({ title: "Book" });
    writeProjectBoard({ groups: ["Launch"], rows: {} });
    await syncOn(laptop);
    await syncOn(phone);
    expect(titles()).toEqual(["Book"]);
    expect(readProjectBoard().groups).toEqual(["Launch"]);
  });

  it("keeps people added to one company on two devices", async () => {
    await syncOn(laptop);
    const company = createCompany("North");
    await syncOn(laptop);
    await syncOn(phone);
    addWorkspacePerson(company.workspace.id, "Ada");
    openBrowser(laptop);
    addWorkspacePerson(company.workspace.id, "Grace");
    await syncOn(laptop);
    await syncOn(phone);
    await syncOn(laptop);
    const names = listCompanies()[0]!.workspace.people.map((person) => person.name);
    expect(names.sort()).toEqual(["Ada", "Grace"]);
  });

  it("carries deletions across, but an edit beats a deletion", async () => {
    await syncOn(laptop);
    const gone = createProject({ title: "Gone" });
    const company = createCompany("North");
    await syncOn(laptop);
    await syncOn(phone);
    deleteProject(gone.id);
    deleteCompany(company.id);
    await syncOn(phone);
    openBrowser(laptop);
    addWorkspacePerson(company.workspace.id, "Ada");
    await syncOn(laptop);
    expect(titles()).toEqual([]);
    expect(listCompanies()).toHaveLength(1);
    await syncOn(phone);
    expect(listCompanies()).toHaveLength(1);
  });

  it("keeps edits that could not upload and sends them later", async () => {
    await syncOn(laptop);
    createProject({ title: "Offline" });
    failWrites = true;
    await expect(syncWork(db, "me")).rejects.toThrow("offline");
    expect(titles()).toEqual(["Offline"]);
    failWrites = false;
    await syncWork(db, "me");
    expect(rows).toHaveLength(1);
  });

  it("never mixes two accounts in one browser", async () => {
    await syncOn(laptop, "me");
    createProject({ title: "Mine, not uploaded yet" });
    await syncOn(laptop, "work");
    expect(titles()).toEqual([]);
    expect(rows).toEqual([]);
    await syncOn(laptop, "me");
    expect(titles()).toEqual(["Mine, not uploaded yet"]);
    expect(rows.map((row) => row.user_id)).toEqual(["me"]);
  });
});

describe("mergeEdits", () => {
  it("combines different fields and ignores key order", () => {
    expect(mergeEdits({ a: 1, b: 1 }, { a: 2, b: 1 }, { b: 2, a: 1 })).toEqual({ a: 2, b: 2 });
    expect(mergeEdits(["x", "y"], ["x", "y", "z"], ["y"])).toEqual(["y", "z"]);
  });
});
