-- Apply after supabase/schema.sql and after adding both secrets to Supabase Vault.
-- This file installs extensions, applies the Lead Discovery schema, and schedules
-- the recurring check. It is safe to run again.

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create extension if not exists supabase_vault with schema vault;

create table if not exists public.lead_discovery_settings (
  id smallint primary key default 1 check (id = 1),
  enabled boolean not null default false,
  ai_settings jsonb not null default '{}'::jsonb,
  search_location text not null default 'Philippines',
  search_industry text not null default 'Automatic (AI chooses)',
  time_zone text not null default 'Asia/Manila',
  daily_limit smallint not null default 5 check (daily_limit between 1 and 5),
  updated_at timestamptz not null default now()
);

alter table public.lead_discovery_settings
  alter column search_industry set default 'Automatic (AI chooses)';

alter table public.lead_discovery_settings enable row level security;
drop policy if exists "lead_discovery_settings_authenticated"
  on public.lead_discovery_settings;
create policy "lead_discovery_settings_authenticated"
  on public.lead_discovery_settings for all to authenticated
  using (true) with check (true);
grant select, insert, update on public.lead_discovery_settings to authenticated;

create unique index if not exists drafts_lead_discovery_email_unique
  on public.drafts (lower(email))
  where context like 'Lead Discovery:%';

create table if not exists public.lead_discovery_runs (
  id uuid primary key default gen_random_uuid(),
  run_date date not null,
  run_slot text not null,
  status text not null default 'processing'
    check (status in ('processing', 'succeeded', 'failed')),
  reserved_count smallint not null default 0,
  created_count smallint not null default 0,
  error_message text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

alter table public.lead_discovery_runs
  drop constraint if exists lead_discovery_runs_run_date_run_slot_key;
create unique index if not exists lead_discovery_runs_processing_slot_unique
  on public.lead_discovery_runs (run_date, run_slot)
  where status = 'processing';

create table if not exists public.lead_discovery_daily_usage (
  run_date date primary key,
  reserved_count smallint not null default 0
    check (reserved_count between 0 and 5)
);

alter table public.lead_discovery_runs enable row level security;
alter table public.lead_discovery_daily_usage enable row level security;
grant select, insert, update on public.lead_discovery_runs to service_role;
grant select, insert, update on public.lead_discovery_daily_usage to service_role;

create or replace function public.claim_lead_discovery_run(
  p_run_date date,
  p_run_slot text,
  p_daily_limit integer,
  p_slots_remaining integer
)
returns table (run_id uuid, batch_size integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reserved integer;
  v_remaining integer;
  v_batch_size integer;
  v_run_id uuid;
  v_existing_run public.lead_discovery_runs%rowtype;
  v_recovered_stale boolean := false;
begin
  insert into public.lead_discovery_daily_usage (run_date)
  values (p_run_date)
  on conflict (run_date) do nothing;

  select reserved_count
  into v_reserved
  from public.lead_discovery_daily_usage
  where run_date = p_run_date
  for update;

  select *
  into v_existing_run
  from public.lead_discovery_runs
  where run_date = p_run_date
    and run_slot = p_run_slot
    and status = 'processing'
  for update;

  if found then
    if v_existing_run.started_at > now() - interval '10 minutes' then
      return query select null::uuid, 0;
      return;
    end if;

    update public.lead_discovery_daily_usage
    set reserved_count = greatest(0, reserved_count - v_existing_run.reserved_count)
    where run_date = p_run_date;

    v_reserved := greatest(0, v_reserved - v_existing_run.reserved_count);

    update public.lead_discovery_runs
    set status = 'failed',
        error_message = 'Processing run expired; its daily reservation was released.',
        finished_at = now()
    where id = v_existing_run.id;

    v_recovered_stale := true;
  end if;

  if not v_recovered_stale and exists (
    select 1
    from public.lead_discovery_runs
    where run_date = p_run_date and run_slot = p_run_slot
  ) then
    return query select null::uuid, 0;
    return;
  end if;

  v_remaining := greatest(0, least(5, p_daily_limit) - v_reserved);
  if v_remaining = 0 then
    return query select null::uuid, 0;
    return;
  end if;

  v_batch_size := least(
    v_remaining,
    greatest(1, ceil(v_remaining::numeric / greatest(p_slots_remaining, 1))::integer)
  );

  insert into public.lead_discovery_runs (
    run_date, run_slot, status, reserved_count
  )
  values (p_run_date, p_run_slot, 'processing', v_batch_size)
  returning id into v_run_id;

  update public.lead_discovery_daily_usage
  set reserved_count = reserved_count + v_batch_size
  where run_date = p_run_date;

  return query select v_run_id, v_batch_size;
end;
$$;

create or replace function public.finish_lead_discovery_run(
  p_run_id uuid,
  p_status text,
  p_created_count integer,
  p_error_message text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_run public.lead_discovery_runs%rowtype;
  v_created integer;
begin
  if p_status not in ('succeeded', 'failed') then
    raise exception 'Invalid lead discovery run status';
  end if;

  select *
  into v_run
  from public.lead_discovery_runs
  where id = p_run_id
  for update;

  if not found then
    raise exception 'Lead discovery run is not processing';
  end if;
  if v_run.status <> 'processing' then
    return;
  end if;

  v_created := greatest(0, least(v_run.reserved_count, p_created_count));

  update public.lead_discovery_daily_usage
  set reserved_count = greatest(
    0,
    reserved_count - v_run.reserved_count + v_created
  )
  where run_date = v_run.run_date;

  update public.lead_discovery_runs
  set status = p_status,
      created_count = v_created,
      error_message = left(p_error_message, 500),
      finished_at = now()
  where id = p_run_id;
end;
$$;

revoke all on function public.claim_lead_discovery_run(date, text, integer, integer)
  from public, anon, authenticated;
revoke all on function public.finish_lead_discovery_run(uuid, text, integer, text)
  from public, anon, authenticated;
grant execute on function public.claim_lead_discovery_run(date, text, integer, integer)
  to service_role;
grant execute on function public.finish_lead_discovery_run(uuid, text, integer, text)
  to service_role;

do $$
declare
  v_existing_job_id bigint;
begin
  if not exists (
    select 1
    from vault.decrypted_secrets
    where name = 'aimail_app_url'
      and decrypted_secret like 'https://%'
      and right(decrypted_secret, 1) <> '/'
  ) then
    raise exception 'Add aimail_app_url to Supabase Vault as an HTTPS URL without a trailing slash before running this file';
  end if;

  if not exists (
    select 1
    from vault.decrypted_secrets
    where name = 'aimail_cron_secret'
      and length(btrim(decrypted_secret)) >= 32
      and decrypted_secret <> 'PASTE_YOUR_CRON_SECRET'
  ) then
    raise exception 'Add the same long CRON_SECRET used by Vercel to Supabase Vault as aimail_cron_secret before running this file';
  end if;

  for v_existing_job_id in
    select jobid
    from cron.job
    where jobname = 'aimail-lead-discovery'
  loop
    perform cron.unschedule(v_existing_job_id);
  end loop;

  perform cron.schedule(
    'aimail-lead-discovery',
    '* * * * *',
    $job$
      select net.http_post(
        url := (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'aimail_app_url'
        ) || '/api/cron/lead-discovery',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || (
            select decrypted_secret
            from vault.decrypted_secrets
            where name = 'aimail_cron_secret'
          )
        ),
        body := '{}'::jsonb
      )
    where exists (
      select 1
      from public.lead_discovery_settings
      where id = 1 and enabled
    );
    $job$
  );
end;
$$;

select jobid, jobname, schedule, active
from cron.job
where jobname = 'aimail-lead-discovery';
