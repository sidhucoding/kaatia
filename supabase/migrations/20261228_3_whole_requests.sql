-- LIVE since December 28, 2026. A request can arrive with a trace that somebody else started, so "whole request" goes by its name, not by having no parent.
-- spans_add(), private.speed() and admin_overview() were replaced to use this column instead of "parent is null".
alter table private.spans add column if not exists whole boolean generated always as (name in ('POST ' || service, 'GET ' || service)) stored;
create or replace function public.spans_add(list jsonb) returns void language sql security definer set search_path = '' as $$
  insert into private.spans (trace, span, parent, name, service, started, ms, ok, attrs) select x.trace, x.span, x.parent, x.name, x.service, x.started, x.ms, x.ok, coalesce(x.attrs, '{}'::jsonb) from jsonb_to_recordset(list) as x (trace text, span text, parent text, name text, service text, started timestamptz, ms real, ok boolean, attrs jsonb) on conflict do nothing
$$;
create or replace function private.speed(since interval) returns table (name text, calls bigint, p50 int, p95 int, failed bigint) language sql stable security definer set search_path = '' as $$
  select n, count(*), percentile_cont(.5) within group (order by m)::int, percentile_cont(.95) within group (order by m)::int, count(*) filter (where not good) from (
    select t.name n, t.ms::float m, t.ok good from private.timings t where t.at > now() - since union all select 'function ' || s.service, s.ms, s.ok from private.spans s where s.whole and s.started > now() - since) q group by n
$$;
create or replace function public.admin_overview() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform private.must_admin(); return jsonb_build_object(
  'people', (select count(*) from public.profiles), 'reviews', (select count(*) from public.reviews), 'lists', (select count(*) from public.lists), 'loadouts', (select count(*) from public.loadouts), 'reports', (select count(*) from public.reports where done is null),
  'speed', (select coalesce(jsonb_agg(to_jsonb(s) order by s.p95 desc), '[]'::jsonb) from private.speed('24 hours') s), 'waiting', (select count(*) from pgmq.q_jobs), 'failed', (select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb) from (select * from private.failed order by at desc limit 10) f),
  'backups', (select coalesce(jsonb_agg(to_jsonb(b)), '[]'::jsonb) from (select * from private.backups order by at desc limit 14) b), 'breakers', (select coalesce(jsonb_agg(jsonb_build_object('name', b.name, 'open', coalesce(b.open_until > now(), false), 'fails', b.fails)), '[]'::jsonb) from private.breakers b),
  'alerts', (select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb) from (select * from private.alerts order by at desc limit 20) a), 'traces', (select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (select trace, service, started, ms, ok from private.spans where whole order by started desc limit 20) t),
  'audit', (select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb) from (select what, target, at from private.audit order by at desc limit 20) a)); end $$;
