// One athlete in 3D: a single skinned mesh (body, skis, poles, rifle) and the poses – skating, tuck, standing, prone.
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Bone, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Skeleton, SkinnedMesh, SRGBColorSpace, Texture, Vector3 } from 'three';
import type { Look } from './scene';
type V3 = [number, number, number];
// bones: pelvis, spine, chest, head, then left/right thigh, shin, foot, upper arm, forearm, hand, pole, and the rifle
const B = { H: 0, T: 1, C: 2, N: 3, th: 4, sh: 6, ft: 8, ua: 10, fa: 12, ha: 14, po: 16, ri: 18, tail: 19 };
void 0;
const REST: V3[] = [[0, 0.95, 0], [0, 1, 0], [0, 1.22, 0], [0, 1.5, 0], [0.095, 0.92, 0], [-0.095, 0.92, 0], [0.095, 0.49, 0], [-0.095, 0.49, 0], [0.095, 0.08, 0], [-0.095, 0.08, 0], [0.19, 1.42, 0], [-0.19, 1.42, 0], [0.19, 1.13, 0], [-0.19, 1.13, 0], [0.19, 0.87, 0], [-0.19, 0.87, 0], [0.19, 0.85, 0], [-0.19, 0.85, 0], [0, 0, 0], [0, 1.67, -0.1]];
/** Half the width of shoulders and hips: men, women. */
const SHO = [0.198, 0.166], HIP = [0.092, 0.099];
const restOf = (w: number) => REST.map((p, i): V3 => (i >= B.ua && i < B.ri ? [Math.sign(p[0]) * SHO[w], p[1], p[2]] : i >= B.th && i < B.ua ? [Math.sign(p[0]) * HIP[w], p[1], p[2]] : p));
const L1 = 0.43, L2 = 0.41, A1 = 0.29, A2 = 0.26;
type Mat = 'suit' | 'suit2' | 'dark' | 'skin' | 'hat' | 'hat2' | 'hair' | 'lens' | 'boot' | 'ski' | 'skiB' | 'pole' | 'wood' | 'gun' | 'glove' | 'white' | 'beard';
interface Part { pos: number[]; idx: number[]; bone: number[][]; wt: number[][]; mat: Mat[] }
const G: Part = { pos: [], idx: [], bone: [], wt: [], mat: [] };
type W = [number, number][];
const vert = (p: V3, w: W, m: Mat) => { G.pos.push(...p); const b = [0, 0, 0, 0], q = [0, 0, 0, 0]; w.forEach(([i, v], k) => { b[k] = i; q[k] = v; }); G.bone.push(b); G.wt.push(q); G.mat.push(m); return G.mat.length - 1; };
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
const base: ({ geo: BufferGeometry; mat: Mat[]; zone: number[]; inv: Matrix4[] } | undefined)[] = [];
/** From the common build to a man or a woman: shoulders, waist, hips, limbs, neck. */
const line = (T: [number, number, number][], y: number, k: number) => { if (y <= T[0][0]) return T[0][k]; for (let i = 1; i < T.length; i++) if (y <= T[i][0]) return T[i - 1][k] + ((T[i][k] - T[i - 1][k]) * (y - T[i - 1][0])) / (T[i][0] - T[i - 1][0]); return T[T.length - 1][k]; };
const TORSO: [number, number, number][][] = [   // height, width, depth
  [[0.88, 0.97, 1], [0.95, 0.97, 1], [1.12, 1.05, 1.02], [1.32, 1.09, 1.05], [1.4, 1.1, 1.06], [1.49, 1.18, 1.12], [1.56, 1.12, 1.08]],
  [[0.83, 1.04, 1.04], [0.88, 1.12, 1.08], [0.95, 1.09, 1.06], [1.03, 0.96, 0.95], [1.1, 0.83, 0.88], [1.2, 0.84, 0.9], [1.3, 0.87, 0.98], [1.4, 0.83, 0.88], [1.46, 0.8, 0.85], [1.56, 0.8, 0.82]]];
function shape(w: number) {
  for (let i = 0; i < G.mat.length; i++) { const p = i * 3, b = G.bone[i], q = G.wt[i], has = (a: number, z: number) => b.some((v, k) => q[k] > 0 && v >= a && v < z), x = G.pos[p], y = G.pos[p + 1], z = G.pos[p + 2], s = Math.sign(x);
    if (has(B.ri, 99) || (b[0] === B.N && q[0] === 1)) { if (b[0] === B.N) { const jaw = (G.mat[i] === 'skin' || G.mat[i] === 'beard') ? sm((1.63 - y) / 0.09) : 0; G.pos[p] = x * (w ? 0.93 : 1) * (1 - jaw * (w ? 0.2 : 0.1)); G.pos[p + 2] = z * (w ? 0.96 : 1) + (z > 0.02 ? jaw * 0.006 : 0); } continue; }
    if (has(B.ua, B.ri)) { const k = b[0] >= B.ha ? 1 : w ? 0.84 : 1.09; G.pos[p] = s * SHO[w] + (x - s * 0.19) * k; G.pos[p + 2] = z * k; continue; }
    if (has(B.th, B.ua)) { const leg = b[0] < B.ft, k = !leg ? 1 : w ? (y > 0.7 ? 1.03 : y > 0.4 ? 0.95 : 0.9) : y > 0.5 ? 1.03 : 1.08; G.pos[p] = s * HIP[w] + (x - s * 0.095) * k; G.pos[p + 2] = z * k; continue; }
    const bust = w && z > 0 ? 0.022 * Math.exp(-(((y - 1.31) / 0.055) ** 2)) * (z / 0.12) : 0; G.pos[p] = x * line(TORSO[w], y, 1); G.pos[p + 2] = z * line(TORSO[w], y, 2) + bust; }
}
function body(w: number) {
  if (base[w]) return base[w]!; for (const k of ['pos', 'idx', 'bone', 'wt', 'mat'] as const) G[k].length = 0; const { H, T, C, N } = B;
  tube([{ p: [0, 0.83, 0], rx: 0.09, rz: 0.08, w: [[H, 1]] }, { p: [0, 0.88, -0.005], rx: 0.155, rz: 0.115, w: [[H, 1]] }, { p: [0, 0.95, -0.01], rx: 0.165, rz: 0.12, w: [[H, 1]] }, { p: [0, 1.03, 0], rx: 0.145, rz: 0.1, w: [[H, 0.5], [T, 0.5]] }, { p: [0, 1.12, 0.005], rx: 0.14, rz: 0.1, w: [[T, 1]] }, { p: [0, 1.22, 0.01], rx: 0.158, rz: 0.112, w: [[T, 0.5], [C, 0.5]] }, { p: [0, 1.32, 0.012], rx: 0.18, rz: 0.12, w: [[C, 1]] }, { p: [0, 1.4, 0.004], rx: 0.185, rz: 0.108, w: [[C, 1]] }, { p: [0, 1.45, -0.004], rx: 0.14, rz: 0.085, w: [[C, 1]] }, { p: [0, 1.49, 0], rx: 0.07, rz: 0.065, w: [[C, 0.6], [N, 0.4]] }, { p: [0, 1.56, 0.01], rx: 0.055, rz: 0.058, w: [[N, 1]] }], 18, (i, a) => (i < 3 ? 'dark' : i >= 9 ? 'suit2' : i >= 7 ? 'suit2' : Math.abs(Math.cos(a)) > 0.93 ? 'suit2' : 'suit'));
  for (const s of [0, 1]) { const x = s ? -1 : 1, th = B.th + s, sh = B.sh + s, ft = B.ft + s, ua = B.ua + s, fa = B.fa + s, ha = B.ha + s, po = B.po + s, out = (a: number) => Math.cos(a) * x > 0.9;
    tube([{ p: [x * 0.085, 0.96, 0], rx: 0.07, rz: 0.09, w: [[H, 0.7], [th, 0.3]] }, { p: [x * 0.092, 0.88, 0], rx: 0.086, rz: 0.1, w: [[H, 0.25], [th, 0.75]] }, { p: [x * 0.095, 0.76, 0.006], rx: 0.079, rz: 0.09, w: [[th, 1]] }, { p: [x * 0.095, 0.62, 0.006], rx: 0.064, rz: 0.071, w: [[th, 1]] }, { p: [x * 0.095, 0.53, 0.004], rx: 0.054, rz: 0.059, w: [[th, 0.8], [sh, 0.2]] }, { p: [x * 0.095, 0.48, 0.004], rx: 0.052, rz: 0.057, w: [[th, 0.4], [sh, 0.6]] }, { p: [x * 0.095, 0.41, -0.006], rx: 0.053, rz: 0.058, w: [[sh, 1]] }, { p: [x * 0.095, 0.33, -0.012], rx: 0.054, rz: 0.059, w: [[sh, 1]] }, { p: [x * 0.095, 0.2, -0.004], rx: 0.041, rz: 0.043, w: [[sh, 1]] }, { p: [x * 0.095, 0.1, 0], rx: 0.036, rz: 0.04, w: [[sh, 0.6], [ft, 0.4]] }], 12, (_, a) => (out(a) ? 'suit' : 'dark'));
    tube([{ p: [x * 0.15, 1.465, 0], rx: 0.03, rz: 0.035, w: [[C, 0.8], [ua, 0.2]] }, { p: [x * 0.182, 1.44, 0], rx: 0.055, rz: 0.06, w: [[C, 0.4], [ua, 0.6]] }, { p: [x * 0.192, 1.38, 0], rx: 0.058, rz: 0.062, w: [[ua, 1]] }, { p: [x * 0.19, 1.27, 0], rx: 0.048, rz: 0.052, w: [[ua, 1]] }, { p: [x * 0.19, 1.17, 0], rx: 0.041, rz: 0.043, w: [[ua, 0.8], [fa, 0.2]] }, { p: [x * 0.19, 1.12, 0], rx: 0.04, rz: 0.042, w: [[ua, 0.35], [fa, 0.65]] }, { p: [x * 0.19, 1.04, 0], rx: 0.04, rz: 0.042, w: [[fa, 1]] }, { p: [x * 0.19, 0.9, 0], rx: 0.029, rz: 0.031, w: [[fa, 1]] }], 10, (i, a) => (i < 2 ? 'suit2' : out(a) ? 'suit2' : 'suit'));
    ball([x * 0.19, 0.845, 0.008], [0.036, 0.052, 0.045], [[ha, 1]], 'glove');
    ball([x * 0.095, 0.075, 0.045], [0.046, 0.058, 0.135], [[ft, 1]], 'boot'); tube([{ p: [x * 0.095, 0.07, -0.02], rx: 0.044, rz: 0.055, w: [[ft, 1]] }, { p: [x * 0.095, 0.17, -0.01], rx: 0.045, rz: 0.05, w: [[ft, 0.5], [sh, 0.5]] }], 10, () => 'boot');
    rod([[x * 0.095, 0.024, -0.82], [x * 0.095, 0.014, -0.7], [x * 0.095, 0.02, 0], [x * 0.095, 0.014, 0.75], [x * 0.095, 0.035, 0.95], [x * 0.095, 0.085, 1.08]], [0.018, 0.022, 0.023, 0.022, 0.02, 0.008], [0.004, 0.007, 0.013, 0.007, 0.004, 0.002], [[ft, 1]], 'ski');
    box([x * 0.095, 0.0345, 0.35], [0.034, 0.003, 0.5], [[ft, 1]], 'skiB'); box([x * 0.095, 0.0265, -0.45], [0.034, 0.003, 0.4], [[ft, 1]], 'skiB');
    tube([{ p: [x * 0.19, 0.91, 0], rx: 0.014, rz: 0.014, w: [[po, 1]] }, { p: [x * 0.19, 0.76, 0], rx: 0.012, rz: 0.012, w: [[po, 1]] }], 6, () => 'gun'); tube([{ p: [x * 0.19, 0.77, 0], rx: 0.0085, rz: 0.0085, w: [[po, 1]] }, { p: [x * 0.19, -0.58, 0], rx: 0.0055, rz: 0.0055, w: [[po, 1]] }], 6, () => 'pole'); tube([{ p: [x * 0.19, -0.5, 0.01], rx: 0.004, rz: 0.004, w: [[po, 1]] }, { p: [x * 0.19, -0.53, 0.014], rx: 0.03, rz: 0.042, w: [[po, 1]] }], 8, () => 'white');
  }
  for (const x of [-1, 1]) tube([{ p: [x * 0.1, 1.462, 0.02], rx: 0.013, rz: 0.05, w: [[C, 1]] }, { p: [x * 0.112, 1.43, 0.066], rx: 0.013, rz: 0.034, w: [[C, 1]] }, { p: [x * 0.122, 1.38, 0.082], rx: 0.013, rz: 0.018, w: [[C, 1]] }, { p: [x * 0.132, 1.31, 0.084], rx: 0.013, rz: 0.016, w: [[C, 1]] }, { p: [x * 0.15, 1.24, 0.05], rx: 0.013, rz: 0.03, w: [[C, 0.6], [T, 0.4]] }], 6, () => 'gun');
  const n: W = [[N, 1]]; ball([0, 1.645, 0.018], [0.075, 0.108, 0.09], n, 'skin', 0, 1, 16, 12); ball([0, 1.628, 0.104], [0.012, 0.02, 0.016], n, 'skin', 0, 1, 8, 6);
  ball([0, 1.655, 0.002], [0.086, 0.115, 0.1], n, 'hair', 0, 0.62, 16, 8); ball([0, 1.66, 0.003], [0.0895, 0.118, 0.104], n, 'hat', 0, 0.44, 18, 8); tube([{ p: [0, 1.655, 0.004], rx: 0.0905, rz: 0.1055, w: n }, { p: [0, 1.695, 0.004], rx: 0.089, rz: 0.1035, w: n }], 18, () => 'hat2', false);
  if (w) { const t: W = [[B.tail, 1]], ring = (y: number, z: number, r: number) => ({ p: [0, y, z] as V3, rx: r, rz: r * 0.85, w: t }); tube([ring(1.685, -0.085, 0.022), ring(1.67, -0.125, 0.034), ring(1.61, -0.145, 0.037), ring(1.52, -0.142, 0.033), ring(1.42, -0.132, 0.024), ring(1.34, -0.125, 0.008)], 9, i => (i === 0 ? 'hat2' : 'hair')); }
  else ball([0, 1.638, 0.016], [0.0785, 0.105, 0.0945], n, 'beard', 0.62, 1, 16, 6);
  // sports glasses: a curved shield
  { const row: number[][] = [0, 1].map(k => Array.from({ length: 9 }, (_, i) => { const a = -1.05 + (i / 8) * 2.1; return vert([Math.sin(a) * 0.083, 1.632 + k * 0.034, 0.012 + Math.cos(a) * 0.1], n, 'lens'); })); for (let i = 0; i < 8; i++) G.idx.push(row[0][i], row[0][i + 1], row[1][i], row[0][i + 1], row[1][i + 1], row[1][i]); }
  // rifle, muzzle along +z, the origin at the grip
  const r: W = [[B.ri, 1]]; box([0, -0.035, -0.2], [0.032, 0.11, 0.2], r, 'wood'); box([0, 0, -0.03], [0.034, 0.06, 0.22], r, 'wood'); box([0, -0.005, 0.2], [0.04, 0.05, 0.3], r, 'wood'); box([0, -0.07, -0.07], [0.03, 0.1, 0.04], r, 'wood'); box([0, -0.06, 0.14], [0.026, 0.075, 0.05], r, 'gun'); box([0, 0.035, 0.05], [0.026, 0.03, 0.26], r, 'gun'); rod([[0, 0.035, 0.1], [0, 0.035, 0.78]], [0.01, 0.0085], [0.01, 0.0085], r, 'gun'); rod([[0, 0.07, -0.02], [0, 0.07, 0.07]], [0.014, 0.014], [0.014, 0.014], r, 'gun'); rod([[0, 0.055, 0.72], [0, 0.055, 0.77]], [0.013, 0.013], [0.013, 0.013], r, 'gun'); for (let i = 0; i < 3; i++) box([0.028, -0.01, 0.16 + i * 0.06], [0.016, 0.05, 0.045], r, 'white');
  shape(w); const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(G.pos), 3)); g.setIndex(G.idx); g.computeVertexNormals(); g.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(G.bone.flat()), 4)); g.setAttribute('skinWeight', new BufferAttribute(new Float32Array(G.wt.flat()), 4)); return (base[w] = { geo: g, mat: G.mat.slice(), zone: G.mat.map((m, i) => { const b = G.bone[i][0], q = G.bone[i]; return m === 'skin' ? 4 : m === 'hat' || m === 'hat2' ? 5 : m !== 'suit' && m !== 'suit2' && m !== 'dark' ? 0 : q.some(v => v >= B.ua && v < B.ri) ? 3 : q.some((v, k) => G.wt[i][k] > 0 && v >= B.th && v < B.ua) ? 2 : b >= B.ri ? 0 : 1; }), inv: restOf(w).map(p => new Matrix4().makeTranslation(-p[0], -p[1], -p[2])) });
}
const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.02, side: DoubleSide });
// clean edges between the colours of a suit: every face takes the colour of one corner
mat.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <color_pars_vertex>', 'flat varying vec4 vColor;attribute vec2 aM;flat varying vec2 vM;varying vec3 vR;attribute vec3 aC1;attribute vec3 aC2;attribute vec3 aR;flat varying vec3 vC1;flat varying vec3 vC2;flat varying vec3 vZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM;vR=position;vC1=aC1;vC2=aC2;vZ=aR;');
  s.fragmentShader = s.fragmentShader.replace('#include <color_pars_fragment>', `flat varying vec4 vColor;flat varying vec2 vM;varying vec3 vR;flat varying vec3 vC1;flat varying vec3 vC2;flat varying vec3 vZ;
float ed(float d){float w=fwidth(d)*.75+1e-5;return smoothstep(-w,w,d);}
float bar(vec2 p,vec2 h){vec2 q=h-abs(p);return ed(min(q.x,q.y));}
// a sponsor's patch: a field with a mark and a word, as much as television shows of it
vec3 patchy(vec3 c,vec2 p,vec3 bg,vec3 ink){float on=bar(p,vec2(.036,.0135));vec3 k=bg;k=mix(k,ink,bar(p+vec2(.026,0.),vec2(.005,.0075)));float l=0.;for(int i=0;i<5;i++)l=max(l,bar(p-vec2(-.0125+float(i)*.0098,0.),vec2(.0031,.0065+.0015*mod(float(i),2.))));k=mix(k,ink,l);return mix(c,k,on);}
vec3 suit(vec3 c){float y=vR.y,ax=abs(vR.x),s=sign(vR.x),pt=vZ.y,lt=dot(vC2,vec3(.3,.6,.1));vec3 dk=vC1*.05+vec3(.012,.014,.022),wh=vec3(.86);
 if(vZ.x<1.5){float an=atan(vR.z,ax),fr=step(0.,vR.z);c=vC1;
  if(pt<.5){c=mix(c,vC2,ed(y-1.37-.55*ax*ax*8.+.02*fr));c=mix(c,vC2,ed(.3-abs(an)+(y-1.15)*.35)*ed(1.4-y));c=mix(c,wh,ed(.004-abs(y-1.37-.55*ax*ax*8.+.02*fr)));}
  else if(pt<1.5){float d=vR.x*.8+y;c=mix(c,vC2,ed(d-1.3));c=mix(c,mix(vC1,vC2,.5),ed(d-1.24)*ed(1.3-d));c=mix(c,wh,ed(.005-abs(d-1.3)));}
  else if(pt<2.5){vec2 q=vec2(vR.x*1.2+vR.z*.6,y);float t=(q.y-1.02)/.42,f=floor((q.x+q.y*.6)*13.)+floor((q.x-q.y*.6)*13.)*1.7;c=mix(vC1,vC2,ed(t+(fract(sin(f*12.98)*43.7)-.5)*.5-.52));}
  else{c=mix(c,vC2,ed(.032-abs(y-1.4+ax*.25)));c=mix(c,dk,ed(.007-abs(y-1.36+ax*.25)));c=mix(c,vC2,ed(.14-abs(an)));}
  float hem=y-.985+ax*.22*(vR.z>0.?1.:-.6);c=mix(c,dk,ed(-hem));c=mix(c,mix(vC2,wh,.25),ed(.0035-abs(hem)));
  c=mix(c,dk,ed(.0016-ax)*fr*step(1.0,y));                              // zip
  c=mix(c,dk*2.,ed(y-1.505));
  if(vR.z>0.)c=patchy(c,vec2(vR.x-.075,y-1.415),wh,vC1*.55);
 }else if(vZ.x<2.5){vec2 q=vec2((ax-.095)*1.,vR.z);float an=atan(q.y,q.x),k=smoothstep(.1,.95,y);c=dk;
  float w=pt<1.5?mix(.35,1.05,k)+.35*exp(-pow((y-.5)/.1,2.)):pt<2.5?.9*step(.56,y)+.75*step(y,.5)-abs(fract(y*5.)-.5)*.9:.62;
  c=mix(c,vC1,ed(w-abs(an+.15)));c=mix(c,vC2,ed(.05-abs(abs(an+.15)-w)));
  if(q.y>0.)c=patchy(c,vec2((vR.x-s*.098)*1.15*1.,(y-.735)),wh,vC1*.5);
  c=mix(c,dk,ed(.15-y));
 }else{float cx=vR.x-s*.19,an=atan(vR.z,cx*s);float t=(y-.9)/.55;c=vC1;
  c=mix(c,vC2,ed(mix(.25,1.25,pt<1.5?t:1.-abs(t-.5)*1.6)-abs(an)));if(pt>.5&&pt<2.5)c=mix(c,dk,ed(1.04+.03*sin(an)-y));
  c=mix(c,dk*2.,ed(.918-y));if(cx*s>0.)c=patchy(c,vec2(vR.z*1.15,(y-1.31)),lt>.45?vC1*.45:wh,lt>.45?wh:vC1*.45);}
 return c;}
vec3 face(vec3 c){vec3 p=vR;float f=smoothstep(.02,.07,p.z);c*=mix(.8,1.,smoothstep(1.535,1.6,p.y));
 float cold=exp(-pow((abs(p.x)-.043)/.021,2.)-pow((p.y-1.607)/.02,2.))+.9*exp(-pow(p.x/.014,2.)-pow((p.y-1.62)/.016,2.));c=mix(c,c*vec3(1.05,.66,.6),cold*f*.6);
 c*=1.-.4*exp(-pow(p.x/.012,2.)-pow((p.y-1.6065)/.004,2.))*f;                                       // under the nose
 float l=1.-pow(p.x/.0235,2.);float up=ed(.0055*l-abs(p.y-1.5885))*f*step(0.,l);c=mix(c,c*vec3(.86,.46,.44),up*.8);c=mix(c,vec3(.13,.05,.045),ed(.0017*l-abs(p.y-1.5885))*f*step(0.,l));
 c*=1.-.16*exp(-pow(p.x/.018,2.)-pow((p.y-1.574)/.005,2.))*f;return c;}
float fh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float fn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fold(vec3 p){float j=exp(-pow((p.y-.49)/.09,2.))+exp(-pow((p.y-1.13)/.07,2.))*step(.15,abs(p.x))+exp(-pow((p.y-.9)/.07,2.))+.25;return fn(p*vec3(22.,64.,22.))*j+fn(p*vec3(60.,150.,60.))*.22;}`)
    .replace('#include <color_fragment>', '#include <color_fragment>\nif(vZ.x>.5&&vZ.x<3.5)diffuseColor.rgb=suit(diffuseColor.rgb);else if(vZ.x>3.5&&vZ.x<4.5)diffuseColor.rgb=face(diffuseColor.rgb);else if(vZ.x>4.5){diffuseColor.rgb*=.86+.14*smoothstep(-.6,.6,sin(atan(vR.x,vR.z)*70.));if(vR.z>.05&&vR.y>1.66)diffuseColor.rgb=patchy(diffuseColor.rgb,vec2(vR.x,vR.y-1.676)*.95,vec3(.86),vC1*.5);}')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=vM.x;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if(vM.y>0.){float dc=length(vViewPosition),fa=smoothstep(34.,8.,dc)*vM.y;if(fa>0.){float h=fold(vR);vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2)*.0075*fa);}}`); };
/** How a material shines, and whether it is cloth that creases. */
const FEEL: Record<Mat, [number, number]> = { suit: [0.58, 1], suit2: [0.58, 1], dark: [0.52, 1], skin: [0.62, 0], hat: [0.8, 0.5], hat2: [0.8, 0.4], hair: [0.7, 0.5], lens: [0.08, 0], boot: [0.35, 0], ski: [0.16, 0], skiB: [0.14, 0], pole: [0.3, 0], wood: [0.42, 0], gun: [0.28, 0], glove: [0.75, 0.5], white: [0.5, 0], beard: [0.9, 0] };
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
    put(o, K.rp, -0.115 + sx, 1.475 + sy, 0.14 - kick * 0.03); put(o, K.rf, sx * 0.8, kick * 0.02 + sy, 1); put(o, K.ru, 0, 1, 0); put(o, K.hl, -0.1 + sx, 1.385 + sy, 0.29); put(o, K.hr, -0.12 + sx, 1.41 + sy, 0.07); put(o, K.el, 0.15, -1, -0.1); put(o, K.er, -0.8, -0.35, -0.7);
  } else {
    put(o, K.P, 0, 0.1, -0.42); put(o, K.a1, 0, 0.14, 1); put(o, K.a2, 0, 0.44, 0.9); put(o, K.F, 0, -0.88, 0.5); put(o, K.hf, -0.02, 0.02, 1); put(o, K.hu, 0.1, 1, 0);
    put(o, K.fl, 0.42, 0.1, -1.12); put(o, K.fr, -0.4, 0.1, -1.14); put(o, K.dl, 0.9, 0, -0.42); put(o, K.dr, -0.9, 0, -0.42); put(o, K.kl, 0.4, -0.5, 0); put(o, K.kr, -0.4, -0.5, 0);
    put(o, K.rp, -0.08 + sx, 0.285 + sy, 0.36 - kick * 0.02); put(o, K.rf, sx * 0.6, kick * 0.015 + sy, 1); put(o, K.ru, 0, 1, 0); put(o, K.hl, -0.05 + sx, 0.225 + sy, 0.66); put(o, K.hr, -0.09 + sx, 0.215 + sy, 0.29); put(o, K.el, 0.5, -1, -0.1); put(o, K.er, -0.9, -0.8, -0.2);
  }
  put(o, K.ul, 0, 1, 0); put(o, K.ur, 0, 1, 0); put(o, K.tl, 0.75, 0, standing ? -0.5 : -1.1); put(o, K.tr, -0.75, 0, standing ? -0.5 : -1.1); return o;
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
export class Figure {
  mesh: SkinnedMesh; bones: Bone[]; key = ''; private w = 0; private geos: (BufferGeometry | undefined)[] = []; private bib: Mesh; private tex: CanvasTexture; private cv: HTMLCanvasElement; private poles = true;
  constructor() {
    this.bones = REST.map(() => { const q = new Bone(); q.matrixAutoUpdate = false; return q; }); this.mesh = new SkinnedMesh(this.build(0), mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; for (const q of this.bones) this.mesh.add(q); this.mesh.bind(new Skeleton(this.bones, body(0).inv.map(m => m.clone())), new Matrix4());
    this.cv = document.createElement('canvas'); this.cv.width = 128; this.cv.height = 128; this.tex = new CanvasTexture(this.cv); this.tex.colorSpace = SRGBColorSpace; const p = new PlaneGeometry(0.25, 0.24, 6, 1), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i); a.setZ(i, 0.147 - x * x * 3.4); a.setY(i, a.getY(i) + 0.04); } p.computeVertexNormals(); this.bib = new Mesh(p, new MeshStandardMaterial({ map: this.tex, roughness: 0.8 })); this.bones[B.C].add(this.bib);
  }
  private build(w: number) { if (this.geos[w]) return this.geos[w]!; const b = body(w), g = new BufferGeometry(); for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(k, b.geo.getAttribute(k)); g.setIndex(b.geo.index); g.setAttribute('color', new BufferAttribute(new Float32Array(b.mat.length * 3), 3)); g.setAttribute('aM', new BufferAttribute(new Float32Array(b.mat.flatMap(m => FEEL[m])), 2)); for (const k of ['aC1', 'aC2', 'aR']) g.setAttribute(k, new BufferAttribute(new Float32Array(b.mat.length * 3), 3)); return (this.geos[w] = g); }
  /** Clothes: team colours, skin, hair, bib number. */
  dress(L: Look, no: string, key: string) {
    if (this.key === key) return; this.key = key; this.w = L.w ? 1 : 0; const B2 = body(this.w); this.mesh.geometry = this.build(this.w); this.mesh.skeleton.boneInverses.forEach((m, i) => m.copy(B2.inv[i])); this.bib.scale.set(L.w ? 0.84 : 1, L.w ? 0.94 : 1, L.w ? 1.06 : 1.05); const c = (s: string, k = 1) => { const q = new Color(s); return [q.r * k, q.g * k, q.b * k]; }, C: Record<Mat, number[]> = { suit: c(L.c1), suit2: c(L.c2), dark: c(L.c1, 0.05).map((v, i) => v + [0.012, 0.014, 0.022][i]), skin: c(L.skin), hat: L.hat ? c(L.c1) : c(L.hair), hat2: L.hat ? c(L.c2) : c(L.c1), hair: c(L.hair), lens: c('#ff7a2a', 0.8), boot: c('#1b1f26'), ski: c('#22262e'), skiB: c(L.c1), pole: c('#23282f'), wood: c('#7a4a24'), gun: c('#14171c'), glove: c('#15191f'), white: c('#f4f6f8'), beard: L.beard ? c(L.hair, 0.75) : c(L.skin) };
    const col = this.mesh.geometry.getAttribute('color') as BufferAttribute; for (let i = 0; i < B2.mat.length; i++) col.setXYZ(i, ...(C[B2.mat[i]] as V3)); col.needsUpdate = true;
    const g = this.mesh.geometry, a1 = g.getAttribute('aC1') as BufferAttribute, a2 = g.getAttribute('aC2') as BufferAttribute, a3 = g.getAttribute('aR') as BufferAttribute, cut = [...(L.c1 + L.c2)].reduce((a, z) => (a * 31 + z.charCodeAt(0)) >>> 0, 7) % 4, u = C.suit, v = C.suit2; for (let i = 0; i < B2.mat.length; i++) { a1.setXYZ(i, u[0], u[1], u[2]); a2.setXYZ(i, v[0], v[1], v[2]); a3.setXYZ(i, B2.zone[i], cut, 0); } a1.needsUpdate = a2.needsUpdate = a3.needsUpdate = true;
    const x = this.cv.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.fillStyle = L.c1; x.fillRect(0, 0, 128, 22); x.fillRect(0, 112, 128, 16); x.fillStyle = '#10141a'; x.font = "700 86px 'Barlow Condensed','Arial Narrow',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(no, 64, 70); this.tex.needsUpdate = true; this.mesh.scale.setScalar(L.w ? 0.925 : 1);
  }
  private sw = 0;
  private set(i: number, p: Vector3, down: Vector3, fwd: Vector3) { _y.copy(down).negate().normalize(); _z.copy(fwd).addScaledVector(_y, -fwd.dot(_y)); if (_z.lengthSq() < 1e-7) _z.set(0, 0, 1); _z.normalize(); _x.crossVectors(_y, _z); const m = this.bones[i].matrix; m.makeBasis(_x, _y, _z); m.setPosition(p); }
  pose(o: Pose) {
    const v = (k: number, t: Vector3) => t.set(o[k], o[k + 1], o[k + 2]), P = v(K.P, new Vector3()), a1 = v(K.a1, new Vector3()).normalize(), a2 = v(K.a2, new Vector3()).normalize(), F = v(K.F, new Vector3()).normalize(), t1 = new Vector3(), t2 = new Vector3(), dn = new Vector3();
    const up = t1.set(0, 1, 0).multiplyScalar(0.35).add(a1).normalize().clone(); if (P.y < 0.4) up.copy(a1);
    this.set(B.H, P, dn.copy(up).negate(), F); const sp = P.clone().addScaledVector(up, 0.05); this.set(B.T, sp, dn.copy(a1).negate(), F); const ch = sp.clone().addScaledVector(a1, 0.22); this.set(B.C, ch, dn.copy(a2).negate(), F); const X = new Vector3().crossVectors(a2, F).normalize(), hd = ch.clone().addScaledVector(a2, 0.28); v(K.hu, t1).normalize(); v(K.hf, t2); this.set(B.N, hd, dn.copy(t1).negate(), t2);
    if (this.w) { const hm = this.bones[B.N].matrix, root = new Vector3(0, 0.17, -0.1).applyMatrix4(hm), side = P.x * 2.4; this.sw += (side - this.sw) * 0.12; this.set(B.tail, root, dn.set(-(side - this.sw) * 1.6, -1, P.y < 0.75 ? -0.55 : -0.32), t2.set(0, 0, 1)); }
    const HX = new Vector3().crossVectors(up, F).normalize();
    for (const s of [0, 1]) { const x = s ? -1 : 1;
      from.copy(P).addScaledVector(HX, x * HIP[this.w]).addScaledVector(up, -0.03); v(s ? K.fr : K.fl, end); v(s ? K.kr : K.kl, hint); const kn = hint.clone(); bend(L1, L2); this.set(B.th + s, from, dn.subVectors(mid, from), kn); this.set(B.sh + s, mid, dn.subVectors(end, mid), kn); v(s ? K.ur : K.ul, t1).normalize(); v(s ? K.dr : K.dl, t2); this.set(B.ft + s, end, dn.copy(t1).negate(), t2);
      from.copy(ch).addScaledVector(a2, 0.2).addScaledVector(X, x * SHO[this.w]); v(s ? K.hr : K.hl, end); v(s ? K.er : K.el, hint); const eh = hint.clone().negate(); bend(A1, A2); this.set(B.ua + s, from, dn.subVectors(mid, from), eh); this.set(B.fa + s, mid, dn.subVectors(end, mid), eh); this.set(B.ha + s, end, dn.subVectors(end, mid), eh);
      v(s ? K.tr : K.tl, t1); if (this.poles) this.set(B.po + s, end, dn.subVectors(t1, end), t2.set(0, 0, 1)); else { const g = new Vector3(x * 0.72, 0.02, P.y < 0.4 ? -0.9 : -0.55); this.set(B.po + s, g, dn.set(0.05 * x, 0, -1), t2.set(0, 1, 0)); } }
    v(K.rp, t1); v(K.ru, t2); this.set(B.ri, t1, dn.copy(t2).negate(), v(K.rf, new Vector3()));
  }
  /** Where the breath leaves, and where the face looks – both in the space of the athlete. */
  mouth(t: Vector3) { return t.set(0, 0.09, 0.12).applyMatrix4(this.bones[B.N].matrix).multiplyScalar(this.mesh.scale.x); }
  gaze(t: Vector3) { return t.setFromMatrixColumn(this.bones[B.N].matrix, 2); }
  /** Poles in the hands, or lying beside the mat. */
  hold(on: boolean) { this.poles = on; }
}
