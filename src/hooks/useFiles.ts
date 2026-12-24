import { useCallback, useEffect, useState } from 'react';

export interface StoredFile { id: string; owner: string; name: string; blob: Blob }

function open(): Promise<IDBDatabase> {
  return new Promise((ok, no) => {
    const r = indexedDB.open('gapless-files', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'id' }).createIndex('owner', 'owner');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((ok, no) => {
    const r = work(db.transaction('files', mode).objectStore('files'));
    r.onsuccess = () => { ok(r.result); db.close(); };
    r.onerror = () => { no(r.error); db.close(); };
  });
}

/** X-rays and documents of one patient, kept in this browser's own database so they are still there after a reload. */
export function useFiles(owner: string) {
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [problem, setProblem] = useState('');
  const load = useCallback(() => run<StoredFile[]>('readonly', (s) => s.index('owner').getAll(owner)), [owner]);
  useEffect(() => {
    let live = true; // a slow answer for the previous patient must not land on this one
    load().then((f) => live && setFiles(f), () => live && setProblem('This browser does not allow saving files here.'));
    return () => { live = false; };
  }, [load]);
  const add = async (list: FileList) => {
    try {
      for (const f of list) await run('readwrite', (s) => s.put({ id: crypto.randomUUID(), owner, name: f.name, blob: f }));
      setFiles(await load()); setProblem('');
    } catch { setProblem('The file could not be saved. It may be too large for this browser.'); }
  };
  const remove = async (id: string) => { await run('readwrite', (s) => s.delete(id)); setFiles(await load()); };
  return { files, problem, add, remove };
}
