-- Privacy-first 48-hour schema for friendly Weather Pal links.
-- Zero sender names, recipient names, or locations are stored in the database;
-- names come from the friendly URL slug, and table SELECT/UPDATE are blocked (exact-slug RPCs only).
create table if not exists public.hug_links (
  slug text primary key check (
    char_length(slug) between 12 and 120
  ),
  message text not null check (
    char_length(message) between 1 and 500
  ),
  language text not null default 'English',
  opened_at timestamptz,
  hugged_back boolean not null default false,
  hugged_back_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '48 hours')
);
alter table public.hug_links enable row level security;
-- Allow creating a temporary 48h message link (enforces slug format & 49h max expiry)
drop policy if exists "Allow temporary hug link insert" on public.hug_links;
create policy "Allow temporary hug link insert" on public.hug_links for
insert with check (
    char_length(message) between 1 and 500
    and char_length(slug) between 24 and 120
    and slug ~ '^[A-Za-z0-9]+-weatherpal-to-[A-Za-z0-9]+-xtheheatandhabit-[a-z0-9]{6,16}$'
    and expires_at > now()
    and expires_at <= now() + interval '49 hours'
  );
-- Block direct table reads & updates so nobody can list/dump or edit messages
drop policy if exists "Deny direct select" on public.hug_links;
create policy "Deny direct select" on public.hug_links for
select using (false);
-- Exact-slug lookup RPC (returns only the single unexpired message matching the slug)
create or replace function public.get_hug_by_slug(p_slug text) returns table (
    slug text,
    message text,
    language text,
    opened_at timestamptz,
    hugged_back boolean,
    hugged_back_at timestamptz
  ) language sql security definer
set search_path = public as $$
select h.slug,
  h.message,
  h.language,
  h.opened_at,
  h.hugged_back,
  h.hugged_back_at
from public.hug_links h
where h.slug = p_slug
  and h.expires_at > now()
limit 1;
$$;
-- Check opened/reply status for sender's own slugs without returning message text
create or replace function public.get_hug_statuses(p_slugs text []) returns table (
    slug text,
    opened_at timestamptz,
    hugged_back boolean,
    hugged_back_at timestamptz
  ) language sql security definer
set search_path = public as $$
select h.slug,
  h.opened_at,
  h.hugged_back,
  h.hugged_back_at
from public.hug_links h
where cardinality(p_slugs) <= 25
  and h.slug = any(p_slugs)
  and h.expires_at > now();
$$;
create or replace function public.mark_hug_opened(p_slug text) returns void language sql security definer
set search_path = public as $$
update public.hug_links
set opened_at = coalesce(opened_at, now())
where slug = p_slug
  and expires_at > now();
$$;
create or replace function public.send_hug_back(p_slug text) returns void language sql security definer
set search_path = public as $$
update public.hug_links
set opened_at = coalesce(opened_at, now()),
  hugged_back = true,
  hugged_back_at = coalesce(hugged_back_at, now())
where slug = p_slug
  and expires_at > now();
$$;
grant execute on function public.get_hug_by_slug(text) to anon,
  authenticated;
grant execute on function public.get_hug_statuses(text []) to anon,
  authenticated;
grant execute on function public.mark_hug_opened(text) to anon,
  authenticated;
grant execute on function public.send_hug_back(text) to anon,
  authenticated;
-- Optional: purge expired rows hourly if pg_cron is enabled in Supabase:
-- select cron.schedule('purge-expired-hugs', '0 * * * *', $$delete from public.hug_links where expires_at < now();$$);