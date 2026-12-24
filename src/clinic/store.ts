import { reducer, type Action } from './reducer';
import { seedClinic } from './seed';
import { dayKey } from './time';
import type { ClinicState } from './types';

const KEY = 'gapless.clinic.v1';
const LIMIT = 50;

interface Saver { load(): ClinicState | null; save(s: ClinicState): void; listen(cb: (s: ClinicState) => void): void }

/**
 * A tiny store for React's useSyncExternalStore.
 * State never changes in place, so undo is just keeping the old object.
 */
export function createClinic(first: ClinicState, saver?: Saver) {
  let state = first, past: ClinicState[] = [], future: ClinicState[] = [];
  const listeners = new Set<() => void>();
  const set = (next: ClinicState, tell = true) => { state = next; if (tell) saver?.save(next); listeners.forEach((l) => l()); };
  saver?.listen((s) => { past = []; future = []; set(s, false); });
  return {
    get: () => state,
    subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; },
    /** Returns false when the change was refused by a rule. */
    dispatch(a: Action) {
      const next = reducer(state, a);
      if (next === state) return false;
      past = [...past.slice(1 - LIMIT), state]; future = [];
      set(next);
      return true;
    },
    undo() { const p = past.at(-1); if (!p) return; past = past.slice(0, -1); future = [state, ...future]; set(p); },
    redo() { const f = future[0]; if (!f) return; future = future.slice(1); past = [...past, state]; set(f); },
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
    reset(now: Date) { past = []; future = []; set(seedClinic(now)); },
  };
}

/** Saves in this browser, and tells other tabs, so the desk sees a patient cancel in the next tab at once. */
const browser: Saver = {
  load() { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; } },
  save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window: keep going without saving */ } },
  listen(cb) {
    if (typeof window === 'undefined') return;
    window.addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) try { cb(JSON.parse(e.newValue)); } catch { /* ignore a broken value */ } });
  },
};

function start() {
  const now = new Date(), saved = browser.load();
  if (saved?.seededFor === dayKey(now)) return saved;
  const fresh = seedClinic(now);
  browser.save(fresh);
  return fresh;
}
export const clinic = createClinic(start(), browser);
