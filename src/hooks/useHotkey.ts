import { useEffect, useEffectEvent } from 'react';

/** Listens once. useEffectEvent always sees the newest handler, so callers need no useCallback. */
export function useHotkey(match: (e: KeyboardEvent) => boolean, run: () => void) {
  const onKey = useEffectEvent((e: KeyboardEvent) => { if (match(e)) { e.preventDefault(); run(); } });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => onKey(e);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);
}
