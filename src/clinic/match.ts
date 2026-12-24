import { CHAIRS, TREATMENTS } from './catalog';
import { clock } from './time';
import type { Gap, Visit, WaitEntry } from './types';
import { whyNot } from './rules';

export interface Match { entry: WaitEntry; score: number; start: number; reasons: string[] }
export interface Miss { entry: WaitEntry; why: string }

/**
 * Who should get a free chair?
 *
 * First the hard rules: the treatment fits, this dentist does it, the person is free and can get here in time.
 * Then a score: pain counts most, then days waited, then how little of the gap is left over.
 * The price is never part of the score.
 */
export function matchGap(gap: Gap, waiting: WaitEntry[], visits: Visit[], minute: number | null): { matches: Match[]; misses: Miss[] } {
  const matches: Match[] = [], misses: Miss[] = [];
  const gapEnd = gap.start + gap.mins;
  for (const entry of waiting) {
    const t = TREATMENTS[entry.treatment];
    const soonest = minute === null ? 0 : Math.ceil((minute + entry.travel) / 10) * 10;
    const start = Math.max(gap.start, entry.from, soonest);
    const why =
      !CHAIRS[gap.chair].does.includes(entry.treatment) ? `${CHAIRS[gap.chair].short} does not do this`
      : t.mins > gap.mins ? `Needs ${t.mins} minutes, only ${gap.mins} are free`
      : entry.from + t.mins > gapEnd ? `Free only after ${clock(entry.from)}`
      : Math.min(entry.to, gapEnd) < Math.max(gap.start, entry.from) + t.mins ? `Free only until ${clock(entry.to)}`
      : start + t.mins > Math.min(entry.to, gapEnd) ? `Needs ${entry.travel} minutes to get here`
      : whyNot(visits.filter((v) => v.id !== entry.replaces), { patientId: entry.patientId, day: gap.day, chair: gap.chair, start, mins: t.mins, treatment: entry.treatment });
    if (why) { misses.push({ entry, why }); continue; }
    const left = gap.mins - t.mins;
    const score = (entry.pain ? 45 : 0) + Math.min(entry.waited, 30) + Math.round(25 * (1 - left / gap.mins));
    const reasons = [
      ...(entry.pain ? ['In pain'] : []),
      `Waiting ${entry.waited} ${entry.waited === 1 ? 'day' : 'days'}`,
      left === 0 ? 'Fills it exactly' : `Leaves ${left} min free`,
    ];
    matches.push({ entry, score, start, reasons });
  }
  matches.sort((a, b) => b.score - a.score || b.entry.waited - a.entry.waited);
  return { matches, misses };
}
