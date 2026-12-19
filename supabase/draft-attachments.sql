create table if not exists public.draft_attachments (
  id uuid primary key default gen_random_uuid(),
  draft_id uuid not null references public.drafts (id) on delete cascade,
  file_name text not null check (length(file_name) between 1 and 120),
  content_type text not null check (content_type in ('application/pdf', 'image/jpeg', 'image/png')),
  file_size integer not null check (file_size between 1 and 5242880),
  storage_path text not null,
  source_type text not null default 'draft'
    check (source_type in ('draft', 'campaign_default')),
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.draft_attachments
  drop constraint if exists draft_attachments_storage_path_key;
alter table public.draft_attachments
  add column if not exists source_type text not null default 'draft'
    check (source_type in ('draft', 'campaign_default'));
alter table public.draft_attachments
  add column if not exists uploaded_by uuid references auth.users (id) on delete set null;

create index if not exists draft_attachments_draft_id_idx
  on public.draft_attachments (draft_id);
create index if not exists draft_attachments_storage_path_idx
  on public.draft_attachments (storage_path);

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
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  current_size bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.draft_id::text, 0));
  select coalesce(sum(file_size), 0)
    into current_size
    from public.draft_attachments
    where draft_id = new.draft_id;

  if current_size + new.file_size > 10485760 then
    raise exception 'Attachments for this draft cannot exceed 10 MB total.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists draft_attachments_size_limit on public.draft_attachments;
create trigger draft_attachments_size_limit
before insert on public.draft_attachments
for each row execute function public.enforce_draft_attachment_limit();
revoke all on function public.enforce_draft_attachment_limit() from public, anon, authenticated;

create or replace function public.attach_campaign_profile_to_new_draft()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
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
create trigger drafts_attach_campaign_profile
after insert on public.drafts
for each row execute function public.attach_campaign_profile_to_new_draft();
revoke all on function public.attach_campaign_profile_to_new_draft() from public, anon, authenticated;

alter table public.draft_attachments enable row level security;
alter table public.campaign_default_attachments enable row level security;
alter table public.campaign_profile_attachments enable row level security;

drop policy if exists "draft_attachments_authenticated" on public.draft_attachments;
create policy "draft_attachments_authenticated"
on public.draft_attachments for all to authenticated
using (exists (
  select 1 from public.drafts d where d.id = draft_id
))
with check (exists (
  select 1 from public.drafts d where d.id = draft_id
));
grant select, insert, delete on public.draft_attachments to authenticated;

drop policy if exists "campaign_default_attachments_authenticated" on public.campaign_default_attachments;
create policy "campaign_default_attachments_authenticated"
on public.campaign_default_attachments for all to authenticated
using (true) with check (true);
grant select, insert, update, delete on public.campaign_default_attachments to authenticated;

drop policy if exists "campaign_profile_attachments_authenticated" on public.campaign_profile_attachments;
create policy "campaign_profile_attachments_authenticated"
on public.campaign_profile_attachments for all to authenticated
using (true) with check (true);
grant select, insert, update, delete on public.campaign_profile_attachments to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'draft-attachments',
  'draft-attachments',
  false,
  5242880,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do update
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png'];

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
      storage.objects.name ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      and exists (
        select 1 from public.drafts d
        where d.id::text = split_part(storage.objects.name, '/', 1)
      )
    )
    or (
      (storage.foldername(storage.objects.name))[1] = 'campaign-defaults'
      and storage.objects.name ~ '^campaign-defaults/[0-9a-f-]{36}$'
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
    or (storage.foldername(storage.objects.name))[1] = 'campaign-defaults'
  )
);
