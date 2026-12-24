import { useMemo, useState, useTransition } from 'react';
import { CHAIRS, TREATMENTS } from '../clinic/catalog';
import { matchGap } from '../clinic/match';
import { clinic } from '../clinic/store';
import { newId } from '../clinic/id';
import { clock } from '../clinic/time';
import type { Gap } from '../clinic/types';
import { useClinic } from '../hooks/useClinic';
import { useNow } from '../hooks/useNow';
import { useToast } from '../hooks/useToast';

/** Stands in for a text message and its answer. In the sample clinic everybody says yes. */
const ask = () => new Promise<void>((yes) => setTimeout(yes, 1100));

export function GapHelper({ gap }: { gap: Gap }) {
  const waiting = useClinic((s) => s.waiting), visits = useClinic((s) => s.visits), patients = useClinic((s) => s.patients);
  const { today, minute } = useNow(), say = useToast();
  const [asking, start] = useTransition();
  const [asked, setAsked] = useState('');
  const [why, setWhy] = useState(false);
  const now = gap.day === today ? minute : null;
  const { matches, misses } = useMemo(() => matchGap(gap, waiting, visits, now), [gap, waiting, visits, now]);
  const name = (id: string) => patients.find((p) => p.id === id)?.name ?? '';

  const invite = (entryId: string, patientId: string, at: number) => {
    setAsked(entryId);
    start(async () => {
      await ask();
      // The chair may have been taken while we waited, so the rules decide again.
      const ok = clinic.dispatch({ type: 'fill', gap, entryId, start: at, id: newId('f') });
      say(ok ? `${name(patientId)} is coming at ${clock(at)}` : 'That time was just taken. Choose another person or gap.', ok);
    });
  };

  return (
    <section aria-label="Who can fill this gap">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-xl">{matches.length ? `${matches.length === 1 ? 'One person' : `${matches.length} people`} can take ${clock(gap.start)} with ${CHAIRS[gap.chair].short}` : `Nobody waiting fits ${clock(gap.start)} with ${CHAIRS[gap.chair].short}`}</h2>
        {misses.length > 0 && <button className="min-h-11 font-semibold underline decoration-2 underline-offset-4" aria-expanded={why} onClick={() => setWhy(!why)}>{why ? 'Hide' : 'Why not'} the other {misses.length}{why ? '' : '?'}</button>}
      </div>
      {!matches.length && <p className="text-soft">Drag a later visit here on the Schedule page, or book someone new.</p>}
      <ol className="grid gap-3 md:grid-cols-3">
        {matches.slice(0, 3).map((m, i) => (
          <li key={m.entry.id} className={`flex flex-col gap-2 rounded-3xl p-4 ${i === 0 ? 'bg-goodtint' : 'bg-tint'}`}>
            <div className="flex items-center justify-between gap-2"><strong className="text-lg">{name(m.entry.patientId)}</strong>{i === 0 && <span className="rounded-full bg-good px-3 py-0.5 text-sm font-semibold text-sheet">Best fit</span>}</div>
            <p className="text-sm">{TREATMENTS[m.entry.treatment].name} at {clock(m.start)}. {m.reasons.join('. ')}.</p>
            <button className={`mt-auto ${i === 0 ? 'btn-key' : 'btn bg-sheet text-ink'}`} disabled={asking} onClick={() => invite(m.entry.id, m.entry.patientId, m.start)}>{asking && asked === m.entry.id ? 'Asking…' : `Invite ${name(m.entry.patientId).split(' ')[0]}`}</button>
          </li>
        ))}
      </ol>
      {why && <ul className="mt-3 grid gap-x-8 gap-y-1 rounded-3xl bg-tint p-4 sm:grid-cols-2">{misses.map((m) => <li key={m.entry.id}><strong>{name(m.entry.patientId)}</strong> <span className="text-soft">{m.why}</span></li>)}</ul>}
    </section>
  );
}
