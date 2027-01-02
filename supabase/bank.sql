-- Bank accounts and spending for Satellite.
-- Run this in the Supabase SQL editor after Economics tables exist.
-- Until then only sample banks work, and they stay in the browser. Link needs these tables.
-- bank_items holds one row per linked institution. Its access token is encrypted by the
-- server with PLAID_TOKEN_KEY, so nobody reading this table can use it.
-- Older stripe_* columns keep Plaid IDs. Safe to run more than once.

-- ran on Jan 1 2027

-- Earlier drafts kept readable tokens here.
alter table if exists public.bank_profile drop column if exists plaid_items;

create table if not exists public.bank_profile (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  source text check (source is null or source in ('plaid', 'stripe', 'demo')),
  stripe_customer_id text,
  last_synced_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.bank_items (
  item_id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  access_token_cipher text not null,
  institution_id text,
  institution_name text not null default 'Bank',
  cursor text,
  status text not null default 'active' check (status in ('active', 'reconnect')),
  history_ready boolean not null default false,
  auto_sync boolean not null default true,
  last_synced_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  stripe_account_id text,
  institution_name text not null default '',
  display_name text not null default '',
  last4 text not null default '',
  kind text not null default 'other' check (kind in ('cash', 'credit', 'investment', 'other')),
  subtype text not null default '',
  current_balance numeric(14, 2) not null default 0,
  available_balance numeric(14, 2) not null default 0,
  currency text not null default 'usd',
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists public.bank_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  account_id uuid not null references public.bank_accounts (id) on delete cascade,
  stripe_transaction_id text,
  amount numeric(14, 2) not null check (amount >= 0),
  direction text not null check (direction in ('in', 'out')),
  description text not null default '',
  merchant text not null default '',
  category text not null default 'Other',
  transacted_on date not null,
  pending boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.bank_accounts
  add column if not exists plaid_item_id text references public.bank_items (item_id) on delete cascade;

-- Not partial: upserts can only target a full unique index, and nulls never conflict.
drop index if exists public.bank_accounts_user_stripe_idx;
create unique index bank_accounts_user_stripe_idx
  on public.bank_accounts (user_id, stripe_account_id);
create index if not exists bank_items_user_idx on public.bank_items (user_id);
create index if not exists bank_accounts_item_idx on public.bank_accounts (plaid_item_id);
create index if not exists bank_accounts_user_idx on public.bank_accounts (user_id);
drop index if exists public.bank_transactions_user_stripe_idx;
create unique index bank_transactions_user_stripe_idx
  on public.bank_transactions (user_id, stripe_transaction_id);
create index if not exists bank_transactions_account_idx on public.bank_transactions (account_id);
create index if not exists bank_transactions_user_day_idx
  on public.bank_transactions (user_id, transacted_on desc);

alter table public.bank_profile enable row level security;
alter table public.bank_items enable row level security;
alter table public.bank_accounts enable row level security;
alter table public.bank_transactions enable row level security;

drop policy if exists bank_profile_own on public.bank_profile;
create policy bank_profile_own on public.bank_profile
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists bank_items_own on public.bank_items;
create policy bank_items_own on public.bank_items
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists bank_accounts_own on public.bank_accounts;
create policy bank_accounts_own on public.bank_accounts
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists bank_transactions_own on public.bank_transactions;
create policy bank_transactions_own on public.bank_transactions
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, insert, update, delete on public.bank_profile to authenticated;
grant select, insert, update, delete on public.bank_items to authenticated;
grant select, insert, update, delete on public.bank_accounts to authenticated;
grant select, insert, update, delete on public.bank_transactions to authenticated;

notify pgrst, 'reload schema';
