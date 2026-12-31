// Web binding of the data layer: query definitions that hand the browser client to src/lib/api.
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getPerson, listAllPeople } from "@/lib/api/people";
import { listGoals } from "@/lib/api/goals";
import {
  economicsBackend,
  loadEconomyEntries,
  loadEconomyProfile,
  loadEconomySpans,
} from "@/lib/economics-store";
import { loadBank } from "@/lib/bank-store";
import { listConnections, listGroups } from "@/lib/api/groups";
import { listGoalThoughts } from "@/lib/api/goal-thoughts";
import { listQuotes } from "@/lib/api/quotes";
import { getNotesDoc, getSettings } from "@/lib/api/settings";
import { listThoughts } from "@/lib/api/thoughts";
import { listSpots } from "@/lib/api/spots";
import { listTerrain } from "@/lib/api/terrain";

export const personQuery = (id: string) =>
  queryOptions({ queryKey: ["people", "one", id], queryFn: () => getPerson(supabase, id) });

export const allPeopleQuery = () =>
  queryOptions({ queryKey: ["people", "all"], queryFn: () => listAllPeople(supabase) });

export const groupsQuery = () =>
  queryOptions({ queryKey: ["groups"], queryFn: () => listGroups(supabase) });

export const connectionsQuery = () =>
  queryOptions({ queryKey: ["connections"], queryFn: () => listConnections(supabase) });

export const goalsQuery = () =>
  queryOptions({ queryKey: ["goals"], queryFn: () => listGoals(supabase) });

export const terrainQuery = () =>
  queryOptions({ queryKey: ["terrain"], queryFn: () => listTerrain(supabase) });

export const spotsQuery = () =>
  queryOptions({ queryKey: ["spots"], queryFn: () => listSpots(supabase) });

export const settingsQuery = () =>
  queryOptions({ queryKey: ["settings"], queryFn: () => getSettings(supabase) });

export const thoughtsQuery = () =>
  queryOptions({ queryKey: ["thoughts"], queryFn: () => listThoughts(supabase) });

export const quotesQuery = () =>
  queryOptions({ queryKey: ["quotes"], queryFn: () => listQuotes(supabase) });

export const goalThoughtsQuery = () =>
  queryOptions({ queryKey: ["goal-thoughts"], queryFn: () => listGoalThoughts(supabase) });

/** Read fresh each time the notes page opens, so the editor never starts from an old copy. */
export const economyEntriesQuery = () =>
  queryOptions({ queryKey: ["economics", "entries"], queryFn: loadEconomyEntries });

export const economySpansQuery = () =>
  queryOptions({ queryKey: ["economics", "spans"], queryFn: loadEconomySpans });

export const economicsBackendQuery = () =>
  queryOptions({ queryKey: ["economics", "backend"], queryFn: economicsBackend });

export const economyProfileQuery = () =>
  queryOptions({ queryKey: ["economics", "profile"], queryFn: loadEconomyProfile });

export const bankQuery = () => queryOptions({ queryKey: ["bank"], queryFn: loadBank });

export const notesDocQuery = () =>
  queryOptions({
    queryKey: ["notes-doc"],
    queryFn: () => getNotesDoc(supabase),
    staleTime: 0,
    gcTime: 0,
  });
