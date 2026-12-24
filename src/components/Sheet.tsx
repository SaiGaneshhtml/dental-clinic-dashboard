import { useEffect, useRef, type ReactNode } from 'react';

/** The browser's own dialog: it traps focus, closes on Escape and gives focus back when it closes. */
export function Sheet({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; d?.showModal(); return () => d?.close(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}
      className={`m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] ${wide ? 'max-w-3xl' : 'max-w-lg'} overflow-y-auto rounded-[28px] bg-sheet p-0 text-ink shadow-2xl open:animate-slidein`}>
      <div className="p-5 sm:p-7">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-2xl">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-tint text-lg">✕</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
