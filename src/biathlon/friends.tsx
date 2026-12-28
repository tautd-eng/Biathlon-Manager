// A league with friends: the page behind the menu, the line that shows who is ready, and the Ready buttons.
import { type ReactNode, useEffect, useReducer, useState } from 'react';
import { Emblem } from './art';
import { Account, useOnline } from './cloud';
import type { Game } from './game';
import { onClock } from './game';
import { hands, resting } from './mates';
import { Page } from './menu';
import { inClaude, NotReady } from './online';
import { type Slot } from './save';
import { type Mate, type Ready, type Row, blocked, create, enter, find, forgetNote, isReady, isStart, league, leagues, leave, onLeague, setReady, stepKey } from './shared';
import { type Brand, ALL, former, inkOn } from './teams';
import { Maker } from './maker';
import { Seg, TD, nth, yr } from './ui';

export function useLeague() { const [, f] = useReducer(x => x + 1, 0); useEffect(() => onLeague(f), []); return league; }
const NAME = 'biathlon-name', kept = () => { try { return localStorage.getItem(NAME) ?? ''; } catch { return ''; } }, keep = (v: string) => { try { localStorage.setItem(NAME, v); } catch { /* asked again */ } };
const look = (own: Record<string, Brand> | undefined, tid: string): Brand => own?.[tid] ?? ALL.find(t => t.tid === tid)!, PH: Record<string, string> = { season: 'in season', recap: 'season review', draft: 'draft', fantasy: 'fantasy draft', contracts: 'contracts', market: 'free agency' };
const said = (e: unknown) => (e instanceof TypeError ? 'No connection to the server.' : (e as Error).message);
export const SITE = 'https://tautd-eng.github.io/Biathlon-Manager/';

export function Friends({ back, open, slots, fromSlot, fresh, stage }: { back: () => void; open: (id: string, own?: { b: Brand; who: string }) => Promise<string>; slots: Slot[]; fromSlot: (s: Slot) => Promise<Game | string>; /** a new game, made on its own page */ fresh: (go: (g: Game) => Promise<string>) => void; stage: (s: Slot) => string }) {
  const s = useOnline(), [xs, setXs] = useState<Row[] | null>(null), [who, setWho] = useState(kept), [code, setCode] = useState(''), [at, setAt] = useState<Row | null>(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(''), [way, setWay] = useState('J'), [sure, setSure] = useState(''), [make, setMake] = useState(false), [seat, setSeat] = useState('');
  const read = async () => { if (!s.on || inClaude) return; try { setXs(await leagues()); setMsg(''); } catch (e) { setXs([]); setMsg(e instanceof NotReady ? 'Leagues with friends are not switched on yet on the server: the file biathlon_leagues.sql has to be run there once.' : said(e)); } };
  useEffect(() => { void read(); }, [s.on]);
  const run = async (k: string, f: () => Promise<string | void>) => { setBusy(k); setMsg(''); try { const m = await f(); if (m) setMsg(m); } catch (e) { setMsg(said(e)); } setBusy(''); }, named = () => { if (who.trim()) { keep(who.trim()); return true; } setMsg('Write your name first, so that the others know who you are.'); return false; };
  if (inClaude) return <Page h="Play with friends" back={back}><p>A shared league needs the website: a page inside Claude may not talk to the server where the league is kept.</p><p>Open <strong className="lgu">{SITE}</strong>, sign in there and choose “Play with friends”.</p></Page>;
  return <Page h="Play with friends" sub="One league, every manager on his own device. A race starts when everybody is ready, and it is the same race for all." back={back}>
    {!s.on ? <section><p>Every manager needs an account, so that the server knows whose team is whose.</p><Account done={() => {}} /></section> : <>
      {xs && xs.length > 0 && <section><h2>My leagues</h2><div className="slots2">{xs.map(r => { const m = r.people.find(p => p.me)!, b = look(r.meta.own, m.tid), o = r.people.filter(p => !p.me); return <div key={r.id} className="slot2"><Emblem look={b} size={40} /><div><strong>{b.name}</strong><small>{yr(r.meta.season)}, {PH[r.meta.phase] ?? r.meta.phase} · {o.length ? `with ${o.map(p => p.name).join(', ')}` : 'nobody has joined yet'}</small><small>Code {r.code}</small></div>
        {sure === r.id ? <><button className="danger" onClick={() => run(r.id, async () => { await leave(r.id); setSure(''); await read(); })}>{o.length ? 'Leave: the computer takes my team' : 'Delete this league'}</button><button onClick={() => setSure('')}>Stay</button></> : <><button className="go" disabled={!!busy} onClick={() => run(r.id, () => open(r.id))}>{busy === r.id ? 'Opening…' : 'Open'}</button><button onClick={() => setSure(r.id)}>Leave</button></>}</div>; })}</div></section>}
      {msg && !(make && at && way === 'J') && <p className="bad" role="alert">{msg}</p>}
      <section><Seg v={way} set={setWay} o={[['J', 'Join a league'], ['N', 'Start a league']]} /><label className="lgf">Your name in the league<input value={who} maxLength={24} onChange={e => setWho(e.target.value)} autoComplete="nickname" /></label>
        {way === 'J' ? <><form className="lgf lgc" onSubmit={e => { e.preventDefault(); if (named()) void run('find', async () => { setAt(null); const r = await find(code); if (r.people.some(p => p.me)) return open(r.id); setMake(false); setAt(r); }); }}><label>Code from your friend<input value={code} maxLength={12} autoCapitalize="characters" autoComplete="off" spellCheck={false} onChange={e => setCode(e.target.value.toUpperCase())} /></label><button className="go" disabled={!!busy || code.trim().length < 6}>{busy === 'find' ? 'Looking…' : 'Find the league'}</button></form>
          {at && (() => {
            const inIt = ALL.filter(t => !at.meta.t || at.meta.t.includes(t.tid)).map(t => ({ t, tid: t.tid, b: look(at.meta.own, t.tid), p: at.people.find(q => q.tid === t.tid) })), k = at.meta.k, rank = k && Object.keys(k).sort((x, y) => k[y] - k[x]), note = (tid: string) => { const i = rank?.indexOf(tid) ?? -1; return i < 0 ? '' : i ? `${nth(i + 1)} strongest squad` : 'strongest squad'; };
            const free = inIt.filter(x => !x.p), mid = [...free].sort((x, y) => (k?.[y.tid] ?? 0) - (k?.[x.tid] ?? 0))[Math.floor(free.length / 2)]?.tid ?? '', mine = free.some(x => x.tid === seat) ? seat : mid, all = inIt.map(x => ({ tid: x.tid, name: x.b.name }));
            const go = (tid: string, b?: Brand) => { if (named()) void run('join', async () => { let id: string; try { id = await enter(at.code, tid, who.trim()); } catch (e) { try { setAt(await find(at.code)); } catch { /* the first reason counts */ } throw e; } return open(id, b && { b, who: who.trim() }); }); };
            return make && free.length ? <><h3>Your own team</h3><p className="hint">It takes the place of a free team, with its athletes, contracts and draft picks. The others see it in every race.</p><Maker start={null} seat={{ tid: mine, set: setSeat, of: free.map(x => ({ tid: x.tid, name: x.b.name, note: note(x.tid) })), all, busy: !!busy, msg }} close={() => setMake(false)} done={b => go(mine, b)} /></>
              : <><h3>Choose your team</h3><p className="hint">{yr(at.meta.season)}, {PH[at.meta.phase] ?? at.meta.phase}. {at.people.map(p => `${p.name} runs ${look(at.meta.own, p.tid).name}`).join(', ')}. Create a team of your own, or take over one of these with its athletes, contracts and draft picks.</p><div className="grid">
                {free.length > 0 && <button className="tcard new" disabled={!!busy} onClick={() => { if (named()) { setMake(true); setTimeout(() => document.querySelector('.maker')?.scrollIntoView({ block: 'start' }), 60); } }}><span className="plus" aria-hidden="true">+</span><span><b>Create your own team</b><small>Name, colours, crest and suit</small></span></button>}
                {inIt.map(({ t, b, p }) => <button key={t.tid} className="tcard" disabled={!!p || !!busy} style={{ '--c': b.color, '--c2': b.color2, color: inkOn(b.color) } as any} onClick={() => go(t.tid)}><Emblem look={b} size={64} /><span><b>{b.name}</b><small>{p ? p.name : note(t.tid) ? `Free · ${note(t.tid)}` : 'Free'}</small></span></button>)}</div></>; })()}</>
          : <><p className="hint">Begin with a new season, or go on with one of your games. You get a code; your friend writes it on this page and chooses his team.</p><div className="slots2"><div className="slot2"><div><strong>A new game</strong><small>Ready squads or a fantasy draft together</small></div><button className="go" disabled={!!busy} onClick={() => { if (named()) fresh(async g => open(await create(g, who.trim()))); }}>Choose a team</button></div>
            {slots.map(q => { const b = q.look ?? former(q.tid) ?? TD[q.tid]; return <div key={q.sid} className="slot2"><Emblem look={b} size={40} /><div><strong>{b.name}</strong><small>{stage(q)}. Your own game stays as it is; the league begins as a copy</small></div><button disabled={!!busy} onClick={() => { if (named()) void run(q.sid, async () => { const g = await fromSlot(q); return typeof g === 'string' ? g : open(await create(g, who.trim())); }); }}>{busy === q.sid ? 'One moment…' : 'Use this one'}</button></div>; })}</div></>}</section></>}</Page>;
}

const ago = (s: number) => (s < 3600 ? `${Math.max(1, Math.round(s / 60))} min` : s < 86400 ? `${Math.round(s / 3600)} h` : `${Math.round(s / 86400)} days`), HERE = 25;
/** What this manager is doing now, in a word or two. */
export function stateOf(g: Game, m: Mate): [string, 'ok' | 'no' | 'off'] {
  if (resting(g, m.tid)) return ['the computer plays', 'off']; const gone = m.ago > HERE; if (isReady(g, m)) return ['ready', 'ok']; if (gone) return [`away for ${ago(m.ago)}`, 'off'];
  if (m.doing === 'live') return ['watching the race', 'no']; if (!stepKey(g)) return [onClock(g)?.tid === m.tid ? 'on the clock' : 'waiting for the pick', 'no']; return ['not ready yet', 'no'];
}
/** On every page: who is in the league and who is ready. */
export function LeagueBar({ g, rest }: { g: Game; rest: (tid: string, on: boolean) => void }) {
  const L = useLeague(), [done, setDone] = useState(false); if (!L) return null; const xs = L.people, link = L.code;
  return <section className="lgb" aria-label="Managers"><ul>{xs.map(m => { const [t, k] = stateOf(g, m); return <li key={m.tid} className={'l-' + k}><Emblem tid={m.tid} size={26} /><span><b>{m.me ? 'You' : m.name}</b><small>{k === 'ok' && <i aria-hidden="true">✓ </i>}{t}</small></span>{m.me ? resting(g, m.tid) && <button className="sm go" onClick={() => rest(m.tid, false)}>Take over again</button> : resting(g, m.tid) ? <button className="sm" onClick={() => rest(m.tid, false)}>Wait for {m.name} again</button> : m.ago > 120 && !isReady(g, m) && <button className="sm" title={`The computer makes the decisions of ${TD[m.tid].name} until ${m.name} is back`} onClick={() => rest(m.tid, true)}>Go on without {m.name}</button>}</li>; })}</ul>
    {xs.length < 2 && <p>Your friend joins on the same website: “Play with friends”, code <strong className="lgk">{link}</strong> <button className="sm" onClick={async () => { try { await navigator.clipboard.writeText(link); setDone(true); setTimeout(() => setDone(false), 2000); } catch { /* it can be read */ } }}>{done ? 'Copied' : 'Copy the code'}</button></p>}
    {g.phase === 'season' && g.sick === `${g.next}` && xs.length > 1 && <p>Somebody’s starter fell ill on arrival. Look at your line-up and press Ready once more.</p>}{L.error && <p className="bad" role="status">{L.error}</p>}{L.note && <p className="lgn" role="alert"><span>{L.note}</span><button className="sm" onClick={forgetNote}>All right</button></p>}</section>;
}
export interface Way { l: string; n?: number; live?: boolean }
/** The Ready buttons: nothing happens until every manager has pressed one. */
export function Gate({ g, ways, more }: { g: Game; ways: Way[]; /** a question before he is ready */ more?: string }) {
  const L = useLeague(), [ask, setAsk] = useState<Ready | null>(null), k = stepKey(g); useEffect(() => setAsk(null), [k]); if (!L) return null; const me = L.people.find(m => m.me); if (!me) return null;
  if (resting(g, me.tid)) return <p className="lgw">The computer plays for you.</p>; const on = isReady(g, me), wait = L.people.filter(m => !m.me && hands(g, m.tid) && !isReady(g, m)), no = blocked(g);
  if (L.going) return <p className="lgw" role="status">Everybody is ready…</p>;
  if (on) return <><p className="lgw" role="status"><b>✓ You are ready.</b> {wait.length ? `Waiting for ${wait.map(m => m.name).join(' and ')}.` : 'It begins now…'}</p><button disabled={L.busy} onClick={() => setReady(null)}>Not yet</button></>;
  if (ask) return <div className="sure" role="alertdialog" aria-label={more}><p>{more}</p><button className="go" onClick={() => { setAsk(null); void setReady(ask); }}>Ready anyway</button><button onClick={() => setAsk(null)}>Back</button></div>;
  return <>{ways.map((w, i) => <button key={w.l} className={i ? undefined : 'go'} disabled={!!no || L.busy} onClick={() => { const r = { k, n: w.n ?? 0, ...(w.live ? { live: true } : {}) }; if (more) setAsk(r); else void setReady(r); }}>{w.l}</button>)}{no ? <p className="lgw">{no}</p> : wait.length < L.people.length - 1 && L.people.length > 1 ? <p className="lgw">{L.people.filter(m => !m.me && isReady(g, m)).map(m => m.name).join(' and ')} {L.people.filter(m => !m.me && isReady(g, m)).length > 1 ? 'are' : 'is'} ready.</p> : null}</>;
}
/** The league itself, instead of the saved games. */
export function LeagueSheet({ g, close, menu, children }: { g: Game; close: () => void; menu: () => void; children?: ReactNode }) {
  const L = useLeague(); useEffect(() => { const f = (e: KeyboardEvent) => e.key === 'Escape' && close(); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []); if (!L) return null;
  return <div className="veil" onClick={close}><div className="sheet ask" role="dialog" aria-modal="true" aria-label="League" onClick={e => e.stopPropagation()}><button className="x" onClick={close} aria-label="Close">✕</button><h2>League with friends</h2><p className="hint">Everything is kept online after each step. Code for new managers: <strong className="lgk">{L.code}</strong></p><ul className="lgl">{L.people.map(m => <li key={m.tid}><Emblem tid={m.tid} size={32} /> <b>{m.name}</b> {TD[m.tid].name}</li>)}</ul>{children}<div className="acts"><button autoFocus onClick={close}>Keep playing</button><button className="go" onClick={menu}>Main menu</button></div></div></div>;
}
export { isStart };
