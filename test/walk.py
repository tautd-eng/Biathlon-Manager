# python3 test/walk.py 390 844 8152 – a whole year on every page: athletes, teams and races opened, looking for crashes, NaN and pages that are too wide
import subprocess,time,re,sys
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server',sys.argv[3],'-d','dist/pwa'],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1); bad=set()
try:
  with sync_playwright() as p:
    b=p.chromium.launch()
    for W,H in ((int(sys.argv[1]),int(sys.argv[2])),):
      g=b.new_context(viewport={'width':W,'height':H},service_workers='block').new_page(); g.set_default_timeout(20000); g.on('pageerror',lambda e:print('ERR',(e.stack or str(e))[:700])); g.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort())
      g.goto('http://localhost:'+sys.argv[3]+'/',wait_until='domcontentloaded'); g.click('.tcard >> nth=9'); g.wait_for_timeout(300)
      def scan(ph):
        n=g.locator('aside nav > button').count()
        for i in range(n-1):
          q=g.locator('aside nav > button').nth(i); nm=q.inner_text().split('\n')[0]; q.click(); g.wait_for_timeout(120); None
          t=g.inner_text('main'); w=g.evaluate("document.documentElement.scrollWidth-innerWidth")
          for sel in ('main .who','main .lnk','main .team-tag','main .ev li button'):
            m=g.locator(sel).count()
            for z in sorted({0,m//2,m-1}) if m else []:
              try:
                g.locator(sel).nth(z).click(timeout=700); g.wait_for_timeout(60); t2=g.inner_text('body')
                for word in ('NaN','undefined','Infinity','[object'):
                  if word in t2: bad.add((W,ph,nm+' > '+sel,word,t2[max(0,t2.index(word)-60):t2.index(word)+30].replace('\n',' ')))
                g.keyboard.press('Escape'); g.wait_for_timeout(30)
                if g.locator('aside nav > button').nth(i).get_attribute('aria-current')!='page': g.locator('aside nav > button').nth(i).click(timeout=1500); g.wait_for_timeout(50)
              except Exception as e:
                g.keyboard.press('Escape')
                if not g.locator('aside').count(): print('DEAD',ph,nm,sel,z); raise
                try: g.locator('aside nav > button').nth(i).click(timeout=1500)
                except Exception: bad.add((W,ph,nm,sel,z,'stuck'))
          segs=g.locator('main .seg button').count()
          for word in ('NaN','undefined','Infinity','[object','null'):
            if word in t: bad.add((W,ph,nm,word,t[max(0,t.index(word)-40):t.index(word)+30].replace('\n',' ')))
          if w>1: bad.add((W,ph,nm,'wider by',w))
          if len(t)<60: bad.add((W,ph,nm,'nearly empty',t))
          for k in range(min(segs,9)):
            try: g.locator('main .seg button').nth(k).click(timeout=800); g.wait_for_timeout(50); t=g.inner_text('main'); w=g.evaluate("document.documentElement.scrollWidth-innerWidth")
            except Exception: break
            for word in ('NaN','undefined','Infinity','[object'):
              if word in t: bad.add((W,ph,nm+f' seg{k}',word,t[max(0,t.index(word)-40):t.index(word)+30].replace('\n',' ')))
            if w>1: bad.add((W,ph,nm+f' seg{k}','wider by',w))
        g.locator('aside nav > button').first.click()
      def click(t):
        g.click(f'text={t}'); g.wait_for_timeout(700)
        if g.locator('.sick').count() and t in('Result only',): g.click(f'text={t}'); g.wait_for_timeout(300)
      scan('start')
      for i in range(12): click('Result only'); g.locator('aside nav > button').first.click()
      scan('season'); click('To season end'); g.wait_for_timeout(2500); scan('recap'); click('Go to the summer'); scan('summer'); click('Go to the lottery'); scan('lottery'); click('Skip the lottery'); scan('draft'); click('Finish the draft for me'); click('Finish it'); g.wait_for_timeout(1500); scan('result'); click('Go to the contracts'); scan('contracts'); click('Start free agency'); scan('market'); click('Choose for me'); g.wait_for_timeout(800); scan('late'); click('Start the season'); g.wait_for_timeout(800); scan('second'); print(W,'done')
finally: srv.kill()
for x in sorted(bad,key=str): print(x)
