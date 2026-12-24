import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Gap } from '../clinic/types';
import { Eye } from '../components/Eyes';
import { Mouth, type MouthTooth } from '../components/Mouth';
import { Logo } from '../components/Shell';
import { useSession, type Session } from '../hooks/useSession';

const PEOPLE = ['Kavya', 'Rohan', 'Imran', 'Sneha', 'Divya', 'Vikram', 'Pooja', 'Kiran', 'Zoya', 'Harish', 'Tara', 'Joseph', 'Bhavya'];
const FULL: MouthTooth[] = ([1, 2] as const).flatMap((chair) => {
  const lunch = chair === 1 ? 780 : 840, out: MouthTooth[] = [], sizes = [40, 50, 30, 60, 40, 50, 40, 60];
  for (let at = 600, i = 0; at < 1200; i++) {
    if (at === lunch) at += 60;
    const wall = at < lunch ? lunch : 1200, left = wall - at, mins = left < 60 + sizes[i % 8] - 30 ? (left <= 60 ? left : left - 40) : sizes[i % 8];
    out.push({ id: `${chair}${i}`, chair, start: at, mins, name: PEOPLE[(i + chair * 5) % 13], phase: 'next' });
    at += mins;
  }
  return out;
});
const LOST = FULL.find((t) => t.chair === 1 && t.start >= 900 && t.mins >= 40)!;
const GAP: Gap = { day: '', chair: 1, start: LOST.start, mins: LOST.mins };
const STORY = [
  { line: 'A full day is a full smile.', ms: 1500 },
  { line: `${LOST.name} cancels. The chair is empty.`, ms: 2000 },
  { line: 'Gapless finds who can come now.', ms: 1500 },
  { line: 'Lakshmi takes it. No gap.', ms: 2600 },
];

export default function Door() {
  const { enter } = useSession(), go = useNavigate(), [step, setStep] = useState(0);
  useEffect(() => { const t = setTimeout(() => setStep((s) => (s + 1) % STORY.length), STORY[step].ms); return () => clearTimeout(t); }, [step]);
  const empty = step === 1 || step === 2;
  const teeth = FULL.map((t) => (t !== LOST ? t : step === 3 ? { ...t, id: 'new', name: 'Lakshmi', filled: true } : { ...t, falling: empty }));
  const as = (s: Session, to: string) => { enter(s); go(to); };
  return (
    <div className="flex min-h-dvh flex-col bg-page">
      <header className="mx-auto w-full max-w-6xl px-4 pt-3 sm:px-8"><Logo /></header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 pb-8 text-center">
        <div className="flex w-full items-end justify-center gap-2 sm:gap-10">
          <div className="h-12 sm:h-24 lg:h-28"><Eye side="left" mood={empty ? 'worried' : 'happy'} /></div>
          <h1 className="text-[1.8rem] sm:text-5xl lg:text-6xl">No empty chairs<br />at the dentist</h1>
          <div className="h-12 sm:h-24 lg:h-28"><Eye side="right" mood={empty ? 'worried' : 'happy'} /></div>
        </div>
        <Mouth teeth={teeth} gaps={empty ? [GAP] : []} label="A smile where every tooth is a visit. One falls out when someone cancels and a new one takes its place." className="mt-2 h-auto max-h-[42vh] w-full overflow-hidden" />
        <p className="min-h-8 text-lg font-semibold sm:text-xl">{STORY[step].line}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-3">
          <button className="btn-key min-h-14 px-8 text-lg" onClick={() => as({ role: 'desk' }, '/today')}>Run the front desk</button>
          <button className="btn min-h-14 bg-sheet px-6 text-lg" onClick={() => as({ role: 'dentist' }, '/patients/p1')}>Be the dentist</button>
          <button className="btn min-h-14 bg-sheet px-6 text-lg" onClick={() => as({ role: 'patient', patientId: 'p1' }, '/me')}>Be a patient</button>
        </div>
        <p className="mt-3 max-w-xl text-sm font-medium">Sample clinic with invented people. No sign-up. It starts fresh every day and stays in your browser.</p>
      </main>
    </div>
  );
}
