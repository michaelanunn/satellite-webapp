import { useLocation, useMatches, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { AppSidebar } from "@/features/layout/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { useRedact } from "@/hooks/use-redact";
import { listCompanies } from "@/lib/projects/companies-local";
import {
  setActiveWorkspaceId,
  spaceShortcutIndex,
  workspaceIdFromPath,
} from "@/lib/projects/space-local";
import { cn } from "@/lib/utils";

export function AppShell({ email, children }: { email: string; children: ReactNode }) {
  const redact = useRedact();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const pathname = useLocation({ select: (l) => l.pathname });

  useEffect(() => {
    const fromPath = workspaceIdFromPath(pathname);
    if (fromPath) setActiveWorkspaceId(fromPath);
  }, [pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const slot = spaceShortcutIndex(event);
      if (slot === null) return;
      event.preventDefault();
      if (slot === 1) {
        setActiveWorkspaceId(null);
        void navigate({ to: "/home" });
        return;
      }
      const company = listCompanies()[slot - 2];
      if (!company) return;
      setActiveWorkspaceId(company.workspace.id);
      void navigate({
        to: "/workspaces/$workspaceId/people",
        params: { workspaceId: company.workspace.id },
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);

  useLayoutEffect(() => {
    document.documentElement.dataset["appShell"] = "";
    return () => {
      delete document.documentElement.dataset["appShell"];
    };
  }, []);

  // Side pages and the World start under any remaining top chrome, whatever its height.
  const chromeRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = chromeRef.current;
    const set = () =>
      document.documentElement.style.setProperty("--shell-top", `${el?.offsetHeight ?? 0}px`);
    set();
    if (!el) return;
    const observer = new ResizeObserver(set);
    observer.observe(el);
    return () => observer.disconnect();
  }, [redact.on]);

  // The location can change before the old page leaves the Outlet. Match the frame to
  // the page actually being rendered, so Projects never flashes in the World's layout.
  const renderedPath = useMatches({ select: (matches) => matches.at(-1)?.pathname ?? pathname });
  const layout =
    renderedPath === "/world" || renderedPath === "/economics"
      ? "bleed"
      : renderedPath === "/relationships" ||
          renderedPath === "/projects" ||
          renderedPath.startsWith("/workspaces/") ||
          renderedPath === "/imagery" ||
          renderedPath === "/settings" ||
          renderedPath === "/calendar" ||
          renderedPath.startsWith("/quantified-self")
        ? "wide"
        : "page";

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const addAccount = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", search: { mode: "sign-up" }, replace: true });
  };

  return (
    <SidebarProvider>
      <ShellOffsets />
      <AppSidebar
        email={email}
        pathname={pathname}
        onSignOut={signOut}
        onAddAccount={addAccount}
      />
      <SidebarInset>
        <div ref={chromeRef} className="sticky top-0 z-30">
          <header className="flex items-center gap-2 border-b border-border bg-background/95 px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-sm md:hidden">
            <SidebarTrigger />
          </header>
          <header className="hidden h-12 shrink-0 items-center gap-2 px-4 md:flex">
            <SidebarTrigger className="-ml-1" />
          </header>
          {redact.on && (
            <p className="bg-primary px-4 py-1 text-center font-mono text-xs text-primary-foreground">
              Private view is on — group and project names, notes, places and tags are hidden.
            </p>
          )}
        </div>
        <div
          className={cn(
            layout === "page" &&
              "mx-auto max-w-6xl px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:py-8",
            layout === "wide" &&
              "px-3 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-4 sm:py-6",
          )}
        >
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

function ShellOffsets() {
  const { isMobile, state } = useSidebar();
  useLayoutEffect(() => {
    const left = isMobile ? "0px" : state === "collapsed" ? "3rem" : "16rem";
    document.documentElement.style.setProperty("--shell-left", left);
    return () => document.documentElement.style.setProperty("--shell-left", "0px");
  }, [isMobile, state]);
  return null;
}
