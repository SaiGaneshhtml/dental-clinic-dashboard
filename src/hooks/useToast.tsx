import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';
import { clinic } from '../clinic/store';

interface Toast { id: number; text: string; undo: boolean }
const Ctx = createContext<(text: string, undo?: boolean) => void>(() => {});

/** One short message at a time, read out by screen readers, with an undo when the change can be taken back. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const say = useCallback((text: string, undo = false) => setToast({ id: Date.now(), text, undo }), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);
  return (
    <Ctx value={say}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
        {toast && (
          <div key={toast.id} className="pointer-events-auto flex animate-slidein items-center gap-4 rounded-full bg-key py-2 pl-5 pr-2 font-medium text-onkey shadow-xl">
            <span className="py-1.5">{toast.text}</span>
            {toast.undo
              ? <button className="min-h-10 rounded-full bg-onkey/20 px-4 font-semibold" onClick={() => { clinic.undo(); setToast(null); }}>Undo</button>
              : <button className="min-h-10 rounded-full px-3" aria-label="Close message" onClick={() => setToast(null)}>✕</button>}
          </div>
        )}
      </div>
    </Ctx>
  );
}
// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => use(Ctx);
