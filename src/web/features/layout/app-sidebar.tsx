import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  Briefcase,
  Building2,
  CalendarDays,
  ChevronRight,
  ChevronsUpDown,
  CircleDollarSign,
  EyeOff,
  FolderKanban,
  Globe,
  House,
  Image,
  LogOut,
  Plus,
  Settings,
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
import { useRedact } from "@/hooks/use-redact";
import { ACCOUNT_PREFS_EVENT, initialsFrom, readAccountPrefs } from "@/lib/account/account-prefs";
import { listCompanies, type Company } from "@/lib/projects/companies-local";
import {
  companyForSpace,
  setActiveWorkspaceId,
  subscribeActiveSpace,
} from "@/lib/projects/space-local";

const under =
  (...prefixes: string[]) =>
  (path: string) =>
    prefixes.some((p) => path === p || path.startsWith(`${p}/`));

const HOME = { to: "/home", label: "Home", icon: House, active: under("/home") } as const;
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
  {
    to: "/quantified-self",
    label: "Quantified Self",
    icon: Activity,
    active: under("/quantified-self"),
  },
] as const;

const SETTINGS = {
  to: "/settings",
  label: "Settings",
  icon: Settings,
  active: under("/settings"),
} as const;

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
        <NavSettings pathname={pathname} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function TeamSwitcher({ pathname, companies }: { pathname: string; companies: Company[] }) {
  const { isMobile } = useSidebar();
  const navigate = useNavigate();
  const activeWorkspace = companyForSpace(pathname, companies);
  const activeName = activeWorkspace?.workspace.name ?? "Personal";
  const activePlan = activeWorkspace ? activeWorkspace.name : "Workspace";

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
                    ? "flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
                    : "flex aspect-square size-8 items-center justify-center overflow-hidden rounded-lg"
                }
              >
                {activeWorkspace ? (
                  <Building2 className="size-4" />
                ) : (
                  <img
                    src="/satellite_logo_0.0.4.png"
                    alt=""
                    className="size-full scale-[1.75] object-cover"
                  />
                )}
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{activeName}</span>
                <span className="truncate text-xs">{activePlan}</span>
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
                onClick={() => {
                  setActiveWorkspaceId(null);
                  void navigate({ to: "/home" });
                }}
                className="gap-2 p-2"
              >
                <div className="flex size-6 items-center justify-center overflow-hidden rounded-md border">
                  <img
                    src="/satellite_logo_0.0.4.png"
                    alt=""
                    className="size-full scale-[1.75] object-cover"
                  />
                </div>
                Personal
                <DropdownMenuShortcut>⌘1</DropdownMenuShortcut>
              </DropdownMenuItem>
              {companies.map((company, index) => (
                <DropdownMenuItem
                  key={company.workspace.id}
                  onClick={() => {
                    setActiveWorkspaceId(company.workspace.id);
                    void navigate({
                      to: "/workspaces/$workspaceId/people",
                      params: { workspaceId: company.workspace.id },
                    });
                  }}
                  className="gap-2 p-2"
                >
                  <div className="flex size-6 items-center justify-center rounded-md border">
                    <Building2 className="size-3.5 shrink-0" />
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

  const platform = (
    <SidebarGroup className="px-2 py-0.5">
      <SidebarGroupLabel className="h-6">Platform</SidebarGroupLabel>
      <SidebarMenu>
        <NavLink item={HOME} pathname={pathname} onNavigate={closeMobile} />
      </SidebarMenu>
    </SidebarGroup>
  );

  return (
    <>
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
      {platform}
      {company ? null : (
        <SidebarGroup className="px-2 py-0.5">
          <SidebarGroupLabel className="h-6">Social</SidebarGroupLabel>
          <SidebarMenu>
            {SOCIAL.map((item) => (
              <NavLink key={item.to} item={item} pathname={pathname} onNavigate={closeMobile} />
            ))}
          </SidebarMenu>
        </SidebarGroup>
      )}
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
  item: typeof HOME | typeof SETTINGS | (typeof SOCIAL)[number];
  pathname: string;
  onNavigate: () => void;
}) {
  const active = item.active(pathname);
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={active} tooltip={item.label}>
        {item.to === "/settings" ? (
          <Link
            to="/settings"
            search={{ section: "general" }}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
          >
            <item.icon />
            <span>{item.label}</span>
          </Link>
        ) : item.to === "/quantified-self" ? (
          <Link
            to="/quantified-self/micro"
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
          >
            <item.icon />
            <span>{item.label}</span>
          </Link>
        ) : (
          <Link to={item.to} aria-current={active ? "page" : undefined} onClick={onNavigate}>
            <item.icon />
            <span>{item.label}</span>
          </Link>
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function NavSettings({ pathname }: { pathname: string }) {
  const { isMobile, setOpenMobile } = useSidebar();
  return (
    <SidebarMenu>
      <NavLink
        item={SETTINGS}
        pathname={pathname}
        onNavigate={() => {
          if (isMobile) setOpenMobile(false);
        }}
      />
    </SidebarMenu>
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
