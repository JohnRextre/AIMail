begin;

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

commit;
