import { Link, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  BadgeCheck,
  Bell,
  Building2,
  ChevronRight,
  ChevronsUpDown,
  CircleDollarSign,
  EyeOff,
  FolderKanban,
  GalleryVerticalEnd,
  Globe,
  House,
  Image,
  LogOut,
  Plus,
  Settings,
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
import { ACCOUNT_PREFS_EVENT, initialsFrom, readAccountPrefs } from "@/lib/account-prefs";
import { listCompanies, subscribeCompanies, type Company } from "@/lib/companies-local";

const under =
  (...prefixes: string[]) =>
  (path: string) =>
    prefixes.some((p) => path === p || path.startsWith(`${p}/`));

const NAV = [
  { to: "/home", label: "Home", icon: House, active: under("/home") },
  { to: "/relationships", label: "Relationships", icon: Users, active: under("/relationships") },
  {
    to: "/projects",
    label: "Projects",
    icon: FolderKanban,
    active: under("/projects", "/goals", "/companies", "/workspaces"),
  },
  { to: "/world", label: "World", icon: Globe, active: under("/world") },
  { to: "/economics", label: "Economics", icon: CircleDollarSign, active: under("/economics") },
  { to: "/imagery", label: "Imagery", icon: Image, active: under("/imagery") },
  {
    to: "/settings",
    label: "Settings",
    icon: Settings,
    active: under("/settings"),
  },
] as const;

function useCompanies(): Company[] {
  const [companies, setCompanies] = useState<Company[]>(() =>
    typeof localStorage === "undefined" ? [] : listCompanies(),
  );
  useEffect(() => {
    const reload = () => setCompanies(listCompanies());
    reload();
    return subscribeCompanies(reload);
  }, []);
  return companies;
}

export function AppSidebar({
  email,
  pathname,
  onSignOut,
}: {
  email: string;
  pathname: string;
  onSignOut: () => void;
}) {
  const companies = useCompanies();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <TeamSwitcher pathname={pathname} companies={companies} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain pathname={pathname} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser email={email} onSignOut={onSignOut} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function TeamSwitcher({ pathname, companies }: { pathname: string; companies: Company[] }) {
  const { isMobile } = useSidebar();
  const navigate = useNavigate();
  const activeWorkspace = companies.find((company) =>
    pathname.startsWith(`/workspaces/${company.workspace.id}`),
  );
  const activeName = activeWorkspace?.workspace.name ?? "Satellite";
  const activePlan = activeWorkspace ? activeWorkspace.name : "Personal";

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <div className="relative flex aspect-square size-8 items-center justify-center overflow-hidden rounded-lg">
                {activeWorkspace ? (
                  <div className="flex size-full items-center justify-center bg-sidebar-primary text-sidebar-primary-foreground">
                    <Building2 className="size-4" />
                  </div>
                ) : (
                  <img
                    src="/satellite_logo_0.0.4.png"
                    alt=""
                    className="absolute max-w-none"
                    style={{
                      width: `${(1536 / 620) * 32}px`,
                      height: `${(1024 / 620) * 32}px`,
                      left: `${(-450 / 620) * 32}px`,
                      top: `${(-176.5 / 620) * 32}px`,
                    }}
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
                  void navigate({ to: "/home" });
                }}
                className="gap-2 p-2"
              >
                <div className="flex size-6 items-center justify-center rounded-md border">
                  <GalleryVerticalEnd className="size-3.5 shrink-0" />
                </div>
                Satellite Personal
                <DropdownMenuShortcut>⌘1</DropdownMenuShortcut>
              </DropdownMenuItem>
              {companies.map((company, index) => (
                <DropdownMenuItem
                  key={company.workspace.id}
                  onClick={() => {
                    void navigate({
                      to: "/workspaces/$workspaceId",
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
                  void navigate({ to: "/companies" });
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

function NavMain({ pathname }: { pathname: string }) {
  const { isMobile, setOpenMobile } = useSidebar();
  const closeMobile = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Platform</SidebarGroupLabel>
      <SidebarMenu>
        {NAV.slice(0, 5).map((item) => (
          <NavLink key={item.to} item={item} pathname={pathname} onNavigate={closeMobile} />
        ))}
        <Collapsible
          asChild
          defaultOpen={under("/quantified-self")(pathname)}
          className="group/collapsible"
        >
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton
                tooltip="Quantified Self"
                isActive={under("/quantified-self")(pathname)}
              >
                <Activity />
                <span>Quantified Self</span>
                <ChevronRight className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton
                    asChild
                    isActive={
                      pathname === "/quantified-self" || pathname === "/quantified-self/micro"
                    }
                  >
                    <Link to="/quantified-self/micro" onClick={closeMobile}>
                      <span>Micro</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={pathname === "/quantified-self/macro"}>
                    <Link to="/quantified-self/macro" onClick={closeMobile}>
                      <span>Macro</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>
        {NAV.slice(5).map((item) => (
          <NavLink key={item.to} item={item} pathname={pathname} onNavigate={closeMobile} />
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}

function NavLink({
  item,
  pathname,
  onNavigate,
}: {
  item: (typeof NAV)[number];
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

function NavUser({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const redact = useRedact();
  const { isMobile, setOpenMobile } = useSidebar();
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
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarFallback className="rounded-lg">{initials}</AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{redact.on ? "Private" : name}</span>
                    <span className="truncate text-xs">{shownEmail}</span>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link
                  to="/settings"
                  search={{ section: "profile" }}
                  onClick={() => {
                    if (isMobile) setOpenMobile(false);
                  }}
                >
                  <BadgeCheck />
                  Account
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link
                  to="/settings"
                  search={{ section: "notifications" }}
                  onClick={() => {
                    if (isMobile) setOpenMobile(false);
                  }}
                >
                  <Bell />
                  Notifications
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={redact.toggle}>
                <EyeOff />
                {redact.on ? "Show private view" : "Private view"}
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={onSignOut}>
                <LogOut />
                Log out
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
