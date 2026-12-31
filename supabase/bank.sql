-- Bank accounts and spending for Satellite.
-- Run this in the Supabase SQL editor after Economics tables exist.
-- Until then the app keeps linked banks and transactions in the browser.
-- Link stores institution tokens in plaid_items. Older stripe_* columns keep Plaid IDs.

alter table if exists public.bank_profile add column if not exists plaid_items jsonb not null default '[]'::jsonb;

create table if not exists public.bank_profile (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  source text check (source is null or source in ('plaid', 'stripe', 'demo')),
  stripe_customer_id text,
  plaid_items jsonb not null default '[]'::jsonb,
  last_synced_at timestamptz,
  updated_at timestamptz not null default now()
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

create unique index if not exists bank_accounts_user_stripe_idx
  on public.bank_accounts (user_id, stripe_account_id)
  where stripe_account_id is not null;
create index if not exists bank_accounts_user_idx on public.bank_accounts (user_id);
create unique index if not exists bank_transactions_user_stripe_idx
  on public.bank_transactions (user_id, stripe_transaction_id)
  where stripe_transaction_id is not null;
create index if not exists bank_transactions_user_day_idx
  on public.bank_transactions (user_id, transacted_on desc);

alter table public.bank_profile enable row level security;
alter table public.bank_accounts enable row level security;
alter table public.bank_transactions enable row level security;

drop policy if exists bank_profile_own on public.bank_profile;
create policy bank_profile_own on public.bank_profile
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
grant select, insert, update, delete on public.bank_accounts to authenticated;
grant select, insert, update, delete on public.bank_transactions to authenticated;
