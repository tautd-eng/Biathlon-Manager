// One athlete in 3D: a single skinned mesh (body, skis, poles, rifle) and the poses – skating, tuck, standing, prone.
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Bone, Matrix4, Mesh, MeshStandardMaterial, Skeleton, SkinnedMesh, SRGBColorSpace, Texture, Vector3 } from 'three';
import { ExtrudeGeometry, Path, Shape } from 'three';
import { crestPicture } from './art';
import { BODY } from './bodies';
import type { Brand } from './teams';
import { BLACK, LENSES, tint } from './kit';
import type { Look } from './scene';
import { cloth } from './scene';
type V3 = [number, number, number];
// bones: pelvis, spine, chest, head, then left/right thigh, shin, foot, upper arm, forearm, hand, pole, and the rifle
const B = { H: 0, T: 1, C: 2, N: 3, th: 4, sh: 6, ft: 8, ua: 10, fa: 12, ha: 14, po: 16, ri: 18, tail: 19 };
void 0;
const REST: V3[] = [[0, 0.95, 0], [0, 1, 0], [0, 1.22, 0], [0, 1.5, 0], [0.095, 0.92, 0], [-0.095, 0.92, 0], [0.095, 0.49, 0], [-0.095, 0.49, 0], [0.095, 0.08, 0], [-0.095, 0.08, 0], [0.19, 1.398, 0], [-0.19, 1.398, 0], [0.19, 1.13, 0], [-0.19, 1.13, 0], [0.19, 0.87, 0], [-0.19, 0.87, 0], [0.19, 0.85, 0], [-0.19, 0.85, 0], [0, 0, 0], [0, 1.605, -0.085]];
/** Half the width of shoulders and hips: men, women. */
const SHO = [0.198, 0.166], HIP = [0.092, 0.099];
const restOf = (w: number) => REST.map((p, i): V3 => (i >= B.ua && i < B.ri ? [Math.sign(p[0]) * SHO[w], p[1], p[2]] : i >= B.th && i < B.ua ? [Math.sign(p[0]) * HIP[w], p[1], p[2]] : p));
const L1 = 0.43, L2 = 0.41, A1 = 0.268, A2 = 0.26, FIST = 0.075;
type Mat = 'suit' | 'suit2' | 'dark' | 'skin' | 'hat' | 'hat2' | 'hair' | 'lens' | 'boot' | 'ski' | 'skiB' | 'pole' | 'wood' | 'gun' | 'glove' | 'white' | 'beard' | 'eye' | 'cuff' | 'collar';
interface Part { nor: number[]; pos: number[]; idx: number[]; bone: number[][]; wt: number[][]; mat: Mat[] }
const G: Part = { nor: [], pos: [], idx: [], bone: [], wt: [], mat: [] };
type W = [number, number][];
const vert = (p: V3, w: W, m: Mat) => { G.pos.push(...p); const b = [0, 0, 0, 0], q = [0, 0, 0, 0]; w.forEach(([i, v], k) => { b[k] = i; q[k] = v; }); G.bone.push(b); G.wt.push(q); G.mat.push(m); G.nor.push(0, 0, 0); return G.mat.length - 1; };
/** A tube through rings; the material may depend on the ring and the angle (stripes). */
function tube(rings: { p: V3; rx: number; rz: number; w: W }[], n: number, m: (r: number, a: number) => Mat, cap = true) {
  const at: number[][] = rings.map((r, i) => Array.from({ length: n }, (_, k) => { const a = (k / n) * 6.28318; return vert([r.p[0] + Math.cos(a) * r.rx, r.p[1], r.p[2] + Math.sin(a) * r.rz], r.w, m(i, a)); }));
  const up = rings[1].p[1] > rings[0].p[1]; for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) { const a = at[i][k], b = at[i][(k + 1) % n], c = at[i + 1][k], d = at[i + 1][(k + 1) % n]; up ? G.idx.push(a, c, b, c, d, b) : G.idx.push(a, b, c, b, d, c); }
  if (cap) for (const [i, f] of [[0, !up], [rings.length - 1, up]] as const) { const r = rings[i], c = vert(r.p, r.w, m(i, 0)); for (let k = 0; k < n; k++) { const a = at[i][k], b = at[i][(k + 1) % n]; f ? G.idx.push(c, b, a) : G.idx.push(c, a, b); } }
}
function ball(c: V3, r: V3, w: W, m: Mat, from = 0, to = 1, n = 12, h = 8) {
  const at: number[][] = []; for (let i = 0; i <= h; i++) { const t = (from + ((to - from) * i) / h) * Math.PI; at.push(Array.from({ length: n + 1 }, (_, k) => { const a = (k / n) * 6.28318; return vert([c[0] + r[0] * Math.sin(t) * Math.cos(a), c[1] + r[1] * Math.cos(t), c[2] + r[2] * Math.sin(t) * Math.sin(a)], w, m); })); }
  for (let i = 0; i < h; i++) for (let k = 0; k < n; k++) { const a = at[i][k], b = at[i][k + 1], d = at[i + 1][k], e = at[i + 1][k + 1]; G.idx.push(a, b, d, b, e, d); }
}
function box(c: V3, s: V3, w: W, m: Mat) { const f: [V3, V3, V3][] = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]; for (const [n, u, v] of f) { const q = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => vert([0, 1, 2].map(i => c[i] + ((n[i] + a * u[i] + b * v[i]) * s[i]) / 2) as V3, w, m)); G.idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }
/** Along z: skis, barrel. */
function rod(pts: V3[], rx: number[], ry: number[], w: W, m: Mat, n = 8) { const at = pts.map((p, i) => Array.from({ length: n }, (_, k) => { const a = (k / n) * 6.28318; return vert([p[0] + Math.cos(a) * rx[i], p[1] + Math.sin(a) * ry[i], p[2]], w, m); })); for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < n; k++) { const a = at[i][k], b = at[i][(k + 1) % n], c = at[i + 1][k], d = at[i + 1][(k + 1) % n]; G.idx.push(a, b, c, b, d, c); } }
type Built = { geo: BufferGeometry; mat: Mat[]; zone: number[]; soft: Float32Array; inv: Matrix4[]; index: number[][]; bib: BufferGeometry };
const base: (Built | undefined)[] = [];
const raw = (t: string) => { const b = atob(t), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
/** A real body (see bodies.ts) with boots, skis, poles, glasses, rifle and its harness built around it. */
function body(w: number): Built {
  if (base[w]) return base[w]!; for (const k of ['pos', 'nor', 'idx', 'bone', 'wt', 'mat'] as const) G[k].length = 0; const { C, N } = B, D = BODY[w], E = D.eye;
  const P0 = new Int16Array(raw(D.pos)), N0 = new Int8Array(raw(D.nor)), B0 = new Uint8Array(raw(D.b)), W0 = new Uint8Array(raw(D.w)), K0 = new Uint8Array(raw(D.part)), soft: number[] = [];
  for (let i = 0; i < D.n; i++) { const q: W = []; let leg = 0, arm = 0; for (let j = 0; j < 4; j++) { const b = B0[i * 4 + j], k = W0[i * 4 + j] / 255; q.push([b, k]); if (b >= B.th && b < B.ua) leg += k; if (b >= B.ua && b < B.po) arm += k; } vert([P0[i * 3] / 16000, P0[i * 3 + 1] / 16000, P0[i * 3 + 2] / 16000], q, (['suit', 'skin', 'glove', 'hat', 'eye'] as Mat[])[K0[i]]); G.nor.splice(i * 3, 3, N0[i * 3] / 127, N0[i * 3 + 1] / 127, N0[i * 3 + 2] / 127); soft.push(leg, arm); }
  const hi = Array.from(new Uint16Array(raw(D.hi))), lo = Array.from(new Uint16Array(raw(D.lo)));
  // how far the trunk reaches from its axis at this height and angle (0 = front)
  const trunk: number[] = [], over: number[] = []; for (let i = 0; i < D.n; i++) if (K0[i] === 0 && soft[i * 2] < 0.3 && soft[i * 2 + 1] < 0.45) trunk.push(i); for (let i = 0; i < D.n; i++) if (K0[i] < 2 && soft[i * 2] < 0.3 && soft[i * 2 + 1] < 0.8 && P0[i * 3 + 1] < 1.52 * 16000) over.push(i);
  const reach = (y: number, a: number) => { let m = 0.05; const sx = Math.sin(a), cz = Math.cos(a); for (const i of trunk) { const p = i * 3; if (Math.abs(G.pos[p + 1] - y) > 0.022) continue; const d = G.pos[p] * sx + G.pos[p + 2] * cz, off = Math.abs(G.pos[p] * cz - G.pos[p + 2] * sx); if (off < 0.028 && d > m) m = d; } return m; };
  for (const s of [0, 1]) { const x = s ? -1 : 1, sh = B.sh + s, ft = B.ft + s, po = B.po + s, fx = x * HIP[w], hx = x * SHO[w], f: W = [[ft, 1]], k = w ? 0.94 : 1;
    // the boot: a stiff sole, a pointed toe, a cuff round the ankle with a strap
    { const R = [[-0.088, 0.062, 0.012, 0.022], [-0.08, 0.06, 0.029, 0.04], [-0.045, 0.064, 0.036, 0.05], [0.0, 0.066, 0.038, 0.052], [0.045, 0.058, 0.041, 0.043], [0.09, 0.05, 0.045, 0.034], [0.13, 0.045, 0.045, 0.028], [0.165, 0.042, 0.038, 0.024], [0.188, 0.04, 0.026, 0.019], [0.198, 0.038, 0.008, 0.01]]; rod(R.map(q => [fx, q[1], q[0]] as V3), R.map(q => q[2] * k), R.map(q => q[3]), f, 'boot', 14); rod([[fx, 0.019, -0.084], [fx, 0.018, -0.05], [fx, 0.018, 0.02], [fx, 0.018, 0.12], [fx, 0.02, 0.185]], [0.02, 0.034, 0.034, 0.044, 0.024].map(q => q * k), [0.008, 0.009, 0.009, 0.009, 0.007], f, 'white', 10); }
    tube([{ p: [fx, 0.07, -0.004], rx: 0.039, rz: 0.05, w: f }, { p: [fx, 0.12, -0.006], rx: 0.044, rz: 0.052, w: f }, { p: [fx, 0.155, -0.008], rx: 0.049, rz: 0.055, w: [[ft, 0.75], [sh, 0.25]] }, { p: [fx, 0.19, -0.01], rx: 0.052, rz: 0.058, w: [[ft, 0.45], [sh, 0.55]] }, { p: [fx, 0.198, -0.01], rx: 0.046, rz: 0.051, w: [[ft, 0.45], [sh, 0.55]] }], 14, i => (i === 2 ? 'cuff' : 'boot'));
    // ski with binding
    rod([[fx, 0.024, -0.82], [fx, 0.013, -0.7], [fx, 0.013, -0.3], [fx, 0.016, 0], [fx, 0.013, 0.4], [fx, 0.011, 0.75], [fx, 0.026, 0.93], [fx, 0.055, 1.02], [fx, 0.082, 1.07]], [0.018, 0.0215, 0.022, 0.022, 0.022, 0.022, 0.021, 0.016, 0.005], [0.003, 0.006, 0.008, 0.01, 0.008, 0.005, 0.003, 0.002, 0.0015], f, 'ski', 8);
    box([fx, 0.0225, 0.42], [0.03, 0.002, 0.44], f, 'skiB'); box([fx, 0.0225, -0.42], [0.03, 0.002, 0.36], f, 'skiB'); box([fx, 0.026, 0.05], [0.036, 0.012, 0.3], f, 'gun'); box([fx, 0.034, 0.2], [0.032, 0.016, 0.05], f, 'gun');
    // pole: cork grip, strap, shaft, basket
    tube([{ p: [hx, 0.93, 0], rx: 0.004, rz: 0.004, w: [[po, 1]] }, { p: [hx, 0.922, 0], rx: 0.016, rz: 0.018, w: [[po, 1]] }, { p: [hx, 0.895, 0], rx: 0.013, rz: 0.015, w: [[po, 1]] }, { p: [hx, 0.8, 0], rx: 0.011, rz: 0.012, w: [[po, 1]] }], 8, () => 'gun'); tube([{ p: [hx, 0.81, 0], rx: 0.0082, rz: 0.0082, w: [[po, 1]] }, { p: [hx, -0.58, 0], rx: 0.0048, rz: 0.0048, w: [[po, 1]] }], 7, () => 'pole'); tube([{ p: [hx, -0.5, 0.01], rx: 0.005, rz: 0.005, w: [[po, 1]] }, { p: [hx, -0.53, 0.014], rx: 0.024, rz: 0.036, w: [[po, 1]] }], 9, () => 'white');
    // the harness of the rifle: over the shoulder, down the chest, under the arm
    const x0 = w ? 0.082 : 0.1, path: [number, number, number][] = []; let best: number[]; for (let i = 0; i <= 14; i++) { const t = i / 14, a = -2.2 + t * (w ? 3.45 : 3.72); best = [0, 0, 0]; let m = 0.02; const xx = x0 + 0.05 * Math.max(0, t - 0.55) * 2 * (w ? 0.75 : 1); for (const v of over) { const p = v * 3; if (Math.abs(G.pos[p] - xx) > 0.02) continue; const dy = G.pos[p + 1] - 1.33, dz = G.pos[p + 2], d = dy * Math.cos(a) + dz * Math.sin(a), off = Math.abs(dy * Math.sin(a) - dz * Math.cos(a)); if (off < 0.03 && d > m) m = d; } path.push([x * xx, 1.33 + Math.cos(a) * (m + 0.014), Math.sin(a) * (m + 0.014)]); }
    for (let n = 0; n < 2; n++) for (let i = 1; i < 14; i++) { path[i][1] = (path[i - 1][1] + 2 * path[i][1] + path[i + 1][1]) / 4; path[i][2] = (path[i - 1][2] + 2 * path[i][2] + path[i + 1][2]) / 4; }
    { const at = path.map(q => { return [-1, 1].map(z => { const px = q[0] + z * 0.015; let bi = 0, bd = 9; for (const v of over) { const d = (G.pos[v * 3] - px) ** 2 + (G.pos[v * 3 + 1] - q[1]) ** 2 + (G.pos[v * 3 + 2] - q[2]) ** 2; if (d < bd) { bd = d; bi = v; } } const nn = [G.nor[bi * 3], G.nor[bi * 3 + 1], G.nor[bi * 3 + 2]], at3 = [px, q[1], q[2]], gap = 0.013 - at3.reduce((t, h, k) => t + (h - G.pos[bi * 3 + k]) * nn[k], 0); if (gap > 0) for (let k = 0; k < 3; k++) at3[k] += nn[k] * gap; const wt: W = G.bone[bi].map((b, k): [number, number] => [b, G.wt[bi][k]]); return vert(at3 as V3, wt, 'gun'); }); }); for (let i = 0; i < 14; i++) { const [a, b] = at[i], [c, d] = at[i + 1]; G.idx.push(a, c, b, b, c, d); } }
  }
  // a stand-up collar of its own, so that skin and suit never have to meet
  { const nk: number[] = []; let zc = 0, zn = 0; for (let i = 0; i < D.n; i++) if (K0[i] < 2 && soft[i * 2 + 1] < 0.4 && P0[i * 3 + 1] > 1.44 * 16000 && P0[i * 3 + 1] < 1.57 * 16000) { nk.push(i); if (Math.abs(G.pos[i * 3 + 1] - 1.51) < 0.008 && Math.abs(G.pos[i * 3]) > 0.03 && Math.abs(G.pos[i * 3]) < 0.07) { zc += G.pos[i * 3 + 2]; zn++; } } zc /= zn || 1; const A = 28, at: number[][] = [], rad = (y: number, a: number) => { let m = 0.03; for (const i of nk) { if (Math.abs(G.pos[i * 3 + 1] - y) > 0.011) continue; const x = G.pos[i * 3], z = G.pos[i * 3 + 2] - zc, d = x * Math.sin(a) + z * Math.cos(a), o = Math.abs(x * Math.cos(a) - z * Math.sin(a)); if (o < 0.02 && d > m && d < 0.1) m = d; } return m; };
    const tops = Array.from({ length: A }, (_, k) => { const a = (k / A) * TAU; return 1.5335 - 0.0195 * Math.cos(a); }), R = [0, 0.33, 0.66, 1, 1].map((t, j) => { const q = tops.map((y, k) => Math.min(0.09, rad(y - 0.046 * (1 - t), (k / A) * TAU))); const u = q.map((v, k) => (q[(k + A - 1) % A] + 2 * v + q[(k + 1) % A]) / 4); return u.map(v => v + [0.003, 0.0055, 0.0065, 0.0075, 0.002][j]); });
    R.forEach((q, j) => at.push(q.map((v, k) => { const a = (k / A) * TAU, y = tops[k] - 0.046 * (1 - [0, 0.33, 0.66, 1, 1][j]) - (j === 4 ? 0.004 : 0), x = Math.sin(a) * v, z = zc + Math.cos(a) * v; let bi = 0, bd = 9; for (const i of nk) { const d = (G.pos[i * 3] - x) ** 2 + (G.pos[i * 3 + 1] - y) ** 2 + (G.pos[i * 3 + 2] - z) ** 2; if (d < bd) { bd = d; bi = i; } } return vert([x, y, z], G.bone[bi].map((b, h): [number, number] => [b, G.wt[bi][h]]), j > 2 ? 'cuff' : 'collar'); }))); for (let j = 0; j < 4; j++) for (let k = 0; k < A; k++) { const a = at[j][k], b = at[j][(k + 1) % A], c = at[j + 1][k], d = at[j + 1][(k + 1) % A]; G.idx.push(a, b, c, b, d, c); } }
  const n: W = [[N, 1]];
  if (w) { const t: W = [[B.tail, 1]], ring = (y: number, z: number, r: number) => ({ p: [0, y, z] as V3, rx: r, rz: r * 0.85, w: t }); tube([ring(1.625, -0.068, 0.02), ring(1.61, -0.098, 0.019), ring(1.6, -0.108, 0.03), ring(1.565, -0.122, 0.035), ring(1.5, -0.126, 0.034), ring(1.43, -0.122, 0.028), ring(1.36, -0.116, 0.019), ring(1.3, -0.112, 0.006)], 11, i => (i < 2 ? 'gun' : 'hair')); }
  const before = G.idx.length;
  // sports glasses: a curved shield that leaves room for the nose, a rim above, arms back to the ears
  { const nA = 20, rows = 4, z0 = E[2] - 0.05, at: number[][] = []; for (let j = 0; j <= rows; j++) at.push(Array.from({ length: nA + 1 }, (_, i) => { const a = -1.22 + (i / nA) * 2.44, ax = Math.abs(a), top = E[1] + 0.0225 - 0.006 * ax * ax, low = E[1] - 0.024 + 0.0165 * Math.exp(-((a / 0.17) ** 2)) + 0.008 * ax * ax, t = j / rows, bulge = 0.004 * Math.sin(Math.PI * t); return vert([Math.sin(a) * 0.079, low + (top - low) * t, z0 + Math.cos(a) * ((w ? 0.093 : 0.087) + bulge) - (1 - t) * 0.004], n, 'lens'); })); for (let j = 0; j < rows; j++) for (let i = 0; i < nA; i++) { const a = at[j][i], b = at[j][i + 1], c = at[j + 1][i], d = at[j + 1][i + 1]; G.idx.push(a, b, c, b, d, c); }
    const rim: V3[] = Array.from({ length: 21 }, (_, i) => { const a = -1.22 + (i / 20) * 2.44, p = at[rows][i] * 3; void a; return [G.pos[p], G.pos[p + 1], G.pos[p + 2] + 0.001] as V3; }); const strip = rim.map(q => [vert([q[0], q[1] - 0.003, q[2]], n, 'gun'), vert([q[0] * 1.01, q[1] + 0.004, q[2] - 0.002], n, 'gun')]); for (let i = 0; i < 20; i++) G.idx.push(strip[i][0], strip[i + 1][0], strip[i][1], strip[i + 1][0], strip[i + 1][1], strip[i][1]);
    for (const x of [-1, 1]) { const q = rim[x < 0 ? 0 : 20]; box([x * 0.0765, q[1] - 0.004, (q[2] - 0.0) / 2], [0.003, 0.009, q[2]], n, 'gun'); } }
  const lensTo = G.idx.length;
  // the rifle: a shaped stock with a thumb hole, barrel, sights, magazines; muzzle along +z, the origin at the grip
  { const r: W = [[B.ri, 1]], S = new Shape(); const pts = [[-0.3, 0.03], [-0.17, 0.034], [-0.15, 0.052], [-0.06, 0.05], [-0.045, 0.02], [0.1, 0.016], [0.36, 0.012], [0.385, 0.0], [0.37, -0.014], [0.2, -0.026], [0.15, -0.07], [0.1, -0.07], [0.085, -0.03], [0.02, -0.03], [-0.002, -0.105], [-0.045, -0.105], [-0.05, -0.05], [-0.09, -0.052], [-0.13, -0.085], [-0.3, -0.115]]; S.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) S.lineTo(q[0], q[1]); S.closePath(); const h = new Path(); h.moveTo(-0.27, -0.0); h.lineTo(-0.16, 0.002); h.lineTo(-0.13, -0.02); h.lineTo(-0.15, -0.055); h.lineTo(-0.27, -0.078); h.closePath(); S.holes.push(h);
    const put = (g: BufferGeometry, m: Mat, f: (x: number, y: number, z: number) => V3) => { const q = g.index ? g.toNonIndexed() : g, a = q.attributes.position; for (let i = 0; i < a.count; i += 3) { const k = [0, 1, 2].map(j => vert(f(a.getX(i + j), a.getY(i + j), a.getZ(i + j)), r, m)); G.idx.push(k[0], k[1], k[2]); } };
    put(new ExtrudeGeometry(S, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2, steps: 1 }), 'wood', (x, y, z) => [-(z - 0.011), y, x]);
    box([0, -0.043, -0.311], [0.036, 0.15, 0.014], r, 'gun'); box([0, 0.037, 0.05], [0.026, 0.032, 0.25], r, 'gun'); rod([[0, 0.04, 0.12], [0, 0.04, 0.5], [0, 0.04, 0.78]], [0.0105, 0.0095, 0.0085], [0.0105, 0.0095, 0.0085], r, 'gun', 9); rod([[0, 0.04, 0.7], [0, 0.04, 0.79]], [0.0125, 0.0125], [0.0125, 0.0125], r, 'gun', 9); rod([[0, 0.078, -0.03], [0, 0.078, 0.0]], [0.019, 0.019], [0.019, 0.019], r, 'gun', 12); box([0, 0.062, -0.01], [0.012, 0.03, 0.05], r, 'gun'); rod([[0, 0.068, 0.735], [0, 0.068, 0.78]], [0.0125, 0.0125], [0.0125, 0.0125], r, 'gun', 10); box([0.02, 0.036, -0.03], [0.05, 0.01, 0.012], r, 'gun'); box([0, -0.05, 0.13], [0.024, 0.07, 0.036], r, 'gun'); for (let i = 0; i < 4; i++) box([0, -0.026, 0.19 + i * 0.043], [0.03, 0.03, 0.034], r, 'white'); }
  const rest = G.idx.slice(0, before), lens = G.idx.slice(before, lensTo), tail = G.idx.slice(lensTo), index = [[...hi, ...rest, ...lens, ...tail], [...lo, ...rest, ...lens, ...tail]];
  // flat, hard edges for what is built, the sculpted normals for the body
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(G.pos), 3)); g.setIndex([...rest, ...lens, ...tail]); g.computeVertexNormals(); const nr = g.getAttribute('normal') as BufferAttribute; for (let i = 0; i < D.n; i++) nr.setXYZ(i, G.nor[i * 3], G.nor[i * 3 + 1], G.nor[i * 3 + 2]); g.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(G.bone.flat()), 4)); g.setAttribute('skinWeight', new BufferAttribute(new Float32Array(G.wt.flat()), 4));
  // the bib: cloth round the chest with the number on it
  const bw = 14, bh = 6, bp: number[] = [], bu: number[] = [], bi: number[] = []; const rr = Array.from({ length: bh + 1 }, (_, j) => Array.from({ length: bw + 1 }, (_, i) => { const y = 1.165 + (j / bh) * 0.225, lim = 1.12 - 0.42 * Math.pow(j / bh, 2); return reach(y, (i / bw * 2 - 1) * lim); })); for (let j = 0; j <= bh; j++) { const st = (1.12 - 0.42 * Math.pow(j / bh, 2)) * 2 / bw, src = rr[j].slice(); for (let i = 0; i <= bw; i++) for (let a = 0; a < i; a++) for (let b = i + 1; b <= bw; b++) { const A = (i - a) * st, Z = (b - i) * st; if (A + Z > 3) continue; const h = (src[a] * src[b] * Math.sin(A + Z)) / (src[a] * Math.sin(A) + src[b] * Math.sin(Z)); if (h > rr[j][i]) rr[j][i] = h; } } for (let q = 0; q < 2; q++) for (let j = 1; j < bh; j++) for (let i = 0; i <= bw; i++) rr[j][i] = (rr[j - 1][i] + rr[j][i] * 2 + rr[j + 1][i]) / 4;
  for (let j = 0; j <= bh; j++) for (let i = 0; i <= bw; i++) { const y = 1.165 + (j / bh) * 0.225, lim = 1.12 - 0.42 * Math.pow(j / bh, 2), a = (i / bw * 2 - 1) * lim, m = rr[j][i] + 0.0085, px = Math.sin(a) * m; bp.push(px, y - REST[C][1], Math.cos(a) * m); bu.push(0.5 + px / 0.3, j / bh); if (i && j) { const k = j * (bw + 1) + i; bi.push(k - bw - 2, k - bw - 1, k - 1, k - bw - 1, k, k - 1); } } const bib = new BufferGeometry(); bib.setAttribute('position', new BufferAttribute(new Float32Array(bp), 3)); bib.setAttribute('uv', new BufferAttribute(new Float32Array(bu), 2)); bib.setIndex(bi); bib.computeVertexNormals();
  const sf = new Float32Array(G.mat.length * 2); sf.set(soft);
  return (base[w] = { geo: g, bib, index, soft: sf, mat: G.mat.slice(), zone: G.mat.map((m): number => (m === 'suit' ? 1 : m === 'skin' ? 4 : m === 'hat' ? 5 : m === 'eye' ? 6 : m === 'hair' ? 7 : m === 'glove' ? 8 : m === 'lens' ? 9 : m === 'wood' ? 10 : m === 'ski' || m === 'skiB' ? 11 : m === 'pole' ? 12 : m === 'boot' ? 13 : 0)), inv: restOf(w).map(p => new Matrix4().makeTranslation(-p[0], -p[1], -p[2])) });
}
// the names of the teams, one line each on a shared picture
const SIGN: { value: Texture | null } = { value: null }, lines: string[] = [];
let signs: HTMLCanvasElement | null = null;
// and their crests, eight to a row
const CREST: { value: Texture | null } = { value: null }; let crests: HTMLCanvasElement | null = null; const worn: string[] = [];
function badgeOf(b: Brand, i: number) {
  const key = [b.color, b.color2, b.em, b.fr, b.or].join(); if (worn[i] === key) return; worn[i] = key; if (!crests) { crests = document.createElement('canvas'); crests.width = 1024; crests.height = 512; CREST.value = new CanvasTexture(crests); CREST.value.colorSpace = SRGBColorSpace; CREST.value.anisotropy = 4; }
  crestPicture(b, 128).then(p => { if (worn[i] !== key) return; const c = crests!.getContext('2d')!, x = (i % 8) * 128, y = (i >> 3) * 128; c.clearRect(x, y, 128, 128); c.drawImage(p, x + 3, y + 3, 122, 122); CREST.value!.needsUpdate = true; }).catch(() => { if (worn[i] === key) worn[i] = ''; });
}
function plate(name: string) {
  let i = lines.indexOf(name); if (i >= 0) return i; i = lines.length < 32 ? lines.length : 31; lines[i] = name; if (!signs) { signs = document.createElement('canvas'); signs.width = 256; signs.height = 32 * 48; const c = signs.getContext('2d')!; c.fillStyle = '#000'; c.fillRect(0, 0, 256, signs.height); SIGN.value = new CanvasTexture(signs); SIGN.value.anisotropy = 4; }
  const c = signs.getContext('2d')!; c.fillStyle = '#000'; c.fillRect(0, i * 48, 256, 48); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const say = name.toUpperCase(); let px = 44; do c.font = `700 ${px}px 'Barlow Condensed','Arial Narrow',sans-serif`; while (c.measureText(say).width * 1.62 > 246 && (px -= 2) > 26); const wd = c.measureText(say).width; c.save(); c.translate(128, i * 48 + 25); c.scale(Math.min(1.62, 246 / wd), 1); c.fillText(say, 0, 0); c.restore(); SIGN.value!.needsUpdate = true; return i;
}
const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.02, side: DoubleSide });
// clean edges between the colours of a suit: every face takes the colour of one corner
mat.onBeforeCompile = s => { s.uniforms.uSign = SIGN; s.uniforms.uCrest = CREST;
  s.vertexShader = s.vertexShader.replace('#include <color_pars_vertex>', 'float sq(float x){return x*x;}flat varying vec4 vColor;attribute vec2 aM;flat varying vec2 vM;varying vec3 vR;attribute vec3 aC1;attribute vec3 aC2;attribute vec3 aR;attribute vec2 aW;attribute vec4 aF;varying vec2 vW;flat varying vec3 vC1;flat varying vec3 vC2;flat varying vec3 vZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM;vR=position;\nif(aR.x>3.5&&aR.x<4.5){float y=position.y,fz=smoothstep(.02,.08,position.z),jw=smoothstep(1.605,1.555,y)*smoothstep(1.5,1.535,y),ns=exp(-sq((y-1.607)/.018));transformed.x*=1.+aF.x*.085*jw+aF.y*.22*ns*exp(-sq(position.x/.02))*fz;transformed.z+=fz*(aF.z*.0065*ns*exp(-sq(position.x/.013))+aF.w*.006*exp(-sq((y-1.54)/.016))*exp(-sq(position.x/.028)));transformed.y-=fz*(aF.w+aF.x)*.0035*smoothstep(1.585,1.535,y)*step(1.52,y);}else if(aR.x>.5&&aR.x<1.5)transformed+=normal*(aW.x*aF.w+aW.y*aF.x+(1.-aW.x-aW.y)*aF.z*.6)*.0055*smoothstep(1.47,1.4,position.y);vC1=aC1;vC2=aC2;vZ=aR;vW=aW;');
  s.fragmentShader = s.fragmentShader.replace('#include <color_pars_fragment>', `float sq(float x){return x*x;}flat varying vec4 vColor;flat varying vec2 vM;varying vec3 vR;flat varying vec3 vC1;flat varying vec3 vC2;flat varying vec3 vZ;varying vec2 vW;uniform sampler2D uSign;uniform sampler2D uCrest;
float fh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float fn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fold(vec3 p){float j=exp(-sq((p.y-.49)/.09))+exp(-sq((p.y-1.13)/.07))*step(.15,abs(p.x))+exp(-sq((p.y-.9)/.07))+.25;return fn(p*vec3(22.,64.,22.))*j+fn(p*vec3(60.,150.,60.))*.22;}
float ed(float d){float w=fwidth(d)*.75+1e-5;return smoothstep(-w,w,d);}
float bar(vec2 p,vec2 h){vec2 q=h-abs(p);return ed(min(q.x,q.y));}
// a sponsor's patch: a field with a mark and a word, as much as television shows of it
vec3 patchy(vec3 c,vec2 p,vec3 bg,vec3 ink){float on=bar(p,vec2(.04,.0125)),row=floor(vZ.y/16.);vec2 u=vec2(p.x/.076+.5,p.y/.0235+.5);float t=u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.?smoothstep(.12,.62,texture2D(uSign,vec2(u.x,1.-(row+1.-u.y)/32.)).r):0.;return mix(c,mix(bg,ink,t),on);}
float neckline(vec3 p){return 1.503+.16*max(0.,-p.z)-.1*max(0.,p.z);}
vec3 badge(vec3 c,vec2 p,float h){vec2 u=p/(2.*h)+.5;if(u.x<=0.||u.x>=1.||u.y<=0.||u.y>=1.)return c;float row=floor(vZ.y/16.);vec4 t=textureGrad(uCrest,vec2((mod(row,8.)+.03+u.x*.94)/8.,1.-(floor(row/8.)+.97-u.y*.94)/4.),dFdx(p)/(h*16.),dFdy(p)/(h*8.));return mix(c,t.rgb*.9,t.a);}
// large letters along a limb, printed on the cloth itself
vec3 print(vec3 c,vec2 p,vec2 h,vec3 ink){vec2 u=p/(2.*h)+.5;if(u.x<=0.||u.x>=1.||u.y<=0.||u.y>=1.)return c;float row=floor(vZ.y/16.);vec2 q=vec2(1./(2.*h.x),1./(64.*h.y));return mix(c,ink,smoothstep(.2,.55,textureGrad(uSign,vec2(u.x,1.-(row+1.-u.y)/32.),dFdx(p)*q,dFdy(p)*q).r));}
vec3 suit(vec3 c){float y=vR.y,ax=abs(vR.x),s=sign(vR.x),pt=mod(vZ.y,16.),lt=dot(vC2,vec3(.3,.6,.1));vec3 dk=vC1*.05+vec3(.012,.014,.022),wh=vec3(.86);
 float lc=floor(vZ.z/4.),li=mod(lc,4.),lp=floor(lc/4.);vec3 lg=li<.5?dk:min(vec3(.88),li<1.5?vC1:li<2.5?vC2:pow(vec3(mod(lp,64.),mod(floor(lp/64.),64.),floor(lp/4096.))/63.,vec3(2.)));   // the trousers
 if(vW.x<.5&&vW.y<.5){float an=atan(vR.z,ax),fr=step(0.,vR.z);c=vC1;
  if(pt<.5){c=mix(c,vC2,ed(y-1.37-.55*ax*ax*8.+.02*fr));c=mix(c,vC2,ed(.3-abs(an)+(y-1.15)*.35)*ed(1.4-y));c=mix(c,wh,ed(.004-abs(y-1.37-.55*ax*ax*8.+.02*fr)));}
  else if(pt<1.5){float d=vR.x*.8+y;c=mix(c,vC2,ed(d-1.3));c=mix(c,mix(vC1,vC2,.5),ed(d-1.24)*ed(1.3-d));c=mix(c,wh,ed(.005-abs(d-1.3)));}
  else if(pt<2.5){vec2 q=vec2(vR.x*1.2+vR.z*.6,y);float t=(q.y-1.02)/.42,f=floor((q.x+q.y*.6)*13.)+floor((q.x-q.y*.6)*13.)*1.7;c=mix(vC1,vC2,ed(t+(fract(sin(f*12.98)*43.7)-.5)*.5-.52));}
  else if(pt>14.5){vec2 q=vec2(an*.17,y)/.062;vec3 ce=vec3(floor(q),s*fr+3.);float h=fh(ce*7.3);vec3 k=h<.3?vC2:h<.53?vec3(.80,.045,.03):h<.77?vec3(.95,.46,.0):vec3(.02,.36,.09);vec2 o=vec2(fh(ce+4.1),fh(ce+9.7))*.3-.15;c=mix(c,k,ed(.33-length(fract(q)-.5-o)));}
  else if(pt>13.5){float w=y+.022*sin(vR.x*30.+vR.z*14.);c=mix(c,vC2,ed(.2-abs(fract(w*7.6)-.5))*ed(1.44-y));}
  else if(pt>12.5){vec2 q=vec2(an*.17,y)/.058;float on=mod(floor(q.x)+floor(q.y),2.);c=mix(c,vC2,on*ed(1.36-y));c=mix(c,vC2,ed(y-1.45));}
  else if(pt>11.5){c=mix(c,vC2,ed(.26-abs(fract(y*8.2)-.5))*ed(1.45-y));}
  else if(pt>10.5){float d=vR.x*1.5+y;for(int i=0;i<3;i++){float e=d-1.02-float(i)*.165;c=mix(c,vC2,ed(.05-abs(e)));}}
  else if(pt>9.5){vec2 q=vec2(vR.x+vR.z*.8,y)/.075;float h=fh(vec3(floor(q),2.));c=h<.36?vC1:h<.72?vC2:li<.5?wh:lg;c=mix(c,dk,ed(.035-min(min(fract(q.x),1.-fract(q.x)),min(fract(q.y),1.-fract(q.y))))*.35);}
  else if(pt>8.5){float f=smoothstep(.96,1.38,y);vec2 q=vec2(vR.x*.7+vR.z*.7,y)*46.;c=mix(vC1,vC2,ed(f*1.25-.12-length(fract(q)-.5)*1.1));}
  else if(pt>7.5){float yo=fr>.5?1.09:1.27;vec2 q=vec2(an*4.6,(y-yo+.1)*21.);float dm=abs(fract(q.x)-.5)+abs(fract(q.y*.5)-.5);c=mix(c,vC2,ed(dm-.62)*ed(.075-abs(y-yo)));c=mix(c,vC2,ed(.17-dm)*ed(.075-abs(y-yo)));c=mix(c,vC2,ed(.006-abs(abs(y-yo)-.088)));c=mix(c,vC2,ed(.3-abs(fract(q.x*2.)-.5))*ed(.008-abs(abs(y-yo)-.104)));}
  else if(pt>6.5){float zz=(abs(fract(y*4.6)-.5)-.25)*.3;c=mix(c,vC2,ed(.036-abs(vR.x-zz)));c=mix(c,wh,ed(.0035-abs(abs(vR.x-zz)-.041)));c=mix(c,vC2,ed(y-1.44));}
  else if(pt>5.5){c=mix(c,vC2,ed(vR.x));c=mix(c,wh,ed(.0045-abs(vR.x)));}
  else if(pt>4.5){float d=y-(fr>.5?1.0:1.2)-ax*.62*(fr>.5?1.:-1.);c=mix(c,vC2,ed(y-1.43));c=mix(c,vC2,ed(.034-abs(d-.03)));c=mix(c,vC2,ed(.016-abs(d-.105)));c=mix(c,wh,ed(.005-abs(d-.145)));}
  else if(pt>3.5){c=mix(c,vC2,ed(.21-abs(fract(vR.x*15.+.5)-.5))*ed(1.43-y));c=mix(c,vC2,ed(y-1.445));}
  else{c=mix(c,vC2,ed(.032-abs(y-1.4+ax*.25)));c=mix(c,dk,ed(.007-abs(y-1.36+ax*.25)));c=mix(c,vC2,ed(.14-abs(an)));}
  float hem=y-.985+ax*.22*(vR.z>0.?1.:-.6);c=mix(c,lg,ed(-hem));c=mix(c,mix(vC2,wh,.25),ed(.0035-abs(hem)));
  c=mix(c,dk,ed(.0016-ax)*fr*step(1.0,y));                              // zip
  
  if(vR.z>0.){c=badge(c,vec2(vR.x-.05,y-1.443),.034);c=patchy(c,vec2(vR.x+.05,y-1.44)*1.02,wh,vC1*.55);}
 }else if(vW.y<.5){vec2 q=vec2((ax-.095)*1.,vR.z);float an=atan(q.y,q.x),k=smoothstep(.1,.95,y);c=lg;
  if(li>.5){vec3 st=distance(lg,min(vC1,vec3(.88)))<.09?vC2:vC1;float w=.3+.18*k,lm=dot(lg,vec3(.3,.6,.1));c=mix(c,st,ed(w-abs(an+.15)));c=print(c,vec2(.7-y,(q.y>0.?1.:-1.)*(vR.x-s*.098)),vec2(.125,.036),lm>.3?dk*1.6:wh);c=mix(c,dk,ed(.15-y));return c;}
  float w=pt<1.5?mix(.35,1.05,k)+.35*exp(-sq((y-.5)/.1)):pt<2.5?.9*step(.56,y)+.75*step(y,.5)-abs(fract(y*5.)-.5)*.9:.62;
  c=mix(c,vC1,ed(w-abs(an+.15)));c=mix(c,vC2,ed(.05-abs(abs(an+.15)-w)));
  {float lum=dot(vC1,vec3(.3,.6,.1));vec3 ink=lum>.12?vC1*1.05:lt>.2?vC2:wh;c=print(c,vec2(.7-y,(q.y>0.?1.:-1.)*(vR.x-s*.098)),vec2(.125,.036),mix(ink,wh,.35));}
  c=mix(c,dk,ed(.15-y));
 }else{float cx=vR.x-s*.19,an=atan(vR.z,cx*s);float t=(y-.9)/.55;c=vC1;
  c=mix(c,vC2,ed(mix(.25,1.25,pt<1.5?t:1.-abs(t-.5)*1.6)-abs(an)));if(pt>.5&&pt<2.5)c=mix(c,dk,ed(1.04+.03*sin(an)-y));
  c=mix(c,dk*2.,ed(.918-y));if(cx*s>0.)c=print(c,vec2(1.285-y,-s*vR.z),vec2(.105,.03),an*an<9.&&lt>.45?vC1*.4:wh);}
 return c;}
vec3 suitSkin(vec3 c){return suit(c);}
vec3 face(vec3 c){vec3 p=vR;float fl=mod(vZ.z,4.),hp=floor(vZ.z/4.),w=step(1.5,fl),beard=mod(fl,2.);vec3 hair=vec3(mod(hp,64.),mod(floor(hp/64.),64.),mod(floor(hp/4096.),64.))/63.;hair*=hair;vec3 E=w>.5?vec3(.0322,1.6316,.0816):vec3(.0303,1.639,.1022);float x=abs(p.x),fr=smoothstep(E.z-.05,E.z-.005,p.z);
 c*=vec3(.8,.72,.67)*(.93+.12*fn(p*260.));c*=mix(.62,1.,smoothstep(1.53,1.575,p.y+(p.z-.05)*.25));
 float cold=exp(-sq((x-.046)/.02)-sq((p.y-(E.y-.034))/.019))+1.1*exp(-sq(p.x/.013)-sq((p.y-(E.y-.033))/.014))+.5*exp(-sq((x-.075)/.012)-sq((p.y-E.y+.005)/.03));c=mix(c,c*vec3(1.04,.62,.56),clamp(cold,0.,1.)*.6);
 vec2 e=vec2(x-E.x,p.y-E.y);c*=1.-.3*exp(-dot(e/vec2(.022,.013),e/vec2(.022,.013)))*fr;float ln=length(e/vec2(.0168,.0088-.0012*step(0.,-e.y)));c=mix(c,c*.18,fr*smoothstep(.86,.98,ln)*smoothstep(1.22,1.04,ln)*(e.y>-.001?.95:.35));
 float bx=(x-E.x)/.021,by=(p.y-E.y-(w>.5?.0185:.0165)+.0045*bx*bx-.002*bx)/(w>.5?.0024:.0036);c=mix(c,hair*.55,fr*(1.-smoothstep(.55,1.15,abs(bx)))*(1.-smoothstep(.5,1.25,abs(by)))*(.6+.4*fn(p*vec3(900.,300.,300.))));
 float lm=length(vec2(p.x/.0235,(p.y-1.5705)/max(.003,.0088-.0045*sq(p.x/.0235))));c=mix(c,c*(w>.5?vec3(.86,.52,.5):vec3(.8,.55,.5)),(1.-smoothstep(.55,1.12,lm))*fr);
 float jaw=smoothstep(E.y-.03,E.y-.064,p.y+.012*fn(p*150.)+.5*max(0.,.03-x)*step(1.6,p.y)-.5*max(0.,x-.04))*smoothstep(1.53,1.545,p.y);if(beard>.5)c=mix(c,hair*(.45+.5*fn(p*vec3(700.,240.,700.))),jaw*(1.-(1.-smoothstep(.8,1.12,lm)))*.82*smoothstep(-.02,.03,p.z));else if(w<.5)c=mix(c,c*vec3(.8,.82,.86),jaw*.55);
 // hair below the cap: temples and nape
 float ear=step(.0735,x)*smoothstep(-.03,-.015,p.z)*smoothstep(.045,.03,p.z);float hl=smoothstep(.0,-.004,p.z-(E.z-(w>.5?.066:.07))+.6*max(0.,E.y-.02-p.y))*smoothstep(1.553,1.565,p.y-.25*p.z);c=mix(c,hair*(.5+.7*fn(vec3(p.x*90.,p.y*60.,p.z*620.)))*.9,hl*(1.-ear));
 // paint, tape and patches in the team colours
 float fd=floor(vZ.z/1048576.);if(fd>.5&&p.z>.02){vec3 pc=vec3(floor(vM.x/65536.),mod(floor(vM.x/256.),256.),mod(vM.x,256.))/255.;pc*=pc;vec2 q=vec2(x-E.x-.012,p.y-E.y+.036);float ff=fr*smoothstep(.0,.004,E.y-.012-p.y+step(4.5,fd)*step(fd,5.5)*.1);
  if(fd<1.5){float a=q.y-q.x*.22;c=mix(c,pc,ff*ed(.021-abs(q.x))*max(ed(.0032-abs(a-.005)),ed(.0032-abs(a+.0055)))*.94);}
  else if(fd<2.5){float t=ed(.0085-abs(q.y-.003))*ed(.027-abs(q.x-.004));t=max(t,ed(.0062-abs(p.y-E.y+.02))*ed(.0165-x));c=mix(c,pc*(.9+.2*step(.5,fract((p.x+p.y)*420.))),ff*t*.97);}
  else if(fd<3.5)c=mix(c,badge(c,vec2(p.x-sign(p.x)*(E.x+.013),q.y-.001),.0165),ff);
  else if(fd<4.5)c=mix(c,vec3(.012),ff*ed(.0062-abs(q.y-.0125+q.x*.12))*ed(.019-abs(q.x+.004))*.95);
  else if(fd<5.5)c=mix(c,pc,ed(p.x)*smoothstep(1.535,1.55,p.y)*.9*(.93+.12*fn(p*300.)));
  else if(fd<6.5){float zz=(abs(fract(q.y*46.+.25)-.5)-.25)*.028;c=mix(c,pc,ff*ed(.0042*(1.+30.*q.y)-abs(q.x-zz-q.y*.35))*ed(.019-abs(q.y))*.95);}
  else{float r=length(q),an=atan(q.y,q.x),k=abs(sin(an*3.));c=mix(c,vec3(1.),ff*max(ed(.0026-r*k*.9)*ed(.0155-r),ed(.0016-abs(r-.0088))*step(.72,1.-k))*.95);}}
 // the collar
 if(p.y<neckline(p))c=suitSkin(c);return c;}
float sides(float n,vec2 p){return fract(sin(floor((p.x+p.y)*n)*12.98+floor((p.x-p.y)*n)*39.3)*43.7);}
vec3 weave(vec2 p){vec2 q=floor(p*190.);return vec3(.018+.022*mod(q.x+q.y,2.));}
// skis, poles, boots and the stock of the rifle: vC1 is the chosen colour, vC2 the other one
vec3 gear(vec3 c){float d=mod(vZ.y,16.);vec3 k=vC1,a=vC2,ink=dot(k,vec3(.3,.6,.1))>.3?vec3(.015):vec3(.88);
 if(vZ.x<10.5){vec2 p=vec2(vR.z,vR.y);float g=.8+.4*fn(vec3(vR.x*60.,vR.y*170.,vR.z*14.));bool say=true;vec2 w=vec2(vR.x>0.?.26-p.x:p.x-.26,p.y-.0);
  if(d<.5)return c*g;if(d<1.5)return vec3(.62,.44,.25)*g;
  if(d<2.5){float l=fract(p.y*46.+p.x*5.);return mix(vec3(.17,.075,.03),k,ed(.24-abs(l-.5)))*g;}
  if(d<3.5){c=weave(p);c=mix(c,k,ed(.0045-abs(p.y-.004+p.x*.05)));ink=vec3(.7);}
  else if(d<4.5){c=k;c=mix(c,a,ed(p.x*.9+p.y*1.6+.11)*ed(.0-p.x*.9-p.y*1.6-.045));}
  else if(d<5.5){float n=fn(vec3(p*30.,vR.x*12.)),m=fn(vec3(p*24.+9.,1.));c=vec3(.8);c=mix(c,vec3(.42,.46,.5),ed(n-.56));c=mix(c,k*.7,ed(m-.63));say=false;}
  else if(d<6.5){float f=sides(16.,p);c=f<.38?k:f<.7?a:k*.35;say=false;}
  else{float f=p.x+.12+.07*fn(vec3(p.y*62.,p.x*9.,2.))+.035*sin(p.y*150.);c=mix(vec3(.95,.72,.08),vec3(.85,.16,.03),smoothstep(-.12,.02,f));c=mix(c,vec3(.015),ed(f-.05));ink=vec3(.8);}
  if(say)c=print(c,w,vec2(.088,.0095),ink);return c;}
 if(vZ.x<11.5){if(d<.5)return c;float z=vR.z,x=abs(vR.x)-.095;c=k;
  if(d<1.5)c=mix(c,a,ed(abs(z-.1)-.86));
  else if(d<2.5)c=mix(k,a,smoothstep(-.55,.75,z));
  else if(d<3.5)c=mix(k,a,ed(.25-abs(fract(z*8.+x*20.)-.5)));
  else if(d<4.5){c=mix(k,a,ed(abs(z-.12)-.56));c=mix(c,vec3(.86),ed(.008-abs(abs(z-.12)-.57)));}
  else if(d<5.5)c=mix(k,a,step(.5,fract(.5*(floor(z*45.)+floor(x*90.))))*ed(abs(z-.12)-.3));
  else if(d<6.5){float f=sides(11.,vec2(z,x*2.));c=f<.4?k:f<.72?a:k*.35;}
  else c=mix(k,a,ed(.0075-abs(x-(abs(fract(z*4.5)-.5)-.25)*.05)));
  if(d<5.){vec3 i=d>1.5&&d<2.5&&dot(mix(k,a,.75),vec3(.3,.6,.1))>.3?vec3(.015):d>1.5&&d<2.5?vec3(.88):ink;if(d>2.5&&d<3.5)c=mix(c,k,ed(.19-abs(z-.45)));c=print(c,vec2(z-.45,-x),vec2(.17,.0145),i);}
  return vR.y<.009?vec3(.02):c;}
 if(vZ.x<12.5){float y=vR.y,an=atan(vR.z,vR.x-sign(vR.x)*.18);if(d<.5){c=weave(vec2(y,an*.01));c=mix(c,k,ed(.03-abs(y-.62)));}
  else if(d<1.5)c=mix(k,a,ed(y-.7));else if(d<2.5)c=mix(k,vec3(.88),ed(.25-abs(fract(y*5.+an/6.2832)-.5)));
  else if(d<3.5)c=mix(vec3(.02),k,smoothstep(-.35,.6,y));else if(d<4.5)c=mix(a,k,ed(y-.12));
  else{c=vec3(.03);c=mix(c,k,ed(.25-abs(fract(y*4.)-.5)));}return c;}
 vec2 p=vec2(vR.z,vR.y);float lum=dot(k,vec3(.3,.6,.1));
 if(d<.5){c=vec3(.014,.016,.022);c=mix(c,k,ed(.004-abs(p.y-.075+p.x*.12)));}
 else if(d<1.5){c=vec3(.8);c=mix(c,k,ed(.007-abs(p.y-.07+p.x*.14)));c=mix(c,k,ed(p.y-.172));}
 else if(d<2.5){c=k;c=mix(c,a,ed(.0045-abs(p.y-.072+p.x*.12)));}
 else if(d<3.5){c=mix(k,vec3(.016,.018,.024),ed(p.x-.035+(p.y-.06)*.5));c=mix(c,vec3(.85),ed(.0025-abs(p.x-.035+(p.y-.06)*.5)));}
 else if(d<4.5){c=vec3(.016,.018,.024);float s=p.y*1.5-p.x*.5;c=mix(c,k,ed(.27-abs(fract(s*38.)-.5))*ed(.09-abs(p.x-.02)));}
 else{c=weave(p);c=mix(c,k,ed(p.y-.15));c=mix(c,k,ed(.0035-abs(p.y-.07+p.x*.12)));}
 return p.y<.03?vec3(.75):c;}
vec3 ball(vec3 c){vec3 E=vZ.z>1.5?vec3(.0322,1.6316,.0816):vec3(.0303,1.639,.1022);vec2 d=vec2(abs(vR.x)-E.x,vR.y-E.y-.0004);float r=length(d);c=vec3(.7,.68,.66)*(1.-.45*smoothstep(.0,.011,d.y));c=mix(c,mix(vC2,vC2*.25,smoothstep(.0045,.0063,r)),1.-smoothstep(.0058,.0066,r));c=mix(c,vec3(.01),1.-smoothstep(.0024,.003,r));c+=vec3(.7)*(1.-smoothstep(.0008,.0014,length(d-vec2(.0016,.0024))));return c;}
vec3 cap(vec3 c){vec3 E=vZ.z>1.5?vec3(.0322,1.6316,.0816):vec3(.0303,1.639,.1022),d=vR-vec3(0.,E.y+.012,E.z-.092);float az=atan(d.x,d.z),el=atan(d.y,length(d.xz)),h=el-radians(-8.+25.*cos(az)),band=ed(.31-h);
 if(mod(vZ.y,16.)>9.5){c=vC2*(.5+.75*fn(vec3(az*46.,h*3.,1.)));c=mix(c,vC1,band);}else{c=vC1;c=mix(c,vC2,ed(.05-abs(h-.4)));c=mix(c,vC2,ed(.02-abs(h-.52)));}
 c*=mod(vZ.y,16.)>9.5&&band<.5?1.:.88+.12*smoothstep(-.7,.5,sin(az*64.));c*=.75+.25*smoothstep(.0,.05,h);if(d.z>0.)c=patchy(c,vec2(vR.x,(h-.16)*.1)*1.12,vec3(.86),vC1*.5);return c;}
`)
    .replace('#include <color_fragment>', '#include <color_fragment>\nif(vZ.x>.5&&vZ.x<1.5&&vR.y<.186)discard;if(vZ.x>.5&&vZ.x<1.5)diffuseColor.rgb=suit(diffuseColor.rgb);else if(vZ.x>3.5&&vZ.x<4.5)diffuseColor.rgb=face(diffuseColor.rgb);else if(vZ.x>4.5&&vZ.x<5.5)diffuseColor.rgb=cap(diffuseColor.rgb);else if(vZ.x>5.5&&vZ.x<6.5)diffuseColor.rgb=ball(diffuseColor.rgb);else if(vZ.x>6.5&&vZ.x<7.5)diffuseColor.rgb*=.55+.8*fn(vec3(vR.x*420.,vR.y*22.,vR.z*420.));else if(vZ.x>8.5&&vZ.x<9.5)diffuseColor.rgb*=mix(1.,.45,smoothstep(1.615,1.655,vR.y));else if(vZ.x>9.5)diffuseColor.rgb=gear(diffuseColor.rgb);')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=vZ.x>3.5&&vZ.x<4.5?.55:vM.x;if(vZ.x>5.5&&vZ.x<6.5)roughnessFactor=.08;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if(vM.y>0.){float dc=length(vViewPosition),fa=smoothstep(34.,8.,dc)*vM.y;if(fa>0.){float h=fold(vR);vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);vec3 nn=abs(dt)*normal-sign(dt)*(hx*r1+hy*r2)*.0034*fa;float nq=dot(nn,nn);if(nq>1e-24&&nq<1e12)normal=nn*inversesqrt(nq);   // seen exactly from the edge there is no slope to work with
}}`); };
/** How a material shines, and whether it is cloth that creases. */
const FEEL: Record<Mat, [number, number]> = { suit: [0.58, 1], suit2: [0.58, 1], dark: [0.52, 1], skin: [0.55, 0], hat: [0.85, 0], hat2: [0.8, 0.4], hair: [0.55, 0], lens: [0.08, 0], boot: [0.35, 0], ski: [0.16, 0], skiB: [0.14, 0], pole: [0.3, 0], wood: [0.34, 0], gun: [0.28, 0], glove: [0.6, 0.4], white: [0.5, 0], beard: [0.9, 0], eye: [0.1, 0], cuff: [0.5, 0], collar: [0.6, 0] };
/** The sky and the snow, mirrored in glasses, skis and barrels. */
export const mirror = (t: Texture | null, k = 0.55) => { mat.envMap = t; mat.envMapIntensity = k; mat.needsUpdate = true; };

// ---- poses: everything as numbers, so that one pose can melt into another
/** pelvis, spine up, chest up, chest forward, head forward, head up, feet (pos, dir), hands, elbow and knee hints, pole tips, rifle (pos, dir, up) */
const K = { P: 0, a1: 3, a2: 6, F: 9, hf: 12, hu: 15, fl: 18, fr: 21, dl: 24, dr: 27, hl: 30, hr: 33, el: 36, er: 39, kl: 42, kr: 45, tl: 48, tr: 51, rp: 54, rf: 57, ru: 60, ul: 63, ur: 66 }, SIZE = 69;
export type Pose = Float32Array;
const put = (o: Pose, k: number, x: number, y: number, z: number) => { o[k] = x; o[k + 1] = y; o[k + 2] = z; };
export const newPose = (): Pose => new Float32Array(SIZE);
const TAU = Math.PI * 2, sm = (x: number) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** The rifle rides on the back, muzzle up and to the left. */
function sling(o: Pose) { const c = [0, 1, 2].map(i => o[K.P + i] + o[K.a1 + i] * 0.27), a = [0, 1, 2].map(i => o[K.a2 + i]), f = [0, 1, 2].map(i => o[K.F + i]); put(o, K.rp, c[0] + a[0] * 0 - f[0] * 0.15 - 0.02, c[1] - f[1] * 0.15, c[2] - f[2] * 0.15); const s = [a[1] * f[2] - a[2] * f[1], a[2] * f[0] - a[0] * f[2], a[0] * f[1] - a[1] * f[0]]; put(o, K.rf, a[0] + s[0] * 0.18, a[1] + s[1] * 0.18, a[2] + s[2] * 0.18); put(o, K.ru, -f[0], -f[1], -f[2]); }
/** Skating: ph = phase of the full cycle, climb 0..1 (short, steep, one pole push a cycle, one side leading) – 0 is the fast one-skate.
 *  The whole weight glides on one ski, sinks, and is thrown over to the other while the leg behind stretches out. */
export function skate(o: Pose, ph: number, climb: number): Pose {
  const q = (((ph / TAU) % 1) + 1) % 1, sway = Math.cos((q - 0.24) * TAU), amp = mix(0.165, 0.115, climb), off = climb > 0.5, half = off ? (q + 0.02) % 1 : (q * 2 + 0.04) % 1, end = off ? 0.46 : 0.42;
  // the arms: planted at 0, pushed through, brought forward again
  const push = half < end ? sm(half / end) : 1 - sm((half - end) / (1 - end)), drive = half < end ? Math.sin(Math.PI * sm(half / end)) : 0, two = Math.cos((q - 0.06) * TAU * 2), lean = mix(0.4, 0.66, climb) + 0.34 * push, px = sway * amp + climb * 0.02, py = 0.845 - mix(0, 0.03, climb) + 0.028 * two - 0.045 * push, pz = -0.09 - 0.07 * push;
  put(o, K.P, px, py, pz); put(o, K.a1, sway * 0.05, Math.cos(lean * 0.8), Math.sin(lean * 0.8)); put(o, K.a2, -sway * 0.07 + climb * 0.05, Math.cos(lean * 1.18), Math.sin(lean * 1.18)); const tw = sway * mix(0.17, 0.1, climb); put(o, K.F, tw, -Math.sin(lean * 1.18), Math.cos(lean * 1.18)); put(o, K.hf, tw * 0.25, -0.08 - 0.16 * push, 1); put(o, K.hu, -sway * 0.05, 1, 0.12);
  const v = mix(0.19, 0.4, climb), T0 = 0.6;
  for (const s of [1, -1]) { const l = s > 0, c = (q + (l ? 0 : 0.5)) % 1, far = -mix(0.17, 0.26, climb), hipX = (z: number) => z * amp + climb * 0.02 + s * 0.095,
      // the stretched leg: as far out as it reaches from where the hip will be when the ski leaves the snow
      outX = hipX(Math.cos(((l ? T0 : T0 - 0.5) - 0.24) * TAU)) + s * Math.sqrt(Math.max(0.02, 0.832 * 0.832 - 0.725 * 0.725 - (far + 0.1) * (far + 0.1))), inX = s * 0.055; let x, y = 0.08, z, e = 0, up = 0;
    if (c < T0) { const t = c / T0, g = Math.min(1, t / 0.5); e = sm((t - 0.42) / 0.58); x = mix(mix(inX, px + s * 0.03, sm(g)), outX, e); z = mix(mix(0.13, 0.0, sm(g)), far, e); }
    else { const t = (c - T0) / (1 - T0), k = sm(t); up = Math.sin(Math.PI * Math.pow(t, 0.8)); x = mix(outX, inX, k); z = mix(far, 0.13, sm(t * 1.05)) - 0.05 * up; y = 0.08 + mix(0.13, 0.1, climb) * up; }
    put(o, l ? K.fl : K.fr, x, y, z); put(o, l ? K.dl : K.dr, s * v * (c < T0 ? 1 : 1 - 0.35 * up), up * -0.05, 1); put(o, l ? K.ul : K.ur, c < T0 ? -s * 0.4 * e : -s * 0.4 * (1 - sm((c - T0) / 0.12)), 1, 0); put(o, l ? K.kl : K.kr, s * mix(0.12, 0.34, e), 0, 1);
    // the hand from in front of the face to behind the hip; the pole tip stays in the snow while it pushes
    const lead = climb * s, hx = s * mix(0.2 - 0.03 * climb, 0.25, push) + px * 0.8, hy = mix(1.29 - 0.1 * climb + 0.07 * lead, 0.8 - 0.06 * climb, push), hz = mix(0.42 + 0.05 * lead, -0.5, push), back = half >= end ? (half - end) / (1 - end) : 0; put(o, l ? K.hl : K.hr, hx, hy + (back ? 0.05 * Math.sin(Math.PI * back) : 0) - 0.05 * drive, hz); put(o, l ? K.el : K.er, s * mix(0.5, 0.42, push), mix(-0.8, 0.35, push), mix(-0.4, -0.9, push));
    if (half < end) put(o, l ? K.tl : K.tr, s * 0.4 + px * 0.7, 0, mix(0.06, -1.5, half / end)); else put(o, l ? K.tl : K.tr, s * mix(0.4, 0.38, back) + px * 0.7, 0.36 * Math.sin(Math.PI * Math.pow(back, 0.75)), mix(-1.5, -0.02, sm(back))); }
  sling(o); return o;
}
/** Downhill: low, hands in front, poles under the arms. */
export function tuck(o: Pose, ph: number): Pose {
  const b = 0.012 * Math.sin(ph * 1.7); put(o, K.P, 0, 0.64 + b, -0.24); put(o, K.a1, 0, 0.42, 0.9); put(o, K.a2, 0, 0.2, 0.98); put(o, K.F, 0, -0.98, 0.2); put(o, K.hf, 0, 0.02, 1); put(o, K.hu, 0, 1, 0);
  for (const s of [1, -1]) { const l = s > 0; put(o, l ? K.fl : K.fr, s * 0.13, 0.08, 0.02 + s * 0.05); put(o, l ? K.dl : K.dr, 0, 0, 1); put(o, l ? K.ul : K.ur, 0, 1, 0); put(o, l ? K.kl : K.kr, s * 0.12, 0, 1); put(o, l ? K.hl : K.hr, s * 0.09, 0.86 + b, 0.62); put(o, l ? K.el : K.er, s * 0.35, -1, 0); put(o, l ? K.tl : K.tr, s * 0.34, 0.82, -0.9); }
  sling(o); return o;
}
/** Waiting for the start, or out of breath behind the line. */
export function stand(o: Pose, ph: number, tired = 0): Pose {
  const b = Math.sin(ph * 0.45) * 0.01, lean = 0.12 + tired * 0.75; put(o, K.P, 0, 0.9 - tired * 0.06, -0.02 - tired * 0.16); put(o, K.a1, 0, Math.cos(lean * 0.9), Math.sin(lean * 0.9)); put(o, K.a2, 0, Math.cos(lean * 1.2 + b), Math.sin(lean * 1.2 + b)); put(o, K.F, 0, -Math.sin(lean * 1.2), Math.cos(lean * 1.2)); put(o, K.hf, 0.12 * Math.sin(ph * 0.13), -0.05 - tired * 0.6, 1); put(o, K.hu, 0, 1, tired * 0.5);
  for (const s of [1, -1]) { const l = s > 0; put(o, l ? K.fl : K.fr, s * 0.12, 0.08, s * 0.06); put(o, l ? K.dl : K.dr, s * 0.03, 0, 1); put(o, l ? K.ul : K.ur, 0, 1, 0); put(o, l ? K.kl : K.kr, s * 0.1, 0, 1); put(o, l ? K.hl : K.hr, s * mix(0.24, 0.14, tired), mix(1.06, 0.6, tired) + b, mix(0.3, 0.22, tired)); put(o, l ? K.el : K.er, s * 0.5, -0.3, -0.8); put(o, l ? K.tl : K.tr, s * 0.34, 0, 0.3); }
  sling(o); return o;
}
/** Shooting positions: targets lie along +z. kick 0..1 right after a shot, wob = heart beat and breath. */
export function shoot(o: Pose, standing: boolean, ph: number, kick: number, calm: number): Pose {
  const w = (standing ? 0.008 : 0.0025) * (1.4 - calm), sx = Math.sin(ph * 0.9) * w, sy = Math.sin(ph * 0.61 + 1) * w;
  if (standing) {   // left side to the targets, chest to the right, elbow on the hip
    put(o, K.P, 0.02, 0.92, 0); put(o, K.a1, 0.05, 1, -0.06); put(o, K.a2, 0.04, 1, -0.2); put(o, K.F, -0.97, 0, 0.25); put(o, K.hf, -0.12, -0.03, 1); put(o, K.hu, 0.14, 1, 0);
    put(o, K.fl, -0.03, 0.08, 0.21); put(o, K.fr, 0.02, 0.08, -0.2); put(o, K.dl, -1, 0, 0.16); put(o, K.dr, -1, 0, -0.1); put(o, K.kl, -1, 0, 0.3); put(o, K.kr, -1, 0, -0.3);
    put(o, K.rp, -0.115 + sx, 1.475 + sy, 0.14 - kick * 0.03); put(o, K.rf, sx * 0.8, kick * 0.02 + sy, 1); put(o, K.ru, 0, 1, 0); put(o, K.hl, -0.112 + sx, 1.418 + sy, 0.35); put(o, K.hr, -0.115 + sx, 1.402 + sy, 0.115); put(o, K.el, 0.15, -1, -0.1); put(o, K.er, -0.8, -0.35, -0.7);
  } else {
    put(o, K.P, 0, 0.1, -0.42); put(o, K.a1, 0, 0.14, 1); put(o, K.a2, 0, 0.44, 0.9); put(o, K.F, 0, -0.88, 0.5); put(o, K.hf, -0.02, 0.02, 1); put(o, K.hu, 0.1, 1, 0);
    put(o, K.fl, 0.42, 0.1, -1.12); put(o, K.fr, -0.4, 0.1, -1.14); put(o, K.dl, 0.9, 0, -0.42); put(o, K.dr, -0.9, 0, -0.42); put(o, K.kl, 0.4, -0.5, 0); put(o, K.kr, -0.4, -0.5, 0);
    put(o, K.rp, -0.08 + sx, 0.285 + sy, 0.36 - kick * 0.02); put(o, K.rf, sx * 0.6, kick * 0.015 + sy, 1); put(o, K.ru, 0, 1, 0); put(o, K.hl, -0.076 + sx, 0.232 + sy, 0.6); put(o, K.hr, -0.08 + sx, 0.212 + sy, 0.335); put(o, K.el, 0.5, -1, -0.1); put(o, K.er, -0.9, -0.8, -0.2);
  }
  put(o, K.ul, 0, 1, 0); put(o, K.ur, 0, 1, 0); put(o, K.tl, 0.75, 0, standing ? -0.5 : -1.1); put(o, K.tr, -0.75, 0, standing ? -0.5 : -1.1); return o;
}
/** Everything that has a place (not a direction) moved along the way he faces. */
const AT = [K.P, K.fl, K.fr, K.hl, K.hr, K.tl, K.tr, K.rp];
/** How far behind the mat he stops before he lies down. */
export const BACK = 0.85;
/** From skiing in to the first shot, step by step: poles down, rifle off the back and round the right side, on the knees, flat. */
const step = (o: Pose, k: number, ph: number) => {
  stand(o, ph); const legs = (w: number, z: number) => { put(o, K.fl, w, 0.08, z + 0.05); put(o, K.fr, -w, 0.08, z - 0.05); };
  if (k === 1) { const l = 1.02; put(o, K.P, 0, 0.74, -0.22); put(o, K.a1, 0, Math.cos(l), Math.sin(l)); put(o, K.a2, 0, Math.cos(l * 1.15), Math.sin(l * 1.15)); put(o, K.F, 0, -Math.sin(l * 1.15), Math.cos(l * 1.15)); put(o, K.hf, 0, -0.5, 1); put(o, K.hu, 0, 1, 0.5); legs(0.15, 0); for (const s of [1, -1]) { put(o, s > 0 ? K.hl : K.hr, s * 0.52, 0.3, 0.12); put(o, s > 0 ? K.el : K.er, s, 0.2, -0.5); put(o, s > 0 ? K.tl : K.tr, s * 0.66, 0.02, -1); } sling(o); }
  if (k === 2 || k === 3) { put(o, K.P, 0.02, 0.87, -0.06); put(o, K.a1, 0.03, 0.98, 0.2); put(o, K.a2, 0.05, 0.96, 0.26); put(o, K.F, -0.22, -0.24, 0.95); put(o, K.hf, -0.25, -0.18, 1); put(o, K.hu, 0, 1, 0.1); legs(0.15, 0); put(o, K.hl, 0.13, 1.2, 0.3); put(o, K.el, 0.7, -0.8, -0.2); sling(o); put(o, K.hr, -0.27, 1.16, -0.17); put(o, K.er, -1, -0.35, -0.7); }
  if (k === 3) { put(o, K.rp, -0.44, 1.2, 0.06); put(o, K.rf, 0.06, 0.96, 0.28); put(o, K.ru, -0.6, 0.2, -0.75); put(o, K.hr, -0.43, 1.12, 0.09); put(o, K.er, -0.9, -0.5, -0.5); }
  if (k === 4 || k === 5) { put(o, K.rp, -0.13, 1.12, 0.33); put(o, K.rf, 0.16, 0.66, 0.73); put(o, K.ru, 0, 0.74, -0.67); put(o, K.hr, -0.13, 1.05, 0.29); put(o, K.hl, -0.05, 1.22, 0.5); put(o, K.el, 0.7, -0.9, 0); put(o, K.er, -0.8, -0.8, -0.3); put(o, K.hf, -0.05, -0.3, 1); legs(0.16, 0); }
  if (k === 5) { const l = 0.62; put(o, K.P, 0, 0.5, 0.06); put(o, K.a1, 0, Math.cos(l), Math.sin(l)); put(o, K.a2, 0, Math.cos(l * 1.3), Math.sin(l * 1.3)); put(o, K.F, 0, -Math.sin(l * 1.3), Math.cos(l * 1.3)); put(o, K.hf, 0, -0.35, 1); put(o, K.fl, 0.2, 0.09, -0.27); put(o, K.fr, -0.2, 0.09, -0.29); put(o, K.dl, 0.45, 0, 0.9); put(o, K.dr, -0.45, 0, 0.9); put(o, K.kl, 0.25, -0.5, 1); put(o, K.kr, -0.25, -0.5, 1); put(o, K.hl, 0.24, 0.09, 0.74); put(o, K.el, 0.8, 0, -0.5); put(o, K.rp, -0.22, 0.52, 0.62); put(o, K.rf, 0.04, 0.24, 0.97); put(o, K.ru, 0, 0.97, -0.24); put(o, K.hr, -0.22, 0.45, 0.58); }
};
const keys = Array.from({ length: 6 }, newPose), aim = newPose();
/** The way into position and out of it again. at = steps (0 upright with the poles, 1 poles, 2 hand on the rifle, 3 rifle beside him, 4 in front, 5 on the knees or already aiming, 6 lying). */
export function ready(o: Pose, standing: boolean, at: number, ph: number, kick: number, calm: number): Pose {
  shoot(aim, standing, ph, kick, calm); if (!standing) for (const k of AT) aim[k + 2] += BACK; const last = standing ? 5 : 6, x = Math.max(0, Math.min(last, at)), i = Math.min(last - 1, Math.floor(x)), t = x - i;
  const P = (k: number) => (k >= last ? aim : keys[Math.max(0, k)]); for (let k = Math.max(0, i - 1); k <= Math.min(last - 1, i + 2); k++) step(keys[k], k, ph);
  const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), t2 = t * t, t3 = t2 * t, m0 = i ? 0.42 : 0, m1 = i + 2 <= last ? 0.42 : 0, h1 = 3 * t2 - 2 * t3, h2 = t3 - 2 * t2 + t, h3 = t3 - t2;
  for (let n = 0; n < SIZE; n++) o[n] = b[n] + (c[n] - b[n]) * h1 + (c[n] - a[n]) * m0 * h2 + (d[n] - b[n]) * m1 * h3;   // one flowing movement through the steps
  return o;
}
/** The last stride: one ski thrown over the line, the body low behind it. */
export function lunge(o: Pose): Pose {
  const l = 0.8; put(o, K.P, 0, 0.62, -0.12); put(o, K.a1, 0, Math.cos(l), Math.sin(l)); put(o, K.a2, 0, Math.cos(l * 1.15), Math.sin(l * 1.15)); put(o, K.F, 0.1, -Math.sin(l * 1.15), Math.cos(l * 1.15)); put(o, K.hf, 0, -0.05, 1); put(o, K.hu, 0, 1, 0.1);
  put(o, K.fl, 0.09, 0.08, 0.5); put(o, K.fr, -0.12, 0.1, -0.62); put(o, K.dl, 0.02, 0.02, 1); put(o, K.dr, -0.12, -0.03, 1); put(o, K.ul, 0, 1, 0); put(o, K.ur, 0, 1, 0.12); put(o, K.kl, 0.1, 0.4, 1); put(o, K.kr, -0.1, -0.4, 1);
  for (const s of [1, -1]) { const q = s > 0; put(o, q ? K.hl : K.hr, s * 0.3, 0.82, -0.36); put(o, q ? K.el : K.er, s * 0.5, 0.5, -0.9); put(o, q ? K.tl : K.tr, s * 0.42, 0.22, -1.6); } sling(o); return o;
}
/** Down in the snow after a fall. */
export function fallen(o: Pose, ph: number): Pose {
  const w = Math.sin(ph * 2.2) * 0.03; put(o, K.P, 0.12, 0.17, -0.05); put(o, K.a1, 0.72, 0.16, 0.6); put(o, K.a2, 0.7, 0.32 + w, 0.6); put(o, K.F, -0.15, 0.55, 0.8); put(o, K.hf, 0.1, 0.1, 1); put(o, K.hu, 0.55, 0.8, 0.1);
  put(o, K.fl, -0.5, 0.1, -0.42); put(o, K.fr, -0.62, 0.3 + w, 0.02); put(o, K.dl, 0.35, 0, 1); put(o, K.dr, -0.45, 0.12, 0.9); put(o, K.ul, 0.2, 1, 0); put(o, K.ur, -0.35, 0.9, 0); put(o, K.kl, -0.2, 0.7, 1); put(o, K.kr, 0, 1, 0.8);
  put(o, K.hl, 0.72, 0.07, 0.62); put(o, K.hr, 0.38, 0.3 + w, 0.62); put(o, K.el, 0.8, 0.4, -0.4); put(o, K.er, -0.4, 0.6, -0.5); put(o, K.tl, 1.6, 0.03, 1.6); put(o, K.tr, -0.4, 0.05, 1.8); sling(o); return o;
}
/** Flat on the back behind the finish line, nothing left. */
export function spent(o: Pose, ph: number): Pose {
  const b = Math.sin(ph * 1.5) * 0.015; put(o, K.P, 0, 0.14, 0); put(o, K.a1, 0, 0.05, -1); put(o, K.a2, 0.03, 0.08 + b, -1); put(o, K.F, 0, 1, 0.08); put(o, K.hf, 0.25, 1, 0.1); put(o, K.hu, 0, 0.1, -1);
  put(o, K.fl, 0.34, 0.1, 0.72); put(o, K.fr, -0.3, 0.1, 0.5); put(o, K.dl, 0.55, 0, 0.8); put(o, K.dr, -0.6, 0, 0.8); put(o, K.ul, 0, 1, 0); put(o, K.ur, 0, 1, 0); put(o, K.kl, 0.3, 1, 0); put(o, K.kr, -0.2, 1, 0);
  put(o, K.hl, 0.66, 0.06, -0.5); put(o, K.hr, -0.7, 0.06, -0.35); put(o, K.el, 0.6, 0.3, 0.6); put(o, K.er, -0.6, 0.3, 0.6); put(o, K.tl, 1.7, 0.03, 0.4); put(o, K.tr, -1.8, 0.03, 0.3); sling(o); return o;
}
/** Arms up behind the finish line. */
export function cheer(o: Pose, k: number, ph: number) { for (const s of [1, -1]) { const l = s > 0, h = l ? K.hl : K.hr, e = l ? K.el : K.er, t = l ? K.tl : K.tr, w = Math.sin(ph * 1.4 + s) * 0.05; [s * 0.42 + w, 1.93 + w, 0.1].forEach((v, i) => { o[h + i] = mix(o[h + i], v, k); }); [s, -0.2, -0.4].forEach((v, i) => { o[e + i] = mix(o[e + i], v, k); }); [s * 1.1, 2.9, 0.5].forEach((v, i) => { o[t + i] = mix(o[t + i], v, k); }); } }
export function blend(o: Pose, a: Pose, b: Pose, t: number): Pose { for (let i = 0; i < SIZE; i++) o[i] = a[i] + (b[i] - a[i]) * t; return o; }

const _x = new Vector3(), _y = new Vector3(), _z = new Vector3();
/** Two bones to a target: where the knee or the elbow goes. */
const mid = new Vector3(), end = new Vector3(), dir = new Vector3(), hint = new Vector3(), from = new Vector3();
function bend(a: number, b: number) { dir.subVectors(end, from); let d = dir.length(); const m = (a + b) * 0.998; dir.divideScalar(d || 1); if (d > m) { d = m; end.copy(from).addScaledVector(dir, d); } const lo = Math.abs(a - b) + 0.02; if (d < lo) d = lo; const k = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - k * k)); hint.addScaledVector(dir, -hint.dot(dir)); if (hint.lengthSq() < 1e-8) hint.set(0, 0, 1); hint.normalize(); mid.copy(from).addScaledVector(dir, k).addScaledVector(hint, h); }
const shared: BufferAttribute[] = [];
export class Figure {
  mesh: SkinnedMesh; bones: Bone[]; key = ''; private w = 0; private geos: (BufferGeometry | undefined)[] = []; private bib: Mesh; private tex: CanvasTexture; private cv: HTMLCanvasElement; private poles = true; private lay = -0.55;
  constructor() {
    this.bones = REST.map(() => { const q = new Bone(); q.matrixAutoUpdate = false; return q; }); this.mesh = new SkinnedMesh(this.build(0), mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; for (const q of this.bones) this.mesh.add(q); this.mesh.bind(new Skeleton(this.bones, body(0).inv.map(m => m.clone())), new Matrix4());
    this.cv = document.createElement('canvas'); this.cv.width = 256; this.cv.height = 192; this.tex = new CanvasTexture(this.cv); this.tex.colorSpace = SRGBColorSpace; this.bib = new Mesh(body(0).bib, new MeshStandardMaterial({ map: this.tex, roughness: 0.75, side: DoubleSide })); this.bones[B.C].add(this.bib);
  }
  private build(v: number) { if (this.geos[v]) return this.geos[v]!; const w = v >> 1, b = body(w), g = new BufferGeometry(), first = [0, 1].map(k => this.geos[w * 2 + k]).find(q => q); if (first) for (const k of Object.keys(first.attributes)) g.setAttribute(k, first.getAttribute(k)); else { for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(k, b.geo.getAttribute(k)); g.setAttribute('aW', (b.geo.getAttribute('aW') ?? b.geo.setAttribute('aW', new BufferAttribute(b.soft, 2)).getAttribute('aW')) as BufferAttribute); g.setAttribute('color', new BufferAttribute(new Float32Array(b.mat.length * 3), 3)); g.setAttribute('aM', new BufferAttribute(new Float32Array(b.mat.flatMap(m => FEEL[m])), 2)); for (const k of ['aC1', 'aC2', 'aR']) g.setAttribute(k, new BufferAttribute(new Float32Array(b.mat.length * 3), 3)); g.setAttribute('aF', new BufferAttribute(new Float32Array(b.mat.length * 4), 4)); } g.setIndex((shared[v] ??= new BufferAttribute(new Uint16Array(b.index[v & 1]), 1))); return (this.geos[v] = g); }
  /** Close to the lens the whole face, further away a body of a few hundred triangles. */
  detail(near: boolean) { const g = this.build(this.w * 2 + (near ? 0 : 1)); if (this.mesh.geometry !== g) this.mesh.geometry = g; }
  /** Clothes: team colours, skin, hair, bib number. */
  dress(L: Look, no: string, key: string) {
    if (this.key === key) return; this.key = key; this.w = L.w ? 1 : 0; const B2 = body(this.w); const hs = [...key.split('|')[0]].reduce((a, z) => (a * 33 + z.charCodeAt(0)) >>> 0, 5); this.mesh.geometry = this.build(this.w * 2); this.mesh.skeleton.boneInverses.forEach((m, i) => m.copy(B2.inv[i])); this.bib.geometry = B2.bib; const kit = L.brand?.kit ?? {}, own2 = (t: string | undefined) => tint(L.brand ?? { color: L.c1, color2: L.c2 }, t), c = (s: string, k = 1) => { const q = new Color(s); return [q.r * k, q.g * k, q.b * k]; }, C: Record<Mat, number[]> = { suit: c(L.c1), suit2: c(L.c2), dark: c(L.c1, 0.05).map((v, i) => v + [0.012, 0.014, 0.022][i]), skin: c(L.skin), hat: L.hat ? c(own2(kit.hc)) : c(L.hair), hat2: L.hat ? c(kit.hc === 'B' ? L.c1 : L.c2) : c(own2(kit.hc)), hair: c(L.hair), lens: kit.l ? c(LENSES[kit.l][1], 0.8) : c(['#ff7a2a', '#d8452a', '#2f7fd0', '#30343c', '#c9a53a'][(hs >> 3) % 5], 0.8), eye: c('#ddd'), cuff: c(L.c1), collar: c(L.c1, 0.1).map((v, i) => v + [0.024, 0.028, 0.044][i]), boot: c('#171a20'), ski: c('#22262e'), skiB: c(own2(kit.s?.[1])), pole: c('#23282f'), wood: kit.r || hs % 3 ? c('#7a4a24') : c(L.c1, 0.7), gun: c('#14171c'), glove: kit.gl ? c(own2(kit.gl)) : c('#15191f'), white: c('#f4f6f8'), beard: L.beard ? c(L.hair, 0.75) : c(L.skin) };
    const col = this.mesh.geometry.getAttribute('color') as BufferAttribute; for (let i = 0; i < B2.mat.length; i++) col.setXYZ(i, ...(C[B2.mat[i]] as V3)); col.needsUpdate = true;
    // who leads wears the colour round the whole chest, so that it is seen from behind as well
    const vest = L.vest ? L.bib!.map(k => c(k)) : null, sx = B2.geo.getAttribute('skinIndex'), px = B2.geo.getAttribute('position');
    const g = this.mesh.geometry, a1 = g.getAttribute('aC1') as BufferAttribute, a2 = g.getAttribute('aC2') as BufferAttribute, a3 = g.getAttribute('aR') as BufferAttribute, line = plate(L.name ?? ''), row = 16 * line, cut = L.cut ?? [...(L.c1 + L.c2)].reduce((a, z) => (a * 31 + z.charCodeAt(0)) >>> 0, 7) % 4, u = C.suit, v = C.suit2, hairs = 4 * C.hair.reduce((t, h, i) => t + Math.round(Math.sqrt(h) * 63) * 64 ** i, 0), rn = (k: number) => (((hs >>> 0) * (k * 2 + 1) * 2654435761) >>> 0) / 4294967296 * 2 - 1, own: [number, number, number, number] = [rn(1), rn(2), rn(3), rn(4)], a4 = g.getAttribute('aF') as BufferAttribute, iris = c(['#5b7f9c', '#4a6b52', '#5a3a22', '#6d8796'][(hs >> 5) % 4]); if (L.brand) badgeOf(L.brand, line); const legs = !kit.q || kit.q === BLACK ? 0 : kit.q === 'A' ? 4 : kit.q === 'B' ? 8 : 12 + 16 * c(kit.q).reduce((t, h, i) => t + Math.round(Math.sqrt(Math.min(1, h)) * 63) * 64 ** i, 0); const GEAR: Record<number, [number, number[], number[]]> = {}; for (const [z, k] of [[10, kit.r], [11, kit.s], [12, kit.p], [13, kit.b]] as const) { const t = own2(k?.[1]), same = t.toLowerCase() === L.c2.toLowerCase(); GEAR[z] = [k?.[0] ?? 0, c(t), same ? u : v]; } const paint = c(own2(kit.ft)).reduce((t, h) => t * 256 + Math.round(Math.sqrt(Math.min(1, h)) * 255), 0), am = g.getAttribute('aM') as BufferAttribute; for (let i = 0; i < B2.mat.length; i++) { a1.setXYZ(i, u[0], u[1], u[2]); const z = B2.zone[i], q = z === 6 ? iris : z === 5 ? (L.hat ? C.hat2 : C.hair) : v; if (z === 5) a1.setXYZ(i, ...((L.hat ? C.hat : C.hat2) as V3)); a2.setXYZ(i, q[0], q[1], q[2]); a3.setXYZ(i, z, (z === 5 ? (L.hat ? 0 : 10) : cut) + row, this.w * 2 + (L.beard ? 1 : 0) + (z === 4 ? hairs : z === 1 ? legs : 0)); a4.setXYZW(i, ...own); if (z >= 10) { const [d, p, q2] = GEAR[z]; a1.setXYZ(i, p[0], p[1], p[2]); a2.setXYZ(i, q2[0], q2[1], q2[2]); a3.setXYZ(i, z, d + row, 0); } if (z === 4 && kit.f) a3.setZ(i, a3.getZ(i) + kit.f * 1048576); if (z === 4) am.setX(i, paint); if (vest && z === 1 && (sx.getX(i) === B.C || sx.getX(i) === B.T)) { const h = vest[Math.min(vest.length - 1, Math.max(0, Math.floor((0.5 - px.getX(i) / 0.3) * vest.length)))]; a1.setXYZ(i, h[0], h[1], h[2]); a2.setXYZ(i, h[0], h[1], h[2]); } } void a1; am.needsUpdate = a1.needsUpdate = a2.needsUpdate = a3.needsUpdate = a4.needsUpdate = true;
    const x = this.cv.getContext('2d')!; cloth(x, L.bib, 0, 0, 256, 192); const lead = L.bib?.length ?? 0, no1 = x.fillStyle, light = no1 === '#ffffff'; if (!lead) { x.fillStyle = '#fbfcfd'; x.fillRect(0, 0, 256, 192); } x.fillStyle = L.c1; x.fillRect(0, 0, 256, 34); x.fillRect(0, 172, 256, 20); x.fillStyle = L.c2; x.fillRect(0, 34, 256, 4); x.fillStyle = '#fff'; x.font = "700 24px 'Barlow Condensed','Arial Narrow',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((L.name ?? 'BIATHLON').toUpperCase(), 128, 19, 200); x.fillStyle = light ? '#ffffff' : '#10141a'; x.font = "700 128px 'Barlow Condensed','Arial Narrow',sans-serif"; if (lead > 1) { x.fillStyle = '#ffffff'; x.strokeStyle = '#10141a'; x.lineWidth = 12; x.lineJoin = 'round'; x.strokeText(no, 128, 112); } x.fillText(no, 128, 112); this.tex.needsUpdate = true; this.mesh.scale.setScalar((L.w ? 0.925 : 1) * (1 + 0.028 * rn(5)));
  }
  private sw = 0;
  private set(i: number, p: Vector3, down: Vector3, fwd: Vector3) { _y.copy(down).negate().normalize(); _z.copy(fwd).addScaledVector(_y, -fwd.dot(_y)); if (_z.lengthSq() < 1e-7) _z.set(0, 0, 1); _z.normalize(); _x.crossVectors(_y, _z); const m = this.bones[i].matrix; m.makeBasis(_x, _y, _z); m.setPosition(p); }
  pose(o: Pose) {
    const v = (k: number, t: Vector3) => t.set(o[k], o[k + 1], o[k + 2]), P = v(K.P, new Vector3()), a1 = v(K.a1, new Vector3()).normalize(), a2 = v(K.a2, new Vector3()).normalize(), F = v(K.F, new Vector3()).normalize(), t1 = new Vector3(), t2 = new Vector3(), dn = new Vector3();
    const up = t1.set(0, 1, 0).multiplyScalar(0.35).add(a1).normalize().clone(); if (P.y < 0.4) up.copy(a1);
    this.set(B.H, P, dn.copy(up).negate(), F); const sp = P.clone().addScaledVector(up, 0.05); this.set(B.T, sp, dn.copy(a1).negate(), F); const ch = sp.clone().addScaledVector(a1, 0.22); this.set(B.C, ch, dn.copy(a2).negate(), F); const X = new Vector3().crossVectors(a2, F).normalize(), hd = ch.clone().addScaledVector(a2, 0.28); v(K.hu, t1).normalize(); v(K.hf, t2); this.set(B.N, hd, dn.copy(t1).negate(), t2);
    if (this.w) { const hm = this.bones[B.N].matrix, root = new Vector3(0, 0.105, -0.085).applyMatrix4(hm), side = P.x * 2.4; this.sw += (side - this.sw) * 0.12; this.set(B.tail, root, dn.set(-(side - this.sw) * 1.6, -1, P.y < 0.75 ? -0.55 : -0.32), t2.set(0, 0, 1)); }
    const HX = new Vector3().crossVectors(up, F).normalize();
    for (const s of [0, 1]) { const x = s ? -1 : 1;
      from.copy(P).addScaledVector(HX, x * HIP[this.w]).addScaledVector(up, -0.03); v(s ? K.fr : K.fl, end); v(s ? K.kr : K.kl, hint); const kn = hint.clone(); bend(L1, L2); this.set(B.th + s, from, dn.subVectors(mid, from), kn); this.set(B.sh + s, mid, dn.subVectors(end, mid), kn); v(s ? K.ur : K.ul, t1).normalize(); v(s ? K.dr : K.dl, t2); this.set(B.ft + s, end, dn.copy(t1).negate(), t2);
      from.copy(ch).addScaledVector(a2, 0.178).addScaledVector(X, x * SHO[this.w]); v(s ? K.hr : K.hl, end); v(s ? K.er : K.el, hint); const eh = hint.clone().negate(); bend(A1, A2 + FIST); this.set(B.ua + s, from, dn.subVectors(mid, from), eh); this.set(B.fa + s, mid, dn.subVectors(end, mid), eh); const wr = mid.clone().addScaledVector(dn.subVectors(end, mid).normalize(), A2); this.set(B.ha + s, wr, dn, eh);
      v(s ? K.tr : K.tl, t1); if (this.poles) this.set(B.po + s, end, dn.subVectors(t1, end), t2.set(0, 0, 1)); else { const g = new Vector3(x * 0.72, 0.02, this.lay); this.set(B.po + s, g, dn.set(0.05 * x, 0, -1), t2.set(0, 1, 0)); } }
    v(K.rp, t1); v(K.ru, t2); this.set(B.ri, t1, dn.copy(t2).negate(), v(K.rf, new Vector3()));
  }
  /** Where the breath leaves, and where the face looks – both in the space of the athlete. */
  mouth(t: Vector3) { return t.set(0, 0.09, 0.12).applyMatrix4(this.bones[B.N].matrix).multiplyScalar(this.mesh.scale.x); }
  gaze(t: Vector3) { return t.setFromMatrixColumn(this.bones[B.N].matrix, 2); }
  /** Poles in the hands, or lying beside the mat. */
  hold(on: boolean, z = -0.55) { this.poles = on; this.lay = z; }
}
