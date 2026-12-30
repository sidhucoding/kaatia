-- The roles people pick in the Discord server by pressing an emoji. Only the server functions can read or change this.
create table if not exists private.discord_picks (pick text not null check (length(pick) <= 60), member text not null check (member ~ '^\d{5,25}$'), at timestamptz not null default now(), primary key (pick, member));
alter table private.discord_picks enable row level security;
create or replace function public.discord_have() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(pick, members), '{}'::jsonb) from (select pick, jsonb_agg(member) as members from private.discord_picks group by pick) p $$;
create or replace function public.discord_note(what text, who text, have boolean) returns void language plpgsql security definer set search_path = '' as $$
begin if have then insert into private.discord_picks (pick, member) values (what, who) on conflict do nothing; else delete from private.discord_picks where pick = what and member = who; end if; end $$;
-- Once a minute the function wakes up and follows the emojis for most of that minute. It uses the same secret token as the worker.
create or replace function private.kick_discord() returns void language sql security definer set search_path = '' as $$
  select net.http_post(url := 'https://nuusqaloznxjunlszhzm.supabase.co/functions/v1/discord', body := '{}'::jsonb, timeout_milliseconds := 5000,
    headers := jsonb_build_object('content-type', 'application/json', 'x-worker-token', (select decrypted_secret from vault.decrypted_secrets where name = 'worker_token'))) $$;
revoke all on private.discord_picks from public, anon, authenticated;
revoke all on function public.discord_have(), public.discord_note(text, text, boolean), private.kick_discord() from public, anon, authenticated;
grant execute on function public.discord_have(), public.discord_note(text, text, boolean) to service_role;
select cron.schedule('kaatia-discord', '* * * * *', 'select private.kick_discord()');
