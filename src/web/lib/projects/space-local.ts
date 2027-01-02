import { getWorkspace, listCompanies, subscribeCompanies, type Company } from "@/lib/projects/companies-local";

const KEY = "satellite-active-space-v1";
const EVENT = "satellite-active-space";

export function readActiveWorkspaceId(): string | null {
  if (typeof localStorage === "undefined") return null;
  const id = localStorage.getItem(KEY);
  if (!id || id === "personal") return null;
  return getWorkspace(id) ? id : null;
}

export function setActiveWorkspaceId(workspaceId: string | null): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(KEY, workspaceId ?? "personal");
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeActiveSpace(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  const stopCompanies = subscribeCompanies(onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
    stopCompanies();
  };
}

export function workspaceIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/workspaces\/([^/]+)/);
  return match?.[1] ?? null;
}

const PERSONAL_PATHS = [
  "/relationships",
  "/projects",
  "/goals",
  "/world",
  "/imagery",
];

export function isPersonalPath(pathname: string): boolean {
  return PERSONAL_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function companyForSpace(
  pathname: string,
  companies: Company[] = listCompanies(),
): Company | null {
  const fromPath = workspaceIdFromPath(pathname);
  if (fromPath) {
    const match = companies.find((company) => company.workspace.id === fromPath);
    if (match) return match;
  }
  if (isPersonalPath(pathname)) return null;
  const stored = readActiveWorkspaceId();
  if (!stored) return null;
  return companies.find((company) => company.workspace.id === stored) ?? null;
}

/** Workspace whose isolated data the current page should read. Personal is null. */
export function dataWorkspaceId(pathname?: string): string | null {
  const path =
    pathname ?? (typeof window === "undefined" ? "" : window.location.pathname);
  if (!path) return readActiveWorkspaceId();
  return companyForSpace(path)?.workspace.id ?? null;
}

export function spaceStorageKey(base: string, workspaceId: string | null = dataWorkspaceId()): string {
  return workspaceId ? `${base}:${workspaceId}` : base;
}

export interface FunnelCard {
  key: string;
  workspaceId: string;
  teamId: string | null;
  title: string;
  companyName: string;
  color: number;
  people: { id: string; name: string }[];
}

export function funnelCards(companies: Company[] = listCompanies()): FunnelCard[] {
  return companies.flatMap((company) => {
    const workspace = company.workspace;
    const teamCards: FunnelCard[] = workspace.teams.map((team) => ({
      key: `funnel:${workspace.id}:${team.id}`,
      workspaceId: workspace.id,
      teamId: team.id,
      title: `${company.name} · ${team.name}`,
      companyName: company.name,
      color: team.color,
      people: workspace.people
        .filter((person) => person.team_id === team.id)
        .map((person) => ({ id: person.id, name: person.name })),
    }));
    const loose = workspace.people.filter((person) => person.team_id === null);
    if (loose.length > 0) {
      teamCards.push({
        key: `funnel:${workspace.id}:loose`,
        workspaceId: workspace.id,
        teamId: null,
        title: workspace.teams.length === 0 ? company.name : `${company.name} · Unassigned`,
        companyName: company.name,
        color: 2,
        people: loose.map((person) => ({ id: person.id, name: person.name })),
      });
    }
    return teamCards;
  });
}

export function spaceShortcutIndex(event: KeyboardEvent): number | null {
  if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return null;
  if (/^[1-9]$/.test(event.key)) return Number(event.key);
  // Layouts such as French put other characters on the number row.
  const digit = /^Digit([1-9])$/.exec(event.code ?? "");
  return digit ? Number(digit[1]) : null;
}
