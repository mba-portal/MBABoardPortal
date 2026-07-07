-- Harden SECURITY DEFINER functions per Supabase security advisor
alter function public.tg_block_mutation() set search_path = public;

-- Trigger/internal functions: not callable via RPC by anyone
revoke execute on function public.tg_audit() from public, anon, authenticated;
revoke execute on function public.tg_block_mutation() from public, anon, authenticated;
revoke execute on function public.tg_protect_profile() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.seed_demo_data(uuid) from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

-- Client-facing RPCs: authenticated only (admin_list_users additionally self-guards via is_admin())
revoke execute on function public.log_login(boolean) from public, anon;
revoke execute on function public.admin_list_users() from public, anon;
-- is_admin() is used inside RLS policies by the authenticated role; block anon RPC use
revoke execute on function public.is_admin() from public, anon;
