// The pages of the online saves: sign in, what has gone online, and the question when another device has played on.
import { useEffect, useReducer, useState } from 'react';
import type { Game } from './game';
import { loadNew, onFresh, outdated } from './fresh';
import { forgetExpired, inClaude, keepMine, onState, sendNow, signIn, signOut, state } from './online';

export function useOnline() { const [, f] = useReducer(x => x + 1, 0); useEffect(() => onState(f), []); return state; }
const when = (t: number) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
/** What was answered at the door; the door is not shown again after "offline", and never while signed in or inside claude.ai. */
const NO = 'biathlon-offline'; let away = (() => { try { return !!localStorage.getItem(NO); } catch { return false; } })();
export const setEntry = (v: 'offline' | null) => { away = v === 'offline'; try { if (away) localStorage.setItem(NO, '1'); else localStorage.removeItem(NO); } catch { /* asked again next time */ } };
export const atDoor = () => !inClaude && !state.on && !away;

/** This page is older than the game: nothing is saved over it, and the way to the new version is one press. */
export function FreshBar() {
  const [, f] = useReducer(x => x + 1, 0); useEffect(() => onFresh(f), []); if (!outdated()) return null;
  return <div className="freshb" role="alert"><span><b>A newer version is out.</b> {inClaude ? 'Close this page and open it again: your game is safe.' : 'Your game is safe, but this page is too old for it.'}</span>{!inClaude && <button className="go" onClick={() => void loadNew()}>Load the new version</button>}</div>;
}
/** One line: is the game online? */
export function CloudLine({ g }: { g?: Game }) {
  const s = useOnline(); if (!s.on) return null;
  const text = s.off ? 'Online saves are not switched on yet on the server. Games are saved on this device.' : s.error || (s.busy ? 'Saving online…' : s.last ? `Saved online ${when(s.last)}.` : s.on === 'claude' ? 'Games are saved online with your Claude account.' : 'Games are saved online in your account.');
  return <p className="cloudl" role="status"><i className={s.off || s.error ? 'cl-no' : s.busy ? 'cl-go' : 'cl-ok'} aria-hidden="true" /><span>{text}</span>{g && !s.off && !s.newer && <button disabled={s.busy} onClick={() => sendNow(g)}>Save online now</button>}</p>;
}
export function Account({ g, done }: { g?: Game; done: () => void }) {
  const s = useOnline(), [open, setOpen] = useState(false), [make, setMake] = useState(false), [mail, setMail] = useState(''), [pw, setPw] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { done(); }, [s.on, s.busy]);
  if (inClaude) return s.on ? <CloudLine g={g} /> : null;
  if (s.on) return <div className="cloudb"><CloudLine g={g} /><p className="cloudw">Signed in as <b>{s.who}</b> <button onClick={() => { signOut(); done(); }}>Sign out</button></p></div>;
  if (!open) return <p className="cloudl"><span>Games are kept only on this device.</span><button onClick={() => setOpen(true)}>Sign in to save online</button></p>;
  const go = async () => { setBusy(true); setMsg(''); try { await signIn(mail.trim(), pw, make); setPw(''); setEntry(null); } catch (e) { setMsg(e instanceof TypeError ? 'No connection to the server.' : (e as Error).message); } setBusy(false); };
  return <form className="cloudb cloudf" onSubmit={e => { e.preventDefault(); void go(); }}><h3>{make ? 'Create an account' : 'Sign in'}</h3><p>Your games then follow you to every device. The account of the basketball game works here too.</p>
    <label>E-mail<input type="email" autoComplete="email" required value={mail} onChange={e => setMail(e.target.value)} /></label><label>Password<input type="password" autoComplete={make ? 'new-password' : 'current-password'} required minLength={6} value={pw} onChange={e => setPw(e.target.value)} /></label>{msg && <p className="bad" role="alert">{msg}</p>}
    <div className="cloudg"><button className="go" disabled={busy}>{busy ? 'One moment…' : make ? 'Create account' : 'Sign in'}</button><button type="button" onClick={() => { setMake(!make); setMsg(''); }}>{make ? 'I have an account' : 'Create an account'}</button><button type="button" onClick={() => setOpen(false)}>Not now</button></div></form>;
}
/** The sign-in has run out: said on every page, for from now on nothing goes online. */
export function Expired({ go }: { go: () => void }) { const s = useOnline(); return s.expired && !s.on ? <div className="cloudn" role="alert"><div><b>Your sign-in has expired</b><span>Games are now saved only on this device. Sign in again and they go online.</span></div><button className="go" onClick={go}>Sign in</button><button onClick={forgetExpired}>Not now</button></div> : null; }
/** Another device has played this game further. */
export function Newer({ g, pick, open }: { g: Game; pick: (sid: string) => Promise<string>; open: (x: { season: number; phase: string }) => string }) {
  const s = useOnline(), n = s.newer, [msg, setMsg] = useState(''), [busy, setBusy] = useState(false); if (!n || n.sid !== g.sid) return null;
  return <div className="cloudn" role="alert"><div><b>This game was also played on another device</b><span>The online copy is from {when(n.at)}: {open(n)}. Which one do you want to go on with? The other one is lost.</span>{msg && <span className="bad">{msg}</span>}</div><button className="go" disabled={busy} onClick={async () => { setBusy(true); setMsg(await pick(n.sid)); setBusy(false); }}>{busy ? 'Opening…' : 'Open the online copy'}</button><button disabled={busy} onClick={() => keepMine(g)}>Keep this one</button></div>;
}
