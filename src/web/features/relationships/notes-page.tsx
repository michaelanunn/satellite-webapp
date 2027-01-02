import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DocumentEditor } from "@/components/shared/document-editor";
import { SidePage } from "@/components/shared/side-page";
import { SheetTitle } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { saveNotesDoc } from "@/lib/api/settings";
import { notesDocQuery } from "@/lib/queries";

/** The general notes page, opened from Relationships over the right half of the screen. */
export function NotesPage({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <SidePage open={open} onClose={onClose}>
      {open && <NotesBody />}
    </SidePage>
  );
}

function NotesBody() {
  const queryClient = useQueryClient();
  const doc = useQuery(notesDocQuery());
  if (doc.isPending)
    return (
      <div className="p-12">
        <SheetTitle>Notes</SheetTitle>
        <p className="mt-6 text-sm text-muted-foreground">Loading notes…</p>
      </div>
    );
  if (doc.error)
    return (
      <div className="p-12">
        <SheetTitle>Notes</SheetTitle>
        <p className="mt-6 text-sm text-danger">{doc.error.message}</p>
      </div>
    );
  return (
    <DocumentEditor
      name="Notes"
      heading={<SheetTitle className="font-display text-4xl tracking-tight">Notes</SheetTitle>}
      initial={doc.data}
      onSave={async (value) => {
        await saveNotesDoc(supabase, value);
        queryClient.setQueryData(notesDocQuery().queryKey, value);
      }}
    />
  );
}
