import { useDeferredValue, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { isOn, phaseOf } from '../clinic/rules';
import { age, clock, niceDay } from '../clinic/time';
import { PatientForm } from '../components/PatientForm';
import { useClinic } from '../hooks/useClinic';
import { useNow } from '../hooks/useNow';

export default function Patients() {
  const patients = useClinic((s) => s.patients), visits = useClinic((s) => s.visits), { today, minute } = useNow();
  const [text, setText] = useState(''), [adding, setAdding] = useState(false), q = useDeferredValue(text).trim().toLowerCase();
  const rows = useMemo(() => {
    const next = new Map<string, (typeof visits)[number]>();
    for (const v of visits) if (isOn(v) && phaseOf(v, today, minute) === 'next') { const old = next.get(v.patientId); if (!old || v.day + String(v.start).padStart(4, '0') < old.day + String(old.start).padStart(4, '0')) next.set(v.patientId, v); }
    return [...patients].sort((a, b) => a.name.localeCompare(b.name)).map((p) => ({ p, next: next.get(p.id), decay: Object.values(p.teeth).filter((t) => t.state === 'decay').length }));
  }, [patients, visits, today, minute]);
  const shown = rows.filter(({ p }) => p.name.toLowerCase().includes(q) || p.phone.replace(/\s/g, '').includes(q.replace(/\s/g, '') || '-') || !q);
  return (
    <div className="sheet-area mt-4">
      <div className="mb-5 flex flex-wrap items-center gap-3"><h1 className="mr-auto text-3xl">Patients</h1>
        <input type="search" aria-label="Search by name or phone" placeholder="Name or phone" className="field mt-0 sm:w-64" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn-key" onClick={() => setAdding(true)}>Add patient</button></div>
      <ul className="grid gap-x-10 md:grid-cols-2 xl:grid-cols-3">
        {shown.map(({ p, next, decay }) => (
          <li key={p.id} className="border-b-2 border-line/60"><Link to={`/patients/${p.id}`} className="flex min-h-[4.5rem] items-center gap-3 hover:bg-tint">
            <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-b-[18px] rounded-t-lg bg-tint font-fat text-lg">{p.name[0]}</span>
            <span className="min-w-0 flex-1"><strong className="block truncate">{p.name}, {age(p.born, today)}</strong><span className="block truncate text-sm text-soft">{next ? `${next.day === today ? 'Today' : niceDay(next.day, { weekday: 'short', day: 'numeric', month: 'short' })}, ${clock(next.start)}` : 'No visit planned'}</span></span>
            {decay > 0 && <span className="shrink-0 rounded-full bg-alarmtint px-3 py-1 text-sm font-semibold text-alarm">{decay} to treat</span>}</Link></li>))}
      </ul>
      {!shown.length && <p className="text-soft">Nobody found for “{text}”. Check the spelling or add a new patient.</p>}
      {adding && <PatientForm onClose={() => setAdding(false)} />}
    </div>
  );
}
