-- Projects, the project board, and companies with their teams and people.
-- Run this in the Supabase SQL editor. Until then they stay only in the browser.
-- Each row is one project, one company, or the board. Safe to run more than once.
-- Ran on Jan 1 2027

create table if not exists public.user_documents (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('project', 'project_board', 'company')),
  id text not null check (char_length(id) between 1 and 200),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);

alter table public.user_documents enable row level security;

drop policy if exists user_documents_own on public.user_documents;
create policy user_documents_own on public.user_documents
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Signed-out requests must fail, not look like an empty account.
revoke all on public.user_documents from anon;
grant select, insert, update, delete on public.user_documents to authenticated;

notify pgrst, 'reload schema';
