// Is this page older than the game it is asked to open? Then the new version has to be loaded first.
let on = false; const subs = new Set<() => void>();
export const outdated = () => on;
export const onFresh = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const setOutdated = () => { if (!on) { on = true; subs.forEach(f => f()); } };
/** The newest page, not the one kept for days without a connection. */
export async function loadNew() { try { const r = await navigator.serviceWorker?.getRegistration(); await r?.update(); } catch { /* the page itself is asked for anyway */ } location.reload(); }
