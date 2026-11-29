-- Migration 012: make the exercise LIBRARY shared across all users.
-- Run in Supabase SQL Editor.
--
-- Before: exercises were owner-only on SELECT (migration 005) — each user saw only
-- their own rows, so a new user got an empty library.
-- After: ANY authenticated user can READ every exercise (one shared library).
-- Writes stay owner-only: you can still only insert/update/delete your OWN rows
-- (those policies from 005 are unchanged), so no one can edit or delete another
-- user's exercises — they just become visible/usable (referenced by id in plans
-- and logged sets).

-- Swap the owner-only SELECT policy for a shared-read one.
drop policy if exists "own_exercises_select" on public.exercises;

create policy "shared_exercises_select" on public.exercises
  for select using (auth.uid() is not null);

-- NOTE: own_exercises_insert / _update / _delete (migration 005) are left in place.
