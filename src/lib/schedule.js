// schedule.js — app-facing wrapper over the shared scheduler core.
//
// The scheduling LOGIC lives in scheduleCore.mjs (dependency-free) so the exact
// same code runs in the browser AND in the slip cron (via scripts/schedule-cli.mjs,
// which slip.py shells out to). This file only adds app conveniences: the
// localToday() default and the UI label maps.
//
// Schedule shape: a 7-slot array indexed by JS getDay() (0=Sun … 6=Sat), each a
// type string or REST. Charlie's training week LEADS with Sunday Push, so
// weekStart() (re-exported from scheduleCore) is now the SUNDAY of the week.

import { localToday } from '@/lib/defaults';
import {
  REST,
  emptySchedule,
  normalizeSchedule,
  isRest,
  schedulesEqual,
  weekStart,
  scheduledType,
  trainedTypeOn,
  resolveSession,
} from './scheduleCore.mjs';

export {
  REST,
  emptySchedule,
  normalizeSchedule,
  isRest,
  schedulesEqual,
  weekStart,
  scheduledType,
  trainedTypeOn,
};

// Display order for the Plan grid, as JS getDay() indexes (unchanged layout).
export const WEEKDAY_ORDER = [0, 1, 2, 3, 4, 5, 6];
export const WEEKDAY_LABELS = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
};
export const WEEKDAY_SHORT = {
  0: 'Sun',
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
};

// Resolve what to train today — catch-up, dropped Legs, conflict spacing and the
// Sunday-Push anchor all live in scheduleCore.resolveSession. Returns
// { type, scheduled, due, adjusted, dropped, reason }.
export function resolveToday(schedule, history, date = localToday()) {
  return resolveSession(schedule, history, date);
}
