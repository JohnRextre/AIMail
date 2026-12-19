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

alter table public.campaign_profile_attachments enable row level security;
drop policy if exists "campaign_profile_attachments_authenticated"
  on public.campaign_profile_attachments;
create policy "campaign_profile_attachments_authenticated"
on public.campaign_profile_attachments for all to authenticated
using (true) with check (true);
grant select, insert, update, delete on public.campaign_profile_attachments to authenticated;
