import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { CardFilter } from "@/components/shared/card-filter";
import { CompaniesSection } from "@/features/projects/companies-section";
import { GoalCards } from "@/features/projects/goal-cards";
import { GoalPage } from "@/features/projects/goal-page";
import { GoalThoughtWall } from "@/features/projects/goal-thought-wall";
import { ProjectManagement } from "@/features/projects/project-management";
import { Button } from "@/components/ui/button";
import { useRedact } from "@/hooks/use-redact";
import { supabase } from "@/integrations/supabase/client";
import { deleteGoal } from "@/lib/api/goals";
import { saveSettings } from "@/lib/api/settings";
import { setHidden } from "@/lib/core/home";
import type { Goal } from "@/lib/core/world";
import { type Project } from "@/lib/projects/projects-local";
import { allPeopleQuery, goalsQuery, settingsQuery } from "@/lib/queries";

function asGoal(project: Project): Goal {
  return { ...project, ring: 0, image_path: null, image_url: null };
}

export function ProjectsPage() {
  const { data: goals } = useSuspenseQuery(goalsQuery());
  const { data: people } = useSuspenseQuery(allPeopleQuery());
  const { data: settings } = useSuspenseQuery(settingsQuery());
  const queryClient = useQueryClient();
  const redact = useRedact();
  const [editingGoal, setEditingGoal] = useState<Goal | "new" | null>(null);
  const [editingProject, setEditingProject] = useState<Goal | "new" | null>(null);

  const visibility = useMutation({
    mutationKey: ["goal-visibility"],
    scope: { id: "goal-visibility" },
    mutationFn: (hidden_goals: string[]) => saveSettings(supabase, { hidden_goals }),
    onMutate: (hidden_goals) =>
      queryClient.setQueryData(settingsQuery().queryKey, (old) =>
        old ? { ...old, hidden_goals } : old,
      ),
    // Do not refetch an older selection over a newer optimistic one in the queue.
    onSettled: () =>
      queryClient.isMutating({ mutationKey: ["goal-visibility"] }) === 1
        ? queryClient.invalidateQueries({ queryKey: ["settings"] })
        : undefined,
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save the filter"),
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteGoal(supabase, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["goals"] }),
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete the goal"),
  });

  return (
    <>
      <ProjectManagement people={people} onOpen={(project) => setEditingProject(asGoal(project))} />

      <section aria-label="Goals" className="mt-10">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl tracking-tight">Goals</h2>
          <div className="flex items-center gap-2">
            <CardFilter
              label="Filter goals"
              items={goals.map((g) => ({ id: g.id, name: redact.title(g.title) }))}
              hidden={settings.hidden_goals}
              onChange={(id, show) =>
                visibility.mutate(
                  setHidden(
                    settings.hidden_goals,
                    id,
                    !show,
                    goals.map((g) => g.id),
                  ),
                )
              }
            />
            <Button variant="ghost" onClick={() => setEditingGoal("new")}>
              <Plus />
              New goal
            </Button>
          </div>
        </div>
        <GoalCards
          goals={goals}
          people={people}
          hidden={settings.hidden_goals}
          onOpen={setEditingGoal}
          onDelete={(id) => remove.mutate(id)}
        />
      </section>

      <CompaniesSection />

      <GoalThoughtWall />

      <GoalPage
        key={
          editingGoal === null ? "goal-closed" : editingGoal === "new" ? "goal-new" : editingGoal.id
        }
        target={
          editingGoal === null || editingGoal === "new"
            ? editingGoal
            : (goals.find((g) => g.id === editingGoal.id) ?? editingGoal)
        }
        people={people}
        noun="goal"
        kind="goal"
        onClose={() => setEditingGoal(null)}
      />
      <GoalPage
        key={
          editingProject === null
            ? "project-closed"
            : editingProject === "new"
              ? "project-new"
              : editingProject.id
        }
        target={editingProject}
        people={people}
        noun="project"
        kind="project"
        onClose={() => {
          window.dispatchEvent(new Event("satellite-projects"));
          setEditingProject(null);
        }}
      />
    </>
  );
}
