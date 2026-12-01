-- Migration 013: one-shot manual schedule overrides.
-- The weekly template (user_schedule, migration 008) + the catch-up scheduler
-- (src/lib/scheduleCore.mjs) decide each day's workout automatically. This table
-- lets Charlie FORCE a specific type for a specific date when he switches the
-- plan up himself — e.g. `slip next Pull` (prints Pull tomorrow) or a toggle in
-- the app. The override wins over the auto-scheduler for that one date only.
-- Run in the Supabase SQL Editor.
--
-- One row per (user_id, date). type is a WORKOUT_TYPES value or 'Rest' (force a
-- rest day). Owner-only RLS, matching migrations 006/008.

create table if not exists public.schedule_override (
  user_id     uuid not null references auth.users (id) on delete cascade,
  date        date not null,
  type        text not null,
  created_at  timestamptz not null default now(),
  primary key (user_id, date)
);

alter table public.schedule_override enable row level security;

-- Owner-only: a user sees and edits only their own overrides.
create policy "own_schedule_override_select" on public.schedule_override
  for select using (auth.uid() = user_id);
create policy "own_schedule_override_insert" on public.schedule_override
  for insert with check (auth.uid() = user_id);
create policy "own_schedule_override_update" on public.schedule_override
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_schedule_override_delete" on public.schedule_override
  for delete using (auth.uid() = user_id);
