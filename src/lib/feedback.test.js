import { describe, it, expect } from 'vitest';
import { validateFeedback, FEEDBACK_MAX } from './feedback';

describe('validateFeedback', () => {
  it('rejects empty and whitespace-only input', () => {
    expect(validateFeedback('').ok).toBe(false);
    expect(validateFeedback('   \n\t ').ok).toBe(false);
    expect(validateFeedback(null).ok).toBe(false);
    expect(validateFeedback(undefined).ok).toBe(false);
  });

  it('trims surrounding whitespace into value', () => {
    const r = validateFeedback('  great app  ');
    expect(r.ok).toBe(true);
    expect(r.value).toBe('great app');
  });

  it('accepts text at the max length but rejects over it', () => {
    expect(validateFeedback('a'.repeat(FEEDBACK_MAX)).ok).toBe(true);
    const over = validateFeedback('a'.repeat(FEEDBACK_MAX + 1));
    expect(over.ok).toBe(false);
    expect(over.error).toBe('too-long');
  });
});
