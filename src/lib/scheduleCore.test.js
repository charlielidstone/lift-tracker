import { describe, expect, it } from 'vitest';
import { resolveSession, REST } from './scheduleCore.mjs';

// Charlie's real split, schedule indexed by JS getDay() (0=Sun … 6=Sat):
//   Sun Push · Mon Pull · Tue Legs · Wed Rest · Thu Rest(run) · Fri Upper · Sat Rest
const SPLIT = ['Push', 'Pull', 'Legs', REST, REST, 'Upper', REST];

// A concrete week: Sun 2026-11-29 … Sat 2026-12-05.
const SUN = '2026-11-29';
const MON = '2026-11-30';
const TUE = '2026-12-01';
const WED = '2026-12-02';
const FRI = '2026-12-04';

const done = (date, type) => ({
  date,
  type,
  exercises: [{ exerciseId: 'x', name: 'X' }],
});

describe('resolveSession — on schedule', () => {
  it('Sunday anchors to Push', () => {
    expect(resolveSession(SPLIT, [], SUN).type).toBe('Push');
  });
  it('Monday is Pull when Sunday Push is done', () => {
    const r = resolveSession(SPLIT, [done(SUN, 'Push')], MON);
    expect(r.type).toBe('Pull');
    expect(r.due).toBe(false);
  });
  it('Tuesday keeps Legs when upper days are on track (slot to spare)', () => {
    const hist = [done(SUN, 'Push'), done(MON, 'Pull')];
    const r = resolveSession(SPLIT, hist, TUE);
    expect(r.type).toBe('Legs');
    expect(r.due).toBe(false);
    expect(r.dropped).toEqual([]);
  });
  it('rest day stays rest', () => {
    expect(resolveSession(SPLIT, [], WED).type).toBe(REST);
  });
});

describe('resolveSession — missed Pull (the real case)', () => {
  // Push done Sunday, Pull MISSED Monday.
  const hist = [done(SUN, 'Push')];

  it('slides Pull to Tuesday and drops Legs', () => {
    const r = resolveSession(SPLIT, hist, TUE);
    expect(r.type).toBe('Pull');
    expect(r.due).toBe(true);
    expect(r.dropped).toEqual(['Legs']); // sacrificed to protect the upper days
  });

  it('keeps Upper on its Friday anchor after the Tuesday make-up', () => {
    const r = resolveSession(SPLIT, [done(SUN, 'Push'), done(TUE, 'Pull')], FRI);
    expect(r.type).toBe('Upper');
    expect(r.dropped).toEqual(['Legs']);
  });
});

describe('resolveSession — missed Sunday Push', () => {
  it('moves Push to Monday and drops Legs', () => {
    // Nothing trained this week; Sunday Push was missed.
    const r = resolveSession(SPLIT, [], MON);
    expect(r.type).toBe('Push');
    expect(r.due).toBe(true);
    expect(r.dropped).toEqual(['Legs']);
  });
});

describe('resolveSession — muscle-conflict guard', () => {
  it('avoids an upper-overlap on adjacent training days', () => {
    // Mon Push, Tue Upper, Wed Pull. Missed Monday, trained Push on Tuesday.
    // Wednesday's overdue pick is Tuesday's Upper — but Upper overlaps the Push
    // just trained, so the guard advances to the non-conflicting Pull.
    const s = [REST, 'Push', 'Upper', 'Pull', REST, REST, REST];
    const hist = [done('2026-12-01', 'Push')]; // Push on Tue 2026-12-01
    const r = resolveSession(s, hist, '2026-12-02'); // Wed
    expect(r.type).toBe('Pull');
    expect(r.adjusted).toBe(true);
    expect(r.reason).toMatch(/back-to-back/i);
  });
});
