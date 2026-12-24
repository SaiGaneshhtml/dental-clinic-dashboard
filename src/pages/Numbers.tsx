import { useMemo } from 'react';
import { CHAIRS, CHAIR_IDS, TREATMENTS, TREATMENT_IDS, rupees } from '../clinic/catalog';
import { isOn } from '../clinic/rules';
import { CLOSE, OPEN, addDays, niceDay } from '../clinic/time';
import { Bars } from '../components/Bars';
import { useClinic } from '../hooks/useClinic';
import { useNow } from '../hooks/useNow';

const WORK = CHAIR_IDS.reduce((n, c) => n + (CLOSE - OPEN) - (CHAIRS[c].lunch[1] - CHAIRS[c].lunch[0]), 0);

export default function Numbers() {
  const visits = useClinic((s) => s.visits), { today } = useNow();
  const n = useMemo(() => {
    const past = visits.filter((v) => v.day < today), done = past.filter(isOn), lost = past.filter((v) => !isOn(v));
    const price = (list: typeof visits) => list.reduce((sum, v) => sum + TREATMENTS[v.treatment].price, 0);
    const days = Array.from({ length: 28 }, (_, i) => addDays(today, i - 28)).map((d) => ({ label: niceDay(d, { weekday: 'long', day: 'numeric', month: 'short' }), short: niceDay(d, { day: 'numeric', month: 'short' }), parts: [Math.round((done.filter((v) => v.day === d).reduce((m, v) => m + v.mins, 0) / WORK) * 100)] }));
    const weeks = [4, 3, 2, 1].map((w) => { const a = addDays(today, -7 * w), b = addDays(today, -7 * w + 6), inside = (v: { day: string }) => v.day >= a && v.day <= b; return { label: `Week from ${niceDay(a, { day: 'numeric', month: 'short' })}`, short: niceDay(a, { day: 'numeric', month: 'short' }), parts: [done.filter((v) => v.filled && inside(v)).length, lost.filter(inside).length] }; });
    const kinds = TREATMENT_IDS.map((t) => ({ t, money: price(done.filter((v) => v.treatment === t)) })).sort((a, b) => b.money - a.money);
    return { days, weeks, kinds, use: Math.round(days.reduce((a, d) => a + d.parts[0], 0) / 28), lost: price(lost), won: price(done.filter((v) => v.filled)) };
  }, [visits, today]);
  const most = n.kinds[0]?.money || 1;
  return (
    <div className="sheet-area mt-4">
      <h1 className="text-3xl">Last 28 days</h1>
      <p className="mb-5 mt-1 max-w-3xl text-lg">Chairs were busy <strong>{n.use}%</strong> of the time. Empty slots cost <strong className="text-alarm">{rupees(n.lost)}</strong>, and filling cancelled ones brought back <strong className="text-good">{rupees(n.won)}</strong>.</p>
      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr]">
        <Bars title="How busy the chairs were" note="Share of working time, by day" bars={n.days} series={[{ name: 'Busy', color: 'bg-won' }]} show={(x) => `${x}%`} ceiling={100} every={7} />
        <Bars title="Cancelled slots" note="Filled again, or left empty, by week" bars={n.weeks} series={[{ name: 'Filled', color: 'bg-won' }, { name: 'Left empty', color: 'bg-lost' }]} show={String} />
        <section className="rounded-3xl bg-tint p-5"><h2 className="text-xl">Income by treatment</h2><p className="mb-3 text-sm text-soft">Finished visits</p>
          <ul className="space-y-2">{n.kinds.map((k) => <li key={k.t} className="text-sm"><span className="flex justify-between"><span>{TREATMENTS[k.t].name}</span><strong className="tabular-nums">{rupees(k.money)}</strong></span><i className="mt-0.5 block h-2 rounded-r bg-won" style={{ width: `${(k.money / most) * 100}%` }} /></li>)}</ul></section>
      </div>
      <p className="mt-4 text-sm text-soft">Invented numbers from the sample clinic.</p>
    </div>
  );
}
