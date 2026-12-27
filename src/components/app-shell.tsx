import { Link, useLocation, useMatches, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { EyeOff, LogOut } from "lucide-react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useRedact } from "@/hooks/use-redact";
import { cn } from "@/lib/utils";

const under =
  (...prefixes: string[]) =>
  (path: string) =>
    prefixes.some((p) => path === p || path.startsWith(`${p}/`));

const NAV = [
  { to: "/home", label: "Home", active: under("/home") },
  {
    to: "/relationships",
    label: "Relationships",
    active: under("/relationships", "/debrief", "/queue", "/audit"),
  },
  { to: "/projects", label: "Projects", active: under("/projects", "/goals") },
  { to: "/world", label: "World", active: under("/world") },
  { to: "/economics", label: "Economics", active: under("/economics") },
  { to: "/quantified-self", label: "Quantified Self", active: under("/quantified-self") },
  { to: "/imagery", label: "Imagery", active: under("/imagery") },
] as const;

export function AppShell({ email, children }: { email: string; children: ReactNode }) {
  const redact = useRedact();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const pathname = useLocation({ select: (l) => l.pathname });

  // Side pages and the World start right under the header, whatever its height.
  const headerRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const set = () =>
      document.documentElement.style.setProperty("--shell-top", `${el.offsetHeight}px`);
    set();
    const observer = new ResizeObserver(set);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  // The location can change before the old page leaves the Outlet. Match the frame to
  // the page actually being rendered, so Projects never flashes in the World's layout.
  const renderedPath = useMatches({ select: (matches) => matches.at(-1)?.pathname ?? pathname });
  const layout =
    renderedPath === "/world" || renderedPath === "/economics"
      ? "bleed"
      : renderedPath === "/relationships" ||
          renderedPath === "/projects" ||
          renderedPath === "/imagery"
        ? "wide"
        : "page";

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-screen">
      <header
        ref={headerRef}
        className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm"
      >
        <div className="mx-auto flex max-w-6xl min-w-0 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:gap-x-6">
          <Link to="/home" className="flex shrink-0 items-center gap-2">
            <BrandMark className="size-7" />
            <span className="font-display text-lg leading-none tracking-tight">Satellite</span>
          </Link>
          <nav
            aria-label="Main"
            className="order-3 -mx-4 flex w-[calc(100%+2rem)] max-w-[100vw] gap-1 overflow-x-auto overscroll-x-contain px-4 pb-0.5 sm:order-none sm:mx-0 sm:w-auto sm:max-w-none sm:overflow-x-visible sm:px-0 sm:pb-0"
          >
            {NAV.map((item) => {
              const active = item.active(pathname);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-sm px-3 py-2 text-sm sm:min-h-0 sm:px-2.5 sm:py-1.5",
                    active
                      ? "bg-accent font-medium text-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2">
              <Switch id="private-view" checked={redact.on} onCheckedChange={redact.toggle} />
              <Label htmlFor="private-view" className="flex items-center gap-1 text-sm font-normal">
                <EyeOff className="size-3.5" />
                <span className="hidden sm:inline">Private view</span>
                <span className="sr-only sm:hidden">Private view</span>
              </Label>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="min-h-11 px-2 sm:min-h-8"
              onClick={signOut}
              title={redact.on ? undefined : email}
            >
              <LogOut />
              <span className="hidden sm:inline">Sign out</span>
              <span className="sr-only sm:hidden">Sign out</span>
            </Button>
          </div>
        </div>
        {redact.on && (
          <p className="bg-primary px-4 py-1 text-center font-mono text-xs text-primary-foreground">
            Private view is on — group and project names, notes, places and tags are hidden.
          </p>
        )}
      </header>
      <main
        className={cn(
          "min-w-0 overflow-x-clip",
          layout === "page" && "mx-auto max-w-6xl px-4 py-8",
          layout === "wide" && "px-4 py-6",
        )}
      >
        {children}
      </main>
    </div>
  );
}
