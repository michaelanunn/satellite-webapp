import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  Briefcase,
  CalendarDays,
  ChevronRight,
  ChevronsUpDown,
  CircleDollarSign,
  EyeOff,
  FolderKanban,
  Globe,
  Image,
  House,
  LogOut,
  Plus,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { WorkspaceIcon } from "@/components/shared/workspace-icon";
import { useRedact } from "@/hooks/use-redact";
import { useOpenSpace } from "@/hooks/use-space-switcher";
import { ACCOUNT_PREFS_EVENT, initialsFrom, readAccountPrefs } from "@/lib/account/account-prefs";
import { listCompanies, type Company } from "@/lib/projects/companies-local";
import {
  companyForSpace,
  subscribeActiveSpace,
} from "@/lib/projects/space-local";

const under =
  (...prefixes: string[]) =>
  (path: string) =>
    prefixes.some((p) => path === p || path.startsWith(`${p}/`));

const SOCIAL = [
  { to: "/relationships", label: "Relationships", icon: Users, active: under("/relationships") },
  {
    to: "/projects",
    label: "Projects",
    icon: FolderKanban,
    active: under("/projects", "/goals", "/workspaces"),
  },
  { to: "/world", label: "World", icon: Globe, active: under("/world") },
  { to: "/imagery", label: "Imagery", icon: Image, active: under("/imagery") },
] as const;

const HOME = { to: "/home", label: "Home", icon: House, active: under("/home") } as const;

function useCompanies(): Company[] {
  const [companies, setCompanies] = useState<Company[]>(() =>
    typeof localStorage === "undefined" ? [] : listCompanies(),
  );
  useEffect(() => {
    const reload = () => setCompanies(listCompanies());
    reload();
    return subscribeActiveSpace(reload);
  }, []);
  return companies;
}

export function AppSidebar({
  email,
  pathname,
  onSignOut,
  onAddAccount,
}: {
  email: string;
  pathname: string;
  onSignOut: () => void;
  onAddAccount: () => void;
}) {
  const companies = useCompanies();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <TeamSwitcher pathname={pathname} companies={companies} />
      </SidebarHeader>
      <SidebarContent className="gap-0">
        <NavMain pathname={pathname} companies={companies} />
      </SidebarContent>
      <SidebarFooter className="gap-0.5">
        <NavUser email={email} onSignOut={onSignOut} onAddAccount={onAddAccount} />
        <PrivacyModeButton />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function TeamSwitcher({ pathname, companies }: { pathname: string; companies: Company[] }) {
  const { isMobile } = useSidebar();
  const navigate = useNavigate();
  const openSpace = useOpenSpace();
  const activeWorkspace = companyForSpace(pathname, companies);
  const activeName = activeWorkspace?.workspace.name ?? "Personal";
  const activePlan = activeWorkspace ? activeWorkspace.name : "";

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <div
                className={
                  activeWorkspace
                    ? "flex aspect-square size-8 items-center justify-center overflow-hidden rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
                    : "flex aspect-square size-8 items-center justify-center overflow-hidden rounded-lg"
                }
              >
                <WorkspaceIcon workspaceId={activeWorkspace?.workspace.id ?? null} />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{activeName}</span>
                {activePlan ? <span className="truncate text-xs">{activePlan}</span> : null}
              </div>
              <ChevronsUpDown className="ml-auto" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                Workspaces
              </DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() => openSpace(null)}
                className="gap-2 p-2"
              >
                <div className="flex size-6 items-center justify-center overflow-hidden rounded-md border">
                  <WorkspaceIcon workspaceId={null} />
                </div>
                Personal
                <DropdownMenuShortcut>⌘1</DropdownMenuShortcut>
              </DropdownMenuItem>
              {companies.length > 0 && (
                <DropdownMenuSeparator className="my-1.5 h-0 border-t border-dashed border-border bg-transparent" />
              )}
              {companies.map((company, index) => (
                <DropdownMenuItem
                  key={company.workspace.id}
                  onClick={() => openSpace(company.workspace.id)}
                  className="gap-2 p-2"
                >
                  <div className="flex size-6 items-center justify-center overflow-hidden rounded-md border">
                    <WorkspaceIcon workspaceId={company.workspace.id} />
                  </div>
                  {company.workspace.name}
                  <DropdownMenuShortcut>⌘{index + 2}</DropdownMenuShortcut>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                className="gap-2 p-2"
                onClick={() => {
                  void navigate({ to: "/projects" });
                }}
              >
                <div className="flex size-6 items-center justify-center rounded-md border bg-transparent">
                  <Plus className="size-4" />
                </div>
                <div className="font-medium text-muted-foreground">Add company</div>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function NavMain({ pathname, companies }: { pathname: string; companies: Company[] }) {
  const { isMobile, setOpenMobile } = useSidebar();
  const closeMobile = () => {
    if (isMobile) setOpenMobile(false);
  };
  const company = companyForSpace(pathname, companies);

  const economicsView = useRouterState({
    select: (state) =>
      (state.location.search as { view?: string }).view === "rings" ? "rings" : "spending",
  });

  return (
    <>
      {!company ? (
        <SidebarGroup className="px-2 py-0.5">
          <SidebarGroupLabel className="h-6">Platform</SidebarGroupLabel>
          <SidebarMenu>
            <NavLink item={HOME} pathname={pathname} onNavigate={closeMobile} />
          </SidebarMenu>
        </SidebarGroup>
      ) : null}
      {company ? (
        <SidebarGroup className="px-2 py-0.5">
          <SidebarGroupLabel className="h-6">Social</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname.startsWith(`/workspaces/${company.workspace.id}/people`)}
                tooltip="People"
              >
                <Link
                  to="/workspaces/$workspaceId/people"
                  params={{ workspaceId: company.workspace.id }}
                  aria-current={
                    pathname.startsWith(`/workspaces/${company.workspace.id}/people`)
                      ? "page"
                      : undefined
                  }
                  onClick={closeMobile}
                >
                  <Users />
                  <span>People</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      ) : null}
      {!company ? (
        <SidebarGroup className="px-2 py-0.5">
          <SidebarGroupLabel className="h-6">Social</SidebarGroupLabel>
          <SidebarMenu>
            {SOCIAL.map((item) => (
              <NavLink key={item.to} item={item} pathname={pathname} onNavigate={closeMobile} />
            ))}
          </SidebarMenu>
        </SidebarGroup>
      ) : null}
      {company ? (
        <SidebarGroup className="px-2 py-0.5">
          <SidebarGroupLabel className="h-6">Execution</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={under("/office")(pathname)} tooltip="Office">
                <Link
                  to="/office"
                  aria-current={under("/office")(pathname) ? "page" : undefined}
                  onClick={closeMobile}
                >
                  <Briefcase />
                  <span>Office</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      ) : null}
      <SidebarGroup className="px-2 py-0.5">
        <SidebarGroupLabel className="h-6">Results</SidebarGroupLabel>
        <SidebarMenu>
          <Collapsible
            asChild
            defaultOpen={under("/economics")(pathname)}
            className="group/collapsible"
          >
            <SidebarMenuItem>
              <CollapsibleTrigger asChild>
                <SidebarMenuButton tooltip="Economics" isActive={under("/economics")(pathname)}>
                  <CircleDollarSign />
                  <span>Economics</span>
                  <ChevronRight className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-90" />
                </SidebarMenuButton>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarMenuSub>
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton
                      asChild
                      isActive={under("/economics")(pathname) && economicsView === "rings"}
                    >
                      <Link to="/economics" search={{ view: "rings" }} onClick={closeMobile}>
                        <span>Rings</span>
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton
                      asChild
                      isActive={under("/economics")(pathname) && economicsView === "spending"}
                    >
                      <Link to="/economics" search={{ view: "spending" }} onClick={closeMobile}>
                        <span>Spending</span>
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                </SidebarMenuSub>
              </CollapsibleContent>
            </SidebarMenuItem>
          </Collapsible>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={under("/calendar")(pathname)} tooltip="Calendar">
              <Link
                to="/calendar"
                aria-current={under("/calendar")(pathname) ? "page" : undefined}
                onClick={closeMobile}
              >
                <CalendarDays />
                <span>Calendar</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          {company ? (
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={under("/progress")(pathname)}
                tooltip="Progress"
              >
                <Link to="/progress" onClick={closeMobile}>
                  <Activity />
                  <span>Progress</span>
                </Link>
              </SidebarMenuButton>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton
                    asChild
                    isActive={under("/milestones")(pathname)}
                  >
                    <Link to="/milestones" onClick={closeMobile}>
                      <span>Milestones</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </SidebarMenuItem>
          ) : null}
        </SidebarMenu>
      </SidebarGroup>
      <SidebarGroup className="px-2 py-0.5">
        <SidebarGroupLabel className="h-6">Workspace settings</SidebarGroupLabel>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={under("/settings")(pathname)} tooltip="Workspace settings">
              <Link to="/settings" search={{ section: "general" }} onClick={closeMobile}>
                <Settings />
                <span>Workspace settings</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
      <SidebarGroup className="px-2 py-0.5">
        <SidebarGroupLabel className="h-6">Account settings</SidebarGroupLabel>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={under("/profile")(pathname)} tooltip="Profile">
              <Link to="/profile" aria-current={under("/profile")(pathname) ? "page" : undefined} onClick={closeMobile}>
                <Users />
                <span>Profile</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={under("/security")(pathname)} tooltip="Security">
              <Link to="/security" aria-current={under("/security")(pathname) ? "page" : undefined} onClick={closeMobile}>
                <ShieldCheck />
                <span>Security</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
    </>
  );
}

function NavLink({
  item,
  pathname,
  onNavigate,
}: {
  item: typeof HOME | (typeof SOCIAL)[number];
  pathname: string;
  onNavigate: () => void;
}) {
  const active = item.active(pathname);
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={active} tooltip={item.label}>
        <Link to={item.to} aria-current={active ? "page" : undefined} onClick={onNavigate}>
          <item.icon />
          <span>{item.label}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function PrivacyModeButton() {
  const redact = useRedact();
  const { isMobile, setOpenMobile } = useSidebar();
  const label = redact.on ? "Show private view" : "Private view";

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          tooltip={label}
          isActive={redact.on}
          onClick={() => {
            redact.toggle();
            if (isMobile) setOpenMobile(false);
          }}
        >
          <EyeOff />
          <span>{label}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function NavUser({
  email,
  onSignOut,
  onAddAccount,
}: {
  email: string;
  onSignOut: () => void;
  onAddAccount: () => void;
}) {
  const redact = useRedact();
  const { isMobile } = useSidebar();
  const [prefs, setPrefs] = useState(() => readAccountPrefs());
  useEffect(() => {
    const sync = () => setPrefs(readAccountPrefs());
    window.addEventListener(ACCOUNT_PREFS_EVENT, sync);
    return () => window.removeEventListener(ACCOUNT_PREFS_EVENT, sync);
  }, []);
  const name = prefs.fullName || "Account";
  const shownEmail = redact.on ? "Hidden" : email || prefs.email;
  const initials = initialsFrom(name, shownEmail);

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="h-8 w-8 rounded-lg">
                <AvatarFallback className="rounded-lg">{initials}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{redact.on ? "Private" : name}</span>
                <span className="truncate text-xs">{shownEmail}</span>
              </div>
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={onSignOut}>
                <LogOut />
                Sign out
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onAddAccount}>
                <UserPlus />
                Add account
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
