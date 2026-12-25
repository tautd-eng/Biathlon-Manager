import subprocess,time,sys
from playwright.sync_api import sync_playwright
from PIL import Image
# usage: races "i:steps;i:steps"
def step(n,ms=40): g.evaluate(f'step({n},{ms})')
srv=subprocess.Popen(['python3','-m','http.server','8132','-d','/home/claude/biathlon-manager/dist/pwa'],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1); shots=[]
W,H=[int(z) for z in (sys.argv[2] if len(sys.argv)>2 else '1200x900').split('x')]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_context(viewport={'width':W,'height':H},service_workers='block').new_page(); g.set_default_timeout(450000)
    g.on('pageerror',lambda e:print('ERR',str(e)[:400])); g.on('console',lambda m:print('CON',m.text[:300]) if (m.type in('error','warning') and 'stall' not in m.text) and 'ERR_' not in m.text else None); g.on('dialog',lambda d:d.accept()); g.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort())
    g.add_init_script("(()=>{const real=performance.now.bind(performance);let t=null,q=[];performance.now=()=>t??real();const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{if(t==null)return raf(f);f.id=++window.__n;q.push(f);return f.id};window.__n=0;const caf=window.cancelAnimationFrame.bind(window);window.cancelAnimationFrame=i=>{q=q.filter(f=>f.id!==i);if(t==null)caf(i)};window.hold=()=>{t=real()};window.step=(n,ms)=>{for(let i=0;i<n;i++){const w=window.world;if(w&&w.r){w._r=w._r||w.r.render;w.r.render=i==n-1&&ms<=1?w._r:()=>{}}t+=ms;const z=q;q=[];z.forEach(f=>f(t))}}})()")
    g.goto('http://localhost:8132/',wait_until='domcontentloaded'); g.click('.tcard >> nth=1'); at=0
    for part in sys.argv[1].split(';'):
      i,steps=part.split(':'); 
      while at<int(i): (g.click('text=Result only'),g.wait_for_timeout(120),g.locator('.sick').count() and g.click('text=Result only')); g.wait_for_timeout(150); at+=1
      print('##',at,g.inner_text('.next h1')); g.evaluate('window.world=null;hold()'); (g.click('text=Watch live'),g.wait_for_timeout(250),g.locator('.sick').count() and g.click('text=Watch live')); g.wait_for_function('!!window.world',polling=100); step(3,40)
      for st in steps.split(','):
        if st=='c': g.click('text=Next checkpoint')
        elif st=='s': g.click('text=Next shooting')
        elif st=='e': g.click('text=To the finish')
        elif st[0]=='w': step(int(float(st[1:])*1000/95),95); continue
        elif st[0]=='x': g.locator('.seg button',has_text='×'+st[1:]).first.click(); continue
        elif st=='f': g.locator('.live select').select_option(index=1)
        elif st=='a': g.locator('.live select').select_option(index=0)
        elif st[0]=='T': g.evaluate('window.world&&0')
        elif st=='Xchg':
          for _ in range(40):
            x=g.evaluate("()=>window.world.spots.filter(s=>s.ghost).length")
            if x: break
            step(6,95)
        elif st=='u':
          for _ in range(80):
            if 'Finish' in g.inner_text('.stage') and g.evaluate("()=>window.world.spots.some(s=>s.k==='done'&&!s.ghost)"): break
            step(4,95)
        elif st[0]=='C': g.locator('.tvb select, .desk .pick select').first.select_option(st[1:]); step(5,40)
        elif st=='Q': print('  ',g.evaluate('''()=>{const w=window.world,p=w.gateCam();let mx=0,sum=0,n=0,k=[0,0,0,0];const o=w.tv.bind(w),R=performance.now;const M=w.L.lapM,q=w.L.racers[0],sg=q.segs[0];const D=Date;for(let m=60;m<M-130;m+=60){w.posts[0].kind=0;const t=D.now();for(let z=0;z<1;z++)w.tv(0,{q,w:{k:'ski',seg:sg,u:m/M,f:0},p:w.at(m),dir:w.dir(m),m,sl:0,k:'ski',lat:0,leg:0},0,4,1e6,.016,1,1);const d=D.now()-t;mx=Math.max(mx,d);sum+=d;n++;k[w.posts[0].kind]++}return JSON.stringify({exitCam:p.toArray().map(x=>+x.toFixed(1)),pickMaxMs:mx,avg:+(sum/n).toFixed(1),low:k[1],high:k[2],ride:k[3]})}''')); continue
        elif st=='Z': print('   zone',g.evaluate('''()=>{const w=window.world,z=w.zones.slice(-1)[0];if(!z)return 'none';for(let t=200;t<w.L.end;t+=2){let b=null;for(const q of w.L.racers){const s=w.spot(q,t);if(s&&s.k=='ski'&&s.w.seg.lap>=1&&s.m>z.m-45&&s.m<z.m-20&&q.x.rank<4){seek(t);return JSON.stringify({m:z.m,side:z.side,n:w.zones.length,t})}}}return 'no'}''')); step(12,40)
        elif st[0]=='G':   # run the whole race at a speed and look whether every pass was in the picture
          g.locator('.seg button',has_text='×'+st[1:]).first.click()
          print(g.evaluate("""()=>{const w=window.world,P=window.passes,V=w.cam.position.constructor,seen=new Map(),log=[];let n=0,rep=0;const fr=w.frame.bind(w);let ds=0;
            w.frame=(v,now,dt)=>{fr(v,now,dt);const k=v.shot.k;for(const p of P){if(Math.abs(v.t-p.t)<0.9){const cams=k==='duel'?[w.cam,w.cam2]:[w.cam];const ok=cams.some(c=>[p.a,p.b].every(q=>{const s=w.spots.find(s=>s.q===q&&!s.ghost);if(!s)return false;const z=s.p.clone();z.y+=1;z.project(c);return z.z<1&&Math.abs(z.x)<1&&Math.abs(z.y)<1}));if(ok)seen.set(p,k);}}window.TT=v.t;};window.TT=0;
            const t0=Date.now();while(window.TT<w.L.end&&n<60000&&Date.now()-t0<400000){step(1,60);n++}
            const how={};for(const p of P){const h=p.how||'none';how[h]=(how[h]||0)+1;if(!seen.has(p))log.push([Math.round(p.t),p.pos,h])}
            return JSON.stringify({passes:P.length,how,inPicture:seen.size,notSeen:log.slice(0,12),realSeconds:Math.round(n*.06)})}""")); continue
        elif st[0]=='P':
          g.evaluate("""a=>{const w=window.world,c=w.cam,V=c.position.constructor;c.position.set(a[0],a[1],a[2]);c.fov=a[6];c.aspect=1600/900;c.clearViewOffset();c.lookAt(a[3],a[4],a[5]);c.updateProjectionMatrix();c.updateMatrixWorld();const q=w.r.getSize({x:0,y:0,set(a,b){this.x=a;this.y=b;return this}});const r=w._r||w.r.render;w.r.setScissorTest(false);w.lens?w.lens.draw(w.scene,c,0,0,q.x,q.y,Math.hypot(a[3]-a[0],a[4]-a[1],a[5]-a[2]),false):r.call(w.r,w.scene,c)}""",[float(z) for z in st[1:].split('_')]); f=f'/tmp/w{len(shots)}.png'; g.screenshot(path=f,clip=g.locator('.stage').bounding_box(),animations='allow'); shots.append(f); continue
        elif st[0]=='Y':
          g.evaluate('''k=>{const w=window.world,f=w.figs.filter(f=>f.mesh.visible).sort((a,b)=>a.mesh.position.distanceTo(w.cam.position)-b.mesh.position.distanceTo(w.cam.position))[0],p=f.mesh.position,V=p.constructor,d=new V(0,0,1).applyQuaternion(f.mesh.quaternion),r=new V(d.z,0,-d.x),a=k*Math.PI/180;const c=w.cam;c.position.copy(p).addScaledVector(d,2.3*Math.cos(a)).addScaledVector(r,2.3*Math.sin(a));c.position.y=p.y+1.3;c.fov=36;c.clearViewOffset();c.lookAt(p.x,p.y+1.12,p.z);c.updateProjectionMatrix();c.updateMatrixWorld();const q=w.r.getSize({x:0,y:0,set(a,b){this.x=a;this.y=b;return this}});w.r.setViewport(0,0,q.x,q.y);w.r.setScissorTest(false);(w._r||w.r.render).call(w.r,w.scene,c)}''',float(st[1:])); f=f'/tmp/w{len(shots)}.png'; g.screenshot(path=f,clip=g.locator('.stage').bounding_box(),animations='allow'); shots.append(f); continue
        elif st=='B': x=g.evaluate('window.world.buried()'); print('   buried',len(x),x[:10]); continue
        elif st[0]=='I': print(g.evaluate("""k=>{const w=window.world,L=w.L;for(const q of L.racers)for(const s of q.segs)if(s.inc&&s.inc.k===k){const e=document.querySelector('.live select');e.value=q.x.id;e.dispatchEvent(new Event('change',{bubbles:true}));const R=s.t1-s.t0-(k==='wall'?0:s.inc.s);seek(s.t0+R*w.course.f(R,s.mid,k==='wall'?.6:s.inc.at)+1.5);return q.x.id+' '+JSON.stringify(s.inc)}return 'none'}""",st[1:])); g.wait_for_timeout(50); step(4,40)
        elif st[0]=='J': g.evaluate('seek('+st[1:]+')'); step(5,95)
        elif st=='G': g.evaluate("()=>{const L=window.world.L;seek(Math.min(...L.racers.map(q=>q.segs.find(s=>s.leg==1).t0))-4)}"); step(3,95)
        elif st=='H': g.evaluate("()=>{const L=window.world.L;seek(Math.min(...L.racers.map(q=>q.end))-9)}"); step(3,95)
        elif st[0]=='D': print(g.evaluate("()=>{const w=window.world;return JSON.stringify({cam:w.cam.position.toArray().map(x=>+x.toFixed(1)),look:w.lookAt[0].toArray().map(x=>+x.toFixed(1)),sp:w.spots.slice(0,4).map(s=>[s.k,+s.m.toFixed(1),s.p.toArray().map(x=>+x.toFixed(1))]),figs:w.figs.filter(f=>f.mesh.visible).slice(0,3).map(f=>f.mesh.position.toArray().map(x=>+x.toFixed(1)))})}")); continue
        elif st[0]=='L':
          for _ in range(60):
            if 'loop' in g.inner_text('.cap-line'): break
            step(6,95)
        elif st=='O':
          for _ in range(90):
            if g.evaluate("()=>/back on the course|comes off|heads for/.test(document.querySelector('.cap-line')?.innerText||'')"): break
            step(5,95)
        elif st=='n': # wait until not range
          for _ in range(30):
            if 'hoot' not in g.inner_text('.cap-line'): break
            step(7,95)
        if st in('c','s','f','e','a'): step(5,95)
        step(1,1); g.wait_for_timeout(60)
        f=f'/tmp/w{len(shots)}.png'; (lambda q: g.screenshot(path=f,clip=q,animations='allow'))(g.locator('.stage').bounding_box()); shots.append(f); print(g.evaluate('JSON.stringify(window.world.info)'),len(shots)-1,st,g.inner_text('.cap-line') if g.locator('.cap-line').count() else '-', '|', g.inner_text('.clock'))
      g.keyboard.press('Escape'); g.wait_for_timeout(200)
except Exception as e: print('STOP',str(e)[:200])
finally: srv.kill()
ims=[Image.open(f).convert('RGB') for f in shots]; w=900 if W>700 else 390; ims=[i.resize((w,int(i.height*w/i.width))) for i in ims]; cols=2 if W>700 else 4; h=ims[0].height; S=Image.new('RGB',(w*cols,h*((len(ims)+cols-1)//cols)))
for k,i in enumerate(ims): S.paste(i,((k%cols)*w,(k//cols)*h))
S.save('/tmp/sheet.jpg',quality=88)
