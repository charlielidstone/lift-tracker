-- Migration 014: superset labelling for plan exercises.
-- A nullable tag on plan_exercises. Exercises in the SAME plan that share a
-- non-null superset_group form a superset (done back-to-back); null = standalone.
-- The app assigns short labels ('A'/'B'/…) as the stored value and renders them
-- as "Superset A" brackets in the editor and the Today checklist.
--
-- Purely additive + nullable, so every existing plan_exercise row stays a
-- standalone item and nothing needs backfilling. RLS is inherited through the
-- parent plan (migration 007) — no policy change.

alter table public.plan_exercises
  add column if not exists superset_group text;
