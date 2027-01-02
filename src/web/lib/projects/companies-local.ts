import { GROUP_NAME_MAX, GOAL_TITLE_MAX, PERSON_NAME_MAX } from "@/lib/core/limits";
import { GROUP_COLORS } from "@/lib/core/world";
import { announceWorkChange } from "@/lib/projects/work-changed";

export interface WorkspacePerson {
  id: string;
  name: string;
  team_id: string | null;
}

export interface WorkspaceTeam {
  id: string;
  name: string;
  color: number;
}

export interface CompanyWorkspace {
  id: string;
  name: string;
  notes: string;
  teams: WorkspaceTeam[];
  people: WorkspacePerson[];
}

export interface Company {
  id: string;
  name: string;
  created_at: string;
  workspace: CompanyWorkspace;
}

export const COMPANIES_KEY = "satellite-companies-v1";
const EVENT = "satellite-companies";

function cleanName(name: string, max: number): string {
  return name.replace(/\s+/g, " ").trim().slice(0, max);
}

function asTeams(value: unknown): WorkspaceTeam[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((team, index) => {
    if (!team || typeof team !== "object") return [];
    const row = team as { id?: unknown; name?: unknown; color?: unknown };
    if (typeof row.id !== "string" || typeof row.name !== "string") return [];
    const name = cleanName(row.name, GROUP_NAME_MAX);
    if (!name) return [];
    const color =
      typeof row.color === "number" && Number.isInteger(row.color)
        ? ((row.color % GROUP_COLORS) + GROUP_COLORS) % GROUP_COLORS
        : index % GROUP_COLORS;
    return [{ id: row.id, name, color }];
  });
}

function asPeople(value: unknown, teamIds: Set<string>): WorkspacePerson[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((person) => {
    if (!person || typeof person !== "object") return [];
    const row = person as { id?: unknown; name?: unknown; team_id?: unknown };
    if (typeof row.id !== "string" || typeof row.name !== "string") return [];
    const name = cleanName(row.name, PERSON_NAME_MAX);
    if (!name) return [];
    const teamId = typeof row.team_id === "string" && teamIds.has(row.team_id) ? row.team_id : null;
    return [{ id: row.id, name, team_id: teamId }];
  });
}

function emptyWorkspace(companyName: string, id = crypto.randomUUID()): CompanyWorkspace {
  return {
    id,
    name: `${companyName} workspace`,
    notes: "",
    teams: [],
    people: [],
  };
}

function read(): Company[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(COMPANIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { companies?: Company[] };
    if (!Array.isArray(parsed.companies)) return [];
    return parsed.companies.flatMap((company) => {
      if (!company || typeof company.id !== "string" || typeof company.name !== "string") return [];
      const workspace = company.workspace;
      if (!workspace || typeof workspace.id !== "string") return [];
      const teams = asTeams(workspace.teams);
      const teamIds = new Set(teams.map((team) => team.id));
      return [
        {
          id: company.id,
          name: company.name,
          created_at:
            typeof company.created_at === "string" ? company.created_at : new Date().toISOString(),
          workspace: {
            id: workspace.id,
            name: typeof workspace.name === "string" ? workspace.name : `${company.name} workspace`,
            notes: typeof workspace.notes === "string" ? workspace.notes : "",
            teams,
            people: asPeople(workspace.people, teamIds),
          },
        },
      ];
    });
  } catch {
    return [];
  }
}

/** Puts a synced copy in place and tells open pages to reread it. */
export function replaceCompanies(companies: Company[]): void {
  localStorage.setItem(COMPANIES_KEY, JSON.stringify({ companies }));
  window.dispatchEvent(new Event(EVENT));
}

function write(companies: Company[]): Company[] {
  replaceCompanies(companies);
  announceWorkChange();
  return companies;
}

function updateWorkspace(
  workspaceId: string,
  update: (workspace: CompanyWorkspace) => CompanyWorkspace,
): CompanyWorkspace {
  const companies = read();
  const next = companies.map((company) =>
    company.workspace.id === workspaceId
      ? { ...company, workspace: update(company.workspace) }
      : company,
  );
  write(next);
  const found = next.find((company) => company.workspace.id === workspaceId);
  if (!found) throw new Error("That workspace is gone.");
  return found.workspace;
}

export function listCompanies(): Company[] {
  return read();
}

export function subscribeCompanies(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function createCompany(name: string): Company {
  const title = cleanName(name, GOAL_TITLE_MAX);
  if (!title) throw new Error("Give the company a name.");
  const company: Company = {
    id: crypto.randomUUID(),
    name: title,
    created_at: new Date().toISOString(),
    workspace: emptyWorkspace(title),
  };
  write([company, ...read()]);
  return company;
}

export function getWorkspace(
  workspaceId: string,
): { company: Company; workspace: CompanyWorkspace } | null {
  for (const company of read()) {
    if (company.workspace.id === workspaceId) return { company, workspace: company.workspace };
  }
  return null;
}

export function saveWorkspaceNotes(workspaceId: string, notes: string): CompanyWorkspace {
  return updateWorkspace(workspaceId, (workspace) => ({
    ...workspace,
    notes: notes.slice(0, 8000),
  }));
}

export function addWorkspaceTeam(workspaceId: string, name: string): WorkspaceTeam {
  const title = cleanName(name, GROUP_NAME_MAX);
  if (!title) throw new Error("Give the team a name.");
  const team = { id: crypto.randomUUID(), name: title, color: 0 };
  updateWorkspace(workspaceId, (workspace) => {
    team.color = workspace.teams.length % GROUP_COLORS;
    return {
      ...workspace,
      teams: [...workspace.teams, team],
    };
  });
  return team;
}

export function renameWorkspaceTeam(workspaceId: string, teamId: string, name: string): void {
  const title = cleanName(name, GROUP_NAME_MAX);
  if (!title) throw new Error("Give the team a name.");
  updateWorkspace(workspaceId, (workspace) => ({
    ...workspace,
    teams: workspace.teams.map((team) => (team.id === teamId ? { ...team, name: title } : team)),
  }));
}

export function setWorkspaceTeamColor(workspaceId: string, teamId: string, color: number): void {
  const next = ((Math.trunc(color) % GROUP_COLORS) + GROUP_COLORS) % GROUP_COLORS;
  updateWorkspace(workspaceId, (workspace) => ({
    ...workspace,
    teams: workspace.teams.map((team) => (team.id === teamId ? { ...team, color: next } : team)),
  }));
}

export function addWorkspacePerson(
  workspaceId: string,
  name: string,
  teamId: string | null = null,
): WorkspacePerson {
  const title = cleanName(name, PERSON_NAME_MAX);
  if (!title) throw new Error("Give the person a name.");
  const person: WorkspacePerson = { id: crypto.randomUUID(), name: title, team_id: null };
  updateWorkspace(workspaceId, (workspace) => {
    const team_id = teamId && workspace.teams.some((team) => team.id === teamId) ? teamId : null;
    return { ...workspace, people: [...workspace.people, { ...person, team_id }] };
  });
  return person;
}

export function setWorkspacePersonTeam(
  workspaceId: string,
  personId: string,
  teamId: string | null,
): void {
  updateWorkspace(workspaceId, (workspace) => ({
    ...workspace,
    people: workspace.people.map((person) =>
      person.id === personId
        ? {
            ...person,
            team_id: teamId && workspace.teams.some((team) => team.id === teamId) ? teamId : null,
          }
        : person,
    ),
  }));
}

export function deleteWorkspaceTeam(workspaceId: string, teamId: string): void {
  updateWorkspace(workspaceId, (workspace) => ({
    ...workspace,
    teams: workspace.teams.filter((team) => team.id !== teamId),
    people: workspace.people.map((person) =>
      person.team_id === teamId ? { ...person, team_id: null } : person,
    ),
  }));
}

export function deleteWorkspacePerson(workspaceId: string, personId: string): void {
  updateWorkspace(workspaceId, (workspace) => ({
    ...workspace,
    people: workspace.people.filter((person) => person.id !== personId),
  }));
}

export function deleteCompany(companyId: string): void {
  write(read().filter((company) => company.id !== companyId));
}
