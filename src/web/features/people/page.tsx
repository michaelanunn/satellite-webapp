import { getRouteApi } from "@tanstack/react-router";
import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { GripVertical, Palette, X } from "lucide-react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { GROUP_NAME_MAX, PERSON_NAME_MAX, SEARCH_MAX } from "@/lib/core/limits";
import { splitPastedNames } from "@/lib/core/world";
import {
  addWorkspacePerson,
  addWorkspaceTeam,
  deleteWorkspacePerson,
  deleteWorkspaceTeam,
  getWorkspace,
  renameWorkspaceTeam,
  setWorkspacePersonTeam,
  setWorkspaceTeamColor,
  subscribeCompanies,
  type WorkspacePerson,
  type WorkspaceTeam,
} from "@/lib/projects/companies-local";
import { setActiveWorkspaceId } from "@/lib/projects/space-local";
import { NOTE_BG, noteInk, pick } from "@/lib/shared/group-colors";
import { cn } from "@/lib/utils";

const routeApi = getRouteApi("/_authenticated/workspaces/$workspaceId_/people");
const DRAG_TYPE = "application/x-satellite-company-person";
const NOTE_DRAG_TYPE = "application/x-satellite-company-note";
const LOOSE_KEY = "unassigned";

export function PeoplePage() {
  const { workspaceId } = routeApi.useParams();
  const search = routeApi.useSearch();
  const navigate = routeApi.useNavigate();
  const [record, setRecord] = useState(() =>
    typeof localStorage === "undefined" ? null : getWorkspace(workspaceId),
  );
  const [newTeam, setNewTeam] = useState("");
  const [noteOrder, setNoteOrder] = useState<string[]>([]);

  useEffect(() => {
    setActiveWorkspaceId(workspaceId);
    const reload = () => setRecord(getWorkspace(workspaceId));
    reload();
    return subscribeCompanies(reload);
  }, [workspaceId]);

  if (!record) {
    return (
      <div className="mx-auto max-w-3xl">
        <h1 className="font-display text-3xl tracking-tight">People</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          That company workspace is gone. Create the company again from Projects.
        </p>
      </div>
    );
  }

  const { company, workspace } = record;
  const q = (search.q ?? "").trim().toLowerCase();
  const shown = q
    ? workspace.people.filter((person) => person.name.toLowerCase().includes(q))
    : workspace.people;
  const inTeam = (teamId: string | null) =>
    shown.filter((person) => (person.team_id ?? null) === teamId);
  const loose = inTeam(null);
  const teamIds = workspace.teams.map((team) => team.id);
  const keys = [
    ...teamIds,
    ...(workspace.people.some((person) => person.team_id === null) || workspace.teams.length === 0
      ? [LOOSE_KEY]
      : []),
  ];
  const ordered = [
    ...noteOrder.filter((key) => keys.includes(key)),
    ...keys.filter((key) => !noteOrder.includes(key)),
  ];

  const addName = (name: string, teamId: string | null) => {
    try {
      addWorkspacePerson(workspaceId, name, teamId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add that person");
    }
  };

  const onNewTeam = (event: FormEvent) => {
    event.preventDefault();
    if (!newTeam.trim()) return;
    try {
      addWorkspaceTeam(workspaceId, newTeam);
      setNewTeam("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add that team");
    }
  };

  const dropOn = (teamId: string | null) => (personId: string) => {
    setWorkspacePersonTeam(workspaceId, personId, teamId);
  };

  const reorder = (target: string) => (dragged: string) => {
    const next = ordered.filter((key) => key !== dragged);
    const at = next.indexOf(target);
    next.splice(at < 0 ? next.length : at, 0, dragged);
    setNoteOrder(next);
  };

  return (
    <div className="text-xs sm:w-1/2 sm:pr-4">
      <div
        aria-hidden="true"
        className="fixed top-[var(--shell-top,0px)] right-0 bottom-0 hidden w-[calc((100vw-var(--shell-left,0px))/2)] border-l border-border bg-muted sm:block"
      />
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="font-display text-xl tracking-tight">People</h1>
        <span className="text-muted-foreground">{company.name}</span>
        <span
          className="font-mono text-muted-foreground"
          aria-label={`${shown.length} ${shown.length === 1 ? "person" : "people"}`}
        >
          {shown.length}
        </span>
        <input
          type="search"
          aria-label="Search"
          placeholder="Search"
          maxLength={SEARCH_MAX}
          value={search.q ?? ""}
          onChange={(event) =>
            navigate({
              to: ".",
              search: event.target.value ? { q: event.target.value } : {},
              replace: true,
            })
          }
          className="h-7 w-28 min-w-0 max-w-40 flex-1 rounded-sm border border-input bg-card px-2 outline-hidden placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] items-start gap-4">
        {ordered
          .filter((key) => {
            if (!q) return true;
            if (key === LOOSE_KEY) return loose.length > 0;
            return inTeam(key).length > 0;
          })
          .map((key, index) => {
            const team = workspace.teams.find((item) => item.id === key);
            const tilt = index % 2 === 0 ? "-rotate-[0.6deg]" : "rotate-[0.5deg]";
            return team ? (
              <TeamNote
                key={key}
                noteKey={key}
                title={team.name}
                team={team}
                tilt={tilt}
                people={inTeam(team.id)}
                onRename={(name) => renameWorkspaceTeam(workspaceId, team.id, name)}
                onColor={(color) => setWorkspaceTeamColor(workspaceId, team.id, color)}
                onDelete={() => deleteWorkspaceTeam(workspaceId, team.id)}
                onAdd={(name) => addName(name, team.id)}
                onRemove={(person) => setWorkspacePersonTeam(workspaceId, person.id, null)}
                onDropPerson={dropOn(team.id)}
                onDropNote={reorder(key)}
              />
            ) : (
              <TeamNote
                key={key}
                noteKey={key}
                title="Unassigned"
                team={null}
                tilt={tilt}
                people={loose}
                onAdd={(name) => addName(name, null)}
                onRemove={(person) => deleteWorkspacePerson(workspaceId, person.id)}
                onDropPerson={dropOn(null)}
                onDropNote={reorder(key)}
              />
            );
          })}
        <form onSubmit={onNewTeam} className="rounded-sm border border-dashed border-input p-2.5">
          <label htmlFor="new-team" className="text-sm text-muted-foreground">
            New team
          </label>
          <input
            id="new-team"
            value={newTeam}
            maxLength={GROUP_NAME_MAX}
            onChange={(event) => setNewTeam(event.target.value)}
            className="mt-1.5 w-full border-0 border-b border-border bg-transparent pb-0.5 text-sm outline-hidden placeholder:text-muted-foreground/70 focus-visible:border-ring"
          />
        </form>
      </div>
    </div>
  );
}

function TeamNote({
  noteKey,
  title,
  team,
  tilt,
  people,
  onAdd,
  onRename,
  onColor,
  onDelete,
  onRemove,
  onDropPerson,
  onDropNote,
}: {
  noteKey: string;
  title: string;
  team: WorkspaceTeam | null;
  tilt: string;
  people: WorkspacePerson[];
  onAdd: (name: string) => void;
  onRename?: (name: string) => void;
  onColor?: (color: number) => void;
  onDelete?: () => void;
  onRemove: (person: WorkspacePerson) => void;
  onDropPerson: (personId: string) => void;
  onDropNote: (noteKey: string) => void;
}) {
  const [name, setName] = useState("");
  const [over, setOver] = useState(false);
  const note = useRef<HTMLElement>(null);

  const addNames = (raw: string) => {
    const names = splitPastedNames(raw);
    if (!names.length) return;
    for (const next of names) onAdd(next);
    setName("");
  };

  return (
    <section
      ref={note}
      aria-label={title}
      onDragOver={(event) => {
        if (
          !event.dataTransfer.types.includes(DRAG_TYPE) &&
          !event.dataTransfer.types.includes(NOTE_DRAG_TYPE)
        )
          return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(event) => {
        setOver(false);
        const id = event.dataTransfer.getData(DRAG_TYPE);
        const other = event.dataTransfer.getData(NOTE_DRAG_TYPE);
        if (!id && !other) return;
        event.preventDefault();
        if (id) onDropPerson(id);
        else onDropNote(other);
      }}
      className={cn(
        "sticky-note p-2.5",
        team ? pick(NOTE_BG, team.color, "bg-secondary") : "bg-secondary",
        noteInk(team?.color),
        tilt,
        over && "ring-2 ring-ring",
      )}
    >
      <div className="flex items-center gap-1">
        <span
          role="img"
          draggable
          aria-label={`Drag ${title} to another place`}
          title="Drag to rearrange"
          onDragStart={(event) => {
            event.dataTransfer.setData(NOTE_DRAG_TYPE, noteKey);
            event.dataTransfer.effectAllowed = "move";
            if (note.current) event.dataTransfer.setDragImage(note.current, 12, 12);
          }}
          className="-ml-1 cursor-grab rounded-sm text-foreground/40 hover:text-foreground active:cursor-grabbing"
        >
          <GripVertical className="size-3.5" />
        </span>
        {onRename ? (
          <input
            key={title}
            aria-label="Team name"
            defaultValue={title}
            maxLength={GROUP_NAME_MAX}
            onBlur={(event) => {
              const next = event.target.value.trim();
              if (next && next !== title) onRename(next);
              else event.target.value = title;
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            className="min-w-0 flex-1 border-0 bg-transparent text-sm font-semibold outline-hidden focus-visible:underline"
          />
        ) : (
          <h2 className="min-w-0 flex-1 text-sm font-semibold">{title}</h2>
        )}
        <span className="font-mono text-foreground/60">{people.length}</span>
        {team && onColor && (
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={`Change colour of ${title}`}
                title="Change colour"
                className="rounded-sm p-0.5 text-foreground/50 hover:bg-background/30 hover:text-foreground"
              >
                <Palette className="size-3" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-auto p-2">
              <div role="radiogroup" aria-label="Note colour" className="grid grid-cols-6 gap-1.5">
                {NOTE_BG.map((bg, index) => (
                  <button
                    key={bg}
                    type="button"
                    role="radio"
                    aria-checked={team.color === index}
                    aria-label={`Colour ${index + 1}`}
                    onClick={() => onColor(index)}
                    className={cn(
                      "size-6 rounded-full border-2",
                      bg,
                      team.color === index ? "border-foreground" : "border-transparent",
                    )}
                  />
                ))}
              </div>
            </PopoverContent>
          </Popover>
        )}
        {onDelete && (
          <button
            type="button"
            aria-label={`Delete team ${title}`}
            title="Delete team (people are kept)"
            onClick={onDelete}
            className="rounded-sm p-0.5 text-foreground/50 hover:bg-background/30 hover:text-foreground"
          >
            <X className="size-3" />
          </button>
        )}
      </div>
      <ul className="mt-1.5">
        {people.map((person) => (
          <li
            key={person.id}
            draggable
            onDragStart={(event) => {
              event.dataTransfer.setData(DRAG_TYPE, person.id);
              event.dataTransfer.effectAllowed = "move";
            }}
            className="flex cursor-grab items-center gap-1 leading-5 active:cursor-grabbing"
          >
            <span className="min-w-0 flex-1 truncate">{person.name}</span>
            <button
              type="button"
              aria-label={
                team ? `Remove ${person.name} from ${title}` : `Remove ${person.name} for good`
              }
              title={team ? "Back to Unassigned" : "Remove this person"}
              onClick={() => onRemove(person)}
              className="rounded-sm p-0.5 text-foreground/40 hover:bg-background/30 hover:text-foreground"
            >
              <X className="size-3" />
            </button>
          </li>
        ))}
      </ul>
      <form
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          addNames(name);
        }}
        className="mt-1"
      >
        <textarea
          aria-label={`Add a name to ${title}`}
          value={name}
          rows={Math.min(6, Math.max(1, name.split("\n").length))}
          maxLength={PERSON_NAME_MAX * 20}
          autoComplete="off"
          onChange={(event) => setName(event.target.value)}
          onPaste={(event: ClipboardEvent<HTMLTextAreaElement>) => {
            const pasted = event.clipboardData.getData("text/plain");
            const names = splitPastedNames(pasted);
            const multiline = /[\r\n]/.test(pasted);
            if (!multiline && names.length <= 1 && (names[0] ?? "") === pasted.trim()) return;
            event.preventDefault();
            if (names.length <= 1) {
              setName(names[0] ?? "");
              return;
            }
            addNames(pasted);
          }}
          onKeyDown={(event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
            if (event.key !== "Enter" || event.shiftKey) return;
            event.preventDefault();
            addNames(name);
          }}
          placeholder="+ name"
          className="w-full resize-none border-0 bg-transparent leading-5 outline-hidden placeholder:text-foreground/45 focus-visible:placeholder:text-foreground/70"
        />
      </form>
    </section>
  );
}
