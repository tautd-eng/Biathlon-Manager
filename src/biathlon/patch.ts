// The difference between two states of a league: small enough to send after every step, and the way to join the changes of two managers.
/** v: a new value; o: changes inside an object, d: keys that went; x: a place in a list, how many go, what comes. */
export type Patch = { v: unknown } | { o: Record<string, Patch>; d?: string[] } | { x: [number, number, unknown[]] };
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true; if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i])); if (Array.isArray(b)) return false;
  const k = Object.keys(a), A = a as any, B = b as any; return k.length === Object.keys(b).length && k.every(q => q in B && same(A[q], B[q]));
}
/** From a to b; undefined when nothing changed. Both are plain JSON. */
export function diff(a: unknown, b: unknown): Patch | undefined {
  if (a === b) return undefined;
  if (Array.isArray(a) && Array.isArray(b)) { let p = 0, s = 0; const n = Math.min(a.length, b.length); while (p < n && same(a[p], b[p])) p++; if (p === a.length && p === b.length) return undefined; while (s < n - p && same(a[a.length - 1 - s], b[b.length - 1 - s])) s++; return { x: [p, a.length - p - s, b.slice(p, b.length - s)] }; }
  if (isObj(a) && isObj(b)) { const o: Record<string, Patch> = {}, d = Object.keys(a).filter(k => !(k in b)); for (const k in b) { const q = k in a ? diff(a[k], b[k]) : { v: b[k] }; if (q) o[k] = q; } return Object.keys(o).length || d.length ? { o, ...(d.length ? { d } : {}) } : undefined; }
  return { v: b };
}
/** A new value; parts that did not change are shared with the old one. */
export function apply(a: any, p: Patch | undefined): any {
  if (!p) return a; if ('v' in p) return p.v; if ('x' in p) { const [i, n, xs] = p.x; return [...a.slice(0, i), ...xs, ...a.slice(i + n)]; }
  const r = { ...a }; for (const k of p.d ?? []) delete r[k]; for (const k in p.o) r[k] = apply(a?.[k], p.o[k]); return r;
}
/** Do two changes of the same state touch the same thing in different ways? */
export function clash(a: Patch | undefined, b: Patch | undefined): boolean {
  if (!a || !b) return false; if (!('o' in a) || !('o' in b)) return !same(a, b);
  for (const k in a.o) if ((k in b.o && clash(a.o[k], b.o[k])) || b.d?.includes(k)) return true; return !!a.d?.some(k => k in b.o);
}
/** Puts the new state into the old object: pages that hold an athlete go on holding the right one. Lists keep the parts that are equal. */
export function graft(a: any, b: any): any {
  if (Array.isArray(a) && Array.isArray(b)) { const old = a.slice(); a.length = 0; let j = 0; for (const x of b) { const i = old.slice(j, j + 3).findIndex(y => same(y, x)); if (i >= 0) { a.push(old[j + i]); j += i + 1; } else a.push(x); } return a; }
  if (isObj(a) && isObj(b)) { for (const k of Object.keys(a)) if (!(k in b)) delete a[k]; for (const k in b) a[k] = graft(a[k], b[k]); return a; }
  return b;
}
