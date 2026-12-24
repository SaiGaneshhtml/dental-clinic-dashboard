import { useDeferredValue, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClinic } from '../hooks/useClinic';
import { Sheet } from './Sheet';

const PAGES = [['Today', '/today'], ['Schedule', '/schedule'], ['Patients', '/patients'], ['Waiting list', '/waiting'], ['Numbers', '/numbers']];

/** Ctrl+K: type, arrow, Enter. The list follows a deferred value, so typing never waits for it. */
export function Finder({ onClose }: { onClose: () => void }) {
  const patients = useClinic((s) => s.patients), go = useNavigate();
  const [text, setText] = useState(''), [at, setAt] = useState(0), q = useDeferredValue(text).trim().toLowerCase();
  const found = useMemo(() => [
    ...PAGES.filter(([n]) => n.toLowerCase().includes(q)).map(([name, to]) => ({ name, to, kind: 'Page' })),
    ...(q ? patients.filter((p) => p.name.toLowerCase().includes(q) || p.phone.replace(/\s/g, '').includes(q.replace(/\s/g, ''))).map((p) => ({ name: p.name, to: `/patients/${p.id}`, kind: 'Patient' })) : []),
  ].slice(0, 8), [patients, q]);
  const pick = Math.min(at, found.length - 1), open = (to: string) => { onClose(); go(to); };
  return (
    <Sheet title="Find" onClose={onClose}>
      <input autoFocus role="combobox" aria-expanded aria-controls="found" aria-activedescendant={found[pick] ? `f${pick}` : undefined} aria-label="Patient name, phone or page" placeholder="Patient name, phone or page" className="field" value={text}
        onChange={(e) => { setText(e.target.value); setAt(0); }}
        onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setAt(Math.min(pick + 1, found.length - 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setAt(Math.max(pick - 1, 0)); } if (e.key === 'Enter' && found[pick]) open(found[pick].to); }} />
      <ul id="found" role="listbox" aria-label="Results" className="mt-3">
        {found.map((f, i) => <li key={f.to} id={`f${i}`} role="option" aria-selected={i === pick} onClick={() => open(f.to)} className={`flex min-h-12 cursor-pointer items-center justify-between rounded-2xl px-4 ${i === pick ? 'bg-tint font-semibold' : ''}`}>{f.name}<span className="text-sm font-normal text-soft">{f.kind}</span></li>)}
      </ul>
      {!found.length && <p className="mt-3 text-soft">No patient or page with that name.</p>}
    </Sheet>
  );
}
