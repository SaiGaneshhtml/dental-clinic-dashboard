import { LOWER, UPPER, kindOf, toothName, type ToothKind } from '../clinic/catalog';
import type { Finding, Surface, ToothState } from '../clinic/types';

const STATE_WORDS: Record<ToothState, string> = { healthy: 'healthy', decay: 'decay', filled: 'filled', crown: 'crown', rootcanal: 'root canal done', missing: 'missing' };
const PAINT: Record<ToothState, string> = { healthy: '#FFFFFF', decay: '#FFFFFF', filled: '#FFFFFF', crown: '#FFCD29', rootcanal: '#FFFFFF', missing: 'none' };
const W: Record<ToothKind, number> = { incisor: 34, canine: 36, premolar: 38, molar: 52 };
/** Roots up, crown down, as in the upper jaw. The lower jaw is the same drawing turned over. */
const ROOT: Record<ToothKind, string> = {
  incisor: 'M8,46 Q12,8 17,4 Q22,8 26,46Z', canine: 'M8,46 Q12,2 18,-4 Q24,2 28,46Z', premolar: 'M7,46 Q9,12 15,8 Q19,24 23,8 Q29,12 31,46Z', molar: 'M6,46 Q4,12 13,8 Q20,14 21,34 Q26,2 31,34 Q32,14 39,8 Q48,12 46,46Z',
};
const CROWN: Record<ToothKind, string> = {
  incisor: 'M5,46 Q17,38 29,46 L31,82 Q17,90 3,82Z', canine: 'M5,46 Q18,38 31,46 L33,74 Q24,84 18,92 Q12,84 3,74Z', premolar: 'M4,46 Q19,38 34,46 L36,76 Q32,86 26,84 Q19,78 12,84 Q6,86 2,76Z', molar: 'M4,46 Q26,38 48,46 L50,76 Q46,88 38,85 Q32,80 26,86 Q20,80 14,85 Q6,88 2,76Z',
};

function Tooth({ tooth, finding, selected, flip, onPick }: { tooth: number; finding?: Finding; selected: boolean; flip: boolean; onPick?: (t: number) => void }) {
  const kind = kindOf(tooth), state = finding?.state ?? 'healthy', w = W[kind], label = `Tooth ${tooth}, ${toothName(tooth).toLowerCase()}, ${STATE_WORDS[state]}`;
  const art = (
    <svg viewBox={`-3 -8 ${w + 6} 106`} aria-hidden className="h-full w-full overflow-visible">
      <g transform={flip ? 'translate(0 90) scale(1 -1)' : undefined} stroke={state === 'missing' ? 'rgb(var(--soft))' : '#5A0F2B'} strokeWidth="2.6" strokeLinejoin="round" strokeDasharray={state === 'missing' ? '5 5' : undefined}>
        <path d={ROOT[kind]} fill={state === 'missing' ? 'none' : '#FFE9C2'} />
        {state === 'rootcanal' && <path d={`M${w / 2},12V56`} stroke="#E63B2E" strokeWidth="5" strokeLinecap="round" />}
        <path d={CROWN[kind]} fill={PAINT[state]} />
        {state === 'decay' && <path d={`M${w / 2 - 8},66q-2,-9 8,-9t9,8q0,9 -8,9t-9,-8z`} fill="#7A2B12" stroke="none" />}
        {state === 'filled' && <rect x={w / 2 - 8} y="58" width="16" height="15" rx="5" fill="#6FA8FF" stroke="none" />}
      </g>
    </svg>
  );
  const box = `flex h-20 min-w-0 flex-col items-center rounded-xl p-0.5 sm:h-24 ${selected ? 'bg-[#FFCD29] text-[#2D0E3A]' : ''}`, number = <span className="text-xs font-semibold tabular-nums">{tooth}</span>;
  const body = <>{!flip && number}<span className="min-h-0 w-full flex-1">{art}</span>{flip && number}</>;
  return onPick
    ? <button type="button" aria-label={label} aria-pressed={selected} onClick={() => onPick(tooth)} className={`${box} hover:bg-tint`} style={{ flex: `${w} 1 0` }}>{body}</button>
    : <span role="img" aria-label={label} className={box} style={{ flex: `${w} 1 0` }}>{body}</span>;
}

/** All 32 teeth as the dentist sees them. On a phone each jaw becomes two rows, so a finger can still hit a tooth. */
export function ToothChart({ teeth, selected, onPick }: { teeth: Record<number, Finding>; selected?: number | null; onPick?: (t: number) => void }) {
  const row = (list: number[], flip: boolean) => (
    <div className="flex flex-col sm:flex-row">
      {[list.slice(0, 8), list.slice(8)].map((half, i) => <div key={i} className={`flex flex-1 ${i ? 'border-line sm:border-l-2 sm:pl-1' : 'sm:pr-1'}`}>{half.map((t) => <Tooth key={t} tooth={t} finding={teeth[t]} selected={selected === t} flip={flip} onPick={onPick} />)}</div>)}
    </div>
  );
  return <div role="group" aria-label="Tooth chart" className="space-y-2">{row(UPPER, false)}<div className="h-0.5 rounded bg-line" />{row(LOWER, true)}</div>;
}

const AREAS: { id: Surface; name: string; d: string; dot: [number, number] }[] = [
  { id: 'front', name: 'Front side', d: 'M10,10H150L112,48H48Z', dot: [80, 30] },
  { id: 'right', name: 'Right side', d: 'M150,10V150L112,112V48Z', dot: [131, 80] },
  { id: 'back', name: 'Back side', d: 'M150,150H10L48,112H112Z', dot: [80, 131] },
  { id: 'left', name: 'Left side', d: 'M10,150V10L48,48V112Z', dot: [29, 80] },
  { id: 'biting', name: 'Biting side', d: 'M48,48H112V112H48Z', dot: [80, 80] },
];
/** One tooth seen from above, with its five sides. Dentists record decay by side. */
export function Sides({ value, onToggle }: { value: Surface[]; onToggle: (s: Surface) => void }) {
  return (
    <svg viewBox="0 0 160 160" role="group" aria-label="Sides with decay" className="h-40 w-40 shrink-0">
      <clipPath id="round"><rect x="10" y="10" width="140" height="140" rx="40" /></clipPath>
      <g clipPath="url(#round)" stroke="#5A0F2B" strokeWidth="4">
        {AREAS.map((a) => { const on = value.includes(a.id); return (
          <g key={a.id} role="checkbox" aria-checked={on} aria-label={a.name} tabIndex={0} className="group cursor-pointer" onClick={() => onToggle(a.id)} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onToggle(a.id); } }}>
            <path d={a.d} className={`group-focus-visible:fill-[#FFCD29] ${on ? 'fill-[#C97A4A]' : 'fill-white group-hover:fill-[#FFF1B8]'}`} />
            {on && <circle cx={a.dot[0]} cy={a.dot[1]} r="11" fill="#7A2B12" stroke="none" />}
          </g>); })}
      </g>
      <rect x="10" y="10" width="140" height="140" rx="40" fill="none" stroke="#5A0F2B" strokeWidth="5" />
    </svg>
  );
}
