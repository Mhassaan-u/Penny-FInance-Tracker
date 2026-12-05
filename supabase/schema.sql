-- PENNY personal finance database
-- Run this entire script in Supabase > SQL Editor.
-- Row Level Security ensures each signed-in user can access only their own records.

create extension if not exists pgcrypto;

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  amount numeric(14,2) not null check (amount > 0),
  kind text not null check (kind in ('income','expense')),
  category text not null,
  payment_method text not null default 'Cash',
  transaction_date date not null default current_date,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists transactions_user_date_idx
  on public.transactions(user_id, transaction_date desc);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  monthly_budget numeric(14,2) not null default 30000,
  weekly_budget numeric(14,2) not null default 7500,
  savings_goal_name text not null default 'Emergency savings',
  savings_goal_target numeric(14,2) not null default 10000,
  savings_goal_saved numeric(14,2) not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.transactions enable row level security;
alter table public.user_preferences enable row level security;

drop policy if exists "Users can read own transactions" on public.transactions;
create policy "Users can read own transactions" on public.transactions
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can insert own transactions" on public.transactions;
create policy "Users can insert own transactions" on public.transactions
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users can update own transactions" on public.transactions;
create policy "Users can update own transactions" on public.transactions
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can delete own transactions" on public.transactions;
create policy "Users can delete own transactions" on public.transactions
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can read own preferences" on public.user_preferences;
create policy "Users can read own preferences" on public.user_preferences
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can insert own preferences" on public.user_preferences;
create policy "Users can insert own preferences" on public.user_preferences
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users can update own preferences" on public.user_preferences;
create policy "Users can update own preferences" on public.user_preferences
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Optional: create default preferences for each new account.
create or replace function public.create_penny_preferences()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.user_preferences(user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_penny on auth.users;
create trigger on_auth_user_created_penny
  after insert on auth.users
  for each row execute procedure public.create_penny_preferences();

-- Backfill preferences for accounts that already exist.
insert into public.user_preferences(user_id)
select id from auth.users
on conflict (user_id) do nothing;
