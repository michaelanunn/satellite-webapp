import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GROUP_NAME_MAX, PERSON_NAME_MAX } from "@/lib/core/limits";
import {
  addWorkspacePerson,
  addWorkspaceTeam,
  deleteWorkspacePerson,
  deleteWorkspaceTeam,
  getWorkspace,
  saveWorkspaceNotes,
  setWorkspacePersonTeam,
  subscribeCompanies,
} from "@/lib/companies-local";

export const Route = createFileRoute("/_authenticated/workspaces/$workspaceId")({
  head: () => ({
    meta: [{ title: "Workspace — Satellite" }],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: WorkspacePage,
});

function WorkspacePage() {
  const { workspaceId } = Route.useParams();
  const [record, setRecord] = useState(() =>
    typeof localStorage === "undefined" ? null : getWorkspace(workspaceId),
  );
  const [notes, setNotes] = useState(record?.workspace.notes ?? "");
  const [teamName, setTeamName] = useState("");
  const [personName, setPersonName] = useState("");
  const [personTeamId, setPersonTeamId] = useState("");

  useEffect(() => {
    const reload = () => {
      const next = getWorkspace(workspaceId);
      setRecord(next);
      setNotes(next?.workspace.notes ?? "");
    };
    reload();
    return subscribeCompanies(reload);
  }, [workspaceId]);

  if (!record) {
    return (
      <div className="mx-auto max-w-3xl">
        <h1 className="font-display text-3xl tracking-tight">Workspace missing</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          That workspace is gone. Create the company again from Companies.
        </p>
        <Link to="/companies" className="mt-4 inline-block text-sm underline">
          Back to Companies
        </Link>
      </div>
    );
  }

  const { company, workspace } = record;

  const addTeam = (event: FormEvent) => {
    event.preventDefault();
    try {
      addWorkspaceTeam(workspaceId, teamName);
      setTeamName("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add that team");
    }
  };

  const addPerson = (event: FormEvent) => {
    event.preventDefault();
    try {
      addWorkspacePerson(workspaceId, personName, personTeamId || null);
      setPersonName("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add that person");
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <div>
        <p className="text-sm text-muted-foreground">{company.name}</p>
        <h1 className="mt-1 font-display text-3xl tracking-tight">{workspace.name}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This workspace is its own account. Teams and people here stay separate from your personal
          Relationships.
        </p>
      </div>

      <section aria-label="Teams" className="grid gap-3">
        <h2 className="font-display text-xl tracking-tight">Teams</h2>
        <form onSubmit={addTeam} className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={teamName}
            maxLength={GROUP_NAME_MAX}
            onChange={(event) => setTeamName(event.target.value)}
            placeholder="Team name"
            aria-label="Team name"
          />
          <Button type="submit">Add team</Button>
        </form>
        {workspace.teams.length === 0 ? (
          <p className="text-sm text-muted-foreground">No teams yet.</p>
        ) : (
          <ul className="grid gap-2">
            {workspace.teams.map((team) => (
              <li
                key={team.id}
                className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2"
              >
                <div>
                  <p className="font-medium">{team.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {workspace.people.filter((person) => person.team_id === team.id).length} people
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => deleteWorkspaceTeam(workspaceId, team.id)}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="People" className="grid gap-3">
        <h2 className="font-display text-xl tracking-tight">People</h2>
        <form onSubmit={addPerson} className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={personName}
            maxLength={PERSON_NAME_MAX}
            onChange={(event) => setPersonName(event.target.value)}
            placeholder="Person name"
            aria-label="Person name"
          />
          <select
            value={personTeamId}
            onChange={(event) => setPersonTeamId(event.target.value)}
            aria-label="Team"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">No team</option>
            {workspace.teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
          <Button type="submit">Add person</Button>
        </form>
        {workspace.people.length === 0 ? (
          <p className="text-sm text-muted-foreground">No people yet.</p>
        ) : (
          <ul className="grid gap-2">
            {workspace.people.map((person) => (
              <li
                key={person.id}
                className="flex flex-col gap-2 rounded-lg border px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="font-medium">{person.name}</p>
                <div className="flex items-center gap-2">
                  <select
                    value={person.team_id ?? ""}
                    onChange={(event) =>
                      setWorkspacePersonTeam(workspaceId, person.id, event.target.value || null)
                    }
                    aria-label={`Team for ${person.name}`}
                    className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="">No team</option>
                    {workspace.teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => deleteWorkspacePerson(workspaceId, person.id)}
                  >
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <label className="grid gap-2">
        <span className="text-sm font-medium">Workspace notes</span>
        <Textarea
          value={notes}
          onChange={(event) => {
            const next = event.target.value;
            setNotes(next);
            saveWorkspaceNotes(workspaceId, next);
          }}
          placeholder={`Write about ${company.name}…`}
          className="min-h-40"
        />
      </label>
    </div>
  );
}
