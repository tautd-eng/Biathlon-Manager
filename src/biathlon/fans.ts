// Spectators: one mesh for a whole person, drawn many times. Coat, trousers, cap, scarf, hair and face are painted per person in the shader.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export interface Fan { p: number[]; ry: number; s: number; pose?: number; job?: 'coach' | 'press' }
/** What a surface is: coat, trousers, cap, skin, glove, boot, scarf, hair, black gear. */
const COAT = 0, LEG = 1, CAP = 2, SKIN = 3, GLOVE = 4, BOOT = 5, SCARF = 6, HAIR = 7, GEAR = 8, HOOD = 9, PACK = 10;
/** 0 hands in the pockets, 1 clapping, 2 one arm up, 3 both arms up, 4 filming or with a camera, 5 at the telescope. */
export const POSES = 6;
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
/** Somebody on the far side of the stadium: under a hundred triangles, the same colours and movements. */
function speck(pose: number): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [], add = (g: T.BufferGeometry, part: number, arm = 0) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 2), p = q.attributes.position; for (let i = 0; i < n; i++) { a[i * 2] = part; a[i * 2 + 1] = arm ? arm * Math.min(1, Math.abs(p.getY(i) - 1.37) / 0.45) : pose > 3 ? 1e-4 : 0; } q.setAttribute('aP', new T.BufferAttribute(a, 2)); q.deleteAttribute('uv'); parts.push(q); };
  add(new T.CylinderGeometry(0.185, 0.19, 0.68, 6, 1, true).scale(1, 1, 0.7).translate(0, 1.11, 0), COAT); add(new T.CylinderGeometry(0.07, 0.185, 0.07, 6, 1, true).scale(1, 1, 0.7).translate(0, 1.485, 0), COAT);
  for (const s of [-1, 1]) { add(new T.CylinderGeometry(0.09, 0.08, 0.84, 4, 1, true).translate(s * 0.095, 0.42, 0), LEG); const up = pose === 3 || (pose === 2 && s < 0), front = pose === 1 || pose > 3; add(new T.CylinderGeometry(up ? 0.045 : 0.065, up ? 0.065 : 0.05, 0.46, 4, 1, true).rotateX(front ? -0.9 : 0).rotateZ(s * (up ? -0.25 : front ? -0.35 : 0.12)).translate(s * (up ? 0.27 : front ? 0.14 : 0.235), up ? 1.6 : 1.17, front ? 0.16 : 0.02), COAT, up ? 1 : pose === 1 ? -1 : 0); }
  add(new T.SphereGeometry(1, 6, 4).scale(0.08, 0.115, 0.095).translate(0, 1.635, 0.012), SKIN); add(new T.SphereGeometry(1, 6, 2, 0, 6.284, 0, 1.5).scale(0.094, 0.126, 0.11).translate(0, 1.665, 0), CAP);
  return mergeGeometries(parts)!;
}
function person(pose: number, small: boolean, far = false): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [], seg = far ? 4 : small ? 6 : 9, add = (g: T.BufferGeometry, part: number, arm: (p: T.Vector3) => number = () => (pose > 3 ? 1e-4 : 0)) => { if (far && (part === BOOT || part === PACK)) return; const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 2), v = new T.Vector3(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(q.attributes.position, i); a[i * 2] = part; a[i * 2 + 1] = arm(v); } q.setAttribute('aP', new T.BufferAttribute(a, 2)); q.deleteAttribute('uv'); parts.push(q); };
  /** A limb through points, with its own thickness at each. */
  const limb = (pts: T.Vector3[], r: number[], part: number, arm?: (p: T.Vector3) => number, flat = 1) => { const P: number[] = [], I: number[] = [], up = V(0, 0, 1); pts.forEach((p, i) => { const d = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), a = V(0, 0, 0).crossVectors(d, Math.abs(d.z) > 0.9 ? V(0, 1, 0) : up).normalize(), b = V(0, 0, 0).crossVectors(d, a); for (let k = 0; k < seg; k++) { const t = (k / seg) * 6.28318, q = p.clone().addScaledVector(a, Math.cos(t) * r[i]).addScaledVector(b, Math.sin(t) * r[i] * flat); P.push(q.x, q.y, q.z); } if (i) for (let k = 0; k < seg; k++) { const o = (i - 1) * seg, m = i * seg, j = (k + 1) % seg; I.push(o + k, o + j, m + k, o + j, m + j, m + k); } }); for (const [i, f] of [[0, 1], [pts.length - 1, 0]]) { const c = P.length / 3; P.push(pts[i].x, pts[i].y, pts[i].z); for (let k = 0; k < seg; k++) { const j = (k + 1) % seg; f ? I.push(c, i * seg + j, i * seg + k) : I.push(c, i * seg + k, i * seg + j); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); add(g, part, arm); };
  const ball = (c: number[], r: number[], part: number, n = seg, m = 5, arm?: (p: T.Vector3) => number) => add(new T.SphereGeometry(1, n, m).scale(r[0], r[1], r[2]).translate(c[0], c[1], c[2]), part, arm);
  // the jacket hangs from sloping shoulders, a little wider at the hem
  { const ys = [[0.76, 0.168, 0.118], [0.8, 0.186, 0.132], [0.9, 0.184, 0.13], [1.04, 0.172, 0.122], [1.18, 0.184, 0.13], [1.3, 0.2, 0.132], [1.38, 0.192, 0.12], [1.435, 0.142, 0.1], [1.475, 0.082, 0.08], [1.53, 0.074, 0.078]], N = far ? 6 : small ? 9 : 14, P: number[] = [], I: number[] = []; ys.filter((_, i) => !far || i % 2 === 0 || i === 7).forEach(([y, a, b], i) => { for (let k = 0; k < N; k++) { const t = (k / N) * 6.28318, c = Math.cos(t), s = Math.sin(t), e = 0.82; P.push(Math.sign(c) * Math.pow(Math.abs(c), e) * a, y, Math.sign(s) * Math.pow(Math.abs(s), e) * b); } if (i) for (let k = 0; k < N; k++) { const o = (i - 1) * N, m = i * N, j = (k + 1) % N; I.push(o + k, m + k, o + j, o + j, m + k, m + j); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); add(g, COAT); }
  for (const s of [-1, 1]) { const sh = V(s * 0.176, 1.372, 0);   // arms
    let el = V(s * 0.236, 1.12, -0.045), ha = V(s * 0.19, 0.93, 0.085), k = 0;
    if (pose === 1) { el = V(s * 0.228, 1.12, 0.03); ha = V(s * 0.045, 1.25, 0.29); k = -1; }
    if (pose === 2 && s < 0) { el = V(-0.34, 1.52, 0.05); ha = V(-0.3, 1.8, 0.08); k = 1; }
    if (pose === 2 && s > 0) { ha = V(0.25, 0.88, 0.06); }
    if (pose === 3) { el = V(s * 0.35, 1.53, 0.06); ha = V(s * 0.31, 1.81, 0.1); k = 1; }
    if (pose === 4) { el = V(s * 0.215, 1.24, 0.17); ha = V(s * 0.055, 1.555, 0.3); }
    if (pose === 5) { el = V(s * 0.215, 1.13, 0.1); ha = V(s * 0.06, 1.33, 0.32); }
    const L = sh.distanceTo(el) + el.distanceTo(ha), arm = (p: T.Vector3) => (k ? k * Math.min(1, p.distanceTo(sh) / L) : 1e-4), wr = el.clone().lerp(ha, 0.86);
    limb([V(s * 0.13, 1.42, 0), sh, sh.clone().lerp(el, 0.5), el, el.clone().lerp(ha, 0.5), wr], [0.05, 0.071, 0.066, 0.06, 0.054, 0.046], COAT, arm);
    if (pose || s) { const h = el.clone().lerp(ha, 1.06); ball([h.x, h.y, h.z], [0.04, 0.05, 0.04], GLOVE, 6, 4, arm); }
    limb([V(s * 0.085, 0.86, 0), V(s * 0.092, 0.7, 0.004), V(s * 0.098, 0.5, 0.012), V(s * 0.102, 0.3, -0.006), V(s * 0.105, 0.15, 0)], [0.098, 0.094, 0.072, 0.07, 0.066], LEG);
    limb([V(s * 0.105, 0.23, -0.006), V(s * 0.106, 0.12, 0), V(s * 0.108, 0.02, 0.01)], [0.07, 0.066, 0.07], BOOT); ball([s * 0.112, 0.055, 0.085], [0.052, 0.055, 0.105], BOOT, 7, 4); }
  // head: an egg with a chin, a nose
  { const g = new T.SphereGeometry(1, far ? 6 : small ? 9 : 14, far ? 5 : small ? 8 : 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), j = y < 0 ? 1 + y * 0.2 : 1; p.setXYZ(i, p.getX(i) * 0.079 * j, 1.635 + y * 0.117, 0.014 + z * 0.095 * (y < 0 ? 1 + y * 0.12 : 1) + (y < -0.4 && z > 0 ? 0.01 : 0)); } g.computeVertexNormals(); add(g, SKIN); }
  if (!far) ball([0, 1.626, 0.112], [0.012, 0.021, 0.015], SKIN, 6, 4); if (!small && !far) for (const s of [-1, 1]) ball([s * 0.08, 1.63, 0.01], [0.01, 0.026, 0.017], SKIN, 5, 4);
  // cap with a rolled edge and a bobble, a scarf, long hair, a hood on the back or over the head, a rucksack
  add(new T.SphereGeometry(1, seg + 3, 5, 0, 6.284, 0, 1.5).scale(0.092, 0.126, 0.108).translate(0, 1.668, 0.0), CAP); add(new T.CylinderGeometry(0.0935, 0.0955, 0.042, seg + 3, 1, true).scale(1, 1, 1.15).rotateX(-0.12).translate(0, 1.693, 0.002), CAP); if (pose % 2) ball([0, 1.808, -0.005], [0.036, 0.034, 0.036], CAP, 6, 4);
  add(new T.TorusGeometry(0.083, 0.032, far ? 3 : 5, seg + 2).rotateX(1.5708).scale(1, 1.15, 1.06).translate(0, 1.502, 0.012), SCARF); limb([V(0.03, 1.49, 0.09), V(0.045, 1.38, 0.145), V(0.05, 1.22, 0.152)], [0.034, 0.036, 0.036], SCARF, undefined, 0.35);
  limb([V(0, 1.68, -0.045), V(0, 1.58, -0.066), V(0, 1.46, -0.098), V(0, 1.36, -0.13)], [0.084, 0.086, 0.074, 0.04], HAIR, undefined, 0.6);
  add(new T.SphereGeometry(1, seg + 2, 6, 0, 6.284, 0, 2.0).rotateX(-1.05).scale(0.125, 0.15, 0.135).translate(0, 1.635, -0.024), HOOD);
  limb([V(0, 1.4, -0.17), V(0, 1.32, -0.19), V(0, 1.12, -0.195), V(0, 1.02, -0.18)], [0.09, 0.14, 0.145, 0.11], PACK, undefined, 0.55);
  if (pose === 4) { add(new T.BoxGeometry(0.13, 0.085, 0.06).translate(0, 1.585, 0.3), GEAR); add(new T.CylinderGeometry(0.032, 0.038, 0.16, 8).rotateX(1.5708).translate(0, 1.58, 0.4), GEAR); }
  const g = mergeGeometries(parts)!; return g;
}
const FACE = /* glsl */`
vec3 fanface(vec3 c,vec3 p,vec4 q){float f=smoothstep(.03,.07,p.z),x=abs(p.x);c*=mix(.72,1.,smoothstep(1.52,1.6,p.y));
 c=mix(c,c*vec3(1.05,.66,.6),(exp(-pow((x-.043)/.02,2.)-pow((p.y-1.607)/.02,2.))+exp(-pow(p.x/.014,2.)-pow((p.y-1.62)/.016,2.)))*f*.55);
 float so=exp(-pow((x-.032)/.017,2.)-pow((p.y-1.65)/.013,2.));c*=1.-.3*so*f;
 float ey=1.-smoothstep(.75,1.,length(vec2((x-.032)/.0135,(p.y-1.6485)/.0055)));c=mix(c,vec3(.8),ey*f);c=mix(c,vec3(.06,.05,.05),(1.-smoothstep(.7,1.,length(vec2((x-.032)/.006,(p.y-1.6485)/.006))))*f);
 float br=1.-smoothstep(.7,1.,length(vec2((x-.034)/.02,(p.y-1.6655+.12*abs(x-.036))/.0042)));c=mix(c,c*.32,br*f*.85);
 c*=1.-.35*exp(-pow(p.x/.012,2.)-pow((p.y-1.605)/.004,2.))*f;float l=1.-pow(p.x/.026,2.),o=.0022+.007*step(.62,q.w);float m=step(0.,l)*(1.-smoothstep(o*l*.8,o*l+.0015,abs(p.y-1.581)));c=mix(c,vec3(.2,.07,.07),m*f);
 if(q.z>.72&&q.x<.5){float b=smoothstep(1.602,1.59,p.y+.12*max(0.,.03-x))*smoothstep(-.01,.03,p.z);c=mix(c,c*vec3(.34,.27,.22),b*.8*(1.-m));}
 if(q.y>.7){float g=1.-smoothstep(.85,1.,max(x/.072,abs(p.y-1.648)/.019));c=mix(c,vec3(.03,.035,.05),g*step(.03,p.z));}
 return c;}`;
/** The material of all spectators. */
function cloth(uT: { value: number }) {
  const m = new T.MeshStandardMaterial({ roughness: 0.85 }); m.onBeforeCompile = s => { s.uniforms.uT = uT;
    s.vertexShader = `uniform float uT;attribute vec2 aP;attribute vec3 iLeg;attribute vec3 iCap;attribute vec3 iSkin;attribute vec4 iQ;varying vec3 vFp;flat varying float vPt;flat varying vec3 vCt;flat varying vec4 vQ;flat varying vec3 vSc;\n` + s.vertexShader.replace('#include <begin_vertex>', `
vec3 transformed=vec3(position);vFp=position;vPt=aP.x;vQ=iQ;float ph=instanceMatrix[3].x*3.7+instanceMatrix[3].z*5.1;float wild=step(.35,fract(ph*.37));
vCt=aP.x<.5?instanceColor:aP.x<1.5?iLeg:aP.x<2.5?iCap:aP.x<3.5?iSkin:aP.x<4.5?(iQ.y>.4?vec3(.02,.022,.028):iCap*.6):aP.x<5.5?vec3(.028,.022,.018):aP.x<6.5?iCap:aP.x<7.5?(iQ.z>.6?vec3(.36,.2,.07):iQ.z>.3?vec3(.09,.045,.02):vec3(.02,.014,.01)):aP.x<8.5?vec3(.015):aP.x<9.5?instanceColor*.8:iLeg.brg*.9+.01;vSc=fract(iQ.y*3.7)<.4?vec3(.03,.035,.05):fract(iQ.y*3.7)<.7?iCap.brg*.8:iLeg*1.6;
bool hood=iQ.x>.84;if((aP.x>5.5&&aP.x<6.5&&fract(iQ.x*7.3)<.55)||(aP.x>6.5&&aP.x<7.5&&(iQ.x<.5||hood))||(aP.x>8.5&&aP.x<9.5&&!hood)||(aP.x>1.5&&aP.x<2.5&&hood&&position.y>1.75)||(aP.x>9.5&&fract(iQ.z*5.7)<.72))transformed=vec3(0.,1.2,0.);
if(aP.x>1.5&&aP.x<8.5&&position.y>1.53&&aP.y==0.&&aP.x!=6.&&aP.x!=4.){float a=(fract(iQ.y*9.)-.5)*1.1+sin(uT*.45+ph)*.25,c=cos(a),d=sin(a);transformed.xz=vec2(c*transformed.x+d*transformed.z,-d*transformed.x+c*transformed.z);}
float w=abs(aP.y);if(aP.y>0.)transformed.x+=w*sin(uT*4.1+ph)*.09*wild;else if(aP.y<0.)transformed.x+=sign(position.x)*w*w*(.5+.5*sin(uT*13.+ph))*.06*wild;transformed.y+=w*w*sin(uT*6.3+ph)*.035*wild;
transformed.y+=max(0.,sin(uT*5.+ph))*.05*wild*step(.2,w+fract(ph*.71))*smoothstep(.25,.8,position.y);transformed.x+=sin(uT*1.3+ph)*.022*position.y;`);
    s.fragmentShader = `varying vec3 vFp;flat varying float vPt;flat varying vec3 vCt;flat varying vec4 vQ;flat varying vec3 vSc;\n${FACE}\nfloat fq(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}\n` + s.fragmentShader.replace('#include <color_fragment>', `
{vec3 c=vCt,p=vFp;float wv=fwidth(p.y)*.8+1e-4;bool torso=vPt<.5&&abs(p.x)<.2;
if(vPt<.5){c*=.72+.28*smoothstep(.76,1.25,p.y);
 if(torso){if(vQ.w<.3)c=mix(c,vSc,smoothstep(1.27-wv,1.27+wv,p.y));else if(vQ.w<.42)c=mix(c,vec3(.75),smoothstep(wv,-wv,abs(p.y-1.17)-.022));if(p.z>0.){c*=1.-.6*smoothstep(.006,.002,abs(p.x));c*=1.-.45*smoothstep(.006,.001,abs(p.y-.97-.25*(abs(p.x)-.1)))*step(.06,abs(p.x))*step(abs(p.x),.145);}}}
else if(vPt<1.5){c*=.7+.3*smoothstep(.15,.6,p.y);}
else if(vPt<2.5){float k=p.y>1.713?sin(atan(p.x,p.z)*34.):.6;c*=.82+.18*k;if(vQ.y>.35&&p.y<1.78){float b=floor((p.y-1.713)/.022);if(b==1.||b==2.&&vQ.y>.7)c=mix(c,b==1.?vec3(.8):vSc,.9);}}
else if(vPt<3.5)c=fanface(c,p,vQ);
else if(vPt>5.5&&vPt<6.5){float b=mod(floor((p.y+atan(p.x,p.z)*.07*step(1.46,p.y))*18.),3.);c=b<1.?vec3(.8):b<2.?c:vSc;}
diffuseColor.rgb=c;}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=vPt<.5?(vQ.z>.5?.55:.88):vPt>2.5&&vPt<3.5?.6:vPt>7.5&&vPt<8.5?.25:.92;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float dc=length(vViewPosition),fa=smoothstep(26.,7.,dc);if(fa>0.&&vPt<1.5){float h=vPt<.5&&vQ.z>.5?abs(sin(vFp.y*39.))*.011:(sin(vFp.y*47.+vFp.x*31.+vQ.x*9.)*sin(vFp.x*38.-vFp.y*21.+vFp.z*30.))*.0035;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2)*fa);}}`); };
  m.customProgramCacheKey = () => 'fan'; return m;
}
const COATS = ['#15181d', '#1b212b', '#20262f', '#262b33', '#1a2438', '#22304a', '#2a2f36', '#33383f', '#2b2320', '#1f2a24', '#3a4048', '#4a3b2f', '#7d2a2a', '#9c3b2e', '#28518a', '#3b7bb0', '#c9ced4', '#d8c9b0', '#c77a2a', '#d6b23c', '#4c6b3f', '#6f2f55', '#e0e4e8', '#1f6a72'],
  LEGS = ['#1b222c', '#2f4468', '#4a5058', '#26406e', '#15181d', '#5b4d3c', '#6b2f35', '#3c5a4a'], SKINS = ['#e8bd9b', '#e2ac88', '#f0cdb2', '#d99f7c', '#eab59a', '#b98260', '#8a5a40'], CAPS = ['#b3202f', '#1f3f94', '#1c5fa0', '#f2c12e', '#f4f6f8', '#16458f', '#1c1c1c', '#2b6b45', '#d9651f', '#20262f', '#7a2f6d', '#c9ced4'];
export class Fans {
  private geo: (T.BufferGeometry | undefined)[] = []; private far: (T.BufferGeometry | undefined)[] = []; private dots: (T.BufferGeometry | undefined)[] = []; private mat: T.MeshStandardMaterial; private all: { m: T.InstancedMesh; hi: T.BufferGeometry; lo: T.BufferGeometry; dot: T.BufferGeometry }[] = [];
  constructor(uT: { value: number }, private small: boolean, private R: () => number) { this.mat = cloth(uT); }
  /** All people of one place in the arena; returns the meshes. */
  crowd(xs: Fan[], shadow: boolean): T.InstancedMesh[] {
    const { R } = this, by: Fan[][] = Array.from({ length: POSES }, () => []); for (const f of xs) { const h = R(); by[f.pose ?? (h < 0.42 ? 0 : h < 0.7 ? 1 : h < 0.82 ? 2 : h < 0.94 ? 3 : 4)].push(f); }
    const out: T.InstancedMesh[] = [], o = new T.Object3D(), c = new T.Color(), pick = (a: string[], e = 1) => c.set(a[Math.floor(Math.pow(R(), e) * a.length)]);
    by.forEach((q, i) => { if (!q.length) return; const g = new T.BufferGeometry(), lo = new T.BufferGeometry(), dot = new T.BufferGeometry(), n = q.length, L = new Float32Array(n * 3), C = new Float32Array(n * 3), S = new Float32Array(n * 3), Q = new Float32Array(n * 4), m = new T.InstancedMesh(g, this.mat, n);
      for (const [z, b] of [[g, (this.geo[i] ??= person(i, this.small))], [lo, (this.far[i] ??= person(i, this.small, true))], [dot, (this.dots[i] ??= speck(i))]] as const) for (const k of ['position', 'normal', 'aP']) z.setAttribute(k, b.getAttribute(k)); q.forEach((f, k) => { o.position.set(f.p[0], f.p[1], f.p[2]); o.rotation.set(0, f.ry, 0); const w = f.s * (0.84 + R() * 0.2); o.scale.set(w, f.s, w); o.updateMatrix(); m.setMatrixAt(k, o.matrix); m.setColorAt(k, f.job === 'press' ? c.set('#2b8f5a') : f.job === 'coach' ? pick(CAPS) : pick(COATS)); (f.job ? c.set('#15181d') : pick(LEGS)).toArray(L, k * 3); pick(CAPS).toArray(C, k * 3); pick(SKINS, 1.6).toArray(S, k * 3); Q.set([R(), R(), R(), R()], k * 4); if (f.job) Q[k * 4] *= 0.8; });
      for (const [nm, a, z] of [['iLeg', L, 3], ['iCap', C, 3], ['iSkin', S, 3], ['iQ', Q, 4]] as const) { const at = new T.InstancedBufferAttribute(a, z); g.setAttribute(nm, at); lo.setAttribute(nm, at); dot.setAttribute(nm, at); } this.all.push({ m, hi: g, lo, dot }); m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); out.push(m); }); return out;
  }
  /** Far from every camera a simpler body will do. */
  near(eyes: { p: T.Vector3; fov: number }[]) { const lim = this.small ? 14 : 30; for (const e of this.all) { const s = e.m.boundingSphere!, k = Math.min(...eyes.map(z => (Math.max(0, z.p.distanceTo(s.center) - s.radius) * z.fov) / 40)), g = k < lim ? e.hi : k < lim * 1.5 ? e.lo : e.dot; if (e.m.geometry !== g) e.m.geometry = g; } }
}
