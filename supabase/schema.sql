-- AIMail schema for the current app (not the old documentation).
-- Run this once in the Supabase SQL Editor.
-- Status and role values match the TypeScript unions in components/dashboard/types.ts.

create extension if not exists pgcrypto;

-- ─── Profiles (one row per Supabase Auth user) ──────────────────────────────

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  first_name text not null default '',
  last_name text not null default '',
  full_name text not null default '',
  phone text not null default '',
  title text not null default '',
  department text not null default '',
  employee_id text,
  photo_url text,
  role text not null default 'Employee'
    check (role in ('Employee', 'Owner', 'System Admin')),
  status text not null default 'Active'
    check (status in ('Active', 'Invite Sent', 'Disabled')),
  access_summary text not null default '',
  status_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_employee_id_unique_idx
  on public.profiles (lower(employee_id))
  where employee_id is not null and length(trim(employee_id)) > 0;

-- ─── Workspace (company sender + employee preferences) ──────────────────────

create table if not exists public.workspace_settings (
  id int primary key default 1 check (id = 1),
  company_name text not null default 'FSudoLab',
  website text not null default '',
  description text not null default '',
  sender_name text not null default 'FSudoLab Team',
  sending_address text not null default 'hello@fsudolab.com',
  sending_domain text not null default 'fsudolab.com',
  sign_off_name text not null default 'FSudoLab Team',
  sign_off_title text not null default 'Email Outreach Team',
  contact_line text not null default 'hello@fsudolab.com • Bulacan, Philippines',
  include_unsubscribe boolean not null default true,
  alert_new_drafts boolean not null default true,
  alert_batches boolean not null default true,
  alert_bounces boolean not null default true,
  campaign_alerts boolean not null default true,
  sending_alerts boolean not null default true,
  team_alerts boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.workspace_settings (id)
values (1)
on conflict (id) do nothing;

-- ─── Sending rules (admin) ──────────────────────────────────────────────────

create table if not exists public.sending_rules (
  id int primary key default 1 check (id = 1),
  contacts_per_batch int not null default 10 check (contacts_per_batch > 0),
  daily_limit int not null default 30 check (daily_limit > 0),
  min_delay_seconds int not null default 30 check (min_delay_seconds >= 0),
  max_delay_seconds int not null default 90 check (max_delay_seconds >= min_delay_seconds),
  require_employee_check boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.sending_rules (id)
values (1)
on conflict (id) do nothing;

create table if not exists public.sending_windows (
  id uuid primary key default gen_random_uuid(),
  time_label text not null,
  label text not null,
  active boolean not null default true,
  sort_order int not null default 0
);

-- ─── Saved email categories ─────────────────────────────────────────────────

create table if not exists public.email_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ─── Contact lists ──────────────────────────────────────────────────────────

create table if not exists public.contact_lists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.contact_lists (id) on delete cascade,
  name text not null,
  email text not null,
  company text not null default '',
  context text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists contacts_list_id_idx on public.contacts (list_id);
create index if not exists contacts_email_idx on public.contacts (lower(email));

create table if not exists public.filtered_contacts (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.contact_lists (id) on delete cascade,
  name text not null,
  email text not null,
  company text not null default '',
  reason text not null check (reason in ('Duplicate Email', 'Unsubscribed')),
  created_at timestamptz not null default now()
);

create index if not exists filtered_contacts_list_id_idx on public.filtered_contacts (list_id);

-- ─── Campaigns and drafts ───────────────────────────────────────────────────

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  goal text not null default '',
  tone text not null default '',
  instructions text not null default '',
  draft_count int not null default 1 check (draft_count > 0),
  contacts_per_batch int not null default 10 check (contacts_per_batch > 0),
  sending_times text not null default '',
  status text not null default 'Waiting for Check'
    check (status in ('Running', 'Waiting for Check', 'Completed', 'Paused')),
  contact_list_id uuid references public.contact_lists (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  checked_by uuid references public.profiles (id) on delete set null,
  sample_subject text not null default '',
  sample_body text not null default '',
  sent_count int not null default 0 check (sent_count >= 0),
  total_count int not null default 0 check (total_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.drafts (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.campaigns (id) on delete set null,
  contact_id uuid references public.contacts (id) on delete set null,
  name text not null,
  email text not null,
  company text not null default '',
  context text not null default '',
  category text,
  subject text not null default '',
  body text not null default '',
  body_html text not null default '',
  status text not null default 'Pending Check'
    check (status in ('Pending Check', 'Approved', 'Removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists drafts_campaign_id_idx on public.drafts (campaign_id);
create index if not exists drafts_status_idx on public.drafts (status);

create table if not exists public.draft_attachments (
  id uuid primary key default gen_random_uuid(),
  draft_id uuid not null references public.drafts (id) on delete cascade,
  file_name text not null check (length(file_name) between 1 and 120),
  content_type text not null check (content_type in ('application/pdf', 'image/jpeg', 'image/png')),
  file_size integer not null check (file_size between 1 and 5242880),
  storage_path text not null,
  source_type text not null default 'draft' check (source_type in ('draft', 'campaign_default')),
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists draft_attachments_draft_id_idx on public.draft_attachments (draft_id);
create index if not exists draft_attachments_storage_path_idx on public.draft_attachments (storage_path);

create table if not exists public.campaign_default_attachments (
  id smallint primary key default 1 check (id = 1),
  asset_id uuid not null default gen_random_uuid() unique,
  file_name text not null check (length(file_name) between 1 and 120),
  content_type text not null check (content_type in ('application/pdf', 'image/jpeg', 'image/png')),
  file_size integer not null check (file_size between 1 and 5242880),
  storage_path text not null unique,
  uploaded_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.campaign_profile_attachments (
  id uuid primary key default gen_random_uuid(),
  file_name text not null check (length(file_name) between 1 and 120),
  content_type text not null check (content_type in ('application/pdf', 'image/jpeg', 'image/png')),
  file_size integer not null check (file_size between 1 and 5242880),
  storage_path text not null unique,
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.campaign_profile_attachments (
  id, file_name, content_type, file_size, storage_path, uploaded_by, updated_at
)
select
  asset_id, file_name, content_type, file_size, storage_path, uploaded_by, updated_at
from public.campaign_default_attachments
on conflict (id) do nothing;

delete from public.campaign_default_attachments;

create or replace function public.enforce_campaign_profile_attachment_limits()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  current_count integer;
  current_size bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended('campaign-profile-attachments', 0));
  select count(*), coalesce(sum(file_size), 0)
    into current_count, current_size
    from public.campaign_profile_attachments
    where id is distinct from new.id;

  if current_count >= 3 then
    raise exception 'A maximum of 3 company profile attachments is allowed.'
      using errcode = '23514';
  end if;
  if current_size + new.file_size > 10485760 then
    raise exception 'Company profile attachments cannot exceed 10 MB total.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists campaign_profile_attachments_limit
  on public.campaign_profile_attachments;
create trigger campaign_profile_attachments_limit
before insert or update on public.campaign_profile_attachments
for each row execute function public.enforce_campaign_profile_attachment_limits();
revoke all on function public.enforce_campaign_profile_attachment_limits() from public, anon, authenticated;

create or replace function public.enforce_draft_attachment_limit()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare current_size bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.draft_id::text, 0));
  select coalesce(sum(file_size), 0) into current_size from public.draft_attachments where draft_id = new.draft_id;
  if current_size + new.file_size > 10485760 then
    raise exception 'Attachments for this draft cannot exceed 10 MB total.' using errcode = '23514';
  end if;
  return new;
end;
$$;
drop trigger if exists draft_attachments_size_limit on public.draft_attachments;
create trigger draft_attachments_size_limit before insert on public.draft_attachments for each row execute function public.enforce_draft_attachment_limit();
revoke all on function public.enforce_draft_attachment_limit() from public, anon, authenticated;

create or replace function public.attach_campaign_profile_to_new_draft()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.draft_attachments (
    draft_id, file_name, content_type, file_size, storage_path, uploaded_by, source_type
  )
  select
    new.id, profile.file_name, profile.content_type, profile.file_size,
    profile.storage_path, profile.uploaded_by, 'campaign_default'
  from public.campaign_profile_attachments profile
  order by profile.created_at, profile.id;

  return new;
end;
$$;
drop trigger if exists drafts_attach_campaign_profile on public.drafts;
create trigger drafts_attach_campaign_profile after insert on public.drafts for each row execute function public.attach_campaign_profile_to_new_draft();
revoke all on function public.attach_campaign_profile_to_new_draft() from public, anon, authenticated;

create table if not exists public.saved_emails (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  tag text not null,
  lead_source text not null default 'manual',
  subject text not null default '',
  body text not null default '',
  body_html text not null default '',
  created_by uuid references public.profiles (id) on delete set null,
  source_type text,
  source_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.saved_emails
  add column if not exists body_html text not null default '';
alter table public.saved_emails
  add column if not exists lead_source text not null default 'manual';
alter table public.saved_emails
  add column if not exists source_type text;
alter table public.saved_emails
  add column if not exists source_id text;

create unique index if not exists saved_emails_source_unique
  on public.saved_emails (created_by, source_type, source_id)
  where source_type is not null and source_id is not null;

-- ─── Send queue and suppression ─────────────────────────────────────────────

create table if not exists public.queue_items (
  id uuid primary key default gen_random_uuid(),
  draft_id uuid references public.drafts (id) on delete set null,
  campaign_id uuid references public.campaigns (id) on delete set null,
  recipient text not null,
  email text not null,
  company text not null default '',
  subject text not null default '',
  body text,
  scheduled_batch text not null default '',
  status text not null default 'Approved / Queued'
    check (status in ('Approved / Queued', 'Sent', 'Failed')),
  sent_at timestamptz,
  failure_reason text,
  checked_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists queue_items_status_idx on public.queue_items (status);

create table if not exists public.blocked_contacts (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  company text not null default '',
  reason text not null
    check (reason in ('Clicked Unsubscribe Link', 'Bounced / Failed', 'Added Manually')),
  reason_detail text,
  protected boolean not null default true,
  added_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists blocked_contacts_email_idx on public.blocked_contacts (lower(email));

-- ─── Activity ───────────────────────────────────────────────────────────────

create table if not exists public.account_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_name text not null default '',
  action text not null,
  area text not null
    check (area in (
      'Users & permissions',
      'Sending rules',
      'API connections',
      'Suppression list',
      'Admin settings'
    )),
  activity_type text not null
    check (activity_type in ('Team & access', 'Configuration', 'Protection', 'Notifications')),
  target text not null default '',
  details text not null default '',
  previous_value text not null default '',
  new_value text not null default '',
  created_at timestamptz not null default now()
);

-- ─── updated_at ─────────────────────────────────────────────────────────────

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists workspace_settings_set_updated_at on public.workspace_settings;
create trigger workspace_settings_set_updated_at
before update on public.workspace_settings
for each row execute function public.set_updated_at();

drop trigger if exists sending_rules_set_updated_at on public.sending_rules;
create trigger sending_rules_set_updated_at
before update on public.sending_rules
for each row execute function public.set_updated_at();

drop trigger if exists contact_lists_set_updated_at on public.contact_lists;
create trigger contact_lists_set_updated_at
before update on public.contact_lists
for each row execute function public.set_updated_at();

drop trigger if exists campaigns_set_updated_at on public.campaigns;
create trigger campaigns_set_updated_at
before update on public.campaigns
for each row execute function public.set_updated_at();

drop trigger if exists drafts_set_updated_at on public.drafts;
create trigger drafts_set_updated_at
before update on public.drafts
for each row execute function public.set_updated_at();

drop trigger if exists saved_emails_set_updated_at on public.saved_emails;
create trigger saved_emails_set_updated_at
before update on public.saved_emails
for each row execute function public.set_updated_at();

drop trigger if exists queue_items_set_updated_at on public.queue_items;
create trigger queue_items_set_updated_at
before update on public.queue_items
for each row execute function public.set_updated_at();

-- Create a profile row when someone signs up in Supabase Auth.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  chosen_role text;
  chosen_status text;
begin
  chosen_role := coalesce(new.raw_user_meta_data ->> 'role', 'Employee');
  if chosen_role not in ('Employee', 'Owner', 'System Admin') then
    chosen_role := 'Employee';
  end if;

  chosen_status := coalesce(new.raw_user_meta_data ->> 'status', 'Active');
  if chosen_status not in ('Active', 'Invite Sent', 'Disabled') then
    chosen_status := 'Active';
  end if;

  insert into public.profiles (
    id, email, full_name, first_name, last_name, role, status, access_summary
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    chosen_role,
    chosen_status,
    case chosen_role
      when 'System Admin' then 'Manage sending rules, users, API keys, and blocked list'
      when 'Owner' then 'View all campaigns, sending logs, and team reports'
      else 'Upload CSV, check drafts, save emails, send batches'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Returns true once a System Admin profile exists. Safe for the login page
-- because it exposes no account details.
create or replace function public.is_admin_setup_complete()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where role = 'System Admin'
  );
$$;

revoke all on function public.is_admin_setup_complete() from public;
grant execute on function public.is_admin_setup_complete() to anon, authenticated;

-- ─── Row level security ─────────────────────────────────────────────────────
-- Signed-in users can read and write workspace data.
-- The anon key cannot. Tighten this by role after login uses Supabase Auth.

alter table public.profiles enable row level security;
alter table public.workspace_settings enable row level security;
alter table public.sending_rules enable row level security;
alter table public.sending_windows enable row level security;
alter table public.email_categories enable row level security;
alter table public.contact_lists enable row level security;
alter table public.contacts enable row level security;
alter table public.filtered_contacts enable row level security;
alter table public.campaigns enable row level security;
alter table public.drafts enable row level security;
alter table public.draft_attachments enable row level security;
alter table public.campaign_default_attachments enable row level security;
alter table public.campaign_profile_attachments enable row level security;
alter table public.saved_emails enable row level security;
alter table public.queue_items enable row level security;
alter table public.blocked_contacts enable row level security;
alter table public.account_activity enable row level security;
alter table public.audit_events enable row level security;

drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
on public.profiles for select to authenticated using (true);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
on public.profiles for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists "workspace_authenticated" on public.workspace_settings;
create policy "workspace_authenticated"
on public.workspace_settings for all to authenticated
using (true) with check (true);

drop policy if exists "sending_rules_authenticated" on public.sending_rules;
create policy "sending_rules_authenticated"
on public.sending_rules for all to authenticated
using (true) with check (true);

drop policy if exists "sending_windows_authenticated" on public.sending_windows;
create policy "sending_windows_authenticated"
on public.sending_windows for all to authenticated
using (true) with check (true);

drop policy if exists "email_categories_authenticated" on public.email_categories;
create policy "email_categories_authenticated"
on public.email_categories for all to authenticated
using (true) with check (true);

drop policy if exists "contact_lists_authenticated" on public.contact_lists;
create policy "contact_lists_authenticated"
on public.contact_lists for all to authenticated
using (true) with check (true);

drop policy if exists "contacts_authenticated" on public.contacts;
create policy "contacts_authenticated"
on public.contacts for all to authenticated
using (true) with check (true);

drop policy if exists "filtered_contacts_authenticated" on public.filtered_contacts;
create policy "filtered_contacts_authenticated"
on public.filtered_contacts for all to authenticated
using (true) with check (true);

drop policy if exists "campaigns_authenticated" on public.campaigns;
create policy "campaigns_authenticated"
on public.campaigns for all to authenticated
using (true) with check (true);

drop policy if exists "drafts_authenticated" on public.drafts;
create policy "drafts_authenticated"
on public.drafts for all to authenticated
using (true) with check (true);

drop policy if exists "draft_attachments_authenticated" on public.draft_attachments;
create policy "draft_attachments_authenticated" on public.draft_attachments for all to authenticated
using (exists (select 1 from public.drafts d where d.id = draft_id))
with check (exists (select 1 from public.drafts d where d.id = draft_id));
grant select, insert, delete on public.draft_attachments to authenticated;

drop policy if exists "campaign_default_attachments_authenticated" on public.campaign_default_attachments;
create policy "campaign_default_attachments_authenticated" on public.campaign_default_attachments for all to authenticated
using (true) with check (true);
grant select, insert, update, delete on public.campaign_default_attachments to authenticated;

drop policy if exists "campaign_profile_attachments_authenticated" on public.campaign_profile_attachments;
create policy "campaign_profile_attachments_authenticated"
on public.campaign_profile_attachments for all to authenticated
using (true) with check (true);
grant select, insert, update, delete on public.campaign_profile_attachments to authenticated;

drop policy if exists "saved_emails_authenticated" on public.saved_emails;
create policy "saved_emails_authenticated"
on public.saved_emails for all to authenticated
using (true) with check (true);

drop policy if exists "queue_items_authenticated" on public.queue_items;
create policy "queue_items_authenticated"
on public.queue_items for all to authenticated
using (true) with check (true);

drop policy if exists "blocked_contacts_authenticated" on public.blocked_contacts;
create policy "blocked_contacts_authenticated"
on public.blocked_contacts for all to authenticated
using (true) with check (true);

drop policy if exists "account_activity_authenticated" on public.account_activity;
drop policy if exists "account_activity_select_own_or_owner" on public.account_activity;
create policy "account_activity_select_own_or_owner"
on public.account_activity for select to authenticated
using (
  user_id = auth.uid()
  or (
    (
      action in (
        'Contact list saved',
        'Contact list deleted',
        'Contact list renamed',
        'Contact added to list',
        'Contact updated in list',
        'Contact removed from list',
        'Filtered contact restored',
        'Filtered contact deleted',
        'Campaign settings updated',
        'Campaign preset created',
        'Campaign preset renamed',
        'Campaign preset deleted',
        'Company profile updated',
        'Company profile attachment added',
        'Company profile attachment removed',
        'Workspace settings updated',
        'Employee invited',
        'Employee access updated',
        'Employee removed',
        'Owner profile updated',
        'Draft updated',
        'Draft removed',
        'Drafts removed',
        'Saved draft to library',
        'Saved draft removed',
        'Saved draft updated',
        'Draft created',
        'Draft returned to Pending Check',
        'Queued draft updated'
      )
      or action like 'Lead Discovery search%'
    )
    and exists (
      select 1
      from public.profiles
      where id = auth.uid() and role = 'Owner'
    )
  )
);

drop policy if exists "account_activity_insert_own" on public.account_activity;
create policy "account_activity_insert_own"
on public.account_activity for insert to authenticated
with check (user_id = auth.uid());

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'account_activity'
    )
  then
    execute 'alter publication supabase_realtime add table public.account_activity';
  end if;
end
$$;

drop policy if exists "audit_events_authenticated" on public.audit_events;
create policy "audit_events_authenticated"
on public.audit_events for all to authenticated
using (true) with check (true);

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
