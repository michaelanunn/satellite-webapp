import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { GOAL_TITLE_MAX } from "@/lib/core/limits";
import {
  createCompany,
  deleteCompany,
  listCompanies,
  subscribeCompanies,
  type Company,
} from "@/lib/companies-local";

export function CompaniesSection({ heading = true }: { heading?: boolean }) {
  const navigate = useNavigate();
  const [companies, setCompanies] = useState<Company[]>(() =>
    typeof localStorage === "undefined" ? [] : listCompanies(),
  );
  const [name, setName] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    const reload = () => setCompanies(listCompanies());
    reload();
    return subscribeCompanies(reload);
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    try {
      const company = createCompany(name);
      setName("");
      setCreateOpen(false);
      toast.success(`${company.name} workspace created`);
      void navigate({
        to: "/workspaces/$workspaceId",
        params: { workspaceId: company.workspace.id },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create that company");
    }
  };

  const createButton = (
    <Button type="button" variant="ghost" onClick={() => setCreateOpen(true)}>
      <Plus />
      Create company
    </Button>
  );

  return (
    <section aria-label="Companies" className={heading ? "mt-10" : "mt-4"}>
      {heading ? (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl tracking-tight">Companies</h2>
          {createButton}
        </div>
      ) : (
        <div className="mb-4 flex justify-end">{createButton}</div>
      )}
      {companies.length > 0 ? (
        <ul className="grid gap-3">
          {companies.map((company) => (
            <li key={company.id} className="rounded-lg border p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium">{company.name}</p>
                  <p className="text-sm text-muted-foreground">{company.workspace.name}</p>
                </div>
                <div className="flex gap-2">
                  <Button asChild variant="outline">
                    <Link
                      to="/workspaces/$workspaceId"
                      params={{ workspaceId: company.workspace.id }}
                    >
                      Open workspace
                    </Link>
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button type="button" variant="ghost">
                        Remove
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove company?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to remove a company?
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => {
                            deleteCompany(company.id);
                            toast.success("Company removed");
                          }}
                        >
                          Remove
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) setName("");
        }}
      >
        <DialogContent>
          <form onSubmit={submit} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Create company</DialogTitle>
              <DialogDescription>Name the company to open its workspace.</DialogDescription>
            </DialogHeader>
            <Input
              value={name}
              maxLength={GOAL_TITLE_MAX}
              onChange={(event) => setName(event.target.value)}
              placeholder="Company name"
              aria-label="Company name"
              autoFocus
            />
            <DialogFooter>
              <Button type="submit">Create company</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
