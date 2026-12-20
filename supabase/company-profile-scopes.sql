-- Run after schema.sql, owner-settings.sql, company-profile-attachments.sql,
-- draft-attachments.sql, and campaign-setup-features.sql.

alter table public.workspace_settings
  add column if not exists portfolio_website text not null default 'https://portfolio.fsudolab.com/';

alter table public.campaign_presets
  add column if not exists company_profile_attachments_override boolean not null default false;

alter table public.drafts
  add column if not exists campaign_preset_id uuid
    references public.campaign_presets (id) on delete set null;

create table if not exists public.campaign_preset_profile_attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  preset_id uuid not null references public.campaign_presets (id) on delete cascade,
  file_name text not null check (length(file_name) between 1 and 120),
  content_type text not null check (content_type in ('application/pdf', 'image/jpeg', 'image/png')),
  file_size integer not null check (file_size between 1 and 5242880),
  storage_path text not null,
  source_owner_attachment_id uuid
    references public.campaign_profile_attachments (id) on delete set null,
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (preset_id, storage_path)
);

create index if not exists campaign_preset_profile_attachments_scope_idx
  on public.campaign_preset_profile_attachments (user_id, preset_id);

create or replace function public.enforce_campaign_preset_profile_attachment_scope()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  preset_owner uuid;
  current_count integer;
  current_size bigint;
begin
  select user_id
    into preset_owner
    from public.campaign_presets
    where id = new.preset_id;
  if preset_owner is null or preset_owner <> new.user_id then
    raise exception 'Campaign profile attachments must belong to the preset owner.'
      using errcode = '42501';
  end if;

  if new.source_owner_attachment_id is not null then
    if not exists (
      select 1
        from public.campaign_profile_attachments owner_profile
        where owner_profile.id = new.source_owner_attachment_id
          and owner_profile.storage_path = new.storage_path
          and owner_profile.file_name = new.file_name
          and owner_profile.content_type = new.content_type
          and owner_profile.file_size = new.file_size
    ) then
      raise exception 'Copied company profile attachments must reference an Owner default.'
        using errcode = '23514';
    end if;
  elsif new.storage_path !~ (
    '^campaign-presets/' || new.user_id::text || '/' || new.preset_id::text ||
    '/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  ) and new.storage_path !~ '^campaign-defaults/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
    raise exception 'Personal company profile files must use the preset owner storage path.'
      using errcode = '23514';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended('campaign-preset-profile-attachments:' || new.preset_id::text, 0)
  );
  select count(*), coalesce(sum(file_size), 0)
    into current_count, current_size
    from public.campaign_preset_profile_attachments
    where preset_id = new.preset_id
      and id is distinct from new.id;

  if current_count >= 3 then
    raise exception 'A maximum of 3 company profile attachments is allowed per preset.'
      using errcode = '23514';
  end if;
  if current_size + new.file_size > 10485760 then
    raise exception 'Company profile attachments cannot exceed 10 MB per preset.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists campaign_preset_profile_attachments_scope
  on public.campaign_preset_profile_attachments;
create trigger campaign_preset_profile_attachments_scope
before insert or update on public.campaign_preset_profile_attachments
for each row execute function public.enforce_campaign_preset_profile_attachment_scope();
revoke all on function public.enforce_campaign_preset_profile_attachment_scope()
  from public, anon, authenticated;

alter table public.campaign_preset_profile_attachments enable row level security;
drop policy if exists "campaign_preset_profile_attachments_select_own"
  on public.campaign_preset_profile_attachments;
create policy "campaign_preset_profile_attachments_select_own"
on public.campaign_preset_profile_attachments for select to authenticated
using (
  auth.uid() = user_id
  and exists (
    select 1 from public.campaign_presets preset
    where preset.id = campaign_preset_profile_attachments.preset_id
      and preset.user_id = auth.uid()
  )
);
drop policy if exists "campaign_preset_profile_attachments_insert_own"
  on public.campaign_preset_profile_attachments;
create policy "campaign_preset_profile_attachments_insert_own"
on public.campaign_preset_profile_attachments for insert to authenticated
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.campaign_presets preset
    where preset.id = campaign_preset_profile_attachments.preset_id
      and preset.user_id = auth.uid()
  )
);
drop policy if exists "campaign_preset_profile_attachments_delete_own"
  on public.campaign_preset_profile_attachments;
create policy "campaign_preset_profile_attachments_delete_own"
on public.campaign_preset_profile_attachments for delete to authenticated
using (
  auth.uid() = user_id
  and exists (
    select 1 from public.campaign_presets preset
    where preset.id = campaign_preset_profile_attachments.preset_id
      and preset.user_id = auth.uid()
  )
);
grant select, insert, delete on public.campaign_preset_profile_attachments to authenticated;

drop policy if exists "campaign_profile_attachments_authenticated"
  on public.campaign_profile_attachments;
drop policy if exists "campaign_profile_attachments_select_authenticated"
  on public.campaign_profile_attachments;
create policy "campaign_profile_attachments_select_authenticated"
on public.campaign_profile_attachments for select to authenticated
using (true);
drop policy if exists "campaign_profile_attachments_manage_owner"
  on public.campaign_profile_attachments;
create policy "campaign_profile_attachments_manage_owner"
on public.campaign_profile_attachments for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('Owner', 'System Admin')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('Owner', 'System Admin')
  )
);
grant select, insert, update, delete on public.campaign_profile_attachments to authenticated;

create or replace function public.attach_campaign_profile_to_new_draft()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  preset_owner uuid;
  preset_uses_custom_profile boolean := false;
begin
  if new.campaign_preset_id is not null then
    select user_id, company_profile_attachments_override
      into preset_owner, preset_uses_custom_profile
      from public.campaign_presets
      where id = new.campaign_preset_id;
    if preset_owner is null then
      raise exception 'The selected campaign preset does not exist.'
        using errcode = '23503';
    end if;
    if auth.uid() is not null and preset_owner <> auth.uid() then
      raise exception 'The selected campaign preset belongs to another user.'
        using errcode = '42501';
    end if;
  end if;

  if preset_uses_custom_profile then
    insert into public.draft_attachments (
      draft_id, file_name, content_type, file_size, storage_path, uploaded_by, source_type
    )
    select
      new.id, profile.file_name, profile.content_type, profile.file_size,
      profile.storage_path, profile.uploaded_by, 'campaign_default'
    from public.campaign_preset_profile_attachments profile
    where profile.preset_id = new.campaign_preset_id
    order by profile.created_at, profile.id;
  else
    insert into public.draft_attachments (
      draft_id, file_name, content_type, file_size, storage_path, uploaded_by, source_type
    )
    select
      new.id, profile.file_name, profile.content_type, profile.file_size,
      profile.storage_path, profile.uploaded_by, 'campaign_default'
    from public.campaign_profile_attachments profile
    order by profile.created_at, profile.id;
  end if;

  return new;
end;
$$;

drop trigger if exists drafts_attach_campaign_profile on public.drafts;
create trigger drafts_attach_campaign_profile
after insert on public.drafts
for each row execute function public.attach_campaign_profile_to_new_draft();
revoke all on function public.attach_campaign_profile_to_new_draft()
  from public, anon, authenticated;

drop policy if exists "draft_attachments_storage_select" on storage.objects;
create policy "draft_attachments_storage_select"
on storage.objects for select to authenticated
using (
  bucket_id = 'draft-attachments'
  and (
    exists (
      select 1 from public.drafts d
      where d.id::text = (storage.foldername(storage.objects.name))[1]
    )
    or (storage.foldername(storage.objects.name))[1] = 'campaign-defaults'
    or (
      (storage.foldername(storage.objects.name))[1] = 'campaign-presets'
      and split_part(storage.objects.name, '/', 2) = auth.uid()::text
      and storage.objects.name ~* '^campaign-presets/[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      and exists (
        select 1 from public.campaign_presets preset
        where preset.id::text = split_part(storage.objects.name, '/', 3)
          and preset.user_id = auth.uid()
      )
    )
    or exists (
      select 1 from public.draft_attachments a
      where a.storage_path = storage.objects.name
    )
  )
);

drop policy if exists "draft_attachments_storage_insert" on storage.objects;
create policy "draft_attachments_storage_insert"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'draft-attachments'
  and (
    (
      storage.objects.name ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{12}$'
      and exists (
        select 1 from public.drafts d
        where d.id::text = split_part(storage.objects.name, '/', 1)
      )
    )
    or (
      (storage.foldername(storage.objects.name))[1] = 'campaign-defaults'
      and storage.objects.name ~ '^campaign-defaults/[0-9a-f-]{36}$'
      and exists (
        select 1 from public.profiles
        where id = auth.uid() and role in ('Owner', 'System Admin')
      )
    )
    or (
      (storage.foldername(storage.objects.name))[1] = 'campaign-presets'
      and split_part(storage.objects.name, '/', 2) = auth.uid()::text
      and storage.objects.name ~* '^campaign-presets/[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      and exists (
        select 1 from public.campaign_presets preset
        where preset.id::text = split_part(storage.objects.name, '/', 3)
          and preset.user_id = auth.uid()
      )
    )
  )
);

drop policy if exists "draft_attachments_storage_delete" on storage.objects;
create policy "draft_attachments_storage_delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'draft-attachments'
  and (
    exists (
      select 1 from public.drafts d
      where d.id::text = (storage.foldername(storage.objects.name))[1]
    )
    or (
      (storage.foldername(storage.objects.name))[1] = 'campaign-defaults'
      and exists (
        select 1 from public.profiles
        where id = auth.uid() and role in ('Owner', 'System Admin')
      )
    )
    or (
      (storage.foldername(storage.objects.name))[1] = 'campaign-presets'
      and split_part(storage.objects.name, '/', 2) = auth.uid()::text
      and storage.objects.name ~* '^campaign-presets/[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      and exists (
        select 1 from public.campaign_presets preset
        where preset.id::text = split_part(storage.objects.name, '/', 3)
          and preset.user_id = auth.uid()
      )
    )
  )
);
