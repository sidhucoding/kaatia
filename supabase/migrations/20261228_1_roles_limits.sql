-- KaaTia operations, part 1: the admin role and rate limits. LIVE since December 28, 2026.
-- Everything lives in the "private" schema, which the public API can't reach. The site only gets the functions granted at the end.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create extension if not exists pgmq;
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 1. Roles. Only rows written here, by hand, make an admin. No API can add one.
create table if not exists private.roles (user_id uuid primary key references public.profiles (id) on delete cascade, role text not null check (role in ('admin')), granted timestamptz not null default now());
create table if not exists private.audit (id bigint generated always as identity primary key, user_id uuid, what text not null, target text, detail jsonb, at timestamptz not null default now());
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.roles r where r.user_id = (select auth.uid()) and r.role = 'admin')
$$;
create or replace function private.must_admin() returns void language plpgsql stable security definer set search_path = '' as $$
begin if not public.is_admin() then raise sqlstate '42501' using message = 'Only the site’s admin can do that.'; end if; end $$;

-- 2. Rate limits: fixed windows, counted per person or per network address (kept only as a scrambled value, for a day at most).
create table if not exists private.hits (key text not null, slot timestamptz not null, n int not null default 1, primary key (key, slot));
create or replace function private.allow(k text, most int, secs int) returns boolean language plpgsql security definer set search_path = '' as $$
declare c int; begin
  insert into private.hits as h (key, slot) values (k, to_timestamp(floor(extract(epoch from now()) / secs) * secs)) on conflict (key, slot) do update set n = h.n + 1 returning h.n into c;
  return c <= most;
end $$;
create or replace function private.slow() returns trigger language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); begin
  if u is not null and not private.allow(tg_table_name || ':' || u, tg_argv[0]::int, 3600) then raise exception 'That’s a lot at once. Try again in a little while.'; end if;
  return new;
end $$;
do $$ declare r record; begin
  for r in select * from (values ('reviews', 200), ('shelf', 6000), ('lists', 120), ('list_items', 1500), ('loadouts', 320), ('champions', 420), ('reports', 30), ('feedback', 30), ('feedback_votes', 300), ('hours', 2500), ('tags', 60)) as v (t, n) loop
    execute format('drop trigger if exists slow on public.%I', r.t);
    execute format('create trigger slow before insert on public.%I for each row execute function private.slow(%s)', r.t, r.n);
  end loop;
end $$;
drop trigger if exists slow on public.profiles;
create trigger slow before update on public.profiles for each row execute function private.slow(40);
-- Runs before every request to the data API. Requests that change something are counted per network address.
create or replace function public.gate() returns void language plpgsql security definer set search_path = '' as $$
declare h json; ip text; begin
  if coalesce(current_setting('request.method', true), 'GET') in ('GET', 'HEAD', 'OPTIONS') or current_setting('transaction_read_only') = 'on' or coalesce(current_setting('role', true), '') = 'service_role' then return; end if;
  h := nullif(current_setting('request.headers', true), '')::json;
  ip := coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1)); if ip is null then return; end if;
  if not private.allow('ip:' || md5(ip || 'kaatia'), 240, 60) then
    raise sqlstate 'PGRST' using message = '{"code":"429","message":"Too many requests. Wait a minute, then try again."}', detail = '{"status":429,"headers":{"Retry-After":"60"}}';
  end if;
end $$;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.is_admin(), public.gate() from public, anon, authenticated;
grant execute on function public.gate() to anon, authenticated, service_role;
grant execute on function public.is_admin() to authenticated;
