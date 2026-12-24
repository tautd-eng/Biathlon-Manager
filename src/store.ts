// Browser storage of this game only. Every game on tautd-eng.github.io shares one origin, so without
// a prefix this one would read and overwrite the basketball game's settings, sign-in and saves.
const PRE = 'biathlon:';
const wrap = (get: () => Storage) => ({
  getItem: (k: string) => get().getItem(PRE + k),
  setItem: (k: string, v: string) => get().setItem(PRE + k, v),
  removeItem: (k: string) => get().removeItem(PRE + k),
});
export const localStore = wrap(() => globalThis.localStorage);
export const sessionStore = wrap(() => globalThis.sessionStorage);
