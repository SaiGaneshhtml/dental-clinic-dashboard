import { useEffect, useRef } from 'react';

export type Mood = 'happy' | 'worried' | 'sleepy';

/** Two eyes that follow the pointer. Moving them through a ref keeps React out of every mouse move. */
export function Eye({ mood, side }: { mood: Mood; side: 'left' | 'right' }) {
  const eye = useRef<SVGSVGElement>(null), pupil = useRef<SVGGElement>(null);
  useEffect(() => {
    let frame = 0;
    const look = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const b = eye.current?.getBoundingClientRect();
        if (!b || !pupil.current) return;
        const dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), far = Math.hypot(dx, dy) || 1, r = Math.min(13, far / 14);
        pupil.current.style.transform = `translate(${(dx / far) * r}px, ${(dy / far) * r}px)`;
      });
    };
    window.addEventListener('pointermove', look, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointermove', look); };
  }, []);
  const flip = side === 'right' ? 'scale(-1 1) translate(-100 0)' : undefined;
  return (
    <svg ref={eye} viewBox="0 0 100 100" aria-hidden className="h-full w-auto shrink-0 overflow-visible">
      <g className="animate-blink" style={{ transformOrigin: '50px 60px' }}>
        <circle cx="50" cy="58" r="36" fill="#fff" stroke="#2D0E3A" strokeWidth="6" />
        <g ref={pupil} style={{ transition: 'transform .12s ease-out' }}>
          <g transform={mood === 'worried' ? 'translate(0 9)' : 'translate(0 4)'}><circle cx="50" cy="58" r="17" fill="#2D0E3A" /><circle cx="56" cy="51" r="5.5" fill="#fff" /></g>
        </g>
        {mood === 'sleepy' && <path d="M12,58a38,38 0 0 1 76,0Z" className="fill-lip" stroke="#2D0E3A" strokeWidth="6" />}
      </g>
      <path transform={flip} d={mood === 'worried' ? 'M14,20 Q44,14 74,-2' : 'M18,8 Q48,-10 80,10'} fill="none" stroke="rgb(var(--ink))" strokeWidth="9" strokeLinecap="round" style={{ transition: 'd .35s' }} />
    </svg>
  );
}
