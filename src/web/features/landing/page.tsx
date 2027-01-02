import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Menu, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { BrandMark } from "@/components/shared/brand";
import {
  EconomicsPreview,
  HomePreview,
  ImageryPreview,
  ProjectsPreview,
  RelationshipsPreview,
  WorldPreview,
} from "@/features/landing/landing-previews";
import { LandingPlanet } from "@/features/landing/landing-planet";
import { LandingReveal } from "@/features/landing/landing-reveal";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const FEATURES = [
  { href: "#world", label: "World" },
  { href: "#relationships", label: "Relationships" },
  { href: "#projects", label: "Projects" },
  { href: "#economics", label: "Economics" },
  { href: "#imagery", label: "Imagery" },
] as const;

export function Landing() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/home", replace: true });
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) navigate({ to: "/home", replace: true });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div className="landing relative min-h-dvh overflow-x-hidden bg-[#010101] text-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:text-black"
      >
        Skip to content
      </a>

      <header className="landing-nav fixed inset-x-0 top-0 z-40 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto grid h-[60px] max-w-[1710px] grid-cols-[1fr_auto] items-center gap-4 px-5 lg:grid-cols-[1fr_auto_1fr] lg:px-12">
          <Link to="/" aria-label="Satellite" className="flex items-center justify-self-start">
            <BrandMark className="h-7 w-auto" />
          </Link>
          <nav aria-label="Landing" className="hidden items-center gap-1 lg:flex">
            {FEATURES.map((item) => (
              <a key={item.href} href={item.href} className="landing-nav-link">
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center justify-self-end gap-2">
            <Link
              to="/auth"
              className="landing-nav-cta landing-nav-cta-ghost hidden sm:inline-flex"
            >
              Sign in
            </Link>
            <Link to="/signup" className="landing-nav-cta landing-nav-cta-solid inline-flex">
              Get started
              <ArrowRight className="size-3.5" />
            </Link>
            <button
              type="button"
              className="inline-flex size-9 items-center justify-center rounded-full border border-white/15 text-white lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="landing-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav
            id="landing-menu"
            aria-label="Landing sections"
            className="border-t border-white/10 bg-[#010101]/95 px-5 py-4 lg:hidden"
          >
            <div className="grid gap-1">
              {FEATURES.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="rounded-md px-2 py-2 text-sm text-white/75"
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </a>
              ))}
              <Link
                to="/auth"
                className="rounded-md px-2 py-2 text-sm text-white/75 sm:hidden"
                onClick={() => setMenuOpen(false)}
              >
                Sign in
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main id="main" className="relative z-10">
        <section className="relative min-h-dvh overflow-hidden">
          <LandingPlanet />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-transparent via-[#010101]/25 to-[#010101]/85 lg:bg-gradient-to-r lg:from-[#010101] lg:via-[#010101]/55 lg:to-transparent"
          />
          <div className="landing-hero-copy pointer-events-none relative z-10 mx-auto flex min-h-dvh max-w-[1710px] flex-col justify-end px-5 pt-28 pb-12 sm:px-8 lg:px-12 lg:pb-16">
            <h1 className="max-w-4xl text-[clamp(3.1rem,8.4vw,6.6rem)] leading-[0.9] font-normal tracking-[-0.045em]">
              Keep the people
              <br />
              in your orbit.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-white/70 sm:text-lg sm:leading-8">
              Satellite is a private place for the people you keep, the work you share, a year of
              time and money, the habits of a day, and the memories worth holding. Nothing here is a
              feed. The map stays yours to arrange.
            </p>
            <div className="pointer-events-auto mt-8 flex flex-wrap items-center gap-3">
              <Link to="/signup" className="landing-hero-cta landing-hero-cta-solid inline-flex">
                Get started
                <ArrowRight className="size-4" />
              </Link>
              <a href="#world" className="landing-hero-cta landing-hero-cta-ghost inline-flex">
                See the product
              </a>
            </div>
          </div>
        </section>

        <section className="border-t border-white/10">
          <div className="mx-auto grid max-w-[1710px] gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:px-12 lg:py-28">
            <LandingReveal>
              <p className="text-[11px] tracking-[0.22em] text-white/50 uppercase">About</p>
              <h2 className="mt-4 max-w-xl text-4xl leading-[1.05] tracking-[-0.04em] sm:text-5xl">
                One map for the people, the work, and the years around them.
              </h2>
            </LandingReveal>
            <LandingReveal
              delay={80}
              className="grid gap-5 text-base leading-8 text-white/68 sm:text-lg"
            >
              <p>
                Most tools split a life into separate apps: contacts in one place, projects in
                another, a calendar, a notes file, a habit tracker. Satellite keeps those pieces on
                the same map, so a person, a goal, and a year can sit next to each other.
              </p>
              <p>
                Groups stay compact. Names stay attached to the circles they belong to. Work stays
                visible as cards and a table. Time and money share a ring. The day keeps food,
                sleep, mood, and the actions that mattered. A memory can stay as one vivid line
                until you want the rest of the scene.
              </p>
              <p>
                The account is private. You sign in, arrange the map, and come back to the same
                people and the same unfinished thoughts.
              </p>
            </LandingReveal>
          </div>
        </section>

        <Feature
          id="world"
          index="01"
          kicker="World"
          title="The whole circle, still movable."
          copy="The World is the map itself. Groups sit as spheres you can drag, nest, and open. People stay attached to the circles they belong to, so the shape of a life stays visible instead of buried in a list. Start here when you want to see who is close, who shares a circle, and which groups still need a place."
          preview={<WorldPreview tall />}
        />
        <Feature
          id="relationships"
          index="02"
          kicker="Relationships"
          title="Everyone you know, on cards you can rearrange."
          copy="Each person lives on a card inside a group. Names, notes, and the small details you do not want to lose stay together. Rearrange the cards when a circle changes, add someone with a dashed list, and keep the rest of the map in step with the people you actually keep."
          preview={<RelationshipsPreview />}
        />
        <Feature
          id="projects"
          index="03"
          kicker="Projects"
          title="Goals on cards. Work in a table."
          copy="Long-term aims stay on cards so they do not disappear under daily work. Active projects sit in a table with status, so you can see what is moving, what is waiting, and what still belongs to a person or a company. A company can open its own workspace, with teams and people kept separate from the personal account."
          preview={<ProjectsPreview />}
        />
        <Feature
          id="economics"
          index="04"
          kicker="Economics"
          title="A year as a ring."
          copy="A year is drawn as a circle instead of a spreadsheet. Stack the years, then stretch a project, a person, or a season of spending across the months. Time and money stay on the same ring, so a year reads as one picture rather than two disconnected records."
          preview={<EconomicsPreview />}
        />
        <Feature
          id="imagery"
          index="05"
          kicker="Imagery"
          title="Memories, line by line."
          copy="A memory starts as one vivid line. Attach it to a group, then open the rest of the scene when you want the full picture. The short line is enough to bring the moment back, and the longer note is there when the line is not enough."
          preview={<ImageryPreview />}
        />
        <Feature
          id="home"
          index="06"
          kicker="Home"
          title="One person. The thoughts still open."
          copy="Home starts the day with someone to think of, and the conversations still unfinished. The map can be large. The morning stays small: one person, a few open thoughts, and a way back into the rest of the orbit."
          preview={<HomePreview />}
        />

        <section className="border-t border-white/10">
          <div className="mx-auto flex max-w-[1710px] flex-col items-start px-5 py-24 sm:px-8 lg:px-12 lg:py-32">
            <LandingReveal>
              <p className="text-[11px] tracking-[0.22em] text-white/50 uppercase">Get started</p>
              <h2 className="mt-4 max-w-3xl text-4xl leading-[1.02] tracking-[-0.04em] sm:text-6xl">
                Start with the people you already keep in mind.
              </h2>
              <p className="mt-6 max-w-xl text-base leading-8 text-white/68 sm:text-lg">
                Make an account, name the first group, and put a few people on the map. The rest of
                Satellite can grow from that first circle: notes, goals, a year, a day, and the
                memories attached to them.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/signup" className="landing-hero-cta landing-hero-cta-solid inline-flex">
                  Get started
                  <ArrowRight className="size-4" />
                </Link>
                <Link to="/auth" className="landing-hero-cta landing-hero-cta-ghost inline-flex">
                  Sign in
                </Link>
              </div>
            </LandingReveal>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/10">
        <div className="mx-auto flex max-w-[1710px] flex-col gap-5 px-5 py-7 text-sm text-white/55 sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-white/45">© 2027 Satellite</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
              <Link to="/privacy-policy" className="hover:text-white">Privacy</Link>
              <Link to="/terms-conditions" className="hover:text-white">Terms</Link>
              <button type="button" onClick={() => setCookieSettingsOpen(true)} className="hover:text-white">
                Cookie settings
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <BrandMark className="h-6 w-auto" />
            <p className="text-xs text-white/40">
              Planet textures by{" "}
              <a href="https://www.solarsystemscope.com/textures/" className="underline underline-offset-2 hover:text-white">Solar System Scope</a>, CC BY 4.0
            </p>
            <div className="flex items-center gap-5 text-xs">
              <Link to="/auth" className="hover:text-white">Sign in</Link>
              <Link to="/signup" className="hover:text-white">Get started</Link>
            </div>
          </div>
        </div>
      </footer>
      <Dialog open={cookieSettingsOpen} onOpenChange={setCookieSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cookie settings</DialogTitle>
            <DialogDescription>Satellite uses essential storage to keep your account signed in and the app working. These cookies cannot be turned off here. We do not currently use optional advertising cookies.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Feature({
  id,
  index,
  kicker,
  title,
  copy,
  preview,
}: {
  id: string;
  index: string;
  kicker: string;
  title: string;
  copy: string;
  preview: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-white/10">
      <div className="mx-auto max-w-[1710px] px-5 py-20 sm:px-8 sm:py-28 lg:px-12">
        <LandingReveal>
          <p className="flex items-baseline gap-3 text-[11px] tracking-[0.22em] text-white/50 uppercase">
            <span>{index}</span>
            <span>{kicker}</span>
          </p>
          <h2 className="mt-4 max-w-4xl text-4xl leading-[1.05] tracking-[-0.04em] sm:text-6xl">
            {title}
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-8 text-white/68 sm:text-lg">{copy}</p>
        </LandingReveal>
        <LandingReveal delay={90} className={cn("mt-12")}>
          {preview}
        </LandingReveal>
      </div>
    </section>
  );
}
