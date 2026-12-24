import { useMemo, useRef, useState } from 'react';
import { CHAIRS, CHAIR_IDS, TREATMENTS } from '../clinic/catalog';
import { findGaps, isOn, phaseOf } from '../clinic/rules';
import { clinic } from '../clinic/store';
import { CLOSE, OPEN, addDays, clock, niceDay } from '../clinic/time';
import type { Gap } from '../clinic/types';
import { BookForm } from '../components/BookForm';
import { GapHelper } from '../components/GapHelper';
import { Sheet } from '../components/Sheet';
import { VisitCard } from '../components/VisitCard';
import { useClinic, useHistory } from '../hooks/useClinic';
import { useDragVisit } from '../hooks/useDragVisit';
import { useNow } from '../hooks/useNow';

const pct = (m: number) => `${((m - OPEN) / (CLOSE - OPEN)) * 100}%`, wide = (m: number) => `${(m / (CLOSE - OPEN)) * 100}%`;

export default function Schedule() {
  const { today, minute, desk } = useNow(), [day, setDay] = useState(desk.day), history = useHistory();
  const visits = useClinic((s) => s.visits), patients = useClinic((s) => s.patients);
  const [open, setOpen] = useState<string | null>(null), [booking, setBooking] = useState(false), [gap, setGap] = useState<Gap | null>(null);
  const board = useRef<HTMLDivElement>(null), { ghost, bind } = useDragVisit(board, setOpen);
  const list = useMemo(() => visits.filter((v) => v.day === day && isOn(v)).sort((a, b) => a.start - b.start), [visits, day]);
  const gaps = useMemo(() => (day < today ? [] : findGaps(visits, day, day === today ? minute : OPEN)), [visits, day, today, minute]);
  const names = useMemo(() => new Map(patients.map((p) => [p.id, p.name])), [patients]);
  const hours = Array.from({ length: 11 }, (_, i) => OPEN + i * 60);
  return (
    <div className="sheet-area mt-4">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-3xl">{day === today ? 'Today, ' : ''}{niceDay(day)}</h1>
        <button className="btn-plain" disabled={!history.canUndo} onClick={clinic.undo}>Undo</button>
        <button className="btn-plain" disabled={!history.canRedo} onClick={clinic.redo}>Redo</button>
        <button className="btn-key" onClick={() => setBooking(true)}>Book a visit</button>
      </div>
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Choose a day">
        {Array.from({ length: 10 }, (_, i) => addDays(today, i - 2)).map((d) => {
          const free = d < today ? 0 : findGaps(visits, d, d === today ? minute : OPEN).length;
          return <button key={d} aria-pressed={d === day} onClick={() => setDay(d)} className={`min-h-14 min-w-[6.2rem] flex-1 rounded-2xl px-3 text-left leading-tight ${d === day ? 'bg-key text-onkey' : 'bg-tint'}`}><strong className="block">{niceDay(d, { weekday: 'short', day: 'numeric' })}</strong><span className="text-sm">{d < today ? 'Past' : free ? `${free} ${free === 1 ? 'gap' : 'gaps'}` : 'Full'}</span></button>;
        })}
      </div>

      <div className="hidden lg:block">
        <div className="relative ml-28 h-6 text-sm text-soft" aria-hidden>{hours.map((h) => <span key={h} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: pct(h) }}>{clock(h).replace(':00', '')}</span>)}</div>
        <div className="flex">
          <div className="flex w-28 shrink-0 flex-col justify-around pr-3 font-semibold">{CHAIR_IDS.map((c) => <span key={c}>{CHAIRS[c].short}</span>)}</div>
          <div ref={board} className="relative h-60 flex-1 rounded-[28px] bg-mouth">
            {hours.slice(1, -1).map((h) => <i key={h} className="absolute inset-y-0 w-px bg-white/15" style={{ left: pct(h) }} />)}
            {CHAIR_IDS.map((c) => <span key={c} className="absolute grid place-items-center text-sm font-semibold text-gum" style={{ left: pct(CHAIRS[c].lunch[0]), width: wide(60), top: c === 1 ? 10 : 124, height: 106 }}>Lunch</span>)}
            {gaps.map((g) => <button key={`${g.chair}-${g.start}`} onClick={() => setGap(g)} aria-label={`Free with ${CHAIRS[g.chair].dentist} at ${clock(g.start)}, ${g.mins} minutes. Find someone.`} className="absolute grid animate-gap place-items-center rounded-2xl border-[3px] border-dashed border-[#FFCD29] text-3xl font-semibold text-[#FFCD29]" style={{ left: `calc(${pct(g.start)} + 2px)`, width: `calc(${wide(g.mins)} - 4px)`, top: g.chair === 1 ? 10 : 124, height: 106 }}>+</button>)}
            {day === today && minute > OPEN && minute < CLOSE && <i className="pointer-events-none absolute -inset-y-2 w-1 rounded bg-[#FFCD29]" style={{ left: pct(minute) }} />}
            {list.map((v) => {
              const ph = phaseOf(v, today, minute), held = ghost?.visit.id === v.id, chair = held ? ghost.chair : v.chair, start = held ? ghost.start : v.start, free = ph === 'next';
              return (
                <button key={v.id} {...(free ? bind(v) : { onClick: () => setOpen(v.id) })} title={`${names.get(v.patientId)}, ${TREATMENTS[v.treatment].name}, ${clock(v.start)}`}
                  aria-label={`${names.get(v.patientId)}, ${TREATMENTS[v.treatment].name}, ${clock(v.start)} with ${CHAIRS[v.chair].dentist}${free ? '. Arrow keys move it.' : ''}`}
                  className={`absolute overflow-hidden px-1.5 text-left text-xs leading-tight text-[#2D0E3A] focus-visible:z-20 focus-visible:outline-[#FFCD29] ${chair === 1 ? 'rounded-b-[22px] rounded-t-lg pt-2' : 'rounded-b-lg rounded-t-[22px] pt-4'} ${held ? `z-20 cursor-grabbing shadow-2xl ring-4 ${ghost.why ? 'bg-[#FFC2B8] ring-[#E63B2E]' : 'bg-[#A9F0D3] ring-[#12A384]'}` : `${free ? 'cursor-grab' : ''} ${ph === 'done' ? 'bg-[#CDB9C6]' : ph === 'now' ? 'bg-[#FFE27A]' : v.filled ? 'bg-[#A9F0D3]' : 'bg-white'}`}`}
                  style={{ left: `calc(${pct(start)} + 1.5px)`, width: `calc(${wide(v.mins)} - 3px)`, top: chair === 1 ? 10 : 124, height: 106, touchAction: 'pan-x pan-y' }}>
                  <strong className="block truncate text-[13px]">{names.get(v.patientId)?.split(' ')[0]}</strong><span className="block break-words">{TREATMENTS[v.treatment].name}</span>
                  <span className="mt-1 block font-semibold tabular-nums">{clock(start).slice(0, -3)}</span>
                </button>
              );
            })}
          </div>
        </div>
        <p className="mt-3 h-6 text-soft" aria-live="polite">{ghost ? <span className={`font-semibold ${ghost.why ? 'text-alarm' : 'text-good'}`}>{ghost.why ?? `Drop to move to ${clock(ghost.start)} with ${CHAIRS[ghost.chair].short}`}</span> : 'Drag a white tooth to another time or dentist. Or select it and use the arrow keys.'}</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:hidden">
        {CHAIR_IDS.map((c) => (
          <section key={c} aria-label={CHAIRS[c].dentist}><h2 className="mb-2 text-xl">{CHAIRS[c].dentist}</h2>
            <ul className="space-y-1.5">
              {[...list.filter((v) => v.chair === c).map((v) => ({ at: v.start, v, g: null })), ...gaps.filter((g) => g.chair === c).map((g) => ({ at: g.start, v: null, g }))].sort((a, b) => a.at - b.at).map(({ at, v, g }) => <li key={at}>{v
                ? <button onClick={() => setOpen(v.id)} className={`flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 text-left ${phaseOf(v, today, minute) === 'done' ? 'opacity-60' : ''} ${v.filled ? 'bg-goodtint' : 'bg-tint'}`}><span className="w-20 shrink-0 whitespace-nowrap font-semibold tabular-nums">{clock(at)}</span><span className="min-w-0"><strong className="block truncate">{names.get(v.patientId)}</strong><span className="text-sm text-soft">{TREATMENTS[v.treatment].name}, {v.mins} min</span></span></button>
                : <button onClick={() => setGap(g)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl border-[3px] border-dashed border-alarm px-3 text-left font-semibold text-alarm"><span className="w-20 shrink-0 whitespace-nowrap">{clock(at)}</span>Free for {g!.mins} min. Find someone</button>}</li>)}
            </ul>
          </section>
        ))}
      </div>
      {open && <VisitCard id={open} onClose={() => setOpen(null)} />}
      {booking && <BookForm onClose={() => setBooking(false)} />}
      {gap && gaps.some((g) => g.chair === gap.chair && g.start === gap.start) && <Sheet wide title="Fill the gap" onClose={() => setGap(null)}><GapHelper gap={gap} /></Sheet>}
    </div>
  );
}
