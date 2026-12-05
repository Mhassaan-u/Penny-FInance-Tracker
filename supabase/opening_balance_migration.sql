-- PENNY: add an opening balance and its effective date to existing accounts.
-- Run this once in Supabase SQL Editor after the original schema has been applied.

alter table public.user_preferences
  add column if not exists opening_balance numeric(14,2) not null default 0,
  add column if not exists opening_balance_date date not null default current_date;

-- Existing authenticated users can continue updating only their own preference row
-- through the existing user_preferences RLS policies.
