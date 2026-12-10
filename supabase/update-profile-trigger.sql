-- Run this once in the Supabase SQL Editor.
-- It replaces the signup trigger from the first schema run so the account role
-- (System Admin, Owner, or Employee) is saved on the profile.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  chosen_role text;
begin
  chosen_role := coalesce(new.raw_user_meta_data ->> 'role', 'Employee');
  if chosen_role not in ('Employee', 'Owner', 'System Admin') then
    chosen_role := 'Employee';
  end if;

  insert into public.profiles (
    id, email, full_name, first_name, last_name, role, access_summary
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    chosen_role,
    case chosen_role
      when 'System Admin' then 'Manage sending rules, users, API keys, and blocked list'
      when 'Owner' then 'View all campaigns, sending logs, and team reports'
      else 'Upload CSV, check drafts, save emails, send batches'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
