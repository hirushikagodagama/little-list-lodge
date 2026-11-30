-- As shipped (the bug): RLS enabled, but no policies.
-- Result: every select returns [] and every insert fails with
-- "new row violates row-level security policy for table tasks".
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.tasks enable row level security;