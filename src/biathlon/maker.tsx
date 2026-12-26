// A team of your own: name, letters, colours, emblem and suit, with two athletes wearing it while you choose.
import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { Emblem } from './art';
import { FRAMES, ORNAMENTS, SYMBOLS } from './crests';
import { Figure, mirror, newPose, skate } from './figure';
import { type Brand, TEAMS, inkOn } from './teams';
import { Seg } from './ui';
const SWATCH = ['#d3121f', '#a80d1a', '#d6156c', '#7a5bb0', '#4b2a86', '#1b2a6b', '#1c60ad', '#2f9bd6', '#0f9d92', '#0b6b45', '#5fae1f', '#ffd21f', '#ee7a10', '#6b2e14', '#15181d', '#5b6470', '#c9ced4', '#ffffff'];
const CUTS: [string, string][] = [['0', 'Yoke'], ['1', 'Sash'], ['2', 'Facets'], ['3', 'Band']];
const IDEAS = ['Baltic Wolves', 'Polar Wolves', 'Vilnius Vikings', 'Night Foxes', 'Thunder Skis', 'Iron Pines', 'Snow Kings', 'Red Lynx', 'Frost Giants', 'Silver Arrows', 'Amber Hawks', 'Summit Crew'];
const letters = (n: string) => { const w = n.trim().split(/\s+/).filter(Boolean); return (w.length > 1 ? w.map(x => x[0]).join('') : (w[0] ?? '').slice(0, 2)).slice(0, 3).toUpperCase(); };
/** Two athletes on skis in the colours that are being chosen. */
function Fitting({ b }: { b: Brand }) {
  const cv = useRef<HTMLCanvasElement>(null), put = useRef<((b: Brand) => void) | null>(null), [no, setNo] = useState(false), [gen, setGen] = useState(0);
  useEffect(() => {
    let raf = 0, r: T.WebGLRenderer; const c = cv.current!; try { r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true }); } catch { setNo(true); return; }
    let later: ReturnType<typeof setTimeout> | undefined; const lost = () => { later = setTimeout(() => setGen(z => z + 1), 800); }; c.addEventListener('webglcontextlost', lost);   // after the screen slept
    r.setPixelRatio(Math.min(2, devicePixelRatio)); r.toneMapping = T.ACESFilmicToneMapping; r.shadowMap.enabled = true; const sc = new T.Scene(), sun = new T.DirectionalLight('#fff0dc', 3.2); sun.position.set(2.5, 4, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.012; Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4 }); sc.add(sun, new T.HemisphereLight('#d5e4fb', '#dfe6ee', 1.5));
    const e = new T.Scene(); e.background = new T.Color('#b9cfe8'); e.add(new T.Mesh(new T.PlaneGeometry(80, 80).rotateX(-1.57).translate(0, -2, 0), new T.MeshBasicMaterial({ color: '#f4f7fb' })), new T.Mesh(new T.CylinderGeometry(20, 20, 6, 30, 1, true), new T.MeshBasicMaterial({ color: '#2c3a35', side: T.BackSide }))); const pm = new T.PMREMGenerator(r), env = pm.fromScene(e); pm.dispose(); mirror(env.texture, 0.36);
    const floor = new T.Mesh(new T.CircleGeometry(2.3, 48).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 0.35 })); floor.receiveShadow = true; sc.add(floor);
    const F = [new Figure(), new Figure()], o = newPose(), cam = new T.PerspectiveCamera(25, 1, 0.1, 40); F.forEach((f, i) => { f.mesh.position.x = i ? 0.68 : -0.68; f.mesh.receiveShadow = true; sc.add(f.mesh); });
    put.current = z => F.forEach((f, i) => f.dress({ c1: z.color, c2: z.color2, skin: i ? '#e8bd9b' : '#f0cdb2', hair: i ? '#4a2f1d' : '#9a6b3a', hat: !i, w: !i, name: z.name || 'Team', cut: z.cut, brand: z }, i ? '2' : '1', `fit${i}:${z.color}${z.color2}${z.cut}${z.name}${z.em}/${z.fr}/${z.or}`));
    put.current(b); const still = matchMedia('(prefers-reduced-motion: reduce)').matches; let last = 0;
    const draw = (now: number) => { if (!still) raf = requestAnimationFrame(draw); if (now - last < 30 && last) return; last = now; const w = c.clientWidth, h = c.clientHeight; if (!w) return; const s = r.getSize(new T.Vector2()); if (s.x !== w || s.y !== h) r.setSize(w, h, false); cam.aspect = w / h; const d = Math.max(4.9, 6.2 / Math.min(1.35, cam.aspect * 0.95)); cam.position.set(0, 1.25, d); cam.lookAt(0, 0.93, 0); cam.updateProjectionMatrix(); const t = still ? 900 : now; F.forEach((f, i) => { skate(o, (t / 1000) * 3.4 + i * 2.1, 0); f.pose(o); f.mesh.rotation.y = (i ? -0.45 : 0.45) + (still ? 0 : Math.sin(t / 2600) * 0.55); }); r.render(sc, cam); };
    raf = requestAnimationFrame(draw); const again = () => { if (still) raf = requestAnimationFrame(draw); }; const was = put.current; put.current = z => { was(z); again(); };
    return () => { c.removeEventListener('webglcontextlost', lost); clearTimeout(later); cancelAnimationFrame(raf); put.current = null; mirror(null); env.dispose(); sc.traverse(x => { const m = x as T.Mesh; if (m.isMesh && !(m as any).isSkinnedMesh) m.geometry?.dispose(); }); r.dispose(); r.forceContextLoss(); };
  }, [gen]);
  useEffect(() => { const t = setTimeout(() => put.current?.(b), 60); return () => clearTimeout(t); }, [b]);
  return no ? <div className="mkfit"><Emblem look={b} size={160} /></div> : <canvas key={gen} ref={cv} className="mkfit" role="img" aria-label="Two athletes in the team suit" />;
}
const Colour = ({ l, v, set }: { l: string; v: string; set: (c: string) => void }) => <fieldset className="col"><legend>{l}</legend><div className="sw">{SWATCH.map(c => <button key={c} type="button" style={{ background: c }} aria-label={c} aria-pressed={v.toLowerCase() === c} onClick={() => set(c)} />)}<label className="any" style={{ background: v }}><input type="color" value={v} onChange={e => set(e.target.value)} /><span style={{ color: inkOn(v) }}>Any</span></label></div></fieldset>;
/** `seat`: which team it replaces, only asked before a game starts. */
export function Maker({ start, seat, me, done, close }: { start: Brand | null; seat?: { tid: string; set: (t: string) => void }; me?: string; done: (b: Brand) => void; close: () => void }) {
  const [b, setB] = useState<Brand>(start ?? { name: '', ini: '', color: '#0f9d92', color2: '#ffd21f', em: 7, fr: 0, or: 1, cut: 1 }), up = (x: Partial<Brand>) => setB(v => ({ ...v, ...x })), nm = b.name.trim().replace(/\s+/g, ' '), here = seat?.tid ?? me;
  const taken = TEAMS.some(t => t.tid !== here && t.name.toLowerCase() === nm.toLowerCase()), why = nm.length < 3 ? 'Give the team a name of at least three letters.' : !/\p{L}{2}/u.test(nm) ? 'The name needs some letters.' : taken ? 'Another team has this name already.' : b.color.toLowerCase() === b.color2.toLowerCase() ? 'Choose two different colours.' : '';
  const dice = () => { const R = <X,>(a: X[]) => a[Math.floor(Math.random() * a.length)], n = R(IDEAS.filter(x => x !== b.name)), c = R(SWATCH.slice(0, 16)); let d = R(SWATCH); while (d === c) d = R(SWATCH); setB({ name: n, ini: letters(n), color: c, color2: d, em: Math.floor(Math.random() * SYMBOLS.length), fr: Math.floor(Math.random() * FRAMES.length), or: Math.floor(Math.random() * 4), cut: Math.floor(Math.random() * 4) }); };
  return <div className="maker"><div className="mk-l"><Fitting b={{ ...b, name: nm }} /><div className="mk-tag" style={{ background: b.color, color: inkOn(b.color), borderColor: b.color2 }}><Emblem look={b} size={54} /><strong>{nm || 'Your team'}</strong></div></div>
    <form onSubmit={e => { e.preventDefault(); if (!why) done({ ...b, name: nm, ini: letters(nm) }); }}>
      <label>Name<input value={b.name} maxLength={18} autoComplete="off" placeholder="Baltic Wolves" onChange={e => up({ name: e.target.value })} /></label>
      <Colour l="Main colour" v={b.color} set={c => up({ color: c })} /><Colour l="Second colour" v={b.color2} set={c => up({ color2: c })} />
      <fieldset><legend>Crest</legend><div className="ems">{SYMBOLS.map(([l], i) => <button key={l} type="button" aria-pressed={b.em === i} aria-label={l} title={l} onClick={() => up({ em: i })}><Emblem look={{ ...b, em: i }} size={46} /></button>)}</div></fieldset>
      <fieldset><legend>Frame</legend><div className="ems">{FRAMES.map(([l], i) => <button key={l} type="button" aria-pressed={(b.fr ?? 0) === i} aria-label={l} title={l} onClick={() => up({ fr: i })}><Emblem look={{ ...b, fr: i }} size={46} /></button>)}</div></fieldset>
      <fieldset><legend>Ornament</legend><div className="ems">{ORNAMENTS.map((l, i) => <button key={l} type="button" aria-pressed={(b.or ?? 0) === i} aria-label={l} title={l} onClick={() => up({ or: i })}><Emblem look={{ ...b, or: i }} size={56} /></button>)}</div></fieldset>
      <fieldset><legend>Suit</legend><Seg v={String(b.cut)} set={v => up({ cut: +v })} o={CUTS} /></fieldset>
      {seat && <label>Takes the place of<select value={seat.tid} onChange={e => seat.set(e.target.value)}>{TEAMS.map(t => <option key={t.tid} value={t.tid}>{t.name}</option>)}</select></label>}
      {why && nm && <p className="bad" role="alert">{why}</p>}
      <div className="acts"><button className="go" disabled={!!why}>{seat ? 'Start with this team' : 'Save the look'}</button><button type="button" onClick={dice}>Surprise me</button><button type="button" onClick={close}>Cancel</button></div>
    </form></div>;
}
