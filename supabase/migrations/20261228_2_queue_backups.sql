-- KaaTia operations, part 2: job queue, circuit breakers, traces, speed, backups, admin page. LIVE since December 28, 2026, approved by the owner.
-- Needs part 1, and the "worker" function.
-- 3. The job queue (pgmq). Heavy work is put here, and the "worker" function does it in the background.
do $$ begin if not exists (select 1 from pgmq.list_queues() where queue_name = 'jobs') then perform pgmq.create('jobs'); end if; end $$;
do $$ begin if not exists (select 1 from vault.secrets where name = 'worker_token') then perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'worker_token', 'Lets the scheduler call the worker function'); end if; end $$;
create or replace function public.worker_ok(token text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets s where s.name = 'worker_token' and extensions.digest(s.decrypted_secret, 'sha256') = extensions.digest(coalesce(token, ''), 'sha256'))
$$;
create or replace function private.kick() returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from pgmq.q_jobs where vt <= clock_timestamp()) then
    perform net.http_post(url := 'https://nuusqaloznxjunlszhzm.supabase.co/functions/v1/worker', body := '{}'::jsonb, timeout_milliseconds := 5000,
      headers := jsonb_build_object('content-type', 'application/json', 'x-worker-token', (select decrypted_secret from vault.decrypted_secrets where name = 'worker_token')));
  end if;
end $$;
-- once: the same job is not queued again while it is still waiting
create or replace function public.job_add(job jsonb) returns bigint language plpgsql security definer set search_path = '' as $$
declare id bigint; begin
  select msg_id into id from pgmq.q_jobs where message - 'trace' = job - 'trace' limit 1;
  if id is null then select pgmq.send('jobs', job) into id; end if;
  perform private.kick(); return id;
end $$;
create or replace function public.job_take(most int, secs int) returns table (id bigint, tries int, job jsonb) language sql security definer set search_path = '' as $$
  select msg_id, read_ct, message from pgmq.read('jobs', secs, most)
$$;
-- done, or given up after five tries (then it is kept in the archive to look at)
create table if not exists private.failed (id bigint primary key, job jsonb, why text, at timestamptz not null default now());
create or replace function public.job_end(job_id bigint, why text default null) returns void language plpgsql security definer set search_path = '' as $$
begin
  if why is not null then insert into private.failed select msg_id, message, left(why, 500) from pgmq.q_jobs where msg_id = job_id on conflict do nothing; perform pgmq.archive('jobs', job_id);
  else perform pgmq.delete('jobs', job_id); end if;
end $$;

-- 4. Circuit breakers for the outside services. Five failures in a row and we stop asking for a minute; then one try decides.
create table if not exists private.breakers (name text primary key, fails int not null default 0, open_until timestamptz, changed timestamptz not null default now());
create or replace function public.breaker_ok(service text) returns boolean language plpgsql security definer set search_path = '' as $$
declare b private.breakers; begin
  select * into b from private.breakers where name = service for update;
  if b.open_until is null then return true; end if;
  if b.open_until > now() then return false; end if;
  update private.breakers set open_until = now() + interval '20 seconds' where name = service; return true; -- this one is the test
end $$;
create or replace function public.breaker_note(service text, good boolean) returns void language sql security definer set search_path = '' as $$
  insert into private.breakers as b (name, fails) values (service, case when good then 0 else 1 end)
  on conflict (name) do update set fails = case when good then 0 else b.fails + 1 end, open_until = case when good then null when b.fails + 1 >= 5 then now() + interval '60 seconds' else b.open_until end, changed = now()
$$;

-- 5. Idempotency: the answer to a request is kept for a day under the key the site sent, and the same key gets the same answer.
create table if not exists private.answers (user_id uuid not null, key uuid not null, status int, body jsonb, at timestamptz not null default now(), primary key (user_id, key));
create or replace function public.answer_start(who uuid, idem uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a private.answers; begin
  insert into private.answers (user_id, key) values (who, idem) on conflict do nothing; if found then return null; end if;
  select * into a from private.answers where user_id = who and key = idem;
  if a.status is null and a.at < now() - interval '2 minutes' then update private.answers set at = now() where user_id = who and key = idem; return null; end if;
  return jsonb_build_object('status', coalesce(a.status, 409), 'body', coalesce(a.body, '{"error":"That’s still being done. Give it a moment."}'::jsonb));
end $$;
create or replace function public.answer_end(who uuid, idem uuid, code int, answer jsonb) returns void language sql security definer set search_path = '' as $$
  update private.answers set status = code, body = answer where user_id = who and key = idem and code < 500;
  delete from private.answers where user_id = who and key = idem and code >= 500
$$;

-- 6. Traces (OpenTelemetry spans) from the server functions, and how long the site's own requests take.
create table if not exists private.spans (trace text not null, span text primary key, parent text, name text not null, service text not null, started timestamptz not null, ms real not null, ok boolean not null, attrs jsonb not null default '{}');
create index if not exists spans_started on private.spans (started desc);
create or replace function public.spans_add(list jsonb) returns void language sql security definer set search_path = '' as $$
  insert into private.spans select x.* from jsonb_populate_recordset(null::private.spans, list) x on conflict do nothing
$$;
create table if not exists private.timings (name text not null, ms int not null, ok boolean not null, at timestamptz not null default now());
create index if not exists timings_at on private.timings (at desc);
create or replace function public.timings_add(list jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(list) <> 'array' or jsonb_array_length(list) > 60 then return; end if;
  insert into private.timings (name, ms, ok) select left(x ->> 0, 60), least(greatest((x ->> 1)::numeric, 0), 60000)::int, (x ->> 2) = '1' from jsonb_array_elements(list) x where jsonb_typeof(x) = 'array' and (x ->> 0) ~ '^[a-z]+ [a-z0-9_/-]{1,50}$' and (x ->> 1) ~ '^\d{1,6}(\.\d+)?$';
end $$;
create table if not exists private.backups (name text primary key, bytes int not null, rows int not null, at timestamptz not null default now());
create table if not exists private.alerts (id bigint generated always as identity primary key, what text not null, detail text, at timestamptz not null default now());
create or replace function private.speed(since interval) returns table (name text, calls bigint, p50 int, p95 int, failed bigint) language sql stable security definer set search_path = '' as $$
  select n, count(*), percentile_cont(.5) within group (order by m)::int, percentile_cont(.95) within group (order by m)::int, count(*) filter (where not good) from (
    select t.name n, t.ms::float m, t.ok good from private.timings t where t.at > now() - since union all select 'function ' || s.name, s.ms, s.ok from private.spans s where s.parent is null and s.started > now() - since) q group by n
$$;
create or replace function private.watch() returns void language sql security definer set search_path = '' as $$
  insert into private.alerts (what, detail) select 'Slow: ' || s.name, 'p95 ' || s.p95 || ' ms over ' || s.calls || ' requests in the last hour' from private.speed('1 hour') s where s.calls >= 20 and s.p95 > 1500 and s.name not like 'function worker%';
  insert into private.alerts (what, detail) select 'Jobs are piling up', count(*) || ' waiting for more than 30 minutes' from pgmq.q_jobs where enqueued_at < now() - interval '30 minutes' having count(*) > 0;
  insert into private.alerts (what, detail) select 'No fresh backup', 'The last good one is from ' || coalesce(max(at)::text, 'never') from private.backups having coalesce(max(at), '-infinity') < now() - interval '36 hours'
$$;

-- 7. Backups: what people made, once a night, into a private file store. Emails and passwords are not in it.
insert into storage.buckets (id, name, public, file_size_limit) values ('backups', 'backups', false, 52428800) on conflict (id) do update set public = false;
create or replace function public.backup_read() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare t text; o jsonb := '{}'; x jsonb; begin
  foreach t in array array['profiles', 'reviews', 'shelf', 'lists', 'list_items', 'loadouts', 'champions', 'feedback', 'feedback_votes', 'reports', 'hours', 'tags', 'steam', 'links'] loop
    execute format('select coalesce(jsonb_agg(to_jsonb(r)), ''[]''::jsonb) from public.%I r', t) into x; o := o || jsonb_build_object(t, x);
  end loop;
  return o || jsonb_build_object('roles', (select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb) from private.roles r), 'made', now());
end $$;
create or replace function public.backup_note(file text, size int, count int) returns void language sql security definer set search_path = '' as $$
  insert into private.backups (name, bytes, rows) values (file, size, count) on conflict (name) do update set bytes = excluded.bytes, rows = excluded.rows, at = now()
$$;

-- 8. The nightly round, and cleaning up.
create or replace function private.nightly() returns void language plpgsql security definer set search_path = '' as $$
declare r record; begin
  perform public.job_add(jsonb_build_object('do', 'backup', 'day', current_date));
  for r in select s.user_id from public.steam s join auth.users u on u.id = s.user_id where s.synced < now() - interval '20 hours' and u.last_sign_in_at > now() - interval '45 days' order by s.synced limit 400 loop perform public.job_add(jsonb_build_object('do', 'steam', 'user', r.user_id)); end loop;
  for r in select l.user_id, l.platform from public.links l join auth.users u on u.id = l.user_id where l.synced < now() - interval '20 hours' and u.last_sign_in_at > now() - interval '45 days' order by l.synced limit 100 loop perform public.job_add(jsonb_build_object('do', 'link', 'user', r.user_id, 'platform', r.platform)); end loop;
  delete from private.hits where slot < now() - interval '1 day'; delete from private.answers where at < now() - interval '1 day'; delete from private.spans where started < now() - interval '14 days';
  delete from private.timings where at < now() - interval '14 days'; delete from private.alerts where at < now() - interval '60 days'; delete from private.failed where at < now() - interval '60 days'; update private.audit set detail = null where detail is not null and at < now() - interval '90 days';
  delete from public.asks where at < now() - interval '1 day'; delete from cron.job_run_details where end_time < now() - interval '7 days';
end $$;
select cron.schedule('kaatia-worker', '* * * * *', 'select private.kick()');
select cron.schedule('kaatia-nightly', '20 7 * * *', 'select private.nightly()');
select cron.schedule('kaatia-watch', '5 * * * *', 'select private.watch()');

-- 9. What the admin page may ask. Each one checks the role itself.
alter table public.reports add column if not exists done timestamptz;
alter table public.reports add column if not exists decision text;
create or replace function public.admin_overview() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform private.must_admin(); return jsonb_build_object(
  'people', (select count(*) from public.profiles), 'reviews', (select count(*) from public.reviews), 'lists', (select count(*) from public.lists), 'loadouts', (select count(*) from public.loadouts), 'reports', (select count(*) from public.reports where done is null),
  'speed', (select coalesce(jsonb_agg(to_jsonb(s) order by s.p95 desc), '[]'::jsonb) from private.speed('24 hours') s), 'waiting', (select count(*) from pgmq.q_jobs), 'failed', (select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb) from (select * from private.failed order by at desc limit 10) f),
  'backups', (select coalesce(jsonb_agg(to_jsonb(b)), '[]'::jsonb) from (select * from private.backups order by at desc limit 14) b), 'breakers', (select coalesce(jsonb_agg(jsonb_build_object('name', b.name, 'open', coalesce(b.open_until > now(), false), 'fails', b.fails)), '[]'::jsonb) from private.breakers b),
  'alerts', (select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb) from (select * from private.alerts order by at desc limit 20) a), 'traces', (select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (select trace, name, service, started, ms, ok from private.spans where parent is null order by started desc limit 20) t),
  'audit', (select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb) from (select what, target, at from private.audit order by at desc limit 20) a)); end $$;
create or replace function public.admin_reports() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform private.must_admin(); return (select coalesce(jsonb_agg(to_jsonb(q) order by q.created desc), '[]'::jsonb) from (
  select r.id, r.kind, r.reason, r.created, p.username as sender, coalesce(a.username, '') as author, case r.kind when 'review' then v.name || ': ' || v.body when 'list' then l.title || ' ' || coalesce(l.note, '') when 'loadout' then o.title || ' ' || coalesce(o.note, '') when 'feedback' then f.title || ': ' || coalesce(f.body, '') when 'profile' then t.username || case when t.avatar <> '' then ' (has a picture)' else '' end end as said, case when r.kind = 'profile' then t.avatar else '' end as avatar
  from public.reports r left join public.profiles p on p.id = r.user_id left join public.reviews v on r.kind = 'review' and v.id = r.target left join public.lists l on r.kind = 'list' and l.id = r.target left join public.loadouts o on r.kind = 'loadout' and o.id = r.target left join public.feedback f on r.kind = 'feedback' and f.id = r.target left join public.profiles t on r.kind = 'profile' and t.id = r.target
  left join public.profiles a on a.id = coalesce(v.user_id, l.user_id, o.user_id, f.user_id, t.id) where r.done is null limit 200) q); end $$;
create or replace function public.admin_decide(report bigint, remove boolean) returns void language plpgsql security definer set search_path = '' as $$
declare r public.reports; old jsonb; begin
  perform private.must_admin(); select * into r from public.reports where id = report; if r.id is null then raise exception 'That report is gone.'; end if;
  if remove then
    if r.kind = 'review' then delete from public.reviews x where x.id = r.target returning to_jsonb(x) into old; elsif r.kind = 'list' then delete from public.lists x where x.id = r.target returning to_jsonb(x) into old; elsif r.kind = 'loadout' then delete from public.loadouts x where x.id = r.target returning to_jsonb(x) into old; elsif r.kind = 'feedback' then delete from public.feedback x where x.id = r.target returning to_jsonb(x) into old;
    elsif r.kind = 'profile' then select jsonb_build_object('avatar', avatar) into old from public.profiles where id = r.target; update public.profiles set avatar = '' where id = r.target; end if;
  end if;
  update public.reports set done = now(), decision = case when remove then 'removed' else 'kept' end where kind = r.kind and target = r.target and done is null;
  insert into private.audit (user_id, what, target, detail) values (auth.uid(), case when remove then 'removed ' else 'kept ' end || r.kind, r.target::text, old);
end $$;
create or replace function public.admin_status(post uuid, new_status text) returns void language plpgsql security definer set search_path = '' as $$
begin perform private.must_admin(); update public.feedback set status = new_status where id = post; insert into private.audit (user_id, what, target) values (auth.uid(), 'feedback is ' || new_status, post::text); end $$;

-- 10. Who may call what. New functions are open to everyone until this runs, so it closes them all first.
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.worker_ok(text), public.job_add(jsonb), public.job_take(int, int), public.job_end(bigint, text), public.breaker_ok(text), public.breaker_note(text, boolean), public.answer_start(uuid, uuid), public.answer_end(uuid, uuid, int, jsonb), public.spans_add(jsonb), public.timings_add(jsonb), public.backup_read(), public.backup_note(text, int, int), public.admin_overview(), public.admin_reports(), public.admin_decide(bigint, boolean), public.admin_status(uuid, text) from public, anon, authenticated;
grant execute on function public.timings_add(jsonb) to anon, authenticated;
grant execute on function public.admin_overview(), public.admin_reports(), public.admin_decide(bigint, boolean), public.admin_status(uuid, text) to authenticated;
grant execute on function public.worker_ok(text), public.job_add(jsonb), public.job_take(int, int), public.job_end(bigint, text), public.breaker_ok(text), public.breaker_note(text, boolean), public.answer_start(uuid, uuid), public.answer_end(uuid, uuid, int, jsonb), public.spans_add(jsonb), public.backup_read(), public.backup_note(text, int, int) to service_role;
revoke all on function public.delete_me() from public, anon, authenticated; -- the old way, without typing the name. The new one stays
grant insert (id) on public.feedback to authenticated; -- so the same post sent twice is saved once
alter role authenticator set pgrst.db_pre_request = 'public.gate'; notify pgrst, 'reload config'; -- switches on the limit per network address
