import { useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { clinic } from '../clinic/store';
import { CHAIRS } from '../clinic/catalog';
import { STEP, whyNot } from '../clinic/rules';
import { CLOSE, OPEN, clock } from '../clinic/time';
import type { Chair, Visit } from '../clinic/types';
import { useToast } from './useToast';

export interface Ghost { visit: Visit; chair: Chair; start: number; why: string | null }

/**
 * Drag a visit to another time or chair with a mouse or pen, or move it with the arrow keys.
 * The rules are asked while dragging, so a bad place turns red before you let go.
 */
export function useDragVisit(board: RefObject<HTMLElement | null>, onOpen: (id: string) => void) {
  const say = useToast();
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const from = useRef<{ x: number; visit: Visit; moved: boolean } | null>(null);
  const skipClick = useRef(false);

  const place = (visit: Visit, chair: Chair, start: number): Ghost => {
    const s = Math.min(CLOSE - visit.mins, Math.max(OPEN, Math.round(start / STEP) * STEP));
    return { visit, chair, start: s, why: whyNot(clinic.get().visits, { ...visit, chair, start: s }) };
  };
  const drop = (g: Ghost) => {
    if (g.why) return say(g.why);
    if (g.chair === g.visit.chair && g.start === g.visit.start) return;
    if (clinic.dispatch({ type: 'move', id: g.visit.id, to: { day: g.visit.day, chair: g.chair, start: g.start } })) say(`Moved to ${clock(g.start)} with ${CHAIRS[g.chair].short}`, true);
  };

  const bind = (visit: Visit) => ({
    onPointerDown(e: PointerEvent<HTMLElement>) {
      // Touch keeps scrolling. On a phone the visit card has move buttons instead.
      if (e.button !== 0 || e.pointerType === 'touch') return;
      e.currentTarget.setPointerCapture(e.pointerId);
      from.current = { x: e.clientX, visit, moved: false };
      skipClick.current = false;
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const f = from.current, box = board.current?.getBoundingClientRect();
      if (!f || !box) return;
      if (!f.moved && Math.abs(e.clientX - f.x) < 5 && e.clientY > e.currentTarget.getBoundingClientRect().top && e.clientY < e.currentTarget.getBoundingClientRect().bottom) return;
      f.moved = true; skipClick.current = true;
      const chair: Chair = e.clientY < box.top + box.height / 2 ? 1 : 2;
      setGhost(place(f.visit, chair, f.visit.start + ((e.clientX - f.x) / box.width) * (CLOSE - OPEN)));
    },
    onPointerUp() { if (ghost && from.current?.moved) drop(ghost); from.current = null; setGhost(null); },
    onPointerCancel() { from.current = null; setGhost(null); },
    onClick() { if (skipClick.current) { skipClick.current = false; return; } onOpen(visit.id); },
    onKeyDown(e: KeyboardEvent) {
      const by = { ArrowLeft: -STEP, ArrowRight: STEP }[e.key];
      const chair: Chair | undefined = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? 2 : undefined;
      if (!by && !chair) return;
      e.preventDefault();
      drop(place(visit, chair ?? visit.chair, visit.start + (by ?? 0)));
    },
  });
  return { ghost, bind };
}
