import type { Json } from "@/integrations/supabase/types";
import { fail, type Db } from "./client";

export const DOCUMENT_KINDS = ["project", "project_board", "company"] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export interface UserDocument {
  kind: DocumentKind;
  id: string;
  data: unknown;
}

export class DocumentsTableMissing extends Error {
  constructor() {
    super("The documents table is not in the database yet.");
    this.name = "DocumentsTableMissing";
  }
}

const PAGE = 1000;
const WRITE_CHUNK = 100;

export async function listDocuments(db: Db, userId: string): Promise<UserDocument[]> {
  const rows: UserDocument[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from("user_documents")
      .select("kind,id,data")
      .eq("user_id", userId)
      .order("kind")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) {
      if (error.code === "42P01" || error.code === "PGRST205") throw new DocumentsTableMissing();
      fail("Could not load your projects and companies", error);
    }
    for (const row of data) {
      const kind = DOCUMENT_KINDS.find((known) => known === row.kind);
      if (kind) rows.push({ kind, id: row.id, data: row.data });
    }
    if (data.length < PAGE) return rows;
  }
}

export async function saveDocuments(db: Db, userId: string, docs: UserDocument[]): Promise<void> {
  const updated_at = new Date().toISOString();
  for (let i = 0; i < docs.length; i += WRITE_CHUNK) {
    const { error } = await db.from("user_documents").upsert(
      docs.slice(i, i + WRITE_CHUNK).map((doc) => ({
        user_id: userId,
        kind: doc.kind,
        id: doc.id,
        data: doc.data as Json,
        updated_at,
      })),
      { onConflict: "user_id,kind,id" },
    );
    if (error) fail("Could not save your projects and companies", error);
  }
}

export async function deleteDocument(
  db: Db,
  userId: string,
  kind: DocumentKind,
  id: string,
): Promise<void> {
  const { error } = await db
    .from("user_documents")
    .delete()
    .eq("user_id", userId)
    .eq("kind", kind)
    .eq("id", id);
  if (error) fail("Could not delete that online", error);
}
