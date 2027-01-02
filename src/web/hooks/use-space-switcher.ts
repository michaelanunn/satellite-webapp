import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect } from "react";
import { listCompanies } from "@/lib/projects/companies-local";
import { setActiveWorkspaceId, spaceShortcutIndex } from "@/lib/projects/space-local";

/** Opens a company workspace, or the personal one for null. */
export function useOpenSpace(): (workspaceId: string | null) => void {
  const navigate = useNavigate();
  return useCallback(
    (workspaceId) => {
      setActiveWorkspaceId(workspaceId);
      if (workspaceId === null) void navigate({ to: "/calendar" });
      else void navigate({ to: "/workspaces/$workspaceId/people", params: { workspaceId } });
    },
    [navigate],
  );
}

/** ⌘1 is Personal; ⌘2 and up are the companies, in the order the switcher lists them. */
export function useSpaceShortcuts(): void {
  const openSpace = useOpenSpace();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const slot = spaceShortcutIndex(event);
      if (slot === null) return;
      const company = slot === 1 ? null : listCompanies()[slot - 2];
      // An empty slot is left to the browser.
      if (company === undefined) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) openSpace(company?.workspace.id ?? null);
    };
    // Capturing, so no editor, menu or panel can take the keys first.
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [openSpace]);
}
