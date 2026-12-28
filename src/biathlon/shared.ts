// A league with friends. There is one state on the server, with a version number; nobody's device is the host.
// When all managers are ready, the first device that sees it takes the step (a race, a round, the summer) and sends the new state;
// the server takes it only if nobody was faster, and the others throw their attempt away and load that one. So a race is run once, for everybody.
import { type Brand, SQUAD, word } from './teams';
import { type Done, type Game, arrive, cal, draftOn, nextSeason, ready as full, runNext, startDraft, toDraft, live } from './game';
import { raw } from './progress';
import { WAVES, aiContracts, fill, openMarket, runWave } from './econ';
import type { Legend } from './model';
import { addMate, hands, human, people, resting, seat } from './mates';
import { rpc, unzip, zip } from './online';
import { type Patch, apply, clash, diff } from './patch';
import { TooNew, ahead, behind } from './prep';
import { outdated, setOutdated } from './fresh';

/** k: what the manager agreed to; n: up to which race; live: he wants to watch it. */
export interface Ready { k: string; n: number; live?: boolean }
export interface Mate { me: boolean; tid: string; name: string; ready: Ready | null; doing: string; ago: number }
export interface Meta { season: number; phase: string; own?: Record<string, Brand>; fit?: 1; /** the teams of the league, when not all are in it */ t?: string[]; /** how strong the squads are: the average rating */ k?: Record<string, number> }
export interface Row { id: string; code: string; meta: Meta; at: string; people: Mate[] }
export const leagues = async (): Promise<Row[]> => rpc('bl_list', {});
export const find = (code: string): Promise<Row> => rpc('bl_find', { p_code: code });

// ------------------------------------------------------------------ what everybody has to agree to
export const isStart = (g: Game) => (g.phase === 'fantasy' || (g.phase === 'draft' && !g.sum && !g.lot)) && !g.draft!.some(p => p.id) && !g.open;
/** The step that waits, as a word that changes when the league has moved on; '' while somebody has to pick. */
export function stepKey(g: Game): string {
  if (g.phase === 'season') return `${g.season}|race|${g.sick ?? ''}`;
  if (g.phase === 'draft' && (g.sum || g.lot)) return `${g.season}|${g.sum ? 'sum' : 'lot'}`; if (isStart(g)) return `${g.season}|${g.phase}|go`; if (g.phase === 'draft' || g.phase === 'fantasy') return '';
  return `${g.season}|${g.phase}|${g.phase === 'market' ? g.wave : g.res ? 'res' : ''}`;
}
export const isReady = (g: Game, m: Mate) => { const k = stepKey(g); return !!k && m.ready?.k === k && (g.phase !== 'season' || m.ready.n >= g.next); };
/** May this manager say he is ready? Before the season every squad must be complete. */
export const blocked = (g: Game, tid = g.me): string => (g.phase === 'market' && g.wave > WAVES && !full(g, tid) ? `Complete your squad first: ${word(SQUAD)} women and ${word(SQUAD)} men, under the hard cap.` : '');
/** Does what everybody agreed to; n: the last race. */
export function advance(g: Game, n: number, legends: Legend[]) {
  if (g.phase === 'season') {
    const C = cal(g), out = arrive(g).filter(a => hands(g, a.tid)), bg = (i: number) => C[i]?.lvl === 'IBU'; if (out.length) { g.sick = `${g.next}`; return; }   // somebody fell ill on the way: everybody looks at the line-up once more
    while (g.next < C.length && (g.next <= n || bg(g.next))) if (!runNext(g)) break; return;
  }
  if (g.phase === 'recap') { delete g.open; toDraft(g, legends); return; }
  if (g.phase === 'draft' && g.sum) { g.sum = false; return; } if (g.phase === 'draft' && g.lot) { startDraft(g); g.open = true; draftOn(g); return; }
  if (isStart(g)) { g.open = true; draftOn(g); return; }
  if (g.phase === 'contracts') { if (g.res) { g.res = false; return; } for (const t of people(g)) if (resting(g, t)) aiContracts(g, t); openMarket(g); return; }
  if (g.phase === 'market') { if (g.wave <= WAVES) { runWave(g); return; } for (const t of people(g)) if (resting(g, t)) fill(g, t); nextSeason(g, legends); }
}

// ------------------------------------------------------------------ joining the changes of two managers
const plain = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
/** Mine and theirs, both made from base; null when they do not go together. */
export function join(base: Game, mine: Game, theirs: Game): Game | null {
  if (mine.own || theirs.own) [base, mine, theirs] = [base, mine, theirs].map(g => (g.own ? g : { ...g, own: {} }));   // two managers may make their teams at the same moment
  const a = diff(base, mine) as { o: Record<string, Patch>; d?: string[] } | undefined, b = diff(base, theirs) as typeof a; if (!a) return theirs; if (!b) return mine;
  const bids = a.o.bids && b.o.bids, news = a.o.news && b.o.news, a1 = { ...a, o: { ...a.o } }; if (bids) delete a1.o.bids; if (news) { delete a1.o.news; delete a1.o.newsN; } if (clash(a1, b)) return null;
  const r = apply(theirs, a1) as Game; if (bids) r.bids = [...theirs.bids.filter(z => z.tid !== mine.me), ...mine.bids.filter(z => z.tid === mine.me)];
  if (news) { const xs = mine.news.filter(n => n.n > base.newsN).reverse(); r.news = theirs.news.slice(); r.newsN = theirs.newsN; for (const n of xs) r.news.unshift({ ...n, n: ++r.newsN }); } return plain(r);
}

// ------------------------------------------------------------------ the open league
export interface League { id: string; code: string; people: Mate[]; error: string; busy: boolean; note: string; /** is a step being taken now */ going: boolean }
export let league: League | null = null;
let v = 0, base: Game, g0: Game | null = null, dirty = false, whole = false, take: (next: Game) => boolean | void = () => {}, repair: (g: Game) => Game | null = g => g, redo: ((g: Game) => void) | null = null, legends: Legend[] = [], timer: ReturnType<typeof setTimeout> | undefined, turn: Promise<unknown> = Promise.resolve(), doing = '', me = '';
const subs = new Set<() => void>(), tell = (p: Partial<League> = {}) => { if (league) league = { ...league, ...p }; subs.forEach(f => f()); }; export const onLeague = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const strong = (g: Game) => { const s: Record<string, number[]> = {}; for (const a of live(g)) if (a.tid) (s[a.tid] ??= []).push(raw(a)); const k = Object.entries(s); return k.length ? Object.fromEntries(k.map(([t, v]) => [t, Math.round((10 * v.reduce((p, q) => p + q, 0)) / v.length) / 10])) : null; };
const metaOf = (g: Game): Meta => ({ season: g.season, phase: g.phase, ...(g.own ? { own: g.own } : {}), ...(g.fit ? { fit: 1 as const } : {}), ...(g.fmt ? { t: g.fmt.t } : {}), ...((k => (k ? { k } : {}))(strong(g))) });
/** The same league as seen by the server: how far the lottery is opened is everybody's own business. */
const clean = (g: Game): Game => { const c = plain(g); if (c.lot) c.lot = 1; delete c.sid; return c; };
const seen = (g: Game) => { seat(g, me); return g; };
/** Teams that have a manager are his; those whose manager left go back to the computer. */
const crew = (g: Game, xs: Mate[]) => { for (const m of xs) addMate(g, m.tid); for (const t of Object.keys(g.mates ?? {})) if (!xs.some(m => m.tid === t)) delete g.mates![t]; return g; };
const text = (e: unknown) => (e instanceof TypeError ? 'No connection. Trying again…' : (e as Error)?.message ?? String(e));
/** One thing after another: never two talks with the server at the same time. */
const line = <T,>(f: () => Promise<T>): Promise<T> => { const p = turn.then(f, f); turn = p.catch(() => {}); return p; };

async function send(next: Game): Promise<boolean> { const p = diff(base, next); if (!p && !whole) return true; const s = JSON.stringify(next), r = await rpc('bl_push', { p_id: league!.id, p_v: v, p_data: await zip(s), p_patch: whole ? null : await zip(JSON.stringify({ p, from: base.me, len: s.length })), p_meta: metaOf(next) }); if (typeof r !== 'number') return false; v = r; base = next; whole = false; return true; }
async function sync() {
  const L = league!; const r = await rpc('bl_sync', { p_id: L.id, p_v: v, p_doing: doing }); if (league?.id !== L.id) return; tell({ people: r.people, error: '' });
  if (r.v === v) return; let next: Game | null = null;
  // only the changes came: they are made as the sender sees the league, so the old state is turned to his chair first
  if (r.patch) { try { const { p, from, len } = JSON.parse(await unzip(r.patch)), was = plain(base); seat(was, from); const t = plain(apply(was, p)) as Game; if (JSON.stringify(t).length === len) next = t; } catch { /* the whole state then */ } if (!next) { const all = await rpc('bl_sync', { p_id: L.id, p_v: -1, p_doing: doing }); r.v = all.v; next = JSON.parse(await unzip(all.data)); } } else next = JSON.parse(await unzip(r.data));
  if (league?.id !== L.id) return; if (ahead(next!)) { setOutdated(); dirty = false; tell({ error: new TooNew().message }); return; }   // a friend plays the newer version already: from here this page only looks on
  const theirs = plain(seen(next!)); let show = theirs;
  if (dirty && g0) { const j = join(base, clean(g0), theirs); if (j) show = j; else if (redo) { const t = plain(theirs); redo(t); show = t; } else { dirty = false; tell({ note: 'Another manager was a moment faster, so your last change was not made. Look again and repeat it if you still want it.' }); } }
  v = r.v; base = theirs; if (show === theirs) dirty = false;
  // somebody with an older page has written into the league: what it does not know is put right at once, and sent back
  if (behind(show)) { const f = repair(plain(show)); if (f) { show = plain(f); dirty = true; } }
  if (take(plain(show)) === false) dirty = false;   // the page is showing a race and takes the state afterwards: until then it has nothing to send
}
async function push() { for (let i = 0; i < 6 && dirty && g0; i++) { const next = clean(g0); dirty = false; let ok = false; try { ok = await send(next); } catch (e) { dirty = true; throw e; } if (!ok) { dirty = true; await sync(); } else redo = null; } }
/** Everybody is ready: take the step. */
async function step() {
  const L = league!, want = L.people.filter(m => !resting(base, m.tid)); if (dirty || !want.length || !stepKey(base) || !want.every(m => isReady(base, m) && !blocked(base, m.tid))) return;
  tell({ going: true }); try { const n = Math.min(...want.map(m => m.ready!.n)), next = crew(plain(base), L.people); advance(next, n, legends); const c = plain(seen(next)); if (await send(c)) { tell(); take(plain(c)); } else await sync(); } finally { tell({ going: false }); }
}
const round = () => line(async () => { if (!league || outdated()) return; try { await push(); await sync(); await push(); await step(); } catch (e) { tell({ error: text(e) }); } });
const beat = () => { clearTimeout(timer); if (!league) return; timer = setTimeout(async () => { await round(); beat(); }, typeof document !== 'undefined' && document.hidden ? 6000 : 2200); };
if (typeof document !== 'undefined') { document.addEventListener('visibilitychange', () => { if (league && !document.hidden) void round().then(beat); }); addEventListener('online', () => { if (league) void round().then(beat); }); }

/** A new league from a game; the one who starts it keeps his team. */
export async function create(g: Game, who: string): Promise<string> { const c = clean(g); delete c.auto; delete c.mates; return (await rpc('bl_create', { p_data: await zip(JSON.stringify(c)), p_meta: metaOf(c), p_tid: c.me, p_name: who })).id; }
export const enter = (code: string, tid: string, who: string): Promise<string> => rpc('bl_join', { p_code: code, p_tid: tid, p_name: who });
/** Another team in the same league, when the season is over. The place at the table is given up and taken again, so somebody else has to be at it. */
export async function change(tid: string, LG: Legend[], sound: (g: Game) => Game | null): Promise<Game> {
  const L = league!, mine = L.people.find(m => m.me)!, was = me; if (L.people.length < 2) throw new Error('You are alone in this league, and an empty league is deleted. Wait until your friend has joined.'); if (L.people.some(m => m.tid === tid)) throw new Error('This team has a manager.');
  await line(async () => { await push(); await rpc('bl_leave', { p_id: L.id }); try { await enter(L.code, tid, mine.name); } catch (e) { await enter(L.code, was, mine.name); throw e; } }); return open(L.id, LG, sound);
}
export const leave = async (id: string) => { await turn; await rpc('bl_leave', { p_id: id }); if (league?.id === id) close(); };
/** Opens the league and stays in touch with it until close(). */
export async function open(id: string, LG: Legend[], sound: (g: Game) => Game | null, /** what the newcomer changes at once: the look of his team */ first?: (g: Game) => void): Promise<Game> {
  close(); await turn; doing = ''; const r = await rpc('bl_sync', { p_id: id, p_v: -1, p_doing: '' }), mine = (r.people as Mate[]).find(m => m.me)!; me = mine.tid; legends = LG; const g = JSON.parse(await unzip(r.data)) as Game, known = human(g, me); addMate(g, me); seat(g, me);
  v = r.v; base = plain(g); league = { id, code: r.code, people: r.people, error: '', busy: false, note: '', going: false }; const back = !!g.auto; delete g.auto; crew(g, r.people); repair = sound; let ok: Game | null; try { ok = sound(g); } catch (e) { league = null; throw e; } if (!ok) { league = null; throw new Error('This league could not be opened.'); } redo = first ?? null; first?.(g); g0 = g; whole = !known; dirty = whole || back || !!diff(base, clean(g)); beat(); void round(); tell(); return g;
}
export function close() { league = null; g0 = null; dirty = false; clearTimeout(timer); tell(); }
/** The page that shows the league: gets every new state. */
export const attach = (g: Game, f: (next: Game) => boolean | void) => { g0 = g; take = f; return () => { take = () => {}; }; };
let soon: ReturnType<typeof setTimeout> | undefined;
/** Something was changed in the open league: it goes to the others at once. */
export function changed() { if (!league) return; dirty = true; clearTimeout(soon); soon = setTimeout(() => { void round(); }, 250); }
export const setDoing = (x: string) => { doing = x; if (league) void round(); };
export const forgetNote = () => tell({ note: '' });
/** Ready, or not after all. What was changed before goes first. */
export const setReady = (r: Ready | null) => line(async () => { if (!league || outdated()) return; tell({ busy: true }); try { await push(); tell({ people: await rpc('bl_ready', { p_id: league.id, p_ready: r }), error: '' }); } catch (e) { tell({ error: text(e) }); } finally { tell({ busy: false }); } }).then(round);
export const last = (r: Done[]) => r.filter(z => z.def.lvl !== 'IBU').at(-1);
