import { describe, expect, it } from 'vitest';
import { matchGap } from '../clinic/match';
import { reducer } from '../clinic/reducer';
import { findGaps, firstFree, isOn, phaseOf, suggestFor, whyNot } from '../clinic/rules';
import { pickSurprise, seedClinic } from '../clinic/seed';
import { createClinic } from '../clinic/store';
import { addDays, age, clock, deskDay } from '../clinic/time';
import type { ClinicState, Gap, Visit, WaitEntry } from '../clinic/types';

const DAY = '2026-12-24';
const visit = (o: Partial<Visit> = {}): Visit => ({ id: 'a', patientId: 'p1', day: DAY, chair: 1, start: 600, mins: 40, treatment: 'filling', status: 'booked', ...o });
const wait = (o: Partial<WaitEntry> = {}): WaitEntry => ({ id: 'w', patientId: 'p9', treatment: 'filling', pain: false, waited: 5, from: 600, to: 1200, travel: 10, ...o });
const gap: Gap = { day: DAY, chair: 1, start: 900, mins: 40 };
const state = (o: Partial<ClinicState> = {}): ClinicState => ({ seededFor: DAY, surprised: false, patients: [], visits: [], waiting: [], ...o });

describe('booking rules', () => {
  it('accepts a free place', () => expect(whyNot([], visit())).toBeNull());
  it('refuses two visits in one chair', () => expect(whyNot([visit()], visit({ id: 'b', patientId: 'p2', start: 630 }))).toMatch(/already in that chair/));
  it('lets visits touch', () => expect(whyNot([visit()], visit({ id: 'b', patientId: 'p2', start: 640 }))).toBeNull());
  it('refuses one patient in two chairs', () => expect(whyNot([visit()], visit({ id: 'b', chair: 2, start: 610 }))).toMatch(/other chair/));
  it('refuses lunch', () => expect(whyNot([], visit({ start: 770 }))).toMatch(/lunch/));
  it('refuses closed hours', () => expect(whyNot([], visit({ start: 1180 }))).toMatch(/open from/));
  it('refuses a dentist who does not do it', () => expect(whyNot([], visit({ treatment: 'braces' }))).toMatch(/does not do/));
  it('ignores a cancelled visit', () => expect(whyNot([visit({ status: 'cancelled' })], visit({ id: 'b' }))).toBeNull());
  it('does not let a visit clash with itself', () => expect(whyNot([visit()], visit({ start: 610 }))).toBeNull());
});

describe('gaps', () => {
  it('finds the free time around visits and lunch', () => expect(findGaps([visit()], DAY).filter((g) => g.chair === 1).map((g) => [g.start, g.mins])).toEqual([[640, 140], [840, 360]]));
  it('ignores breathers under 30 minutes', () => expect(findGaps([visit(), visit({ id: 'b', start: 660, mins: 120 })], DAY).filter((g) => g.chair === 1).map((g) => g.start)).toEqual([840]));
  it('does not offer time that has passed', () => expect(findGaps([], DAY, 903)[0].start).toBe(910));
  it('finds first free places in order', () => {
    const f = firstFree([visit()], [DAY, addDays(DAY, 1)], 'braces', 600);
    expect(f.every((g) => g.chair === 2)).toBe(true);
    expect(f[0].day).toBe(DAY);
  });
});

describe('who gets the free chair', () => {
  const names = (w: WaitEntry[], g = gap, minute: number | null = 600) => matchGap(g, w, [], minute).matches.map((m) => m.entry.id);
  it('puts pain before a longer wait', () => expect(names([wait({ id: 'long', waited: 30 }), wait({ id: 'pain', pain: true, waited: 1 })])).toEqual(['pain', 'long']));
  it('then the longer wait', () => expect(names([wait({ id: 'new', waited: 1 }), wait({ id: 'old', waited: 20 })])).toEqual(['old', 'new']));
  it('then the better fit', () => expect(names([wait({ id: 'short', treatment: 'cleaning' }), wait({ id: 'exact' })])).toEqual(['exact', 'short']));
  it('leaves out a treatment that is too long, and says why', () => expect(matchGap(gap, [wait({ treatment: 'rootcanal' })], [], 600).misses[0].why).toBe('Needs 60 minutes, only 40 are free'));
  it('leaves out someone who cannot arrive in time', () => expect(matchGap(gap, [wait({ travel: 30 })], [], 890).misses[0].why).toMatch(/get here/));
  it('starts later when that still fits', () => expect(matchGap({ ...gap, mins: 60 }, [wait({ travel: 20 })], [], 895).matches[0].start).toBe(920));
  it('respects the hours a person is free', () => expect(matchGap(gap, [wait({ from: 1000 })], [], 600).misses[0].why).toBe('Free only after 4:40 pm'));
  it('respects when they must leave', () => expect(matchGap(gap, [wait({ to: 930 })], [], 600).misses[0].why).toBe('Free only until 3:30 pm'));
  it('respects what the dentist does', () => expect(matchGap(gap, [wait({ treatment: 'braces' })], [], 600).misses[0].why).toMatch(/does not do/));
});

describe('changes', () => {
  const base = state({ visits: [visit({ start: 900 }), visit({ id: 'b', patientId: 'p9', day: addDays(DAY, 3) })], waiting: [wait({ replaces: 'b' })] });
  it('cancel frees the chair and fill closes it', () => {
    const cancelled = reducer(base, { type: 'cancel', id: 'a', at: 1 });
    expect(findGaps(cancelled.visits, DAY, 840).find((g) => g.chair === 1)?.start).toBe(840);
    const full = reducer(cancelled, { type: 'fill', gap, entryId: 'w', start: 900, id: 'n' });
    expect(full.visits.find((v) => v.id === 'n')).toMatchObject({ patientId: 'p9', filled: true });
    expect(full.waiting).toHaveLength(0);
    expect(full.visits.some((v) => v.id === 'b')).toBe(false);
  });
  it('refuses to fill a chair someone just took', () => expect(reducer(base, { type: 'fill', gap, entryId: 'w', start: 900, id: 'n' })).toBe(base));
  it('refuses a move onto another visit', () => {
    const s = state({ visits: [visit(), visit({ id: 'b', patientId: 'p2', start: 700 })] });
    expect(reducer(s, { type: 'move', id: 'b', to: { day: DAY, chair: 1, start: 610 } })).toBe(s);
  });
  it('does not bring back a cancelled visit into a taken chair', () => {
    const s = state({ visits: [visit({ status: 'cancelled' }), visit({ id: 'b', patientId: 'p2' })] });
    expect(reducer(s, { type: 'status', id: 'a', status: 'confirmed' })).toBe(s);
  });
  it('undo and redo', () => {
    const c = createClinic(base);
    c.dispatch({ type: 'cancel', id: 'a', at: 1 });
    c.undo(); expect(c.get()).toBe(base);
    c.redo(); expect(c.get().visits[0].status).toBe('cancelled');
    expect(c.canRedo()).toBe(false);
  });
  it('a refused change is not added to undo', () => { const c = createClinic(base); expect(c.dispatch({ type: 'unplan', patientId: 'x', id: 'y' })).toBe(true); expect(createClinic(base).dispatch({ type: 'cancel', id: 'zz', at: 1 })).toBe(false); });
});

describe('sample clinic', () => {
  const days = Array.from({ length: 40 }, (_, i) => new Date(2026, 11, 1 + i));
  it.each([8, 10, 13, 16, 17, 21])('never breaks a rule and always has a cancellation to solve at %i:50', (h) => {
    for (const d of days) {
      const now = new Date(d); now.setHours(h, 50);
      const s = seedClinic(now);
      for (const v of s.visits.filter(isOn)) expect(whyNot(s.visits, v)).toBeNull();
      const v = pickSurprise(s, now);
      expect(v, now.toString()).not.toBeNull();
      expect(findGaps(s.visits, deskDay(now).day, deskDay(now).from), now.toString()).toEqual([]);
    }
  });
});

describe('small things', () => {
  it('shows tomorrow after last call', () => expect(deskDay(new Date(2026, 11, 31, 18, 5))).toMatchObject({ day: '2027-01-01', tomorrow: true }));
  it('knows what is happening now', () => expect([500, 600, 639, 640].map((m) => phaseOf(visit(), DAY, m))).toEqual(['next', 'now', 'now', 'done']));
  it('writes times and ages', () => { expect(clock(750)).toBe('12:30 pm'); expect(age('2000-12-25', DAY)).toBe(25); });
  it('suggests more work for more decay', () => {
    expect(suggestFor({ state: 'decay', surfaces: ['biting'] })).toBe('filling');
    expect(suggestFor({ state: 'decay', surfaces: ['biting', 'left', 'right'] })).toBe('crown');
    expect(suggestFor({ state: 'filled', surfaces: ['biting'] })).toBeNull();
  });
});
