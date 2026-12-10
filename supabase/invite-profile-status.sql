-- Run once in the Supabase SQL Editor.
-- New invites are saved as "Invite Sent" until that person sets a password.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  chosen_role text;
  chosen_status text;
begin
  chosen_role := coalesce(new.raw_user_meta_data ->> 'role', 'Employee');
  if chosen_role not in ('Employee', 'Owner', 'System Admin') then
    chosen_role := 'Employee';
  end if;

  chosen_status := coalesce(new.raw_user_meta_data ->> 'status', 'Active');
  if chosen_status not in ('Active', 'Invite Sent', 'Disabled') then
    chosen_status := 'Active';
  end if;

  insert into public.profiles (
    id, email, full_name, first_name, last_name, role, status, access_summary
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    chosen_role,
    chosen_status,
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
