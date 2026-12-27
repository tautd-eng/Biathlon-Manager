// Saved games that follow the player to every device. On the web page: an account (e-mail and password, the same one as in the basketball game).
// Inside claude.ai, where a page may not talk to other servers: the private store of the reader's own Claude account.
import type { Game } from './game';
import { type Slot, dropGame, loadGame, onSave, saveGame, slots } from './save';

const URL0 = 'https://axzufnymxyzpnoxzpnxe.supabase.co', KEY0 = 'sb_publishable_x3c19tB_3UtkxKb-Ntw3fA_I86MOvcf', TABLE = 'biathlon_saves';
const ls = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string | null) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* only until the page is closed */ } } };
const parse = <T,>(s: string | null, d: T): T => { try { return s ? (JSON.parse(s) as T) : d; } catch { return d; } };

// ------------------------------------------------------------------ a game as text
export const zip = async (text: string) => { const b = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
export const unzip = async (t: string): Promise<string> => { const x = atob(t), b = new Uint8Array(x.length); for (let i = 0; i < x.length; i++) b[i] = x.charCodeAt(i); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); };
const pack = (g: Game) => zip(JSON.stringify(g)), unpack = async (t: string) => JSON.parse(await unzip(t)) as Game;

// ------------------------------------------------------------------ the two places
interface Place { list(): Promise<Slot[]>; put(m: Slot, data: string): Promise<void>; get(sid: string): Promise<string>; del(sid: string): Promise<void> }
export class NotReady extends Error {}
class Gone extends Error {}
/** One entry among the saved games is none: it holds what belongs to the account itself, the achievements. */
const NOTE = 'achievements';
interface Session { access: string; refresh: string; exp: number; id: string; email: string }
const SES = 'biathlon-account'; let ses: Session | null = parse<Session | null>(ls.get(SES), null);
const keep = (s: Session | null) => { ses = s; ls.set(SES, s && JSON.stringify(s)); };
async function auth(path: string, body: object) { const r = await fetch(`${URL0}/auth/v1/${path}`, { method: 'POST', headers: { apikey: KEY0, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.msg || j.error_description || j.message || `The server answered ${r.status}.`), { status: r.status }); return j; }
const from = (j: any): Session => ({ access: j.access_token, refresh: j.refresh_token, exp: Date.now() / 1000 + (j.expires_in ?? 3600), id: j.user.id, email: j.user.email });
let fresh: Promise<unknown> | null = null;
async function token(force = false) { if (!ses) throw new Error('Sign in first.'); if (force || ses.exp - Date.now() / 1000 < 120) { fresh ??= auth('token?grant_type=refresh_token', { refresh_token: ses.refresh }).then(j => keep(from(j))).finally(() => { fresh = null; }); try { await fresh; } catch (e) { if (e instanceof TypeError || (e as any).status >= 500 || (e as any).status === 429) throw e; keep(null); tell({ expired: true }); throw new Error('Your sign-in has expired. Sign in again.'); } } return ses!.access; }
async function rest(method: string, query: string, body?: object, again = false): Promise<any> {
  const r = await fetch(`${URL0}/rest/v1/${TABLE}?${query}`, { method, headers: { apikey: KEY0, Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json', ...(method === 'POST' ? { Prefer: 'resolution=merge-duplicates,return=minimal' } : {}) }, body: body && JSON.stringify(body) }), t = await r.text(), j = t ? parse<any>(t, null) : null;
  if (r.status === 401 && !again) { await token(true); return rest(method, query, body, true); }   // the clock of this device may be wrong: a fresh sign-in, once
  if (!r.ok) { if (r.status === 404 || /PGRST205|42P01/.test(j?.code ?? '')) throw new NotReady('Online saves are not switched on yet on the server.'); throw new Error(j?.message || `The server answered ${r.status}.`); } return j;
}
/** Calls a function of the server as the player who is signed in. */
export async function rpc(f: string, body: object, again = false): Promise<any> {
  const r = await fetch(`${URL0}/rest/v1/rpc/${f}`, { method: 'POST', headers: { apikey: KEY0, Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), t = await r.text(), j = t ? parse<any>(t, null) : null;
  if (r.status === 401 && !again) { await token(true); return rpc(f, body, true); }
  if (!r.ok) { if (r.status === 404 || j?.code === 'PGRST202') throw new NotReady('Leagues with friends are not switched on yet on the server.'); throw new Error(j?.message || `The server answered ${r.status}.`); } return j;
}
const account: Place = {
  list: async () => ((await rest('GET', 'select=meta&order=updated_at.desc')) as { meta: Slot }[]).map(x => x.meta).filter(m => m.sid !== NOTE),
  put: (m, data) => rest('POST', 'on_conflict=user_id,id', { user_id: ses!.id, id: m.sid, meta: m, data, updated_at: new Date().toISOString() }),
  get: async sid => { const r = await rest('GET', `select=data&id=eq.${encodeURIComponent(sid)}`); if (!r?.[0]) throw new Gone('This game is no longer online.'); return r[0].data; },
  del: sid => rest('DELETE', `id=eq.${encodeURIComponent(sid)}`),
};
/** claude.ai: one small document for each game, and its text in parts; the parts are written beside the old ones and take their place at the end. */
const PART = 200_000;
function claude(db: any, uid: string): Place {
  const all = () => db.collection(`data/users/${uid}`), doc = (sid: string) => all().doc(sid), part = (sid: string, side: string, i: number) => doc(sid).collection('parts').doc(`${side}${i}`);
  const slow = async <T,>(f: () => Promise<T>): Promise<T> => { for (let n = 0; ; n++) try { const x = await f(); if ((x as any)?.metadata?.fromCache) throw { code: 'unavailable', message: 'No connection. The game is saved here and goes online later.' }; return x; } catch (e: any) { if (n > 3 || !['resource_exhausted', 'unavailable'].includes(e?.code)) throw new Error(e?.code === 'quota_exceeded' ? 'The online store is full. Delete an old game.' : e?.message ?? 'The online store does not answer.'); await new Promise(r => setTimeout(r, 1500 * 2 ** n)); } };
  return {
    list: async () => (await slow(() => all().get()) as any).docs.map((d: any) => d.data()?.meta).filter(Boolean).filter((m: Slot) => m.sid !== NOTE).map((m: Slot) => ({ ...m })),
    put: async (m, data) => { const old = (await slow(() => doc(m.sid).get()) as any).data(), side = old?.side === 'a' ? 'b' : 'a', n = Math.ceil(data.length / PART); for (let i = 0; i < n; i++) await slow(() => part(m.sid, side, i).set({ t: data.slice(i * PART, (i + 1) * PART) })); await slow(() => doc(m.sid).set({ meta: m, side, n, len: data.length })); },
    get: async sid => { const d = (await slow(() => doc(sid).get()) as any).data(); if (!d) throw new Gone('This game is no longer online.'); let s = ''; for (let i = 0; i < d.n; i++) s += (await slow(() => part(sid, d.side, i).get()) as any).data()?.t ?? ''; if (s.length !== d.len) throw new Error('The online copy is not complete. Try again in a moment.'); return s; },
    del: async sid => { const d = (await slow(() => doc(sid).get()) as any).data(); await slow(() => doc(sid).delete()); for (const x of ['a', 'b']) for (let i = 0; i < (d?.n ?? 0) + 2; i++) await slow(() => part(sid, x, i).delete()); },
  };
}
/** Inside claude.ai? Then its store, if this view has one. */
export const inClaude = typeof window !== 'undefined' && !!(window as any).claude?.use;
let own: Place | null = null, late = false; const ready: Promise<void> = inClaude ? Promise.race([(async () => { const c = (window as any).claude, [db, user] = await Promise.all([c.use('db'), c.use('user')]), id = await user?.id?.(); if (db && id) { own = claude(db, id); if (late) { tell(); void sendAll(); } } })().catch(() => {}), new Promise<void>(r => setTimeout(r, 15000))]).then(() => { late = true; tell(); }) : Promise.resolve();
const place = (): Place | null => (inClaude ? own : ses ? account : null);

// ------------------------------------------------------------------ state for the pages
export interface State { /** where: an account, claude.ai, or nowhere yet */ on: 'account' | 'claude' | null; who?: string; busy: boolean; /** the last copy that went online */ last: number; error: string; off: boolean; /** another device has gone on with this game */ newer: Slot | null; /** was signed in, but the server wants the password again */ expired: boolean }
export const state: State = { on: null, busy: false, last: 0, error: '', off: false, newer: null, expired: false };
const subs = new Set<() => void>(); export const onState = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
function tell(p: Partial<State> = {}) { Object.assign(state, p); state.on = inClaude ? (own ? 'claude' : null) : ses ? 'account' : null; state.who = ses?.email; subs.forEach(f => f()); }
const fail = (e: unknown) => { if (e instanceof NotReady) tell({ off: true, error: '' }); else tell({ error: e instanceof TypeError ? 'No connection. The game is saved here and goes online later.' : (e as Error)?.message ?? String(e) }); };

// which online copy this device has seen last of every game: if there is another one now, somebody has played elsewhere
const SEEN = 'biathlon-seen', seen: Record<string, number> = parse(ls.get(SEEN), {}), saw = (sid: string, at: number | null) => { if (at == null) delete seen[sid]; else seen[sid] = at; ls.set(SEEN, JSON.stringify(seen)); };
export async function online(): Promise<Slot[]> { await ready; const p = place(); if (!p) return []; try { const xs = await p.list(); tell({ off: false, error: '' }); return xs; } catch (e) { fail(e); return []; } }

let busy: Promise<void> = Promise.resolve();
async function send(g: Game, m: Slot) {
  const p = place(); if (!p) return; tell({ busy: true });
  try { const there = (await p.list()).find(x => x.sid === m.sid); if (there && there.at !== seen[m.sid] && there.at !== seen[m.sid + '?']) { tell({ busy: false, off: false, newer: there }); return; } saw(m.sid + '?', m.at); await p.put(m, await pack(g)); saw(m.sid, m.at); tell({ busy: false, last: Date.now(), error: '', off: false, newer: null }); }
  catch (e) { tell({ busy: false }); fail(e); if (!(e instanceof NotReady) && place()) { wait ??= { g, m }; timer ??= setTimeout(flush, 60000); } }   // tried again in a minute, or as soon as there is a connection
}
// after every save here the newest state goes online, at most every half minute
let wait: { g: Game; m: Slot } | null = null, timer: ReturnType<typeof setTimeout> | undefined, sent = 0;
const flush = () => { clearTimeout(timer); timer = undefined; const w = wait; wait = null; if (!w || state.off) return; sent = Date.now(); busy = busy.then(() => send(w.g, w.m)); };
onSave((g, m) => { if (!place() && !inClaude) return; if (state.newer?.sid === m.sid) return; wait = { g, m }; timer ??= setTimeout(flush, Math.max(1500, (inClaude ? 45000 : 25000) - (Date.now() - sent))); });
if (typeof document !== 'undefined') { document.addEventListener('visibilitychange', () => { if (document.hidden && wait) flush(); }); addEventListener('online', () => { if (wait) flush(); }); }
/** Has this device its own steps that never went online? */
export const ahead = (m: Slot) => m.at !== seen[m.sid];
/** Now, not in half a minute. */
export async function sendNow(g: Game) { await saveGame(g); await ready; flush(); await busy; }
/** Brings an online game here and opens it. */
export async function fetchGame(sid: string): Promise<Game> { await ready; const p = place(); if (!p) throw new Error('Not connected.'); const m = (await p.list()).find(x => x.sid === sid), g = await unpack(await p.get(sid)); g.sid = sid; if (g?.v !== 3) throw new Error('This game could not be opened.'); if (wait?.m.sid === sid) wait = null; if (!(await saveGame(g, '', m?.at))) throw new Error('This browser does not allow saving.'); if (m) saw(sid, m.at); tell({ newer: state.newer?.sid === sid ? null : state.newer }); return g; }
/** This device keeps its own state; the next copy replaces the one online. */
export async function keepMine(g: Game) { const n = state.newer; if (n) saw(n.sid, n.at); tell({ newer: null }); await sendNow(g); }
export async function dropBoth(sid: string, there: boolean) { if (there) { const p = place(); if (p) try { await p.del(sid); saw(sid, null); } catch (e) { fail(e); return; } } await dropGame(sid); }
/** Has another device gone on with the game that is open? */
export async function check(sid: string) { await busy; const x = (await online()).find(m => m.sid === sid); if (!x || x.at === seen[sid] || x.at === seen[sid + '?']) return; const here = (await slots()).find(s => s.sid === sid); if (here?.at === x.at) saw(sid, x.at); else tell({ newer: x }); }
/** Everything on this device that is not online yet, or is older there. */
export async function sendAll() { const there = new Map((await online()).map(m => [m.sid, m.at])); if (state.off || !place()) return; for (const s of await slots()) { const at = there.get(s.sid); if (at == null && seen[s.sid]) continue; /* deleted on another device */ if (at != null && (at === s.at || (at !== seen[s.sid] && at !== seen[s.sid + '?']))) continue; const g = await loadGame(s.sid); if (g) { busy = busy.then(() => send(g, s)); await busy; } } }
export async function signIn(email: string, pw: string, create: boolean) { const j = await auth(create ? 'signup' : 'token?grant_type=password', { email, password: pw }); if (!j.access_token) throw new Error('The account is made. Confirm it with the letter in your inbox, then sign in.'); keep(from(j)); tell({ error: '', off: false, expired: false }); void sendAll(); }
export function signOut() { keep(null); wait = null; for (const k of Object.keys(seen)) delete seen[k]; ls.set(SEEN, null); tell({ error: '', off: false, newer: null, last: 0, expired: false }); }
/** Whose account it is; '' while nobody is signed in. */
export const userId = () => (inClaude ? (own ? 'claude' : '') : ses?.id ?? '');
export async function noteRead(): Promise<string | null> { await ready; const p = place(); if (!p) throw new Error('Not signed in.'); try { return await p.get(NOTE); } catch (e) { if (e instanceof Gone) return null; throw e; } }
export async function noteWrite(text: string) { const p = place(); if (!p) throw new Error('Not signed in.'); await p.put({ sid: NOTE, tid: 'RBL', season: 2027, phase: 'season', at: Date.now(), place: '' }, text); }
export const forgetExpired = () => tell({ expired: false });
tell();
