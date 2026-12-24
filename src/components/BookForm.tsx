import { useMemo, useState } from 'react';
import { CHAIRS, TREATMENTS, TREATMENT_IDS, rupees } from '../clinic/catalog';
import { firstFree } from '../clinic/rules';
import { clinic } from '../clinic/store';
import { newId } from '../clinic/id';
import { addDays, clock, niceDay } from '../clinic/time';
import type { Gap, TreatmentId } from '../clinic/types';
import { useClinic } from '../hooks/useClinic';
import { useNow } from '../hooks/useNow';
import { useToast } from '../hooks/useToast';
import { Sheet } from './Sheet';

export function BookForm({ onClose, patientId = '', treatment: first = 'checkup', planId }: { onClose: () => void; patientId?: string; treatment?: TreatmentId; planId?: string }) {
  const patients = useClinic((s) => s.patients), visits = useClinic((s) => s.visits), { desk } = useNow(), say = useToast();
  const [who, setWho] = useState(patientId), [treatment, setTreatment] = useState<TreatmentId>(first);
  const slots = useMemo(() => firstFree(visits, Array.from({ length: 10 }, (_, i) => addDays(desk.day, i)), treatment, desk.from, 6), [visits, desk.day, desk.from, treatment]);
  const sorted = useMemo(() => [...patients].sort((a, b) => a.name.localeCompare(b.name)), [patients]);
  const book = (g: Gap) => {
    const ok = clinic.dispatch({ type: 'book', visit: { id: newId('v'), patientId: who, day: g.day, chair: g.chair, start: g.start, mins: TREATMENTS[treatment].mins, treatment, status: 'booked' } });
    if (!ok) return say('This patient already has a visit at that time.');
    if (planId) clinic.dispatch({ type: 'unplan', patientId: who, id: planId });
    say(`Booked for ${niceDay(g.day, { weekday: 'short', day: 'numeric', month: 'short' })}, ${clock(g.start)}`); onClose();
  };
  return (
    <Sheet title="Book a visit" onClose={onClose}>
      <div className="space-y-4">
        <label className="block font-semibold">Patient<select className="field" value={who} onChange={(e) => setWho(e.target.value)}><option value="">Choose a patient</option>{sorted.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className="block font-semibold">Treatment<select className="field" value={treatment} onChange={(e) => setTreatment(e.target.value as TreatmentId)}>{TREATMENT_IDS.map((t) => <option key={t} value={t}>{TREATMENTS[t].name}, {TREATMENTS[t].mins} min, {rupees(TREATMENTS[t].price)}</option>)}</select></label>
        <fieldset disabled={!who}>
          <legend className="font-semibold">{who ? 'First free times' : 'Choose a patient to see free times'}</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">{slots.map((g) => <button key={g.day + g.chair + g.start} className="min-h-14 rounded-2xl bg-tint px-4 py-2 text-left disabled:opacity-45" onClick={() => book(g)}><strong className="block">{niceDay(g.day, { weekday: 'short', day: 'numeric', month: 'short' })}, {clock(g.start)}</strong><span className="text-sm text-soft">{CHAIRS[g.chair].dentist}</span></button>)}</div>
          {slots.length === 0 && <p className="mt-2 text-soft">Nothing free in the next 10 days. Add this patient to the waiting list.</p>}
        </fieldset>
      </div>
    </Sheet>
  );
}
