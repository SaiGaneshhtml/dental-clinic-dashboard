import { useMemo, useState } from 'react';
import { CHAIRS, TREATMENTS, rupees, toothName } from '../clinic/catalog';
import { isOn, phaseOf } from '../clinic/rules';
import { clinic } from '../clinic/store';
import { newId } from '../clinic/id';
import { clock, niceDay } from '../clinic/time';
import { Sheet } from '../components/Sheet';
import { ToothChart } from '../components/ToothChart';
import { useClinic } from '../hooks/useClinic';
import { useNow } from '../hooks/useNow';
import { useSession } from '../hooks/useSession';
import { useToast } from '../hooks/useToast';

export default function MySmile() {
  const { session } = useSession(), id = session?.patientId ?? '', say = useToast(), { today, minute } = useNow(), [asking, setAsking] = useState(false);
  const patient = useClinic((s) => s.patients.find((p) => p.id === id)), visits = useClinic((s) => s.visits), entry = useClinic((s) => s.waiting.find((w) => w.patientId === id));
  const mine = useMemo(() => visits.filter((v) => v.patientId === id).sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start), [visits, id]);
  if (!patient) return <div className="sheet-area mt-4"><h1 className="text-3xl">The clinic has no record for you</h1><p className="mt-2">It may have been removed in the sample clinic. Switch to the front desk and undo it.</p></div>;
  const next = mine.find((v) => isOn(v) && phaseOf(v, today, minute) !== 'done'), past = mine.filter((v) => isOn(v) && phaseOf(v, today, minute) === 'done').reverse();
  const cost = patient.plan.reduce((n, i) => n + TREATMENTS[i.treatment].price, 0);
  const sooner = () => {
    if (!next) return;
    if (entry) { clinic.dispatch({ type: 'unwait', id: entry.id }); return say('We will keep your visit as it is'); }
    clinic.dispatch({ type: 'wait', entry: { id: newId('w'), patientId: id, treatment: next.treatment, pain: false, waited: 0, from: 600, to: 1200, travel: 20, replaces: next.id } });
    say('We will call you if an earlier time opens');
  };
  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-4 sm:px-6">
      <h1 className="text-4xl">Hi {patient.name.split(' ')[0]}</h1>
      <section aria-label="Next visit" className="mt-4 rounded-[32px] bg-sheet p-6 sm:p-8">
        {next ? <>
          <p className="font-fat text-3xl sm:text-4xl">{next.day === today ? 'Today' : niceDay(next.day)}, {clock(next.start)}</p>
          <p className="mt-2 text-lg">{TREATMENTS[next.treatment].name} with {CHAIRS[next.chair].dentist}, {next.mins} minutes, {rupees(TREATMENTS[next.treatment].price)}. {TREATMENTS[next.treatment].plain}</p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {next.status === 'booked' ? <button className="btn-key" onClick={() => { clinic.dispatch({ type: 'status', id: next.id, status: 'confirmed' }); say('Thank you, see you then'); }}>I will be there</button> : <span className="rounded-full bg-goodtint px-5 py-2.5 font-semibold text-good">You are confirmed</span>}
            <button className="btn-alarm" onClick={() => setAsking(true)}>I cannot come</button>
            <button className="btn-plain" aria-pressed={!!entry} onClick={sooner}>{entry ? 'On the list for an earlier time' : 'Tell me if an earlier time opens'}</button>
          </div></> : <><p className="font-fat text-3xl">No visit planned</p><p className="mt-2 text-lg">Call the front desk to book your next one.</p></>}
      </section>
      <div className="mt-5 grid gap-5 md:grid-cols-[1.7fr_1fr]">
        <section className="min-w-0 rounded-[32px] bg-sheet p-5 sm:p-7"><h2 className="mb-3 text-2xl">Your teeth</h2><ToothChart teeth={patient.teeth} /><p className="mt-2 text-sm text-soft">Brown spot: needs care. Blue: filled. Yellow: crown. Red line: root canal done. Dashed: missing.</p></section>
        <section className="rounded-[32px] bg-sheet p-5 sm:p-7"><h2 className="mb-1 text-2xl">What comes next</h2>
          {patient.plan.length ? <><ul>{patient.plan.map((i) => <li key={i.id} className="border-b-2 border-line/60 py-2"><p className="flex justify-between gap-3 font-semibold"><span>{TREATMENTS[i.treatment].name}</span><span>{rupees(TREATMENTS[i.treatment].price)}</span></p><p className="text-sm text-soft">{i.tooth && `${toothName(i.tooth)}. `}{TREATMENTS[i.treatment].plain}</p></li>)}</ul><p className="mt-3 flex justify-between text-lg font-semibold"><span>Total</span><span>{rupees(cost)}</span></p></> : <p>Nothing. Keep brushing.</p>}
          {past.length > 0 && <><h2 className="mb-1 mt-6 text-2xl">Past visits</h2><ul>{past.slice(0, 4).map((v) => <li key={v.id} className="flex justify-between py-1"><span>{niceDay(v.day, { day: 'numeric', month: 'long' })}</span><span className="text-soft">{TREATMENTS[v.treatment].name}</span></li>)}</ul></>}
        </section>
      </div>
      {asking && next && <Sheet title="Cancel this visit?" onClose={() => setAsking(false)}><p className="mb-5">We will offer {clock(next.start)} to someone who is waiting.</p><div className="flex flex-wrap gap-2"><button className="btn-alarm" onClick={() => { clinic.dispatch({ type: 'cancel', id: next.id, at: Date.now() }); setAsking(false); say('Your visit is cancelled'); }}>Cancel my visit</button><button className="btn-plain" onClick={() => setAsking(false)}>Keep it</button></div></Sheet>}
    </div>
  );
}
