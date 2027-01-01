import { beforeEach, describe, expect, it } from "vitest";
import {
  addWorkspacePerson,
  addWorkspaceTeam,
  createCompany,
} from "@/lib/projects/companies-local";
import {
  companyForSpace,
  funnelCards,
  setActiveWorkspaceId,
  spaceShortcutIndex,
} from "@/lib/projects/space-local";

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

describe("spaces", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: memoryStorage(),
    });
  });

  it("maps command shortcuts to space slots", () => {
    expect(
      spaceShortcutIndex({ metaKey: true, ctrlKey: false, altKey: false, shiftKey: false, key: "1" } as KeyboardEvent),
    ).toBe(1);
    expect(
      spaceShortcutIndex({ metaKey: false, ctrlKey: true, altKey: false, shiftKey: false, key: "2" } as KeyboardEvent),
    ).toBe(2);
    expect(
      spaceShortcutIndex({ metaKey: true, ctrlKey: false, altKey: false, shiftKey: false, key: "a" } as KeyboardEvent),
    ).toBeNull();
  });

  it("keeps company space off the personal relationships page", () => {
    const company = createCompany("ScaleHouseSystems");
    setActiveWorkspaceId(company.workspace.id);
    expect(companyForSpace("/home")?.name).toBe("ScaleHouseSystems");
    expect(companyForSpace("/relationships")).toBeNull();
    expect(companyForSpace(`/workspaces/${company.workspace.id}/people`)?.name).toBe(
      "ScaleHouseSystems",
    );
  });

  it("funnels a company team into one personal relationships card", () => {
    const company = createCompany("ScaleHouseSystems");
    const team = addWorkspaceTeam(company.workspace.id, "Team");
    for (const name of ["Ada", "Bea", "Cam", "Dee", "Eve"]) {
      addWorkspacePerson(company.workspace.id, name, team.id);
    }

    const cards = funnelCards();
    expect(cards).toHaveLength(1);
    expect(cards[0]?.title).toBe("ScaleHouseSystems · Team");
    expect(cards[0]?.people.map((person) => person.name)).toEqual([
      "Ada",
      "Bea",
      "Cam",
      "Dee",
      "Eve",
    ]);
  });
});
