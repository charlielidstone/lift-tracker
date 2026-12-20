-- Migration 016: user feedback from the Settings "Give feedback" form.
-- One row per submission, owner-stamped. Insert-only from the client; owner can read
-- their own. Applied via the Supabase Management API; also runnable in the SQL Editor.

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  content text not null,
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;

-- Owner-only: a user can submit feedback as themselves and read back their own.
drop policy if exists "own_feedback_insert" on public.feedback;
create policy "own_feedback_insert" on public.feedback
  for insert with check (auth.uid() = user_id);

drop policy if exists "own_feedback_select" on public.feedback;
create policy "own_feedback_select" on public.feedback
  for select using (auth.uid() = user_id);
