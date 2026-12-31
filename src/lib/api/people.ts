import { PERSON_CITY_MAX, PERSON_HANDLE_MAX, PERSON_NAME_MAX } from "@/lib/core/limits";
import {
  PERSON_NOTES_MAX,
  isLane,
  isStatus,
  normalizeTags,
  type Person,
  type PersonInput,
} from "@/lib/core/types";
import type { Database } from "@/integrations/supabase/types";
import { fail, type Db } from "./client";

const COLS =
  "id,name,handle,city,lane,status,rehire_count,fired_count,tags,group_id,size,ring,notes,last_interaction_on,created_at,updated_at";

interface PersonRow {
  id: string;
  name: string;
  handle: string;
  city: string;
  lane: string;
  status: string;
  rehire_count: number;
  fired_count: number;
  tags: string[];
  group_id: string | null;
  size: number;
  ring: number;
  notes: string;
  last_interaction_on: string | null;
  created_at: string;
  updated_at: string;
}

function toPerson(r: PersonRow): Person {
  return {
    ...r,
    lane: isLane(r.lane) ? r.lane : "social",
    status: isStatus(r.status) ? r.status : "prospect",
  };
}

function cleanInput(input: PersonInput) {
  return {
    name: input.name.trim().slice(0, PERSON_NAME_MAX),
    handle: input.handle.trim().slice(0, PERSON_HANDLE_MAX),
    city: input.city.trim().slice(0, PERSON_CITY_MAX),
    lane: input.lane,
    status: input.status,
    tags: normalizeTags(input.tags),
  };
}

/** Every card, read page by page (the Data API caps a single response). */
export async function listAllPeople(db: Db): Promise<Person[]> {
  const out: Person[] = [];
  const size = 500;
  for (;;) {
    const { data, error } = await db
      .from("people")
      .select(COLS)
      .order("name")
      .order("id")
      .range(out.length, out.length + size - 1);
    if (error) fail("Could not load cards", error);
    const rows = data ?? [];
    out.push(...rows.map(toPerson));
    if (rows.length === 0 || rows.length < size) return out;
  }
}

export async function getPerson(db: Db, id: string): Promise<Person | null> {
  const { data, error } = await db.from("people").select(COLS).eq("id", id).maybeSingle();
  if (error) fail("Could not load the card", error);
  return data ? toPerson(data) : null;
}

export async function createPerson(
  db: Db,
  input: PersonInput,
  counts?: { fired_count: number; rehire_count: number },
): Promise<Person> {
  const row = cleanInput(input);
  if (!row.name) throw new Error("A card needs a name.");
  const { data, error } = await db
    .from("people")
    .insert(counts ? { ...row, ...counts } : row)
    .select(COLS)
    .single();
  if (error || !data) fail("Could not create the card", error);
  return toPerson(data);
}

export async function updatePerson(
  db: Db,
  id: string,
  patch: Partial<PersonInput> & { rehire_count?: number; notes?: string },
): Promise<Person> {
  const row: Database["public"]["Tables"]["people"]["Update"] = {};
  if (patch.name !== undefined) {
    const name = patch.name.trim().slice(0, PERSON_NAME_MAX);
    if (!name) throw new Error("A card needs a name.");
    row.name = name;
  }
  if (patch.handle !== undefined) row.handle = patch.handle.trim().slice(0, PERSON_HANDLE_MAX);
  if (patch.city !== undefined) row.city = patch.city.trim().slice(0, PERSON_CITY_MAX);
  if (patch.lane !== undefined) row.lane = patch.lane;
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.tags !== undefined) row.tags = normalizeTags(patch.tags);
  if (patch.notes !== undefined) row.notes = patch.notes.slice(0, PERSON_NOTES_MAX);
  if (patch.rehire_count !== undefined)
    row.rehire_count = Math.max(0, Math.round(patch.rehire_count));
  const { data, error } = await db.from("people").update(row).eq("id", id).select(COLS).single();
  if (error || !data) fail("Could not save the card", error);
  return toPerson(data);
}

export async function deletePerson(db: Db, id: string): Promise<void> {
  const { error } = await db.from("people").delete().eq("id", id);
  if (error) fail("Could not delete the card", error);
}
