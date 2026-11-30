-- FIX: owner-only RLS policies. Do NOT "fix" this by disabling RLS:
-- that exposes every user's tasks to anyone holding the public anon key.
create policy "tasks_select_own" on public.tasks for select to authenticated using ((select auth.uid()) = user_id);
create policy "tasks_insert_own" on public.tasks for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "tasks_update_own" on public.tasks for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "tasks_delete_own" on public.tasks for delete to authenticated using ((select auth.uid()) = user_id);
create index if not exists tasks_user_id_idx on public.tasks (user_id);