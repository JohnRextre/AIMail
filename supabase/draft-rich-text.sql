alter table public.drafts
  add column if not exists body_html text not null default '';
