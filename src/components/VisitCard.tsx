import { Link } from 'react-router-dom';
import { CHAIRS, TREATMENTS, rupees } from '../clinic/catalog';
import { STEP, phaseOf, whyNot } from '../clinic/rules';
import { clinic } from '../clinic/store';
import { clock, niceDay } from '../clinic/time';
import type { Chair } from '../clinic/types';
import { useClinic } from '../hooks/useClinic';
import { useNow } from '../hooks/useNow';
import { useToast } from '../hooks/useToast';
import { Sheet } from './Sheet';

export function VisitCard({ id, onClose }: { id: string; onClose: () => void }) {
  const visit = useClinic((s) => s.visits.find((v) => v.id === id));
  const patient = useClinic((s) => s.patients.find((p) => p.id === visit?.patientId));
  const { today, minute } = useNow(), say = useToast();
  if (!visit || !patient) return null;
  const t = TREATMENTS[visit.treatment], phase = phaseOf(visit, today, minute), other: Chair = visit.chair === 1 ? 2 : 1;
  const can = (chair: Chair, start: number) => !whyNot(clinic.get().visits, { ...visit, chair, start });
  const move = (chair: Chair, start: number) => { if (clinic.dispatch({ type: 'move', id, to: { day: visit.day, chair, start } })) say(`Moved to ${clock(start)} with ${CHAIRS[chair].short}`, true); };
  const words = { done: 'Finished', now: 'In the chair now', next: visit.status === 'confirmed' ? 'Confirmed' : 'Waiting for the patient to confirm', cancelled: 'Cancelled', missed: 'Did not come' }[phase];
  return (
    <Sheet title={patient.name} onClose={onClose}>
      <p className="text-lg font-semibold">{t.name}, {clock(visit.start)} to {clock(visit.start + visit.mins)}</p>
      <p className="text-soft">{niceDay(visit.day)} with {CHAIRS[visit.chair].dentist}</p>
      <dl className="my-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 rounded-2xl bg-tint p-4">
        <dt className="text-soft">Status</dt><dd className="font-semibold">{words}{visit.filled && ', filled a cancelled slot'}</dd>
        <dt className="text-soft">Phone</dt><dd>{patient.phone}</dd>
        <dt className="text-soft">Health</dt><dd>{patient.health}</dd>
        <dt className="text-soft">Price</dt><dd>{rupees(t.price)}</dd>
      </dl>
      {phase === 'next' && (
        <div className="mb-3 flex flex-wrap gap-2">
          <button className="btn-plain" disabled={!can(visit.chair, visit.start - STEP)} onClick={() => move(visit.chair, visit.start - STEP)}>{STEP} min earlier</button>
          <button className="btn-plain" disabled={!can(visit.chair, visit.start + STEP)} onClick={() => move(visit.chair, visit.start + STEP)}>{STEP} min later</button>
          <button className="btn-plain" disabled={!can(other, visit.start)} onClick={() => move(other, visit.start)}>Move to {CHAIRS[other].short}</button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {phase === 'next' && visit.status === 'booked' && <button className="btn-key" onClick={() => { clinic.dispatch({ type: 'status', id, status: 'confirmed' }); say('Visit confirmed', true); onClose(); }}>Confirm visit</button>}
        {phase === 'next' && <button className="btn-alarm" onClick={() => { clinic.dispatch({ type: 'cancel', id, at: Date.now() }); say(`${patient.name}'s visit is cancelled`, true); onClose(); }}>Cancel visit</button>}
        {(phase === 'done' || phase === 'now') && visit.day === today && <button className="btn-alarm" onClick={() => { clinic.dispatch({ type: 'status', id, status: 'missed' }); say('Marked as did not come', true); onClose(); }}>Did not come</button>}
        <Link className="btn-plain" to={`/patients/${patient.id}`}>Open patient</Link>
      </div>
    </Sheet>
  );
}
