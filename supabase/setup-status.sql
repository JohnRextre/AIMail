-- Lets the login and setup pages ask one question before anyone is signed in:
-- does a System Admin profile already exist?
-- The answer is only true or false. No names or emails are returned.

create or replace function public.is_admin_setup_complete()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where role = 'System Admin'
  );
$$;

revoke all on function public.is_admin_setup_complete() from public;
grant execute on function public.is_admin_setup_complete() to anon, authenticated;
