// Per-exercise LOGGING TYPE — how a set's `weight` field is interpreted and shown.
// Stored on exercises.log_type (migration 015), default 'weighted' so existing data
// is unchanged. PURE module (no React, no I/O) — all display/seed decisions derive here
// so the UI stays dumb and this stays testable.
//
//   'weighted'    external load (barbell/dumbbell/machine). weight = the load.
//   'bodyweight'  pull-ups / dips / push-ups. weight = ADDED weight (belt/plate), ≥0,
//                 default 0 = pure bodyweight. Shown as "+lb".
//   'assisted'    assisted machine / band. weight = ASSISTANCE removed, ≥0, default 0
//                 = unassisted. Shown as "−lb"; you progress by REDUCING it toward 0.

export const LOG_TYPES = ['weighted', 'bodyweight', 'assisted'];

export const LOG_TYPE_LABELS = {
  weighted: 'Weighted',
  bodyweight: 'Bodyweight',
  assisted: 'Assisted',
};

// Short helper text for the picker so the choice is self-explanatory.
export const LOG_TYPE_HINTS = {
  weighted: 'External load — the weight you lift (barbell, dumbbell, machine).',
  bodyweight: 'Bodyweight move. Optional "+weight" for a belt/plate (0 = just bodyweight).',
  assisted: 'Assisted machine or band. "−weight" is the help; progress by lowering it.',
};

// Any unknown / null / legacy value falls back to 'weighted' (the pre-migration default).
export function normalizeLogType(value) {
  return LOG_TYPES.includes(value) ? value : 'weighted';
}

export function isWeighted(t) {
  return normalizeLogType(t) === 'weighted';
}
export function isBodyweight(t) {
  return normalizeLogType(t) === 'bodyweight';
}
export function isAssisted(t) {
  return normalizeLogType(t) === 'assisted';
}

// Sign prefix for the weight chip's unit label: '' / '+' / '−'.
export function weightSign(t) {
  const n = normalizeLogType(t);
  if (n === 'bodyweight') return '+';
  if (n === 'assisted') return '−';
  return '';
}

// Unit label with the type's sign prefix, e.g. 'lb' / '+lb' / '−lb'.
export function weightFieldLabel(t, unitLabel) {
  return `${weightSign(t)}${unitLabel}`;
}

// Minimum for the weight field. Weighted keeps its configured floor; bodyweight and
// assisted floor at 0 — you can't add/assist a negative amount (0 = BW / unassisted).
export function weightFieldMin(t, weightedMin) {
  return isWeighted(t) ? weightedMin : 0;
}

// Opening weight for a NEW set: weighted uses the smart/last-session default; bodyweight
// and assisted open at 0 (no belt / no assist) rather than a random barbell number.
export function defaultSetWeight(t, smartWeight) {
  return isWeighted(t) ? smartWeight : 0;
}

// Should the RPE-based "add weight next time" nudge show? Not for assisted: there MORE
// weight means MORE assistance (easier), so an "add weight" arrow points the wrong way.
export function showsWeightNudge(t) {
  return !isAssisted(t);
}
