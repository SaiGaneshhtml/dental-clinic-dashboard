import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { TREATMENTS, TREATMENT_IDS, rupees, toothName } from '../clinic/catalog';
import { phaseOf, suggestFor } from '../clinic/rules';
import { clinic } from '../clinic/store';
import { newId } from '../clinic/id';
import { age, clock, niceDay } from '../clinic/time';
import type { Finding, PlanItem, Surface, ToothState, TreatmentId } from '../clinic/types';
import { BookForm } from '../components/BookForm';
import { PatientForm } from '../components/PatientForm';
import { Sheet } from '../components/Sheet';
import { Sides, ToothChart } from '../components/ToothChart';
import { useClinic } from '../hooks/useClinic';
import { useFiles, type StoredFile } from '../hooks/useFiles';
import { useNow } from '../hooks/useNow';
import { useSession } from '../hooks/useSession';
import { useToast } from '../hooks/useToast';

const STATES: [ToothState, string][] = [['healthy', 'Healthy'], ['decay', 'Decay'], ['filled', 'Filled'], ['crown', 'Crown'], ['rootcanal', 'Root canal'], ['missing', 'Missing']];

function Files({ owner }: { owner: string }) {
  const { files, problem, add, remove } = useFiles(owner);
  const show = (f: StoredFile) => { const url = URL.createObjectURL(f.blob), a = document.createElement('a'); a.href = url; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
  return (
    <section><h2 className="mb-2 text-xl">X-rays and files</h2>
      <ul>{files.map((f) => <li key={f.id} className="flex min-h-11 items-center gap-3"><button className="min-w-0 flex-1 truncate text-left font-semibold underline underline-offset-4" onClick={() => show(f)}>{f.name}</button><button className="min-h-11 px-2 text-alarm" onClick={() => remove(f.id)}>Remove</button></li>)}</ul>
      <label className="btn-plain mt-1 cursor-pointer focus-within:outline focus-within:outline-[3px]">Add a file<input type="file" multiple className="sr-only" onChange={(e) => { if (e.target.files?.length) void add(e.target.files); e.target.value = ''; }} /></label>
      {problem && <p className="mt-2 text-alarm">{problem}</p>}
    </section>
  );
}

export default function PatientPage() {
  const { id = '' } = useParams(), go = useNavigate(), say = useToast(), { session } = useSession(), { today, minute } = useNow();
  const patient = useClinic((s) => s.patients.find((p) => p.id === id)), visits = useClinic((s) => s.visits);
  const [tooth, setTooth] = useState<number | null>(() => Number(Object.entries(patient?.teeth ?? {}).filter(([, f]) => f.state === 'decay').at(-1)?.[0]) || null), [editing, setEditing] = useState(false), [removing, setRemoving] = useState(false), [booking, setBooking] = useState<PlanItem | 'any' | null>(null), [extra, setExtra] = useState<TreatmentId>('cleaning');
  const past = useMemo(() => visits.filter((v) => v.patientId === id).sort((a, b) => b.day.localeCompare(a.day) || b.start - a.start), [visits, id]);
  if (!patient) return <div className="sheet-area mt-4 space-y-4"><h1 className="text-3xl">This patient is not in the list</h1><Link className="btn-key" to="/patients">See all patients</Link></div>;

  const doctor = session?.role === 'dentist', finding: Finding = (tooth && patient.teeth[tooth]) || { state: 'healthy', surfaces: [] };
  const mark = (f: Finding) => tooth && clinic.dispatch({ type: 'mark', patientId: id, tooth, finding: f });
  const toggle = (s: Surface) => { const surfaces = finding.surfaces.includes(s) ? finding.surfaces.filter((x) => x !== s) : [...finding.surfaces, s]; mark({ state: surfaces.length ? 'decay' : 'healthy', surfaces }); };
  const plan = (treatment: TreatmentId, t: number | null) => { clinic.dispatch({ type: 'plan', patientId: id, item: { id: newId('i'), tooth: t, treatment } }); say(`${TREATMENTS[treatment].name} added to the plan`, true); };
  const idea = suggestFor(finding), planned = patient.plan.some((i) => i.tooth === tooth);
  return (
    <div className="sheet-area mt-4">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="mr-auto"><h1 className="text-3xl">{patient.name}</h1><p className="text-soft">{age(patient.born, today)} years, {patient.phone}. <strong className={patient.health === 'Nothing to note' ? 'font-normal' : 'text-alarm'}>{patient.health}.</strong></p></div>
        <button className="btn-plain" onClick={() => setEditing(true)}>Edit</button><button className="btn-alarm" onClick={() => setRemoving(true)}>Remove</button><button className="btn-key" onClick={() => setBooking('any')}>Book a visit</button>
      </div>
      <div className="grid gap-8 xl:grid-cols-[1fr_22rem]">
        <section aria-label="Teeth" className="min-w-0">
          <ToothChart teeth={patient.teeth} selected={tooth} onPick={setTooth} />
          <p className="mt-2 text-sm text-soft">Brown spot: decay. Blue: filled. Yellow: crown. Red line: root canal done. Dashed: missing.</p>
          <div className="mt-4 rounded-3xl bg-tint p-5">
            {!tooth ? <p className="font-semibold">{doctor ? 'Choose a tooth to record what you see.' : 'Choose a tooth to see its notes. Only the dentist can change the chart.'}</p> : (
              <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
                {doctor && <Sides value={finding.surfaces} onToggle={toggle} />}
                <div className="min-w-0 flex-1 basis-72">
                  <h2 className="text-xl">Tooth {tooth}, {toothName(tooth).toLowerCase()}</h2>
                  {doctor ? <div role="radiogroup" aria-label="Condition" className="mt-2 flex flex-wrap gap-2">{STATES.map(([s, n]) => <button key={s} role="radio" aria-checked={finding.state === s} onClick={() => mark({ state: s, surfaces: s === 'decay' ? (finding.surfaces.length ? finding.surfaces : ['biting']) : [] })} className={`min-h-11 rounded-full px-4 font-semibold ${finding.state === s ? 'bg-key text-onkey' : 'bg-sheet'}`}>{n}</button>)}</div>
                    : <p className="mt-1">{STATES.find(([s]) => s === finding.state)?.[1]}{finding.surfaces.length ? `, on ${finding.surfaces.length} of 5 sides` : ''}.</p>}
                  {doctor && idea && !planned && <p className="mt-3 flex flex-wrap items-center gap-3">Decay on {finding.surfaces.length} of 5 sides. Usual treatment: {TREATMENTS[idea].name.toLowerCase()}.<button className="btn-key" onClick={() => plan(idea, tooth)}>Add to plan</button></p>}
                </div>
              </div>)}
          </div>
        </section>
        <div className="space-y-7">
          <section><h2 className="mb-1 text-xl">Treatment plan</h2>
            {patient.plan.length === 0 && <p className="text-soft">Nothing planned.</p>}
            <ul>{patient.plan.map((i) => <li key={i.id} className="flex items-center gap-2 border-b-2 border-line/60 py-1.5"><span className="min-w-0 flex-1"><strong>{TREATMENTS[i.treatment].name}</strong>{i.tooth && `, tooth ${i.tooth}`}<span className="block text-sm text-soft">{rupees(TREATMENTS[i.treatment].price)}</span></span><button className="min-h-11 px-2 font-semibold underline underline-offset-4" onClick={() => setBooking(i)}>Book</button><button className="min-h-11 px-2" aria-label={`Remove ${TREATMENTS[i.treatment].name} from the plan`} onClick={() => { clinic.dispatch({ type: 'unplan', patientId: id, id: i.id }); say('Removed from the plan', true); }}>✕</button></li>)}</ul>
            {patient.plan.length > 0 && <p className="mt-2 flex justify-between font-semibold"><span>Total</span><span>{rupees(patient.plan.reduce((n, i) => n + TREATMENTS[i.treatment].price, 0))}</span></p>}
            {doctor && <div className="mt-3 flex gap-2"><select aria-label="Treatment to add" className="field mt-0" value={extra} onChange={(e) => setExtra(e.target.value as TreatmentId)}>{TREATMENT_IDS.map((t) => <option key={t} value={t}>{TREATMENTS[t].name}</option>)}</select><button className="btn-plain" onClick={() => plan(extra, null)}>Add</button></div>}
          </section>
          <Files key={id} owner={id} />
          <section><h2 className="mb-1 text-xl">Visits</h2><ul className="space-y-1">{past.slice(0, 6).map((v) => <li key={v.id} className="flex justify-between gap-3"><span>{niceDay(v.day, { day: 'numeric', month: 'short' })}, {clock(v.start)}</span><span className="text-right text-soft">{TREATMENTS[v.treatment].name}, {{ done: 'done', now: 'now', next: 'planned', cancelled: 'cancelled', missed: 'missed' }[phaseOf(v, today, minute)]}</span></li>)}</ul>{!past.length && <p className="text-soft">No visits yet.</p>}</section>
        </div>
      </div>
      {editing && <PatientForm patient={patient} onClose={() => setEditing(false)} />}
      {booking && <BookForm patientId={id} treatment={booking === 'any' ? 'checkup' : booking.treatment} planId={booking === 'any' ? undefined : booking.id} onClose={() => setBooking(null)} />}
      {removing && <Sheet title={`Remove ${patient.name}?`} onClose={() => setRemoving(false)}><p className="mb-5">This also removes the visits and the place on the waiting list. You can undo it right after.</p><button className="btn-alarm" onClick={() => { go('/patients'); clinic.dispatch({ type: 'removePatient', id }); say(`${patient.name} removed`, true); }}>Remove patient</button></Sheet>}
    </div>
  );
}
