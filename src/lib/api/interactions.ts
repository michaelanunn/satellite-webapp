import { isKind, type Interaction } from "@/lib/core/types";
import { fail, type Db } from "./client";

const COLS =
  "id,person_id,occurred_on,kind,raw_notes,energy_delta,self_betrayal_flag,next_action,friction_tags,created_at";

interface InteractionRow {
  id: string;
  person_id: string;
  occurred_on: string;
  kind: string;
  raw_notes: string;
  energy_delta: number;
  self_betrayal_flag: boolean;
  next_action: string;
  friction_tags: string[];
  created_at: string;
}

const toInteraction = (r: InteractionRow): Interaction => ({
  ...r,
  kind: isKind(r.kind) ? r.kind : "other",
});

/** Every entry, oldest first, read page by page. */
export async function listAllInteractions(db: Db): Promise<Interaction[]> {
  const out: Interaction[] = [];
  const size = 500;
  for (;;) {
    const { data, error } = await db
      .from("interactions")
      .select(COLS)
      .order("occurred_on")
      .order("created_at")
      .order("id")
      .range(out.length, out.length + size - 1);
    if (error) fail("Could not load the log", error);
    const rows = data ?? [];
    out.push(...rows.map(toInteraction));
    if (rows.length === 0 || rows.length < size) return out;
  }
}
