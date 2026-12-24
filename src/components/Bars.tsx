import { useState } from 'react';

export interface Bar { label: string; short?: string; parts: number[] }
interface Props { title: string; note: string; bars: Bar[]; series: { name: string; color: string }[]; show: (n: number) => string; ceiling?: number; every?: number }

/** Columns with a tooltip for mouse, touch and keyboard, and the same numbers as a table. */
export function Bars({ title, note, bars, series, show, ceiling, every = 1 }: Props) {
  const [at, setAt] = useState<number | null>(null), [table, setTable] = useState(false);
  const top = ceiling ?? Math.max(1, ...bars.map((b) => b.parts.reduce((a, n) => a + n, 0))) * 1.12, tip = at === null ? null : bars[at];
  return (
    <figure className="min-w-0 rounded-3xl bg-tint p-5">
      <figcaption className="mb-3 flex items-start justify-between gap-3"><div><h2 className="text-xl">{title}</h2><p className="text-sm text-soft">{note}</p></div><button className="min-h-11 shrink-0 font-semibold underline underline-offset-4" aria-pressed={table} onClick={() => setTable(!table)}>{table ? 'Chart' : 'Table'}</button></figcaption>
      {series.length > 1 && <ul className="mb-2 flex gap-5 text-sm">{series.map((s) => <li key={s.name} className="flex items-center gap-2"><i className={`h-3 w-3 rounded ${s.color}`} />{s.name}</li>)}</ul>}
      {table ? (
        <div className="max-h-56 overflow-auto"><table className="w-full text-left text-sm"><thead><tr><th className="py-1">When</th>{series.map((s) => <th key={s.name} className="text-right">{s.name}</th>)}</tr></thead><tbody>{bars.map((b) => <tr key={b.label} className="border-t border-line"><td className="py-1">{b.label}</td>{b.parts.map((n, i) => <td key={i} className="text-right tabular-nums">{show(n)}</td>)}</tr>)}</tbody></table></div>
      ) : (
        <div className="relative" onPointerLeave={() => setAt(null)}>
          <div className="flex h-44 lg:h-56 items-end border-b border-line">
            {bars.map((b, i) => (
              <button key={b.label} aria-label={`${b.label}: ${b.parts.map((n, j) => `${series[j].name} ${show(n)}`).join(', ')}`} className="flex h-full flex-1 flex-col justify-end px-px sm:px-0.5" onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} onClick={() => setAt(i)}>
                <span className={`mx-auto flex w-full max-w-6 flex-col-reverse gap-0.5 ${at !== null && at !== i ? 'opacity-50' : ''}`} style={{ height: `${(b.parts.reduce((a, n) => a + n, 0) / top) * 100}%` }}>
                  {b.parts.map((n, j) => n > 0 && <i key={j} className={`block w-full rounded-t ${series[j].color}`} style={{ flex: `${n} 1 0` }} />)}
                </span>
              </button>))}
          </div>
          <div className="mt-1 flex text-xs text-soft" aria-hidden>{bars.map((b, i) => <span key={b.label} className="flex-1 whitespace-nowrap text-center">{i % every === 0 ? <span className="inline-block w-0"><span className="inline-block -translate-x-1/2">{b.short ?? b.label}</span></span> : null}</span>)}</div>
          {tip && <div className="pointer-events-none absolute -top-2 z-10 w-max max-w-[14rem] rounded-2xl bg-key px-4 py-2 text-sm text-onkey" style={{ left: `${((at! + 0.5) / bars.length) * 100}%`, transform: `translate(${at! < bars.length / 3 ? '-10%' : at! > (bars.length * 2) / 3 ? '-90%' : '-50%'}, -30%)` }}><strong className="block">{tip.label}</strong>{tip.parts.map((n, j) => <span key={j} className="block">{series[j].name}: {show(n)}</span>)}</div>}
        </div>)}
    </figure>
  );
}
