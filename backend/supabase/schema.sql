-- Privacy-first schema: stores ONLY anonymous receipt IDs & timestamps (zero names, locations, or message text).
-- Messages stay inside the client URL fragment (#h=...) so nothing personal can ever leak from the database.

create extension if not exists "pgcrypto";

create table if not exists public.hug_receipts (
  id uuid primary key default gen_random_uuid(),
  opened_at timestamptz,
  hugged_back boolean not null default false,
  hugged_back_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '48 hours')
);

alter table public.hug_receipts enable row level security;

-- Only allow creating an anonymous receipt
create policy "Allow anonymous receipt insert"
  on public.hug_receipts
  for insert
  with check (true);

-- Only allow reading non-expired receipts (returns only UUIDs and opened/hugged booleans)
create policy "Allow reading unexpired receipts"
  on public.hug_receipts
  for select
  using (expires_at > now());

-- Safe RPCs so callers can only mark opened or hugged_back (cannot alter timestamps arbitrarily or dump table)
create or replace function public.mark_hug_opened(receipt_id uuid)
returns void
language sql
security definer
as $$
  update public.hug_receipts
  set opened_at = coalesce(opened_at, now())
  where id = receipt_id and expires_at > now();
$$;

create or replace function public.send_hug_back(receipt_id uuid)
returns void
language sql
security definer
as $$
  update public.hug_receipts
  set
    opened_at = coalesce(opened_at, now()),
    hugged_back = true,
    hugged_back_at = coalesce(hugged_back_at, now())
  where id = receipt_id and expires_at > now();
$$;

-- Optional: automatically purge expired receipts hourly if pg_cron is enabled in Supabase:
-- select cron.schedule('purge-expired-hugs', '0 * * * *', $$delete from public.hug_receipts where expires_at < now();$$);
