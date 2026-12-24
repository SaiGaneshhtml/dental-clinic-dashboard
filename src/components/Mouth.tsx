import type { KeyboardEvent } from 'react';
import { CHAIRS, CHAIR_IDS, TREATMENTS } from '../clinic/catalog';
import { CLOSE, OPEN, clock } from '../clinic/time';
import type { Chair, Gap, Phase } from '../clinic/types';

export interface MouthTooth { id: string; chair: Chair; start: number; mins: number; name: string; treatment?: keyof typeof TREATMENTS; phase: Phase; filled?: boolean; falling?: boolean }
interface Props { teeth: MouthTooth[]; gaps: Gap[]; minute?: number | null; openGap?: Gap | null; onTooth?: (id: string) => void; onGap?: (g: Gap) => void; label: string; className?: string }

const L = 108, R = 1092;
const x = (m: number) => L + ((m - OPEN) / (CLOSE - OPEN)) * (R - L);
const bow = (px: number) => 1 - ((px - 600) / 540) ** 2; // 0 in the corners, 1 in the middle
const EDGE = {
  1: { top: (p: number) => 52 + 62 * bow(p), bottom: (p: number) => 116 + 104 * bow(p) },
  2: { top: (p: number) => 123 + 104 * bow(p), bottom: (p: number) => 180 + 142 * bow(p) },
};

/** One tooth between two times. Its biting edge is rounder than the side in the gum. */
function shape(chair: Chair, start: number, mins: number) {
  const a = x(start) + 1.5, b = x(start + mins) - 1.5, { top, bottom } = EDGE[chair];
  const big = Math.min(18, (b - a) / 2.5), small = 7, rt = chair === 1 ? small : big, rb = chair === 1 ? big : small;
  return `M${a},${top(a) + rt} Q${a},${top(a)} ${a + rt},${top(a + rt)} L${b - rt},${top(b - rt)} Q${b},${top(b)} ${b},${top(b) + rt} L${b},${bottom(b) - rb} Q${b},${bottom(b)} ${b - rb},${bottom(b - rb)} L${a + rb},${bottom(a + rb)} Q${a},${bottom(a)} ${a},${bottom(a) - rb}Z`;
}
const curve = (f: (p: number) => number) => Array.from({ length: 25 }, (_, i) => { const p = 40 + (1120 / 24) * i; return `${i ? 'L' : 'M'}${p},${f(p).toFixed(1)}`; }).join(' ');
const press = (run?: () => void) => run && { role: 'button', tabIndex: 0, onClick: run, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); } } };

/** The clinic's day as a smile. Upper teeth are chair 1, lower teeth are chair 2, and time runs from left to right. */
export function Mouth({ teeth, gaps, minute, openGap, onTooth, onGap, label, className = '' }: Props) {
  const showNow = minute != null && minute > OPEN && minute < CLOSE;
  return (
    <svg viewBox="0 0 1200 352" role="group" aria-label={label} className={className}>
      <defs><clipPath id="inside"><path d="M36,30 Q600,154 1164,30 Q1176,338 600,338 T36,30Z" /></clipPath></defs>
      <path d="M36,30 Q600,154 1164,30 Q1176,338 600,338 T36,30Z" className="fill-mouth" />
      <g clipPath="url(#inside)" fill="none" className="stroke-gum" strokeWidth="46" strokeLinejoin="round">
        <path d={curve((p) => EDGE[1].top(p) - 9)} /><path d={curve((p) => EDGE[2].bottom(p) + 11)} />
      </g>
      {CHAIR_IDS.map((c) => {
        const [s, e] = CHAIRS[c].lunch, mid = (x(s) + x(e)) / 2;
        return <text key={c} x={mid} y={(EDGE[c].top(mid) + EDGE[c].bottom(mid)) / 2 + 6} textAnchor="middle" className="fill-gum text-[17px] font-semibold">Lunch</text>;
      })}
      {gaps.map((g) => {
        const mid = x(g.start + g.mins / 2), y = (EDGE[g.chair].top(mid) + EDGE[g.chair].bottom(mid)) / 2, open = openGap?.start === g.start && openGap.chair === g.chair;
        return (
          <g key={`${g.chair}-${g.start}`} {...press(onGap && (() => onGap(g)))} aria-label={`Empty chair with ${CHAIRS[g.chair].dentist} at ${clock(g.start)}, ${g.mins} minutes. Find someone.`} className={`group ${onGap ? 'cursor-pointer' : ''}`}>
            <path d={shape(g.chair, g.start, g.mins)} strokeWidth={open ? 5 : 4} strokeDasharray="9 7" className="animate-gap fill-[#FFCD29]/15 stroke-[#FFCD29] group-focus-visible:stroke-white" />
            <path d={`M${mid - 11},${y}h22M${mid},${y - 11}v22`} strokeWidth="6" strokeLinecap="round" className="stroke-[#FFCD29]" />
          </g>
        );
      })}
      {teeth.map((t) => {
        const mid = x(t.start + t.mins / 2), y = (EDGE[t.chair].top(mid) + EDGE[t.chair].bottom(mid)) / 2;
        const what = t.treatment ? TREATMENTS[t.treatment].name : 'visit';
        const states: Record<Phase, string> = { done: 'finished', now: 'in the chair now', next: 'coming', cancelled: 'cancelled', missed: 'did not come' };
        return (
          <g key={t.id} {...(t.falling ? { 'aria-hidden': true } : press(onTooth && (() => onTooth(t.id))))} aria-label={`${t.name}, ${what}, ${clock(t.start)} with ${CHAIRS[t.chair].dentist}, ${states[t.phase]}`}
            className={`group ${onTooth && !t.falling ? 'cursor-pointer' : ''} ${t.falling ? 'pointer-events-none animate-fall' : t.filled && t.phase !== 'done' ? 'animate-pop' : ''}`} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
            <path d={shape(t.chair, t.start, t.mins)} strokeWidth="5" style={t.phase === 'done' ? { fill: '#EADFE6' } : undefined}
              className={`transition-[fill] group-hover:fill-[#FFF1B8] group-focus-visible:stroke-[#FFCD29] ${t.phase === 'now' ? 'fill-[#FFE27A]' : t.filled ? 'fill-[#A9F0D3]' : 'fill-enamel'}`} />
            <text x={mid} y={y + 6} textAnchor="middle" className="pointer-events-none fill-mouth max-sm:hidden font-semibold" fontSize={t.mins <= 30 && t.name.length > 5 ? 12.5 : 15} opacity={t.phase === 'done' ? 0.62 : 1}>{t.name.slice(0, t.mins > 30 ? 9 : 7)}</text>
            {t.phase === 'now' && [0, 1, 2].map((i) => <circle key={i} cx={mid - 16 + i * 16} cy={EDGE[t.chair].bottom(mid) - 12} r={5 + i} className="pointer-events-none animate-foam fill-white" style={{ animationDelay: `${i * 0.55}s`, transformBox: 'fill-box', transformOrigin: 'center' }} />)}
            {t.phase === 'next' && t.start % 90 === 0 && <path d={`M${mid + 14},${EDGE[t.chair].top(mid) + 14}m0,-10l2.6,7.4 7.4,2.6 -7.4,2.6 -2.6,7.4 -2.6,-7.4 -7.4,-2.6 7.4,-2.6z`} className="pointer-events-none animate-shine fill-[#FFCD29]" style={{ animationDelay: `${(t.start % 7) * 0.8}s`, transformBox: 'fill-box', transformOrigin: 'center' }} />}
          </g>
        );
      })}
      <path d="M36,30 Q600,154 1164,30 Q1176,338 600,338 T36,30Z" fill="none" strokeWidth="16" strokeLinejoin="round" className="pointer-events-none stroke-lip" />
      {showNow && (
        <g className="pointer-events-none" transform={`translate(${x(minute)} ${30 + 62 * bow(x(minute)) - 24})`}>
          <path d="M-7,12L7,12L0,24Z" className="fill-key" /><rect x="-47" y="-18" width="94" height="32" rx="16" className="fill-key" />
          <text y="4" textAnchor="middle" className="fill-onkey text-[16px] font-semibold">{clock(minute)}</text>
        </g>
      )}
    </svg>
  );
}
