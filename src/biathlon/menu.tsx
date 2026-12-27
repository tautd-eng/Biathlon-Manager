// The way into the game: the door (sign in or play offline), the main menu and the pages behind it.
import { type ReactNode, useState } from 'react';
import { Emblem, Ridge } from './art';
import { TEAMS } from './teams';
import { inClaude, signIn, signOut } from './online';
import { setEntry, useOnline } from './cloud';
import { GuideList } from './hub';
import { SPEED, keepTaste, taste } from './watch';

declare const __ICON__: string, __BUILD__: string;
export type Screen = 'menu' | 'pals' | 'new' | 'load' | 'guide' | 'prefs' | 'feats';
function Scene({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <main className="gate"><div className="gatebg" aria-hidden="true"><Ridge c1="#2a7fb8" c2="#dfeaf4" /></div><div className={wide ? 'gatein wide' : 'gatein'}><header><img src={__ICON__} alt="" width={96} height={96} /><h1>Biathlon Manager</h1></header>{children}<p className="gatev">Version {__BUILD__}</p></div></main>;
}
/** Sign in (games follow you to every device) or play offline (games stay in this browser). */
export function Door({ done }: { done: () => void }) {
  const [mail, setMail] = useState(''), [pw, setPw] = useState(''), [busy, setBusy] = useState(''), [msg, setMsg] = useState('');
  const go = async (make: boolean) => {
    if (!mail.trim() || !pw) return setMsg('Write your e-mail and password first.'); if (make && pw.length < 6) return setMsg('The password needs at least six characters.');
    setBusy(make ? 'make' : 'in'); setMsg(''); try { await signIn(mail.trim(), pw, make); setEntry(null); done(); } catch (e) { setMsg(e instanceof TypeError ? 'No connection to the server. You can play offline and sign in later.' : (e as Error).message); setBusy(''); }
  };
  return <Scene wide><div className="gated">
    <form className="gatec" onSubmit={e => { e.preventDefault(); void go(false); }}><h2>Sign in</h2><p>Your games are kept in your account and open on any device. The account of the basketball game works here too.</p>
      <label>E-mail<input type="email" autoComplete="email" value={mail} onChange={e => setMail(e.target.value)} /></label><label>Password<input type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} /></label>{msg && <p className="bad" role="alert">{msg}</p>}
      <div className="gateb"><button className="go" disabled={!!busy}>{busy === 'in' ? 'One moment…' : 'Sign in'}</button><button type="button" disabled={!!busy} onClick={() => go(true)}>{busy === 'make' ? 'One moment…' : 'Create account'}</button></div></form>
    <div className="gatec"><h2>Play offline</h2><p>No account needed. Games stay only in this browser on this device, and clearing the browser’s data deletes them. You can sign in later: your games then go online too.</p><div className="gateb"><button disabled={!!busy} onClick={() => { setEntry('offline'); done(); }}>Play offline</button></div></div>
  </div></Scene>;
}
function Status({ door }: { door: () => void }) {
  const s = useOnline();
  if (inClaude) return <p className="gates"><i className={s.on && !s.error ? 'on' : ''} aria-hidden="true" />{s.on ? s.error || 'Games are saved online with your Claude account.' : 'Games are saved on this device.'}</p>;
  if (!s.on) return <p className="gates"><i aria-hidden="true" />Playing offline. Games stay on this device. <button onClick={door}>Sign in</button></p>;
  return <p className="gates"><i className={s.off || s.error ? '' : 'on'} aria-hidden="true" /><span>Signed in as <b>{s.who}</b>. {s.off ? 'Online saves are not switched on yet, so games stay on this device.' : s.error || (s.busy ? 'Saving online…' : 'Games are saved in your account.')}</span> <button onClick={() => { signOut(); door(); }}>Sign out</button></p>;
}
const I: Record<string, string> = { go: 'M7 4.5v15l12-7.5z', new: 'M12 5v14M5 12h14', pals: 'M9 11a3.2 3.2 0 1 0 0-6.4A3.200 3.200 0 0 0 9 11zM3 19c0-3.200 2.700-5.200 6-5.200s6 2 6 5.200M16 11a2.700 2.700 0 1 0-1-5.200M17 14c2.400.400 4 2.200 4 5', load: 'M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z', feats: 'M7 4h10v5a5 5 0 0 1-10 0zM7 5.500H4c0 3 1.500 4.500 3.300 4.700M17 5.500h3c0 3-1.500 4.500-3.300 4.700M12 14v3.500M8.500 20h7M9.500 17.500h5V20h-5z', guide: 'M12 6.5C10 5 7 4.6 4 5v13c3-.4 6 0 8 1.500 2-1.500 5-1.900 8-1.500V5c-3-.4-6 0-8 1.500zM12 6.500v13', prefs: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4M4 12h16' };
/** The last game, as the first line of the menu. */
export interface Last { look: any; name: string; line: string; online: boolean }
export function MainMenu({ feats, last, count, opening, msg, resume, go, door }: { feats: string; last: Last | null; count: number; opening: boolean; msg: string; resume: () => void; go: (s: Screen) => void; door: () => void }) {
  const items: [Screen, string, string][] = [['new', 'New game', 'Choose a team, create your own, or draft all squads'], ['pals', 'Play with friends', 'One league online: races start when everybody is ready'], ['load', 'Load game', count ? `${count === 1 ? 'One saved game' : `${count} saved games`}, or open one from a file` : 'Open a game from a file'], ['feats', 'Achievements', feats], ['guide', 'Guide', 'Races, attributes, mood, money, trades and the draft'], ['prefs', 'Preferences', 'How races are shown']];
  return <Scene><Status door={door} />{msg && <p className="bad" role="alert">{msg}</p>}<nav className="gatem" aria-label="Main menu">
    {last && <button className="go1" disabled={opening} onClick={resume}><Emblem look={last.look} size={54} /><b>{opening ? 'Opening…' : 'Continue'}</b><span>{last.name} · {last.line}</span></button>}
    {items.map(([k, t, d]) => <button key={k} className={!last && k === 'new' ? 'go1' : ''} onClick={() => go(k)}><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={I[k]} /></svg><b>{t}</b><span>{d}</span></button>)}</nav></Scene>;
}
/** A page behind the menu. */
export function Page({ h, sub, back, children }: { h: string; sub?: string; back: () => void; children: ReactNode }) { return <main className="start"><button className="backb gateback" onClick={back}><b aria-hidden="true">←</b><span>Main menu</span></button><h1>{h}</h1>{sub && <p className="hint">{sub}</p>}{children}</main>; }
export const GuidePage = ({ back }: { back: () => void }) => <Page h="Guide" sub="How the game works, in short." back={back}><GuideList /></Page>;
export function Prefs({ back }: { back: () => void }) {
  const [, bump] = useState(0), set = (v: Parameters<typeof keepTaste>[0]) => { keepTaste(v); bump(x => x + 1); };
  const Sp = ({ k, h }: { k: 'ski' | 'shoot'; h: string }) => <div><h2>{h}</h2><div className="seg" role="group" aria-label={h}>{SPEED.map(s => <button key={s} aria-pressed={taste[k] === s} onClick={() => set({ [k]: s })}>×{s}</button>)}</div></div>;
  return <Page h="Preferences" sub="Kept on this device for all games. You can change them during a race too." back={back}><section className="gatep"><Sp k="ski" h="Speed on the course" /><Sp k="shoot" h="Speed at the range" />
    <div><h2>Teams the director follows</h2><p className="hint">The cameras stay with these teams more often. Choose none for the usual television picture.</p><div className="seg">{TEAMS.map(t => { const on = taste.eye.includes(t.tid); return <button key={t.tid} aria-pressed={on} onClick={() => set({ eye: on ? taste.eye.filter(x => x !== t.tid) : [...taste.eye, t.tid] })}>{t.name}</button>; })}</div></div></section></Page>;
}
