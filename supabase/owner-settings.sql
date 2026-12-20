alter table public.workspace_settings
  add column if not exists website text not null default '',
  add column if not exists portfolio_website text not null default 'https://portfolio.fsudolab.com/',
  add column if not exists daily_limit int not null default 100 check (daily_limit between 1 and 10000),
  add column if not exists batch_size int not null default 25 check (batch_size between 1 and 1000),
  add column if not exists sending_window text not null default '9:00 AM, 1:00 PM, 4:00 PM',
  add column if not exists campaign_alerts boolean not null default true,
  add column if not exists sending_alerts boolean not null default true,
  add column if not exists team_alerts boolean not null default true;

drop policy if exists "workspace_authenticated" on public.workspace_settings;
drop policy if exists "workspace_settings_select_authenticated" on public.workspace_settings;
drop policy if exists "workspace_settings_manage_owner_admin" on public.workspace_settings;

create policy "workspace_settings_select_authenticated"
on public.workspace_settings for select to authenticated
using (true);

create policy "workspace_settings_manage_owner_admin"
on public.workspace_settings for all to authenticated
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
