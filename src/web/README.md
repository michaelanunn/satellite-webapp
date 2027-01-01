# Web GUI

This folder is the Satellite website. `@/` points here.

```
src/web/
  routes/                 Thin URL files. Keep these names so URLs stay the same.
  features/               Page UI, grouped by product area
    auth/                 Sign in, sign up, onboarding, reset password
    calendar/             Calendar page and Apple Calendar board
    economics/            Spending and year rings
    home/                 Home page
    imagery/              Imagery page
    landing/              Public landing page
    layout/               Signed-in shell and sidebar
    office/               Office page
    projects/             Projects page, Goals, Companies, workspaces
    quantified-self/      Quantified Self page
    relationships/        Relationships page
    settings/             Settings page and account sections
    world/                World page
  components/
    shared/               Pieces used by more than one page
    ui/                   Design-system primitives
  hooks/
  lib/
    api/                  Backend calls
    core/                 Domain rules with no React or DOM
    shared/               Format, colors, and image helpers
    account/ bank/ calendar/ economics/ imagery/ projects/ quantified-self/
    errors/
    queries.ts            Shared React Query definitions
    utils.ts              shadcn class helper
  test/                   Tests grouped by the same product areas
  integrations/           Supabase and Lovable clients
  styles.css
  router.tsx
  start.ts
  server.ts
```

Open a URL in `routes/`, then open the matching `features/<area>/page.tsx`.
Projects still contains Goals and Companies, which is why those files keep the `goal-` names.
