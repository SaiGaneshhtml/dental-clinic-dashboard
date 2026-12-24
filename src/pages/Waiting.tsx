import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { TREATMENTS, TREATMENT_IDS } from '../clinic/catalog';
import { clinic } from '../clinic/store';
import { newId } from '../clinic/id';
import { CLOSE, OPEN, clock } from '../clinic/time';
import type { TreatmentId } from '../clinic/types';
import { Sheet } from '../components/Sheet';
import { useClinic } from '../hooks/useClinic';
import { useToast } from '../hooks/useToast';

const PARTS: Record<string, [string, number, number]> = { any: ['Any time', OPEN, CLOSE], morning: ['Before 2 pm', OPEN, 840], evening: ['After 4 pm', 960, CLOSE] };

function AddForm({ onClose }: { onClose: () => void }) {
  const patients = useClinic((s) => s.patients), waiting = useClinic((s) => s.waiting), say = useToast();
  const free = patients.filter((p) => !waiting.some((w) => w.patientId === p.id)).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Sheet title="Add to the waiting list" onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget), [, from, to] = PARTS[String(d.get('part'))], patientId = String(d.get('who'));
        clinic.dispatch({ type: 'wait', entry: { id: newId('w'), patientId, treatment: d.get('treatment') as TreatmentId, pain: d.get('pain') === 'on', waited: 0, from, to, travel: Number(d.get('travel')) } });
        say('Added to the waiting list', true); onClose();
      }}>
        <label className="block font-semibold">Patient<select name="who" required className="field"><option value="">Choose a patient</option>{free.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className="block font-semibold">Treatment<select name="treatment" className="field">{TREATMENT_IDS.map((t) => <option key={t} value={t}>{TREATMENTS[t].name}</option>)}</select></label>
        <label className="block font-semibold">Can come<select name="part" className="field">{Object.entries(PARTS).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select></label>
        <label className="block font-semibold">Minutes to reach us<input name="travel" type="number" min="0" max="180" defaultValue="20" required className="field" /></label>
        <label className="flex min-h-11 items-center gap-3 font-semibold"><input name="pain" type="checkbox" className="h-6 w-6 accent-[#E63B2E]" />In pain</label>
        <button className="btn-key w-full">Add to the list</button>
      </form>
    </Sheet>
  );
}

export default function Waiting() {
  const waiting = useClinic((s) => s.waiting), patients = useClinic((s) => s.patients), say = useToast(), [adding, setAdding] = useState(false);
  const list = useMemo(() => [...waiting].sort((a, b) => Number(b.pain) - Number(a.pain) || b.waited - a.waited), [waiting]);
  return (
    <div className="sheet-area mt-4">
      <div className="mb-2 flex flex-wrap items-center gap-3"><h1 className="mr-auto text-3xl">Waiting list</h1><button className="btn-key" onClick={() => setAdding(true)}>Add someone</button></div>
      <p className="mb-5 max-w-2xl text-soft">When a chair opens up, we check who can really come: the treatment fits, the dentist does it, and there is time to travel. Pain goes first, then days waited. The price never counts.</p>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{list.map((w) => <li key={w.id} className={`flex items-start gap-3 rounded-3xl p-4 ${w.pain ? 'bg-alarmtint' : 'bg-tint'}`}>
        <div className="min-w-0 flex-1"><Link to={`/patients/${w.patientId}`} className="text-lg font-semibold underline-offset-4 hover:underline">{patients.find((p) => p.id === w.patientId)?.name}</Link>{w.pain && <strong className="ml-2 text-alarm">In pain</strong>}
          <p className="text-sm">{TREATMENTS[w.treatment].name}, {TREATMENTS[w.treatment].mins} min. {w.waited ? `Waiting ${w.waited} ${w.waited === 1 ? 'day' : 'days'}` : 'Added today'}.</p>
          <p className="text-sm">Free {w.from === OPEN && w.to === CLOSE ? 'any time' : w.from === OPEN ? `until ${clock(w.to)}` : `after ${clock(w.from)}`}, {w.travel} min away.</p></div>
        <button className="min-h-11 px-2 font-semibold underline underline-offset-4" onClick={() => { clinic.dispatch({ type: 'unwait', id: w.id }); say('Taken off the list', true); }}>Remove</button></li>)}</ul>
      {!list.length && <p>Nobody is waiting. Add people who would like an earlier time.</p>}
      {adding && <AddForm onClose={() => setAdding(false)} />}
    </div>
  );
}
