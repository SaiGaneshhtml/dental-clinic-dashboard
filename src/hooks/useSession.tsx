import { createContext, use, useCallback, useMemo, useState, type ReactNode } from 'react';

export type Role = 'desk' | 'dentist' | 'patient';
export interface Session { role: Role; patientId?: string }
const KEY = 'gapless.session';
const Ctx = createContext<{ session: Session | null; enter: (s: Session) => void; leave: () => void } | null>(null);

function read(): Session | null { try { return JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); } catch { return null; } }
function write(s: Session | null) { try { if (s) sessionStorage.setItem(KEY, JSON.stringify(s)); else sessionStorage.removeItem(KEY); } catch { /* private window */ } }

/** Kept per tab on purpose: one tab can be the front desk while the next one is a patient. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(read);
  const enter = useCallback((s: Session) => { write(s); setSession(s); }, []);
  const leave = useCallback(() => { write(null); setSession(null); }, []);
  const value = useMemo(() => ({ session, enter, leave }), [session, enter, leave]);
  return <Ctx value={value}>{children}</Ctx>;
}
// eslint-disable-next-line react-refresh/only-export-components
export function useSession() {
  const v = use(Ctx);
  if (!v) throw new Error('useSession needs a SessionProvider above it');
  return v;
}
