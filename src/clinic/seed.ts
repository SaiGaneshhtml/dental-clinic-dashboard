import { CHAIRS, CHAIR_IDS, TREATMENTS } from './catalog';
import { matchGap } from './match';
import { isOn } from './rules';
import { CLOSE, OPEN, addDays, dayKey, deskDay, minutesOf } from './time';
import type { Chair, ClinicState, Finding, Patient, TreatmentId, Visit, WaitEntry } from './types';

/** Small seeded generator (mulberry32): the same day always gives the same clinic. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMES = ['Kavya Reddy', 'Rohan Gupta', 'Lakshmi Devi', 'Imran Khan', 'Sneha Patil', 'Vikram Naidu', 'Ananya Iyer', 'Suresh Babu', 'Fatima Begum', 'Kiran Kumar', 'Divya Teja', 'Joseph Mathew', 'Pooja Sharma', 'Ravi Varma', 'Nisha Verma', 'Harish Goud', 'Swathi Rani', 'Aditya Joshi', 'Meghana Das', 'Naveen Chary', 'Zoya Ali', 'Prakash Jain', 'Bhavya Sri', 'Manoj Yadav', 'Tara Menon', 'Gopal Swamy', 'Ishita Roy', 'Sameer Shah', 'Revathi N', 'Arnav Mehta', 'Padma Latha', 'Teja Vardhan', 'Leela Prasad', 'Omkar Rane', 'Hema Rao', 'Farhan Syed', 'Jyothi Priya', 'Karthik Raja', 'Neha Singh', 'Venkat Ramana', 'Asha Pillai', 'Charan Tej', 'Uma Shankar', 'Yusuf Ansari', 'Keerthi Raj', 'Mohan Lal', 'Sirisha K', 'Dev Anand'];
const HEALTH = ['Nothing to note', 'Nothing to note', 'Allergic to penicillin', 'Nothing to note', 'Takes tablets for blood pressure', 'Nervous, likes a slow start', 'Nothing to note', 'Diabetic'];

function patient(i: number, rnd: () => number): Patient {
  const teeth: Record<number, Finding> = {};
  const pick = () => (Math.floor(rnd() * 4) + 1) * 10 + Math.floor(rnd() * 7) + 1;
  for (let n = Math.floor(rnd() * 5); n > 0; n--) {
    const r = rnd();
    teeth[pick()] = r < 0.4 ? { state: 'filled', surfaces: ['biting'] } : r < 0.6 ? { state: 'crown', surfaces: [] } : r < 0.72 ? { state: 'missing', surfaces: [] } : r < 0.8 ? { state: 'rootcanal', surfaces: [] } : { state: 'decay', surfaces: ['biting'] };
  }
  return {
    id: 'p' + (i + 1), name: NAMES[i], phone: `90000 ${String(10001 + i * 37).slice(-5)}`,
    born: `${1958 + Math.floor(rnd() * 52)}-${String(1 + Math.floor(rnd() * 12)).padStart(2, '0')}-${String(1 + Math.floor(rnd() * 28)).padStart(2, '0')}`,
    health: HEALTH[Math.floor(rnd() * HEALTH.length)], teeth, plan: [],
  };
}

const MIX: Record<Chair, TreatmentId[]> = {
  1: ['filling', 'rootcanal', 'checkup', 'crown', 'cleaning', 'filling', 'whitening', 'checkup'],
  2: ['braces', 'extraction', 'cleaning', 'filling', 'checkup', 'braces', 'filling', 'extraction'],
};

/** Packs one chair for one day. `loss` is how often a past slot was lost, `room` how often a future one is still free. */
function pack(day: string, chair: Chair, rnd: () => number, busy: Map<string, [number, number][]>, ids: string[], loss: number, room: number): Visit[] {
  const out: Visit[] = [], [ls, le] = CHAIRS[chair].lunch;
  let at = OPEN, n = 0;
  while (at < CLOSE) {
    if (at >= ls && at < le) { at = le; continue; }
    const wall = at < ls ? ls : CLOSE, left = wall - at;
    if (left < 30) { at = wall; continue; }
    // Choose a treatment that fits, and avoid leaving a crumb of 30 minutes or less that nothing would fill.
    const fits = MIX[chair].filter((t) => { const r = left - TREATMENTS[t].mins; return r >= 0 && (r < 30 ? r <= 0 : true); });
    const options = fits.length ? fits : MIX[chair].filter((t) => TREATMENTS[t].mins <= left);
    const t = options[Math.floor(rnd() * options.length)], mins = TREATMENTS[t].mins;
    if (rnd() < room) { at += mins; continue; }
    const start = at, free = ids.filter((id) => !(busy.get(id) ?? []).some(([s, e]) => s < start + mins && start < e) && (busy.get(id)?.length ?? 0) < 1);
    const pid = free[Math.floor(rnd() * free.length)];
    if (!pid) { at += mins; continue; }
    busy.set(pid, [...(busy.get(pid) ?? []), [start, start + mins]]);
    const lost = rnd() < loss;
    out.push({ id: `${day}-${chair}-${n++}`, patientId: pid, day, chair, start, mins, treatment: t, status: lost ? (rnd() < 0.5 ? 'missed' : 'cancelled') : rnd() < 0.75 ? 'confirmed' : 'booked', ...(loss && !lost && rnd() < 0.07 ? { filled: true } : {}) });
    at += mins;
  }
  return out;
}

const HOUR = 60;
const WAITING: Omit<WaitEntry, 'id' | 'patientId'>[] = [
  { treatment: 'filling', pain: true, waited: 2, from: OPEN, to: CLOSE, travel: 15 },
  { treatment: 'cleaning', pain: false, waited: 19, from: OPEN, to: CLOSE, travel: 10 },
  { treatment: 'checkup', pain: false, waited: 11, from: OPEN, to: CLOSE, travel: 20 },
  { treatment: 'rootcanal', pain: true, waited: 1, from: OPEN, to: CLOSE, travel: 25 },
  { treatment: 'extraction', pain: true, waited: 3, from: 12 * HOUR, to: CLOSE, travel: 20 },
  { treatment: 'braces', pain: false, waited: 9, from: 16 * HOUR, to: CLOSE, travel: 15 },
  { treatment: 'crown', pain: false, waited: 14, from: OPEN, to: 17 * HOUR, travel: 30 },
  { treatment: 'whitening', pain: false, waited: 6, from: 17 * HOUR, to: CLOSE, travel: 40 },
];

export function seedClinic(now: Date): ClinicState {
  const today = dayKey(now);
  const rnd = random(Number(today.replace(/-/g, '')));
  const patients = NAMES.map((_, i) => patient(i, rnd));
  // The patient you can sign in as. Always the same, so the demo has something to show.
  patients[0].teeth = { 16: { state: 'decay', surfaces: ['biting', 'left'] }, 26: { state: 'filled', surfaces: ['biting'] }, 36: { state: 'crown', surfaces: [] }, 45: { state: 'decay', surfaces: ['biting', 'front', 'left', 'right'] }, 28: { state: 'missing', surfaces: [] } };
  patients[0].plan = [{ id: 'plan1', tooth: 45, treatment: 'rootcanal' }, { id: 'plan2', tooth: 16, treatment: 'filling' }];
  const waitIds = patients.slice(-WAITING.length).map((p) => p.id);
  const ids = patients.slice(1).map((p) => p.id).filter((id) => !waitIds.includes(id));

  const visits: Visit[] = [];
  for (let d = -28; d <= 7; d++) {
    const day = addDays(today, d), busy = new Map<string, [number, number][]>();
    const pool = d === 0 || d === 1 ? ids : patients.map((p) => p.id);
    for (const c of CHAIR_IDS) visits.push(...pack(day, c, rnd, busy, pool, d < 0 ? 0.09 : 0, d < 2 ? 0 : 0.12 + d * 0.05));
  }
  // Kavya always has the next good slot on the day the desk is looking at.
  const desk = deskDay(now);
  const mine = visits.find((v) => v.day === desk.day && v.chair === 1 && v.treatment !== 'whitening' && v.start >= desk.from + 60) ?? visits.find((v) => v.day === addDays(desk.day, 1) && v.chair === 1);
  if (mine) {
    const rest = visits.filter((v) => !(v.patientId === 'p1' && v.day >= today));
    visits.length = 0; visits.push(...rest);
    mine.patientId = 'p1'; mine.status = 'booked';
  }
  return { seededFor: today, surprised: false, patients, visits, waiting: WAITING.map((w, i) => ({ ...w, id: 'w' + (i + 1), patientId: waitIds[i] })) };
}

/** Picks the visit whose cancellation shows the app at work: soon, and with several people who could take it. */
export function pickSurprise(s: ClinicState, now: Date): Visit | null {
  const { day, from, tomorrow } = deskDay(now), minute = tomorrow ? null : minutesOf(now);
  const scored = s.visits
    .filter((v) => v.day === day && isOn(v) && v.patientId !== 'p1' && v.start >= from + 40)
    .map((v) => ({ v, n: matchGap({ day, chair: v.chair, start: v.start, mins: v.mins }, s.waiting, s.visits.filter((x) => x.id !== v.id), minute).matches.length }))
    .filter((x) => x.n > 0);
  scored.sort((a, b) => Math.min(b.n, 3) - Math.min(a.n, 3) || a.v.start - b.v.start);
  return scored[0]?.v ?? null;
}
