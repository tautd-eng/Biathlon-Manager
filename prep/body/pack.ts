import { MeshoptSimplifier as S } from '/home/claude/biathlon-manager/node_modules/meshoptimizer';
await S.ready; const out:any[]=[];
for(const w of [0,1]){const d=JSON.parse(await Bun.file(`/tmp/body/b${w}.json`).text()),p=new Float32Array(d.p),n=new Float32Array(d.n),nv=p.length/3;
 // the face keeps more than the legs: weight positions there
 const at=new Float32Array(nv*4);for(let i=0;i<nv;i++){at.set([n[i*3],n[i*3+1],n[i*3+2],d.part[i]],i*4)}
 const lod=(target:number)=>{const i=new Uint32Array(d.i);const head:number[]=[],rest:number[]=[];for(let k=0;k<i.length;k+=3){(d.part[i[k]]===1||d.part[i[k]]===4?head:rest).push(i[k],i[k+1],i[k+2])}
  const one=(x:number[],t:number)=>Array.from(S.simplifyWithAttributes(new Uint32Array(x),p,3,at,4,[.02,.02,.02,1],null,Math.floor(t)*3,.05,['LockBorder'])[0]);
  return [...one(head,target*.42),...one(rest,target*.58)]};
 const A=lod(9000),C=lod(1500);const used=[...new Set([...A,...C])],mp=new Map(used.map((v,k)=>[v,k])),m=used.length;console.log(w,'verts',m,'tris',A.length/3,C.length/3);
 const pos=new Int16Array(m*3),nor=new Int8Array(m*3),b=new Uint8Array(m*4),wt=new Uint8Array(m*4),pt=new Uint8Array(m);used.forEach((v,k)=>{for(let j=0;j<3;j++){pos[k*3+j]=Math.round(p[v*3+j]*16000);nor[k*3+j]=Math.round(n[v*3+j]*127)}for(let j=0;j<4;j++){b[k*4+j]=d.b[v*4+j];wt[k*4+j]=Math.round(d.w[v*4+j]*255)}pt[k]=d.part[v]});
 const b64=(x:any)=>Buffer.from(x.buffer).toString('base64');out.push({n:m,pos:b64(pos),nor:b64(nor),b:b64(b),w:b64(wt),part:b64(pt),hi:b64(new Uint16Array(A.map(v=>mp.get(v)!))),lo:b64(new Uint16Array(C.map(v=>mp.get(v)!))),eye:d.eye.map((x:number)=>+x.toFixed(4))});}
const s='// Bodies: MakeHuman base mesh (CC0 1.0), fitted to the skeleton of figure.ts. Generated, do not edit.\nexport interface Body3 { n: number; pos: string; nor: string; b: string; w: string; part: string; hi: string; lo: string; eye: number[] }\nexport const BODY: Body3[] = '+JSON.stringify(out)+';\n';await Bun.write('/home/claude/biathlon-manager/src/biathlon/bodies.ts',s);console.log(s.length);
