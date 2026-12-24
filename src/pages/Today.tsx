import { useEffect, useMemo, useState } from 'react';
import { CHAIRS, CHAIR_IDS, TREATMENTS, rupees } from '../clinic/catalog';
import { findGaps, isOn, phaseOf } from '../clinic/rules';
import { pickSurprise } from '../clinic/seed';
import { clinic } from '../clinic/store';
import { clock, niceDay } from '../clinic/time';
import { Eye } from '../components/Eyes';
import { GapHelper } from '../components/GapHelper';
import { Mouth, type MouthTooth } from '../components/Mouth';
import { VisitCard } from '../components/VisitCard';
import { useClinic } from '../hooks/useClinic';
import { useNow } from '../hooks/useNow';

export default function Today() {
  const { today, minute, desk } = useNow();
  const visits = useClinic((s) => s.visits), patients = useClinic((s) => s.patients), surprised = useClinic((s) => s.surprised);
  const [open, setOpen] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  // Only a tooth that is lost while you watch falls out.
  const [since] = useState(() => Date.now());

  // The sample clinic gets one cancellation a day, a moment after the page opens, so there is a problem to solve.
  useEffect(() => {
    if (surprised) return;
    const t = setTimeout(() => {
      const s = clinic.get(), v = pickSurprise(s, new Date());
      if (v) clinic.dispatch({ type: 'cancel', id: v.id, at: Date.now(), surprise: true });
    }, 2200);
    return () => clearTimeout(t);
  }, [surprised]);

  const day = useMemo(() => visits.filter((v) => v.day === desk.day).sort((a, b) => a.start - b.start), [visits, desk.day]);
  const gaps = useMemo(() => findGaps(visits, desk.day, desk.from), [visits, desk.day, desk.from]);
  const names = useMemo(() => new Map(patients.map((p) => [p.id, p.name])), [patients]);
  const teeth: MouthTooth[] = day
    .filter((v) => isOn(v) || (v.cancelledAt ?? 0) > since)
    .map((v) => ({ id: v.id, chair: v.chair, start: v.start, mins: v.mins, treatment: v.treatment, name: names.get(v.patientId)?.split(' ')[0] ?? '', phase: phaseOf(v, today, minute), filled: v.filled, falling: !isOn(v) }));
  const gap = gaps.find((g) => `${g.chair}-${g.start}` === chosen) ?? gaps[0] ?? null;

  const on = day.filter(isOn), left = on.filter((v) => phaseOf(v, today, minute) === 'next');
  const money = on.reduce((sum, v) => sum + TREATMENTS[v.treatment].price, 0), saved = day.filter((v) => v.filled && isOn(v));
  const lost = gaps.length ? day.filter((v) => (v.cancelledAt ?? 0) > since).at(-1) : undefined;
  const when = desk.tomorrow ? 'Tomorrow' : 'Today';
  const headline = gaps.length === 0 ? `${when} is full` : gaps.length === 1 ? `${clock(gaps[0].start)} is empty` : `${gaps.length} gaps ${desk.tomorrow ? 'tomorrow' : 'today'}`;

  return (
    <>
      <div className="mx-auto flex max-w-6xl flex-col items-center px-3 sm:px-6">
        <div className="flex w-full items-center justify-center gap-3 pt-3 sm:h-[6.5rem] sm:pt-2 sm:gap-10">
          <div className="h-12 sm:h-[5.5rem]"><Eye side="left" mood={gaps.length ? 'worried' : 'happy'} /></div>
          <div className="text-center">
            <h1 className="text-[1.7rem] sm:text-5xl" aria-live="polite">{headline}</h1>
            <p className="mt-1 text-sm font-medium sm:text-base">{lost && <strong>{names.get(lost.patientId)} just cancelled. </strong>}{niceDay(desk.day)}. {on.length} visits, {desk.tomorrow ? 'none started' : `${left.length} still to come`}.</p>
          </div>
          <div className="h-12 sm:h-[5.5rem]"><Eye side="right" mood={gaps.length ? 'worried' : 'happy'} /></div>
        </div>
        <Mouth teeth={teeth} gaps={gaps} openGap={gap} minute={desk.tomorrow ? null : minute} onTooth={setOpen} onGap={(g) => setChosen(`${g.chair}-${g.start}`)} label={`${when} as a smile. Each tooth is a visit.`} className="h-auto max-h-[39vh] w-full min-w-0 overflow-hidden" />
        <p className="py-1.5 text-center text-sm font-medium">Each tooth is a visit. Top row: {CHAIRS[1].dentist}. Bottom row: {CHAIRS[2].dentist}.</p>
      </div>
      <div className="sheet-area">
        {gap ? <GapHelper key={`${gap.chair}-${gap.start}-${gap.mins}`} gap={gap} /> : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-goodtint p-5">
            <p className="text-lg"><strong className="text-good">No empty chairs.</strong> {saved.length ? `${saved.length === 1 ? 'One cancelled slot was' : `${saved.length} cancelled slots were`} filled, worth ${rupees(saved.reduce((n, v) => n + TREATMENTS[v.treatment].price, 0))}.` : 'When someone cancels, a tooth falls out and we look for a match.'}</p>
          </div>
        )}
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1fr_auto]">
          {CHAIR_IDS.map((c) => {
            const list = day.filter((v) => v.chair === c && isOn(v) && ['now', 'next'].includes(phaseOf(v, today, minute)));
            return (
              <section key={c} aria-label={CHAIRS[c].dentist} className="min-w-0">
                <h2 className="mb-1 text-xl">{CHAIRS[c].dentist}</h2>
                {list.length === 0 && <p className="text-soft">No more visits {desk.tomorrow ? 'tomorrow' : 'today'}.</p>}
                <ul>{list.slice(0, 5).map((v) => (
                  <li key={v.id} className="border-b-2 border-line/60 last:border-0">
                    <button className="flex min-h-12 w-full items-center gap-3 text-left hover:bg-tint" onClick={() => setOpen(v.id)}>
                      <span className="w-20 shrink-0 whitespace-nowrap font-semibold tabular-nums">{clock(v.start)}</span><span className="min-w-0 flex-1 truncate">{names.get(v.patientId)}</span>
                      <span className="shrink-0 text-sm text-soft">{phaseOf(v, today, minute) === 'now' ? 'In the chair' : TREATMENTS[v.treatment].name}</span>
                    </button>
                  </li>))}
                </ul>
              </section>
            );
          })}
          <dl className="h-fit rounded-3xl bg-tint p-5 lg:w-52">
            <dt className="text-sm text-soft">Planned for {when.toLowerCase()}</dt><dd className="mb-3 font-fat text-3xl">{rupees(money)}</dd>
            <dt className="text-sm text-soft">Not confirmed yet</dt><dd className="font-fat text-3xl">{left.filter((v) => v.status === 'booked').length}</dd>
          </dl>
        </div>
      </div>
      {open && <VisitCard id={open} onClose={() => setOpen(null)} />}
    </>
  );
}
