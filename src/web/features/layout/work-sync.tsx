import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { DocumentsTableMissing } from "@/lib/api/documents";
import { WORK_CHANGED } from "@/lib/projects/work-changed";
import { adoptBrowserWork, claimBrowserWork, syncWork } from "@/lib/projects/work-sync";

const SETTLE_MS = 1000;
const RETRY_MS = 30_000;

function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Saves projects and companies online, and picks up changes from other devices. */
export function WorkSync({ user }: { user: { id: string; email: string } }) {
  // Runs before any page reads the browser copy, so one account never sees another's.
  const [unclaimed, setUnclaimed] = useState(() => claimBrowserWork(user.id));
  const [asking, setAsking] = useState(unclaimed !== null);
  const ready = unclaimed === null;

  useEffect(() => {
    if (!ready) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let warned = false;

    const soon = (delay: number) => {
      clearTimeout(timer);
      if (!stopped) timer = setTimeout(() => void run(), delay);
    };
    const run = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (stopped || data.session?.user.id !== user.id) return;
        await syncWork(supabase, user.id);
        warned = false;
      } catch (error) {
        // Before supabase/documents.sql is run, everything simply stays in the browser.
        if (error instanceof DocumentsTableMissing) return;
        console.warn("Could not sync projects and companies", error);
        if (!warned && !stopped) {
          warned = true;
          toast.warning("Projects and companies are saved in this browser but not online yet.");
        }
        soon(RETRY_MS);
      }
    };
    const onChange = () => soon(SETTLE_MS);
    const onReturn = () => soon(0);

    void run();
    window.addEventListener(WORK_CHANGED, onChange);
    window.addEventListener("focus", onReturn);
    window.addEventListener("online", onReturn);
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener(WORK_CHANGED, onChange);
      window.removeEventListener("focus", onReturn);
      window.removeEventListener("online", onReturn);
    };
  }, [ready, user.id]);

  if (!unclaimed) return null;
  return (
    <AlertDialog open={asking} onOpenChange={setAsking}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Save this browser's projects to your account?</AlertDialogTitle>
          <AlertDialogDescription>
            This browser has {count(unclaimed.projects, "project", "projects")} and{" "}
            {count(unclaimed.companies, "company", "companies")} that are not saved online. They
            will be added to {user.email || "this account"} and show up wherever you sign in to it.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Not now</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              adoptBrowserWork(user.id);
              setUnclaimed(null);
            }}
          >
            Save to my account
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
