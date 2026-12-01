// scheduleCore.mjs — the ONE shared scheduler used by BOTH the React app
// (imported in-browser) AND the slip cron (via scripts/schedule-cli.mjs, which
// slip.py shells out to). Keep it dependency-free: NO '@/' imports, no React,
// only language built-ins — so node can run it standalone and there is zero
// drift between what the app shows and what the thermal slip prints.
//
// Schedule shape: a 7-slot array indexed by JS getDay() (0=Sun … 6=Sat), each
// slot a workout TYPE string or 'Rest'. Dates are local 'YYYY-MM-DD' throughout.
//
// What it does beyond a naive weekday map (Charlie's rules):
//   • Sunday is anchored to Push (trained with a friend). If Sunday Push is
//     missed it slides to Monday, and Legs is dropped to keep the upper days.
//   • Catch-up: a missed session slides forward to the next training day.
//   • Priority Push ≥ Upper ≥ Pull > Legs. Legs is SACRIFICIAL — when the
//     remaining training days can't hold every owed session, Legs is dropped
//     first so the three upper-body days stay on schedule.
//   • Conflict spacing: never put muscle-overlapping types on adjacent training
//     days (Push↔Upper, Pull↔Upper, or the same type twice). Push↔Pull are
//     antagonists and fine back-to-back; Legs conflicts with nothing.
//   • Rest days stay rest — catch-up never eats a rest day (Wed is hard rest;
//     Thu/Sat are runs). The manual override is the escape hatch for anything
//     ad hoc (see schedule_override / `slip next`).

export const REST = 'Rest';

// Charlie's rule-set. Centralised here so the app and the cron apply identical
// rules. (Edit in ONE place; tests pin the behaviour.)
export const DEFAULT_RULES = {
  anchorDay: 0, // JS getDay() Sunday
  anchorType: 'Push',
  droppable: ['Legs'], // sacrificed first when training days are scarce
  priority: ['Push', 'Upper', 'Pull', 'Legs', 'Lower', 'Full body'], // high → low
  // Unordered pairs that must NOT land on adjacent training days (≥48h apart).
  conflicts: [
    ['Push', 'Upper'],
    ['Pull', 'Upper'],
  ],
};

// ---- pure date helpers (no Date parsing drift; local calendar) -------------

function parseLocal(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toYMD(dt) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr, n) {
  const dt = parseLocal(dateStr);
  dt.setDate(dt.getDate() + n);
  return toYMD(dt);
}

export function dowOf(dateStr) {
  return parseLocal(dateStr).getDay();
}

// Sunday of the week containing dateStr (Charlie's week leads with Sunday Push).
export function weekStart(dateStr) {
  return addDays(dateStr, -dowOf(dateStr));
}

// ---- schedule helpers ------------------------------------------------------

export function emptySchedule() {
  return [REST, REST, REST, REST, REST, REST, REST];
}

export function normalizeSchedule(schedule) {
  const base = emptySchedule();
  if (!Array.isArray(schedule)) return base;
  for (let i = 0; i < 7; i += 1) base[i] = schedule[i] || REST;
  return base;
}

export function isRest(type) {
  return !type || type === REST;
}

export function schedulesEqual(a, b) {
  const sa = normalizeSchedule(a);
  const sb = normalizeSchedule(b);
  return sa.every((v, i) => v === sb[i]);
}

export function scheduledType(schedule, dateStr) {
  const s = normalizeSchedule(schedule);
  return s[dowOf(dateStr)] || REST;
}

// Did the user actually train (a non-empty, logged session) on this date? An
// empty auto-created "today" workout does NOT count as completing a session.
export function trainedTypeOn(history, dateStr) {
  const w = (history ?? []).find(
    (x) => x.date === dateStr && (x.exercises?.length ?? x.setCount ?? 0) > 0,
  );
  return w ? (w.type ?? null) : null;
}

function conflicts(a, b, rules) {
  if (!a || !b) return false;
  if (a === b) return true;
  return rules.conflicts.some(
    ([x, y]) => (x === a && y === b) || (x === b && y === a),
  );
}

// ---- the scheduler ---------------------------------------------------------

// Resolve what to train on `date`, accounting for anchors, catch-up, dropped
// Legs, and conflict spacing. Returns:
//   { type, scheduled, due, adjusted, dropped, reason }
//     type      — suggested type to pre-set (may be REST)
//     scheduled — the raw schedule entry for this weekday
//     due       — true when the pick is a slid-forward (caught-up) session
//     adjusted  — true when the conflict guard changed the pick
//     dropped   — owed types sacrificed this week so far (e.g. ['Legs'])
//     reason    — short human string for the UI / slip footer
export function resolveSession(schedule, history, date, opts = {}) {
  const rules = opts.rules ?? DEFAULT_RULES;
  const s = normalizeSchedule(schedule);
  const scheduled = scheduledType(s, date);
  const start = weekStart(date);

  // This week's planned training queue (Sun → Sat), weekday order.
  const queue = [];
  for (let i = 0; i < 7; i += 1) {
    const cur = addDays(start, i);
    const t = scheduledType(s, cur);
    if (!isRest(t)) queue.push({ date: cur, type: t });
  }

  // Rest days stay rest — no lifting, no catch-up onto them.
  if (isRest(scheduled)) {
    return {
      type: REST,
      scheduled: REST,
      due: false,
      adjusted: false,
      dropped: [],
      reason: 'Rest day',
    };
  }

  // Count sessions already completed earlier this week (FIFO-consume the queue).
  let completedBefore = 0;
  for (let cur = start; cur < date; cur = addDays(cur, 1)) {
    if (trainedTypeOn(history, cur)) completedBefore += 1;
  }

  const owed = queue.slice(Math.min(completedBefore, queue.length));
  if (owed.length === 0) {
    return {
      type: REST,
      scheduled,
      due: false,
      adjusted: false,
      dropped: [],
      reason: 'All sessions done this week',
    };
  }

  // Remaining training slots from `date` to end of week (inclusive).
  let remainingSlots = 0;
  for (let cur = date; cur <= addDays(start, 6); cur = addDays(cur, 1)) {
    if (!isRest(scheduledType(s, cur))) remainingSlots += 1;
  }

  const isDroppable = (t) => rules.droppable.includes(t);
  const nonDrop = owed.filter((q) => !isDroppable(q.type));
  const dropCandidates = owed.filter((q) => isDroppable(q.type));

  // Non-droppable sessions claim slots first; droppable ones keep only the
  // leftover slots (most-overdue first). The rest are dropped this week.
  const slotsForDrop = Math.max(0, remainingSlots - nonDrop.length);
  const keptDrop = dropCandidates.slice(0, slotsForDrop);
  const droppedTypes = dropCandidates.slice(slotsForDrop).map((q) => q.type);

  // Kept sessions in overdue (queue) order — most overdue lands on `date`.
  const keptSet = new Set([...nonDrop, ...keptDrop].map((q) => q.date));
  const kept = owed.filter((q) => keptSet.has(q.date));

  if (kept.length === 0) {
    return {
      type: REST,
      scheduled,
      due: false,
      adjusted: false,
      dropped: droppedTypes,
      reason: droppedTypes.length ? `Dropped ${droppedTypes.join(', ')}` : 'Rest',
    };
  }

  // Conflict guard vs the most recent actually-trained day (look back ≤2 days).
  let lastType = null;
  for (let back = 1; back <= 2 && !lastType; back += 1) {
    lastType = trainedTypeOn(history, addDays(date, -back));
  }

  let pick = kept[0];
  let adjusted = false;
  if (lastType && conflicts(pick.type, lastType, rules)) {
    const alt = kept.slice(1).find((q) => !conflicts(q.type, lastType, rules));
    if (alt) {
      pick = alt;
      adjusted = true;
    }
  }

  const due = pick.date !== date || pick.type !== scheduled;
  let reason = 'On schedule';
  if (adjusted) reason = `Shifted off back-to-back ${lastType}`;
  else if (due) reason = 'Catching up a missed session';
  if (droppedTypes.length) {
    reason += ` · dropped ${droppedTypes.join(', ')}`;
  }

  return {
    type: pick.type,
    scheduled,
    due,
    adjusted,
    dropped: droppedTypes,
    reason,
  };
}
