import { describe, it, expect } from 'vitest';
import {
  LOG_TYPES,
  normalizeLogType,
  isWeighted,
  isBodyweight,
  isAssisted,
  weightSign,
  weightFieldLabel,
  weightFieldMin,
  defaultSetWeight,
  showsWeightNudge,
} from './logType';

describe('normalizeLogType', () => {
  it('passes through the three known types', () => {
    for (const t of LOG_TYPES) expect(normalizeLogType(t)).toBe(t);
  });
  it('falls back to weighted for null/undefined/unknown/legacy', () => {
    expect(normalizeLogType(null)).toBe('weighted');
    expect(normalizeLogType(undefined)).toBe('weighted');
    expect(normalizeLogType('')).toBe('weighted');
    expect(normalizeLogType('cardio')).toBe('weighted');
    expect(normalizeLogType(42)).toBe('weighted');
  });
});

describe('type predicates', () => {
  it('identify each type (and treat unknown as weighted)', () => {
    expect(isWeighted('weighted')).toBe(true);
    expect(isWeighted(null)).toBe(true); // unknown → weighted
    expect(isBodyweight('bodyweight')).toBe(true);
    expect(isBodyweight('weighted')).toBe(false);
    expect(isAssisted('assisted')).toBe(true);
    expect(isAssisted('bodyweight')).toBe(false);
  });
});

describe('weightSign / weightFieldLabel', () => {
  it('no sign for weighted, + for bodyweight, − for assisted', () => {
    expect(weightSign('weighted')).toBe('');
    expect(weightSign('bodyweight')).toBe('+');
    expect(weightSign('assisted')).toBe('−');
  });
  it('prefixes the unit label', () => {
    expect(weightFieldLabel('weighted', 'lb')).toBe('lb');
    expect(weightFieldLabel('bodyweight', 'lb')).toBe('+lb');
    expect(weightFieldLabel('assisted', 'kg')).toBe('−kg');
    expect(weightFieldLabel(null, 'lb')).toBe('lb'); // unknown → weighted
  });
});

describe('weightFieldMin', () => {
  it('keeps the weighted floor but clamps bodyweight/assisted to 0', () => {
    expect(weightFieldMin('weighted', 0)).toBe(0);
    expect(weightFieldMin('weighted', 5)).toBe(5);
    expect(weightFieldMin('bodyweight', 5)).toBe(0);
    expect(weightFieldMin('assisted', 5)).toBe(0);
  });
});

describe('defaultSetWeight', () => {
  it('uses the smart default for weighted, 0 for bodyweight/assisted', () => {
    expect(defaultSetWeight('weighted', 135)).toBe(135);
    expect(defaultSetWeight('bodyweight', 135)).toBe(0);
    expect(defaultSetWeight('assisted', 135)).toBe(0);
    expect(defaultSetWeight(null, 135)).toBe(135); // unknown → weighted
  });
});

describe('showsWeightNudge', () => {
  it('shows for weighted + bodyweight, hides for assisted (inverted direction)', () => {
    expect(showsWeightNudge('weighted')).toBe(true);
    expect(showsWeightNudge('bodyweight')).toBe(true);
    expect(showsWeightNudge('assisted')).toBe(false);
    expect(showsWeightNudge(null)).toBe(true);
  });
});
