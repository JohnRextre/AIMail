alter table public.saved_emails
  add column if not exists source_type text;

alter table public.saved_emails
  add column if not exists source_id text;

create unique index if not exists saved_emails_source_unique
  on public.saved_emails (created_by, source_type, source_id)
  where source_type is not null and source_id is not null;
