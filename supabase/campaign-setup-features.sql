-- Run after schema.sql and lead-discovery-scheduler.sql.
-- Adds personal campaign presets and a per-user remembered contact list.

alter table public.lead_discovery_settings
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.campaign_presets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  settings jsonb not null check (jsonb_typeof(settings) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists campaign_presets_user_name_unique_idx
  on public.campaign_presets (user_id, lower(name));

alter table public.campaign_presets enable row level security;
drop policy if exists "campaign_presets_select_own" on public.campaign_presets;
create policy "campaign_presets_select_own"
  on public.campaign_presets for select to authenticated
  using (auth.uid() = user_id);
drop policy if exists "campaign_presets_insert_own" on public.campaign_presets;
create policy "campaign_presets_insert_own"
  on public.campaign_presets for insert to authenticated
  with check (auth.uid() = user_id);
drop policy if exists "campaign_presets_update_own" on public.campaign_presets;
create policy "campaign_presets_update_own"
  on public.campaign_presets for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
drop policy if exists "campaign_presets_delete_own" on public.campaign_presets;
create policy "campaign_presets_delete_own"
  on public.campaign_presets for delete to authenticated
  using (auth.uid() = user_id);
grant select, insert, update, delete on public.campaign_presets to authenticated;

create table if not exists public.campaign_setup_preferences (
  user_id uuid primary key default auth.uid()
    references auth.users (id) on delete cascade,
  selected_contact_list_id uuid
    references public.contact_lists (id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.campaign_setup_preferences enable row level security;
drop policy if exists "campaign_setup_preferences_own" on public.campaign_setup_preferences;
create policy "campaign_setup_preferences_own"
  on public.campaign_setup_preferences for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
grant select, insert, update on public.campaign_setup_preferences to authenticated;
