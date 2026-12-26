// Saved games live in IndexedDB (a database of its own, apart from the other games on this address): one object per game and a list of them.
import type { Game } from './game';
import { type Brand, TEAMS } from './teams';
export interface Slot { sid: string; tid: string; season: number; phase: string; at: number; place: string; look?: Brand }
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('biathlon-manager-game', 1); r.onupgradeneeded = () => r.result.createObjectStore('g'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest): Promise<T> { const db = await open(); return new Promise((ok, no) => { const t = db.transaction('g', mode), r = f(t.objectStore('g')); t.oncomplete = () => { db.close(); ok(r.result as T); }; t.onerror = () => { db.close(); no(t.error); }; t.onabort = () => { db.close(); no(t.error); }; }); }
let chain: Promise<unknown> = Promise.resolve();
const queue = (f: () => Promise<unknown>): Promise<boolean> => { const p = chain.then(f).then(() => true, () => false); chain = p; return p; };
export const slots = async (): Promise<Slot[]> => { try { return ((await run<Slot[] | undefined>('readonly', s => s.get('list'))) ?? []).sort((a, b) => b.at - a.at); } catch { return []; } };
const setList = async (f: (xs: Slot[]) => Slot[]) => { const xs = f((await run<Slot[] | undefined>('readonly', s => s.get('list'))) ?? []); await run('readwrite', s => s.put(xs, 'list')); };
const newId = () => Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
/** Called after every save, with the state that was saved and its line in the list. */
const hooks: ((g: Game, m: Slot) => void)[] = []; export const onSave = (f: (g: Game, m: Slot) => void) => { hooks.push(f); };
/** false = this browser does not allow saving; at: the time of a copy that came from elsewhere, which is not sent back */
export const saveGame = (g: Game, place = '', at?: number): Promise<boolean> => { g.sid ??= newId(); const copy = structuredClone(g), sid = g.sid, { name, ini, color, color2, em, fr, or, cut, kit } = TEAMS.find(t => t.tid === g.me)!, look: Brand = { name, ini, color, color2, em, fr, or, cut, kit }; const m: Slot = { sid, tid: copy.me, season: copy.season, phase: copy.phase, at: at ?? Date.now(), place, look }; return queue(async () => { await run('readwrite', s => s.put(copy, 'g:' + sid)); await setList(xs => [m, ...xs.filter(x => x.sid !== sid)]); await run('readwrite', s => s.put(sid, 'last')); if (at == null) for (const f of hooks) f(copy, m); }); };
/** The game played last; without an id, or the one asked for. */
export const loadGame = async (sid?: string): Promise<Game | null> => { try {
  const old = await run<Game | undefined>('readonly', s => s.get('current')); if (old?.v === 3 && !sid) { if (await saveGame(old)) await run('readwrite', s => s.delete('current')); return old; }   // the only game of older versions
  const id = sid ?? (await run<string | undefined>('readonly', s => s.get('last'))); if (!id) return null; const g = await run<Game | undefined>('readonly', s => s.get('g:' + id)); return g?.v === 3 ? g : null; } catch { return null; } };
export const dropGame = (sid: string) => queue(async () => { await run('readwrite', s => s.delete('g:' + sid)); await setList(xs => xs.filter(x => x.sid !== sid)); if ((await run<string>('readonly', s => s.get('last'))) === sid) await run('readwrite', s => s.delete('last')); });
/** Back to the list of games without opening one at the next start. */
export const closeGame = () => queue(() => run('readwrite', s => s.delete('last')));
/** A game read from a file becomes a new saved game. */
export function parseGame(text: string): Game | null { try { const g = JSON.parse(text); if (g?.v !== 3 || !g.athletes || !g.me || !Array.isArray(g.done)) return null; delete g.sid; return g; } catch { return null; } }
