import { CHAIRS, CHAIR_IDS, TREATMENTS } from './catalog';
import { CLOSE, OPEN, clock } from './time';
import type { Chair, Finding, Gap, Phase, TreatmentId, Visit } from './types';

/** The shortest treatment. Anything smaller is a breather, not a gap. */
export const SMALLEST_GAP = 30;
export const STEP = 10;

export const isOn = (v: Visit) => v.status === 'booked' || v.status === 'confirmed';
export const endOf = (v: { start: number; mins: number }) => v.start + v.mins;
const overlap = (a: number, b: number, c: number, d: number) => a < d && c < b;

export type Place = { id?: string; patientId?: string; day: string; chair: Chair; start: number; mins: number; treatment: TreatmentId };

/** Says why a visit cannot go somewhere, or null when it can. Every booking and every drag goes through here. */
export function whyNot(visits: Visit[], p: Place): string | null {
  const c = CHAIRS[p.chair], end = p.start + p.mins;
  if (p.start < OPEN || end > CLOSE) return `The clinic is open from ${clock(OPEN)} to ${clock(CLOSE)}.`;
  if (!c.does.includes(p.treatment)) return `${c.dentist} does not do this treatment: ${TREATMENTS[p.treatment].name.toLowerCase()}.`;
  if (overlap(p.start, end, ...c.lunch)) return `${c.dentist} is at lunch then.`;
  const same = visits.filter((v) => v.day === p.day && v.id !== p.id && isOn(v) && overlap(p.start, end, v.start, endOf(v)));
  if (same.some((v) => v.chair === p.chair)) return 'Another visit is already in that chair then.';
  if (p.patientId && same.some((v) => v.patientId === p.patientId)) return 'This patient is in the other chair then.';
  return null;
}

/** Free stretches long enough for a treatment, from `from` until closing. */
export function findGaps(visits: Visit[], day: string, from = OPEN): Gap[] {
  return CHAIR_IDS.flatMap((chair) => {
    const busy: [number, number][] = visits.filter((v) => v.day === day && v.chair === chair && isOn(v)).map((v) => [v.start, endOf(v)]);
    busy.push(CHAIRS[chair].lunch, [CLOSE, CLOSE]);
    busy.sort((a, b) => a[0] - b[0]);
    const gaps: Gap[] = [];
    let at = Math.max(OPEN, Math.ceil(from / STEP) * STEP);
    for (const [s, e] of busy) {
      if (s - at >= SMALLEST_GAP) gaps.push({ day, chair, start: at, mins: s - at });
      at = Math.max(at, e);
    }
    return gaps;
  });
}

export function phaseOf(v: Visit, today: string, minute: number): Phase {
  if (v.status === 'cancelled' || v.status === 'missed') return v.status;
  if (v.day !== today) return v.day < today ? 'done' : 'next';
  return endOf(v) <= minute ? 'done' : v.start <= minute ? 'now' : 'next';
}

/** The first places a treatment could go, soonest first. */
export function firstFree(visits: Visit[], days: string[], treatment: TreatmentId, from: number, limit = 4) {
  const mins = TREATMENTS[treatment].mins;
  return days
    .flatMap((day, i) => findGaps(visits, day, i === 0 ? from : OPEN))
    .filter((g) => g.mins >= mins && CHAIRS[g.chair].does.includes(treatment))
    .sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start)
    .slice(0, limit);
}

/** A starting point from what was marked on the tooth. The dentist decides. */
export function suggestFor(f: Finding | undefined): TreatmentId | null {
  if (f?.state !== 'decay') return null;
  return f.surfaces.length >= 4 ? 'rootcanal' : f.surfaces.length === 3 ? 'crown' : 'filling';
}
