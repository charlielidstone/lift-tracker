// Pure validation for the Settings feedback form. No React, no network — just the
// rule for what counts as a submittable message, so the UI and any test share it.

export const FEEDBACK_MAX = 2000;

// validateFeedback(raw) -> { ok: true, value } | { ok: false, error }
// Trims surrounding whitespace; rejects empty/whitespace-only and over-long text.
export function validateFeedback(raw) {
  const value = (raw ?? '').trim();
  if (!value) return { ok: false, error: 'empty' };
  if (value.length > FEEDBACK_MAX) return { ok: false, error: 'too-long' };
  return { ok: true, value };
}
