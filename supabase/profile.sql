-- Account profile for Satellite.
-- Run this in the Supabase SQL editor so name and phone persist with the signed-in user.
-- Until then the app stores the same fields on the auth user and in the browser.
-- ran on Jan 1 2027

create table if not exists public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text not null default '' check (char_length(phone) <= 40),
  onboarding_done boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists profiles_own on public.profiles;
create policy profiles_own on public.profiles
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, insert, update, delete on public.profiles to authenticated;
