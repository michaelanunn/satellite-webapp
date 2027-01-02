import { getRouteApi } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { GripVertical, NotebookPen, Palette, X } from "lucide-react";
import { toast } from "sonner";
import { CardFilter } from "@/components/shared/card-filter";
import { GroupHeadingPage } from "@/components/shared/group-heading-page";
import { GroupPage } from "@/features/relationships/group-page";
import { NotesPage } from "@/features/relationships/notes-page";
import { emptyPerson } from "@/features/relationships/person-fields";
import {
  PersonName,
  useClosePerson,
  useCurrentPerson,
  useOpenPerson,
} from "@/features/relationships/person-panel";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import {
  createGroup,
  deleteGroup,
  renameGroup,
  setGroupColor,
  setPersonGroup,
} from "@/lib/api/groups";
import { createPerson, deletePerson } from "@/lib/api/people";
import { saveSettings } from "@/lib/api/settings";
import { setHidden } from "@/lib/core/home";
import { GROUP_NAME_MAX, PERSON_NAME_MAX, SEARCH_MAX } from "@/lib/core/limits";
import { ATTENTION_STATUSES, type Person } from "@/lib/core/types";
import {
  DEFAULT_SETTINGS,
  GROUP_COLOR_ROW,
  ORBIT_KEY,
  moveNote,
  orderNotes,
  splitPastedNames,
  type Group,
  type Settings,
} from "@/lib/core/world";
import { NOTE_BG, noteInk, pick } from "@/lib/shared/group-colors";
import { allPeopleQuery, groupsQuery, settingsQuery } from "@/lib/queries";
import { useRedact } from "@/hooks/use-redact";
import {
  addWorkspacePerson,
  deleteWorkspacePerson,
  listCompanies,
  subscribeCompanies,
} from "@/lib/projects/companies-local";
import { funnelCards, type FunnelCard } from "@/lib/projects/space-local";
import { cn } from "@/lib/utils";

const routeApi = getRouteApi("/_authenticated/relationships");
/** What a dragged name carries, so nothing else dropped on a note is mistaken for a person. */
const DRAG_TYPE = "application/x-satellite-person";
/** What a dragged sticky note carries. */
const NOTE_DRAG_TYPE = "application/x-satellite-note";

export function RelationshipsPage() {
  const { data: people } = useSuspenseQuery(allPeopleQuery());
  const { data: groups } = useSuspenseQuery(groupsQuery());
  const { data: settings } = useSuspenseQuery(settingsQuery());
  const search = routeApi.useSearch();
  const navigate = routeApi.useNavigate();
  const queryClient = useQueryClient();
  const redact = useRedact();
  const openPerson = useOpenPerson();
  const closePerson = useClosePerson();
  const currentPerson = useCurrentPerson();
  const [newGroup, setNewGroup] = useState("");
  const [description, setDescription] = useState<string | null>(null);
  const [headingKey, setHeadingKey] = useState<string | null>(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const [companiesTick, setCompaniesTick] = useState(0);
  useEffect(() => subscribeCompanies(() => setCompaniesTick((n) => n + 1)), []);
  const companyCards = funnelCards(typeof localStorage === "undefined" ? [] : listCompanies());
  void companiesTick;
  // Only names added in this visit are undoable; moving an existing person restores their group.
  useEffect(() => {
    if (currentPerson) {
      setDescription(null);
      setHeadingKey(null);
      setNotesOpen(false);
    }
  }, [currentPerson]);
  const openDescription = (id: string) => {
    closePerson();
    setHeadingKey(null);
    setNotesOpen(false);
    setDescription(id);
  };
  const openHeading = (key: string) => {
    closePerson();
    setDescription(null);
    setNotesOpen(false);
    setHeadingKey(key);
  };
  const addedNames = useRef<{ id: string; created: boolean; before: string | null }[]>([]);

  // An old card address lands here with ?person=…: open that page, then tidy the address.
  const linked = search.person;
  useEffect(() => {
    if (!linked) return;
    openPerson(linked);
    void navigate({
      to: ".",
      search: (prev) => ({ ...(prev.q ? { q: prev.q } : {}) }),
      replace: true,
    });
  }, [linked, openPerson, navigate]);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["people"] }),
      queryClient.invalidateQueries({ queryKey: ["groups"] }),
    ]);
  const onError = (e: unknown) => toast.error(e instanceof Error ? e.message : "That didn't save");

  const addGroup = useMutation({
    mutationFn: (name: string) => createGroup(supabase, name, groups.length % GROUP_COLOR_ROW),
    onSuccess: async () => {
      setNewGroup("");
      await refresh();
    },
    onError,
  });
  const rename = useMutation({
    mutationFn: (v: { id: string; name: string }) => renameGroup(supabase, v.id, v.name),
    onSettled: refresh,
    onError,
  });
  const recolor = useMutation({
    mutationFn: (v: { id: string; color: number }) => setGroupColor(supabase, v.id, v.color),
    onMutate: (v) => {
      queryClient.setQueryData(groupsQuery().queryKey, (old) =>
        old?.map((g) => (g.id === v.id ? { ...g, color: v.color } : g)),
      );
    },
    onSettled: refresh,
    onError,
  });
  const saveSetting = useMutation({
    mutationKey: ["relationship-settings"],
    scope: { id: "relationship-settings" },
    mutationFn: (patch: Partial<Settings>) => saveSettings(supabase, patch),
    onMutate: (patch) => {
      queryClient.setQueryData(settingsQuery().queryKey, (old) => ({
        ...(old ?? DEFAULT_SETTINGS),
        ...patch,
      }));
    },
    onError,
    onSettled: () =>
      queryClient.isMutating({ mutationKey: ["relationship-settings"] }) === 1
        ? queryClient.invalidateQueries({ queryKey: ["settings"] })
        : undefined,
  });
  const removeGroup = useMutation({
    mutationFn: (id: string) => deleteGroup(supabase, id),
    onSuccess: refresh,
    onError,
  });
  const move = useMutation({
    mutationFn: (v: { personId: string; groupId: string | null }) =>
      setPersonGroup(supabase, v.personId, v.groupId),
    // The name jumps to its new note straight away; a failed save puts it back.
    onMutate: (v) => {
      queryClient.setQueryData(allPeopleQuery().queryKey, (old) =>
        old?.map((p) => (p.id === v.personId ? { ...p, group_id: v.groupId } : p)),
      );
    },
    onSettled: refresh,
    onError,
  });
  const removePerson = useMutation({
    mutationFn: (p: Person) => deletePerson(supabase, p.id),
    // Gone from the note at once, with no question asked.
    onMutate: async (p) => {
      // A list still loading from before must not bring the name back.
      await queryClient.cancelQueries({ queryKey: ["people"] });
      queryClient.setQueryData(allPeopleQuery().queryKey, (old) =>
        old?.filter((x) => x.id !== p.id),
      );
    },
    onSuccess: (_d, p) => {
      toast.success(`${redact.name(p.id, p.name)} removed`);
    },
    onSettled: () => queryClient.invalidateQueries(),
    onError,
  });
  /** A typed name joins the group: an existing person moves there, a new name gets a page. */
  const addName = useMutation({
    mutationFn: async (v: { name: string; groupId: string | null }) => {
      const wanted = v.name.trim().toLowerCase();
      const existing = people.find((p) => p.name.trim().toLowerCase() === wanted);
      if (existing) {
        if (v.groupId === null)
          throw new Error(`${redact.name(existing.id, existing.name)} is already on file.`);
        await setPersonGroup(supabase, existing.id, v.groupId);
        return { id: existing.id, created: false, before: existing.group_id };
      }
      const created = await createPerson(supabase, emptyPerson(v.name));
      if (v.groupId) await setPersonGroup(supabase, created.id, v.groupId);
      return { id: created.id, created: true, before: null };
    },
    scope: { id: "relationship-name-add" },
    onSuccess: async (action) => {
      addedNames.current.push(action);
      await refresh();
    },
    onError,
  });
  const undoName = useMutation({
    mutationFn: async () => {
      const action = addedNames.current.at(-1);
      if (!action) return;
      if (action.created) await deletePerson(supabase, action.id);
      else await setPersonGroup(supabase, action.id, action.before);
      addedNames.current.pop();
    },
    onSuccess: () => queryClient.invalidateQueries(),
    onError,
  });
  useEffect(() => {
    const undo = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "z" || (!e.ctrlKey && !e.metaKey) || e.shiftKey) return;
      const target = e.target;
      // Keep normal text undo while typing; after Enter the empty name box can undo its add.
      if (target instanceof HTMLElement) {
        if (target.isContentEditable || target.closest('[role="dialog"]')) return;
        if (target instanceof HTMLTextAreaElement && target.value !== "") return;
        if (target instanceof HTMLInputElement && target.value !== "") return;
      }
      if (!addedNames.current.length || addName.isPending || undoName.isPending) return;
      e.preventDefault();
      undoName.mutate();
    };
    document.addEventListener("keydown", undo);
    return () => document.removeEventListener("keydown", undo);
  }, [addName.isPending, undoName]);

  // The private view hides names, so a typed name neither shows nor filters while it is on.
  const q = (search.q ?? "").trim().toLowerCase();
  const filteringPeople = Boolean(q);
  const shown = q ? people.filter((p) => p.name.toLowerCase().includes(q)) : people;
  const funnelShown = companyCards.reduce(
    (count, card) =>
      count +
      (q
        ? card.people.filter((person) => person.name.toLowerCase().includes(q)).length
        : card.people.length),
    0,
  );
  const inGroup = (id: string | null) => shown.filter((p) => p.group_id === id);
  const known = new Set(groups.map((g) => g.id));
  const homeOf = (p: Person) => (p.group_id && known.has(p.group_id) ? p.group_id : null);
  const loose = shown.filter((p) => homeOf(p) === null);

  const dropOn = (groupId: string | null) => (personId: string) => {
    const person = people.find((p) => p.id === personId);
    if (person && homeOf(person) !== groupId) move.mutate({ personId, groupId });
  };

  // The orbit note is there only while someone is outside every group.
  const hasOrbit = people.some((p) => homeOf(p) === null);
  const noteKeys = orderNotes(
    [
      ...groups.map((g) => g.id),
      ...(hasOrbit ? [ORBIT_KEY] : []),
      ...companyCards.map((card) => card.key),
    ],
    settings.note_order,
  );
  const reorder = (target: string) => (dragged: string) => {
    const next = moveNote(noteKeys, dragged, target);
    if (next.join() !== noteKeys.join()) saveSetting.mutate({ note_order: next });
  };

  const headingName =
    headingKey === ORBIT_KEY ? settings.orbit_name : groups.find((g) => g.id === headingKey)?.name;

  const onNewGroup = (e: FormEvent) => {
    e.preventDefault();
    if (newGroup.trim() && !addGroup.isPending) addGroup.mutate(newGroup);
  };

  return (
    <div className="text-xs sm:w-1/2 sm:pr-4">
      {/* The right half stays plain grey until a name is clicked; their page opens over it. */}
      <div
        aria-hidden="true"
        data-testid="person-pane"
        className="fixed top-[var(--shell-top,0px)] right-0 bottom-0 hidden w-[calc((100vw-var(--shell-left,0px))/2)] border-l border-border bg-muted sm:block"
      />
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="font-display text-xl tracking-tight">Relationships</h1>
        <span
          className="font-mono text-muted-foreground"
          aria-label={`${shown.length + funnelShown} ${shown.length + funnelShown === 1 ? "person" : "people"}`}
        >
          {shown.length + funnelShown}
        </span>
        <input
          type="search"
          aria-label="Search"
          placeholder="Search"
          maxLength={SEARCH_MAX}
          value={search.q ?? ""}
          onChange={(e) =>
            navigate({
              to: ".",
              search: e.target.value ? { q: e.target.value } : {},
              replace: true,
            })
          }
          className="h-7 w-28 min-w-0 flex-1 max-w-40 rounded-sm border border-input bg-card px-2 outline-hidden placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="flex items-center gap-1">
          <CardFilter
            label="Filter relationship cards"
            items={noteKeys.map((key) => ({
              id: key,
              name: redact.title(
                companyCards.find((card) => card.key === key)?.title ??
                  groups.find((g) => g.id === key)?.name ??
                  settings.orbit_name,
              ),
            }))}
            hidden={settings.hidden_notes}
            onChange={(key, show) =>
              saveSetting.mutate({
                hidden_notes: setHidden(settings.hidden_notes, key, !show, noteKeys),
              })
            }
          />
          <button
            type="button"
            aria-label="Notes"
            title="Open notes page"
            onClick={() => {
              closePerson();
              setDescription(null);
              setHeadingKey(null);
              setNotesOpen(true);
            }}
            className="flex h-7 items-center gap-1 rounded-sm px-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <NotebookPen className="size-3.5" /> Notes
          </button>
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] items-start gap-4">
        {noteKeys
          .filter((key) => !settings.hidden_notes.includes(key))
          .filter((key) => {
            if (!filteringPeople) return true;
            if (key === ORBIT_KEY) return loose.length > 0;
            const companyCard = companyCards.find((card) => card.key === key);
            if (companyCard) {
              return companyCard.people.some((person) => person.name.toLowerCase().includes(q));
            }
            return inGroup(key).length > 0;
          })
          .map((key, i) => {
            const g = groups.find((x) => x.id === key);
            const companyCard = companyCards.find((card) => card.key === key);
            const tilt = i % 2 === 0 ? "-rotate-[0.6deg]" : "rotate-[0.5deg]";
            if (companyCard) {
              const people = q
                ? companyCard.people.filter((person) => person.name.toLowerCase().includes(q))
                : companyCard.people;
              return (
                <FunnelNote
                  key={key}
                  card={companyCard}
                  people={people}
                  tilt={tilt}
                  onAdd={(name) => {
                    try {
                      addWorkspacePerson(companyCard.workspaceId, name, companyCard.teamId);
                    } catch (error) {
                      onError(error);
                    }
                  }}
                  onRemove={(personId) => deleteWorkspacePerson(companyCard.workspaceId, personId)}
                />
              );
            }
            return g ? (
              <Note
                key={key}
                noteKey={key}
                title={redact.title(g.name)}
                orbitName={redact.title(settings.orbit_name)}
                group={g}
                tilt={tilt}
                people={inGroup(g.id)}
                busy={addName.isPending}
                onOpenDescription={() => openDescription(g.id)}
                {...(redact.on ? {} : { onOpenHeading: () => openHeading(key) })}
                onColor={(color) => recolor.mutate({ id: g.id, color })}
                onDelete={() => removeGroup.mutate(g.id)}
                onAdd={(name) => addName.mutate({ name, groupId: g.id })}
                onRemove={(p) => move.mutate({ personId: p.id, groupId: null })}
                onDropPerson={dropOn(g.id)}
                onDropNote={reorder(key)}
              />
            ) : (
              <Note
                key={key}
                noteKey={key}
                title={redact.title(settings.orbit_name)}
                orbitName={redact.title(settings.orbit_name)}
                group={null}
                tilt={tilt}
                people={loose}
                busy={addName.isPending}
                onOpenDescription={() => openDescription(ORBIT_KEY)}
                {...(redact.on ? {} : { onOpenHeading: () => openHeading(key) })}
                onAdd={(name) => addName.mutate({ name, groupId: null })}
                onRemove={(p) => removePerson.mutate(p)}
                onDropPerson={dropOn(null)}
                onDropNote={reorder(key)}
              />
            );
          })}
        <form onSubmit={onNewGroup} className="rounded-sm border border-dashed border-input p-2.5">
          <label htmlFor="new-group" className="text-sm text-muted-foreground">
            New group
          </label>
          <input
            id="new-group"
            value={newGroup}
            maxLength={GROUP_NAME_MAX}
            onChange={(e) => setNewGroup(e.target.value)}
            className="mt-1.5 w-full border-0 border-b border-border bg-transparent pb-0.5 text-sm outline-hidden placeholder:text-muted-foreground/70 focus-visible:border-ring"
          />
        </form>
      </div>
      <GroupHeadingPage
        target={
          headingKey !== null && headingName !== undefined && !redact.on
            ? { key: headingKey, name: headingName }
            : null
        }
        maxLength={GROUP_NAME_MAX}
        onRename={(key, name) =>
          key === ORBIT_KEY
            ? saveSetting.mutate({ orbit_name: name })
            : rename.mutate({ id: key, name })
        }
        onClose={() => setHeadingKey(null)}
      />
      <GroupPage
        target={
          description === null
            ? null
            : description === ORBIT_KEY
              ? { id: null, name: settings.orbit_name, description: settings.orbit_description }
              : (() => {
                  const g = groups.find((x) => x.id === description);
                  return g ? { id: g.id, name: g.name, description: g.description } : null;
                })()
        }
        onClose={() => setDescription(null)}
      />
      <NotesPage open={notesOpen} onClose={() => setNotesOpen(false)} />
    </div>
  );
}

interface NoteProps {
  /** A group's id, or ORBIT_KEY for the people outside every group. */
  noteKey: string;
  title: string;
  /** Where the x next to a name in a group sends that person. */
  orbitName: string;
  group: Group | null;
  tilt: string;
  people: Person[];
  busy: boolean;
  onAdd: (name: string) => void;
  onOpenDescription: () => void;
  /** Clicking the name opens it for editing; absent in the private view. */
  onOpenHeading?: () => void;
  onColor?: (color: number) => void;
  onDelete?: () => void;
  /** The x next to a name: out of the group, or out of Satellite for the orbit note. */
  onRemove: (person: Person) => void;
  onDropPerson: (personId: string) => void;
  /** Another note was dropped on this one, to take its place. */
  onDropNote: (noteKey: string) => void;
}

function Note({
  noteKey,
  title,
  orbitName,
  group,
  tilt,
  people,
  busy,
  onAdd,
  onOpenDescription,
  onOpenHeading,
  onColor,
  onDelete,
  onRemove,
  onDropPerson,
  onDropNote,
}: NoteProps) {
  const redact = useRedact();
  const [name, setName] = useState("");
  const [over, setOver] = useState(false);
  const note = useRef<HTMLElement>(null);
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false);
  const cancelHold = () => clearTimeout(hold.current);
  useEffect(() => cancelHold, []);

  const addNames = (raw: string) => {
    const names = splitPastedNames(raw);
    if (!names.length || busy) return;
    for (const next of names) onAdd(next);
    setName("");
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    addNames(name);
  };
  const onPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = e.clipboardData.getData("text/plain");
    const names = splitPastedNames(pasted);
    const multiline = /[\r\n]/.test(pasted);
    if (!multiline && names.length <= 1 && (names[0] ?? "") === pasted.trim()) return;
    e.preventDefault();
    if (names.length <= 1) {
      setName(names[0] ?? "");
      return;
    }
    addNames(pasted);
  };
  const onKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter" || e.shiftKey) return;
    e.preventDefault();
    addNames(name);
  };
  const carriesPerson = (e: DragEvent) =>
    e.dataTransfer.types.includes(DRAG_TYPE) || e.dataTransfer.types.includes(NOTE_DRAG_TYPE);

  return (
    <section
      ref={note}
      aria-label={title}
      onDragOver={(e) => {
        if (!carriesPerson(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(e) => {
        setOver(false);
        const id = e.dataTransfer.getData(DRAG_TYPE);
        const other = e.dataTransfer.getData(NOTE_DRAG_TYPE);
        if (!id && !other) return;
        e.preventDefault();
        if (id) onDropPerson(id);
        else onDropNote(other);
      }}
      className={cn(
        "sticky-note p-2.5",
        group ? pick(NOTE_BG, group.color, "bg-secondary") : "bg-secondary",
        noteInk(group?.color),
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
          onDragStart={(e) => {
            e.dataTransfer.setData(NOTE_DRAG_TYPE, noteKey);
            e.dataTransfer.effectAllowed = "move";
            if (note.current) e.dataTransfer.setDragImage(note.current, 12, 12);
          }}
          className="-ml-1 cursor-grab rounded-sm text-foreground/40 hover:text-foreground active:cursor-grabbing"
        >
          <GripVertical className="size-3.5" />
        </span>
        {onOpenHeading ? (
          <h2 className="min-w-0 flex-1 text-sm font-semibold">
            <button
              type="button"
              title="Click to edit the name, hold to open the description"
              onPointerDown={() => {
                held.current = false;
                hold.current = setTimeout(() => {
                  held.current = true;
                  onOpenDescription();
                }, 500);
              }}
              onPointerUp={cancelHold}
              onPointerCancel={cancelHold}
              onPointerLeave={cancelHold}
              onContextMenu={(e) => {
                e.preventDefault();
                cancelHold();
                onOpenDescription();
              }}
              onKeyDown={(e) => {
                held.current = false;
                if (e.key !== "Enter" || !e.altKey) return;
                e.preventDefault();
                onOpenDescription();
              }}
              onClick={() => {
                // Letting go after a hold is not a click on the name.
                if (!held.current) onOpenHeading();
                held.current = false;
              }}
              className="block w-full truncate text-left hover:underline"
            >
              {title}
            </button>
          </h2>
        ) : (
          <h2 className="min-w-0 flex-1 text-sm font-semibold">{title}</h2>
        )}
        <span className="font-mono text-foreground/60">{people.length}</span>
        {group && onColor && (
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
                {NOTE_BG.map((bg, i) => (
                  <button
                    key={bg}
                    type="button"
                    role="radio"
                    aria-checked={group.color === i}
                    aria-label={`Colour ${i + 1}`}
                    onClick={() => onColor(i)}
                    className={cn(
                      "size-6 rounded-full border-2",
                      bg,
                      group.color === i ? "border-foreground" : "border-transparent",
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
            aria-label={`Delete group ${title}`}
            title="Delete group (people are kept)"
            onClick={onDelete}
            className="rounded-sm p-0.5 text-foreground/50 hover:bg-background/30 hover:text-foreground"
          >
            <X className="size-3" />
          </button>
        )}
      </div>
      <ul className="mt-1.5">
        {people.map((p) => (
          <li
            key={p.id}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(DRAG_TYPE, p.id);
              e.dataTransfer.effectAllowed = "move";
            }}
            className="flex cursor-grab items-center gap-1 leading-5 active:cursor-grabbing"
          >
            <PersonName
              id={p.id}
              name={p.name}
              className={cn(
                "min-w-0 flex-1 truncate hover:underline",
                ATTENTION_STATUSES.includes(p.status) && "text-foreground/55",
              )}
            />
            <button
              type="button"
              aria-label={
                group
                  ? `Remove ${redact.name(p.id, p.name)} from ${title}`
                  : `Remove ${redact.name(p.id, p.name)} for good`
              }
              title={group ? `Back to ${orbitName}` : "Remove this person"}
              onClick={() => onRemove(p)}
              className="rounded-sm p-0.5 text-foreground/40 hover:bg-background/30 hover:text-foreground"
            >
              <X className="size-3" />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="mt-1">
        <textarea
          aria-label={`Add a name to ${title}`}
          value={name}
          rows={Math.min(6, Math.max(1, name.split("\n").length))}
          maxLength={PERSON_NAME_MAX * 20}
          autoComplete="off"
          onChange={(e) => setName(e.target.value)}
          onPaste={onPaste}
          onKeyDown={onKeyDown}
          placeholder="+ name"
          className="w-full resize-none border-0 bg-transparent leading-5 outline-hidden placeholder:text-foreground/45 focus-visible:placeholder:text-foreground/70"
        />
      </form>
    </section>
  );
}

function FunnelNote({
  card,
  people,
  tilt,
  onAdd,
  onRemove,
}: {
  card: FunnelCard;
  people: { id: string; name: string }[];
  tilt: string;
  onAdd: (name: string) => void;
  onRemove: (personId: string) => void;
}) {
  const redact = useRedact();
  const [name, setName] = useState("");
  const title = redact.title(card.title);

  const addNames = (raw: string) => {
    const names = splitPastedNames(raw);
    if (!names.length) return;
    for (const next of names) onAdd(next);
    setName("");
  };

  return (
    <section
      aria-label={title}
      className={cn("sticky-note p-2.5", pick(NOTE_BG, card.color, "bg-secondary"), noteInk(card.color), tilt)}
    >
      <div className="flex items-center gap-1">
        <h2 className="min-w-0 flex-1 text-sm font-semibold">{title}</h2>
        <span className="font-mono text-foreground/60">{people.length}</span>
      </div>
      <ul className="mt-1.5">
        {people.map((person) => (
          <li key={person.id} className="flex items-center gap-1 leading-5">
            <span className="min-w-0 flex-1 truncate">{redact.name(person.id, person.name)}</span>
            <button
              type="button"
              aria-label={`Remove ${redact.name(person.id, person.name)} from ${title}`}
              title="Remove from this company team"
              onClick={() => onRemove(person.id)}
              className="rounded-sm p-0.5 text-foreground/40 hover:bg-background/30 hover:text-foreground"
            >
              <X className="size-3" />
            </button>
          </li>
        ))}
      </ul>
      {redact.on ? null : (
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
            onKeyDown={(event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
              if (event.key !== "Enter" || event.shiftKey) return;
              event.preventDefault();
              addNames(name);
            }}
            placeholder="+ name"
            className="w-full resize-none border-0 bg-transparent leading-5 outline-hidden placeholder:text-foreground/45 focus-visible:placeholder:text-foreground/70"
          />
        </form>
      )}
    </section>
  );
}
