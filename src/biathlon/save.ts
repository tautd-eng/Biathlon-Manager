// The whole game is one object in IndexedDB (a database of its own, apart from the other games on this address).
import type { Game } from './game';
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('biathlon-manager-game', 1); r.onupgradeneeded = () => r.result.createObjectStore('g'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest): Promise<T> { const db = await open(); return new Promise((ok, no) => { const t = db.transaction('g', mode), r = f(t.objectStore('g')); t.oncomplete = () => { db.close(); ok(r.result as T); }; t.onerror = () => no(t.error); }); }
export const loadGame = async (): Promise<Game | null> => { try { const g = await run<Game | undefined>('readonly', s => s.get('current')); return g?.v === 2 ? g : null; } catch { return null; } };
let chain: Promise<unknown> = Promise.resolve();
/** false = this browser does not allow saving */
export const saveGame = (g: Game | null): Promise<boolean> => { const copy = g && structuredClone(g); const p = chain.then(() => run('readwrite', s => (copy ? s.put(copy, 'current') : s.delete('current')))).then(() => true, () => false); chain = p; return p; };
