import { TREATMENTS } from './catalog';
import { isOn, whyNot, type Place } from './rules';
import type { ClinicState, Finding, Gap, Patient, PlanItem, VisitStatus, Visit, WaitEntry } from './types';

export type Action =
  | { type: 'book'; visit: Visit }
  | { type: 'move'; id: string; to: Pick<Place, 'day' | 'chair' | 'start'> }
  | { type: 'status'; id: string; status: Exclude<VisitStatus, 'cancelled'> }
  | { type: 'cancel'; id: string; at: number; surprise?: boolean }
  | { type: 'fill'; gap: Gap; entryId: string; start: number; id: string }
  | { type: 'savePatient'; patient: Patient }
  | { type: 'removePatient'; id: string }
  | { type: 'mark'; patientId: string; tooth: number; finding: Finding }
  | { type: 'plan'; patientId: string; item: PlanItem }
  | { type: 'unplan'; patientId: string; id: string }
  | { type: 'wait'; entry: WaitEntry }
  | { type: 'unwait'; id: string };

const swap = <T extends { id: string }>(list: T[], id: string, change: (x: T) => T) => list.map((x) => (x.id === id ? change(x) : x));

/** Pure: same state and action, same answer. A change that breaks a rule returns the state untouched. */
export function reducer(s: ClinicState, a: Action): ClinicState {
  switch (a.type) {
    case 'book':
      return whyNot(s.visits, a.visit) ? s : { ...s, visits: [...s.visits, a.visit] };
    case 'move': {
      const v = s.visits.find((x) => x.id === a.id);
      if (!v || !isOn(v) || whyNot(s.visits, { ...v, ...a.to })) return s;
      return { ...s, visits: swap(s.visits, a.id, (x) => ({ ...x, ...a.to })) };
    }
    case 'status': {
      const v = s.visits.find((x) => x.id === a.id);
      if (!v || (!isOn(v) && a.status !== 'missed' && whyNot(s.visits, v))) return s;
      return { ...s, visits: swap(s.visits, a.id, (x) => ({ ...x, status: a.status })) };
    }
    case 'cancel': {
      const v = s.visits.find((x) => x.id === a.id);
      if (!v || !isOn(v)) return s;
      return {
        ...s, surprised: s.surprised || !!a.surprise,
        visits: swap(s.visits, a.id, (x) => ({ ...x, status: 'cancelled', cancelledAt: a.at })),
        waiting: s.waiting.filter((w) => w.replaces !== a.id),
      };
    }
    case 'fill': {
      const w = s.waiting.find((x) => x.id === a.entryId);
      if (!w) return s;
      const visits = s.visits.filter((v) => v.id !== w.replaces);
      const visit: Visit = { id: a.id, patientId: w.patientId, day: a.gap.day, chair: a.gap.chair, start: a.start, mins: TREATMENTS[w.treatment].mins, treatment: w.treatment, status: 'confirmed', filled: true };
      if (whyNot(visits, visit)) return s;
      return { ...s, visits: [...visits, visit], waiting: s.waiting.filter((x) => x.id !== w.id) };
    }
    case 'savePatient':
      return { ...s, patients: s.patients.some((p) => p.id === a.patient.id) ? swap(s.patients, a.patient.id, () => a.patient) : [...s.patients, a.patient] };
    case 'removePatient':
      return { ...s, patients: s.patients.filter((p) => p.id !== a.id), visits: s.visits.filter((v) => v.patientId !== a.id), waiting: s.waiting.filter((w) => w.patientId !== a.id) };
    case 'mark':
      return { ...s, patients: swap(s.patients, a.patientId, (p) => ({ ...p, teeth: { ...p.teeth, [a.tooth]: a.finding } })) };
    case 'plan':
      return { ...s, patients: swap(s.patients, a.patientId, (p) => ({ ...p, plan: [...p.plan, a.item] })) };
    case 'unplan':
      return { ...s, patients: swap(s.patients, a.patientId, (p) => ({ ...p, plan: p.plan.filter((i) => i.id !== a.id) })) };
    case 'wait':
      return s.waiting.some((w) => w.id === a.entry.id) ? s : { ...s, waiting: [...s.waiting, a.entry] };
    case 'unwait':
      return { ...s, waiting: s.waiting.filter((w) => w.id !== a.id) };
  }
}
