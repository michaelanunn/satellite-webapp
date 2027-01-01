import { beforeEach, describe, expect, it } from "vitest";
import {
  addWorkspacePerson,
  addWorkspaceTeam,
  createCompany,
  getWorkspace,
  listCompanies,
} from "@/lib/projects/companies-local";

function memoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe("companies", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: memoryStorage(),
    });
  });

  it("starts with no companies", () => {
    expect(listCompanies()).toEqual([]);
  });

  it("creates an empty workspace underneath a new company", () => {
    const company = createCompany("North Studio");
    expect(listCompanies()).toHaveLength(1);
    expect(company.workspace.name).toBe("North Studio workspace");
    expect(company.workspace.teams).toEqual([]);
    expect(company.workspace.people).toEqual([]);
    expect(getWorkspace(company.workspace.id)?.company.name).toBe("North Studio");
  });

  it("keeps teams and people inside one workspace", () => {
    const first = createCompany("North Studio");
    const second = createCompany("Harbor");
    const team = addWorkspaceTeam(first.workspace.id, "Design");
    addWorkspacePerson(first.workspace.id, "Ada", team.id);

    expect(getWorkspace(first.workspace.id)?.workspace.teams).toEqual([team]);
    expect(getWorkspace(first.workspace.id)?.workspace.people[0]?.name).toBe("Ada");
    expect(getWorkspace(second.workspace.id)?.workspace.teams).toEqual([]);
    expect(getWorkspace(second.workspace.id)?.workspace.people).toEqual([]);
  });
});
