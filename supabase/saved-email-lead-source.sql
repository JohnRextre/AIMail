alter table public.saved_emails
  add column if not exists lead_source text not null default 'manual';

update public.saved_emails
set
  lead_source = 'exa_search',
  title = regexp_replace(title, '\s+—\s+Lead Discovery:.*$', '', 'i')
where title ~* '\s+—\s+Lead Discovery:';
