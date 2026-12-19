alter table public.saved_emails
  add column if not exists body_html text not null default '';
