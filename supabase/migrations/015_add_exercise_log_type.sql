-- Migration 015: per-exercise logging type (weighted / bodyweight / assisted).
-- Most exercises are 'weighted' (external load — barbell/dumbbell/machine), where a
-- set's `weight` is the load. Bodyweight moves (pull-ups, dips, push-ups) don't fit
-- that: `weight` instead means ADDED weight (a dip belt / plate), default 0 = pure
-- bodyweight. Assisted moves (assisted pull-up/dip machine, bands) use `weight` as the
-- ASSISTANCE removed, default 0 = unassisted. The app reads this column to decide which
-- field to show and how to label it; set rows are unchanged (weight is reused per type).
-- Run in the Supabase SQL Editor.
--
-- Default 'weighted' so every existing row keeps its current behaviour untouched.

alter table public.exercises
  add column if not exists log_type text not null default 'weighted';

-- Constrain to the three known types.
alter table public.exercises
  drop constraint if exists exercises_log_type_check;
alter table public.exercises
  add constraint exercises_log_type_check
  check (log_type in ('weighted', 'bodyweight', 'assisted'));
