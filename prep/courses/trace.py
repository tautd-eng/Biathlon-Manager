# Traces the official course maps (3.0-3.4 km loops) into plan and height profile. Input: 1200x950 pictures of the maps.
# python3 trace.py <dir with pictures> → data/courses.json: per venue loop length, x/z every ~25 m (range at 0,0, skiing towards +x, targets at -z), height every ~25 m.
import cv2, json, sys, numpy as np, heapq
from scipy.ndimage import gaussian_filter1d
D=sys.argv[1]
z=lambda s: [tuple(map(float,p.split(','))) for p in s.split()]
kon=lambda P:[(420+(x-900)/2.368,280+(y-677)/2.368) for x,y in P]; osl=lambda P:[(155+x/1.782,275+y/1.782) for x,y in P]; obe=lambda P:[(270+x/1.525,270+(y-677)/1.525) for x,y in P]; pok=lambda P:[(110+(x-900)/1.343,290+y/1.343) for x,y in P]
C={
'hoc':dict(name='Hochfilzen',len=3416,mask='blue',way=z('694,355 745,355 752,362 700,370 650,362 630,330 593,307 520,288 463,290 430,240 424,220 418,235 435,280 470,298 531,326 595,365 612,345 600,332 550,328 548,315 600,316 626,325 622,365 555,426 510,460 435,441 420,470 440,483 508,463 545,490 548,530 560,540 579,528 600,543 667,517 700,536 825,575 845,580 850,560 830,548 767,532 700,517 641,497 560,470 553,455 566,428 640,355 694,355'),box=(486,770,990,849,1055,640),fill='dark'),
'ant':dict(name='Antholz-Anterselva',len=3305,mask='blue',way=z('350,205 400,190 410,240 440,310 500,337 555,330 570,260 620,225 665,245 722,235 738,290 718,360 760,395 840,420 920,412 945,440 950,540 920,580 872,540 915,510 910,485 795,410 730,465 670,462 610,405 560,395 550,420 567,470 540,497 440,477 375,520 380,590 372,645 275,703 255,680 275,655 355,635 360,615 290,598 205,640 193,610 250,500 285,487 345,507 400,460 385,375 325,250 320,218 350,205'),box=(578,733,1620,716,1680,687),fill='blue'),
'ruh':dict(name='Ruhpolding',len=3120,mask='yellow',way=z('746,340 640,339 615,345 603,370 610,400 590,411 573,395 583,350 560,305 520,290 480,320 430,385 350,400 200,385 140,368 85,395 70,375 100,353 220,358 350,390 430,365 480,280 540,235 590,225 670,177 780,202 850,221 940,184 985,225 1037,330 1005,400 1005,500 1050,560 1080,635 1117,665 1110,676 1065,655 1030,595 992,500 1000,390 1020,320 975,235 945,195 875,232 915,260 973,320 935,341 880,328 830,336 746,340'),box=(140,904,700,719,750,563),fill='yellow'),
'osl':dict(name='Oslo Holmenkollen',len=2989,mask='yellow',way=osl(z('385,203 445,240 225,372 200,440 250,500 290,455 332,380 430,345 520,268 700,276 715,330 690,440 540,495 515,450 500,370 450,345 530,255 570,130 650,125 680,20 740,110 735,180 765,250 740,268 560,262 515,252 430,325 310,390 288,480 290,600 260,645 80,530 25,430 60,350 200,395 215,370 330,172 385,203')),box=(698,969,300,356,380,292),fill='sat'),
'obe':dict(name='Oberhof',len=3414,mask='blue',way=obe(z('380,1150 430,1165 455,1140 380,1100 300,1067 280,1115 230,1137 180,1110 160,1020 215,935 250,840 230,795 170,785 150,770 165,740 250,725 288,760 268,820 300,880 310,985 350,1060 440,1110 490,1145 530,1120 620,960 722,865 712,965 737,970 735,990 690,985 615,1070 630,1110 580,1115 480,1165 370,1215 330,1220 312,1190 335,1165 380,1150')),box=(698,760,770,693,850,650),fill='blue'),
'lgb':dict(name='Le Grand-Bornand',len=3350,mask='blue',way=z('850,652 905,652 920,680 890,740 850,763 790,753 720,783 680,765 680,740 735,710 740,650 765,600 755,565 700,545 680,570 645,597 620,580 605,520 570,500 545,530 560,565 597,590 580,608 530,612 470,560 430,490 395,430 330,390 280,345 225,320 218,305 235,303 270,340 310,390 380,440 393,475 380,490 345,465 330,425 318,435 320,490 370,518 430,512 480,570 530,620 610,655 660,735 735,763 762,740 763,720 740,690 742,663 780,640 795,612 805,625 805,652 850,652'),box=(604,787,910,332,970,281),fill='red'),
'ost':dict(name='Östersund',len=3430,mask='blue',way=z('370,583 410,545 440,490 470,465 520,460 515,395 550,372 600,372 633,390 610,425 575,425 550,445 570,480 610,495 625,440 672,372 655,235 665,200 690,195 745,205 735,265 795,250 800,200 835,177 860,200 900,205 910,245 903,303 830,300 815,335 775,385 770,450 745,465 725,440 720,400 690,395 650,425 625,480 610,545 575,597 530,598 505,570 517,515 495,507 472,520 480,560 533,612 530,622 480,575 463,535 475,500 505,492 500,478 460,490 430,570 350,645 327,632 370,583'),box=(117,1126,340,897,400,810),fill='green'),
'kon':dict(name='Kontiolahti',len=3384,mask='purple',way=kon(z('1640,1085 1745,1155 1715,1185 1640,1125 1520,1040 1480,1110 1415,1160 1430,1225 1300,1190 1300,1050 1260,760 1240,725 1200,900 1260,980 1215,1070 1050,1185 930,1240 1030,1370 1042,1750 1085,1770 1085,1480 1035,1300 1050,1210 1215,1115 1310,1222 1430,1232 1410,1170 1450,1120 1510,1012 1640,1085')),box=(528,675,80,795,135,765),fill='yellow'),
'ote':dict(name='Otepää',len=3270,mask='blue',way=z('300,340 312,393 325,405 370,390 420,380 433,355 420,320 435,288 465,295 490,307 497,275 530,262 570,290 615,360 632,390 640,430 690,500 735,555 757,535 740,490 690,410 688,390 705,330 745,302 765,315 740,345 695,375 660,395 640,380 610,340 590,270 545,230 515,222 503,240 490,265 440,250 410,235 355,170 300,160 275,185 274,270 285,300 300,340'),box=(288,731,120,836,190,740),fill='blue'),
'len':dict(name='Lenzerheide',len=3323,mask='dblue',way=z('735,438 800,441 812,415 863,330 855,300 828,280 822,248 780,238 765,215 768,160 745,152 720,175 690,190 650,162 628,180 645,245 650,300 685,380 655,470 575,490 530,440 485,378 455,353 440,365 487,408 490,430 470,465 400,465 325,395 312,383 303,395 325,445 420,498 490,470 502,440 535,460 545,510 620,517 750,503 805,512 815,500 805,465 700,463 688,450 700,438 735,438'),box=(312,793,1380,836,1440,745),fill='blue'),
'nov':dict(name='Nové Město',len=3300,mask='blue',way=z('745,185 830,297 858,285 870,240 905,223 943,250 930,320 900,357 850,355 735,400 700,350 685,338 600,405 480,485 440,470 410,430 430,418 490,405 503,375 460,340 420,365 380,393 330,330 305,308 298,318 340,370 430,465 482,505 480,560 485,600 418,660 435,740 480,822 515,810 510,730 520,680 483,615 530,570 530,540 513,500 520,480 615,432 720,445 790,525 750,557 680,570 622,640 640,690 700,680 760,610 870,520 882,470 830,365 790,310 740,270 660,130 685,103 745,185'),box=None),
'can':dict(name='Canmore',len=3450,mask='blue',way=z('487,468 560,470 585,490 600,500 610,485 580,435 535,370 505,340 490,348 460,330 440,292 410,285 386,243 370,245 360,280 340,312 357,350 380,395 413,440 400,447 370,395 318,330 314,305 326,265 355,212 370,207 392,231 445,240 480,285 520,300 575,330 590,390 600,425 614,449 640,470 675,504 695,475 730,400 720,352 685,365 640,335 625,295 588,276 553,290 549,300 548,345 570,390 590,440 614,480 645,515 630,545 590,530 549,493 460,485 425,478 440,469 487,468'),box=(290,901,1370,750,1440,622),fill='line'),
'pok':dict(name='Pokljuka',len=3065,mask='yellow',way=pok(z('1590,92 1640,92 1660,145 1770,190 1750,295 1725,300 1650,225 1520,182 1485,228 1520,190 1640,228 1720,302 1530,300 1480,275 1310,315 1250,345 1240,320 1310,305 1300,265 1190,265 1010,195 920,215 925,190 1020,110 1110,135 1160,115 1230,180 1330,205 1330,250 1395,245 1395,178 1340,170 1430,160 1465,100 1590,92')),box=(136,809,1330,762,1370,654),fill='yellow'),
}
def mask(im,k,fill=False):
    b,g,r=[im[...,i].astype(int) for i in range(3)]
    if k=='blue': return (b-r>45)&(b>90)&(r<130)
    if k=='dblue': return (r<125)&(b-r>20)&(b<190)&(g<150)
    if k=='yellow': return (r-b>60)&(g-b>45)
    if k=='purple': return (b-g>35)&(r<140)&(b>110)
    if k=='green': return (g-r>50)&(g-b>50)
    if k=='red': return (r-g>45)&(r-b>45)
    if k=='sat': return (np.maximum(np.maximum(r,g),b)-np.minimum(np.minimum(r,g),b)>7)|((r+g+b)<480)
    if k=='dark': return (r+g+b)<330
    if k=='line': return (b-r>30)&(r<200)
def route(M,a,b,near):
    H,W=M.shape; cost=np.where(M,1.0,6.0); cost=np.where(near>2.2,cost*0.75,cost)
    x0,x1=int(max(0,min(a[0],b[0])-45)),int(min(W-1,max(a[0],b[0])+45)); y0,y1=int(max(0,min(a[1],b[1])-45)),int(min(H-1,max(a[1],b[1])+45))
    s=(int(round(a[1])),int(round(a[0]))); t=(int(round(b[1])),int(round(b[0]))); d={s:0}; prev={}; h=[(0,s)]
    while h:
        c,p=heapq.heappop(h)
        if p==t: break
        if c>d[p]: continue
        for dy in(-1,0,1):
            for dx in(-1,0,1):
                q=(p[0]+dy,p[1]+dx)
                if q==p or not(y0<=q[0]<=y1 and x0<=q[1]<=x1): continue
                n=c+cost[q]*(1.414 if dx and dy else 1)
                if n<d.get(q,1e9): d[q]=n; prev[q]=p; heapq.heappush(h,(n,q))
    out=[t]
    while out[-1]!=s: out.append(prev[out[-1]])
    return [(x,y) for y,x in out[::-1]]
HD=dict(hoc=39.2,ant=38,ruh=28,osl=57,obe=53.2,lgb=46,ost=47,kon=37,ote=39,len=46,can=55,pok=38)
# no chart for Nové Město: built from the organiser's 620-655 m and the described order of climbs
NOV=[(0,620),(.04,620),(.1,634),(.16,628),(.2,640),(.25,636),(.3,624),(.36,640),(.42,655),(.5,644),(.58,628),(.64,621),(.7,634),(.74,640),(.8,628),(.86,622),(.9,622),(.945,638),(.97,627),(1,620)]
# named places on the maps: point of the course, and the part of the lap to look in
NAMES=dict(obe=[('Birxsteig',obe([(170,1085)])[0],0,.4),('Kulle',obe([(160,745)])[0],0,.6),('Große Sägespäne',obe([(722,865)])[0],0,1),('Henkel-Schleife',obe([(630,1110)])[0],0,1)],nov=[('Modřiňák',(905,223),0,1),('Omega',(460,340),0,1),('Crash Test Corner',(480,822),0,1),('Tunnel climb',(530,475),.5,1),('Plačkovec',(640,690),0,1),('Arena climb',(855,415),.8,1)],ant=[('Passler Schikane',(330,597),.6,1),('Huber Alm',(392,470),.85,1)])
out={}
for k,c in C.items():
    im=cv2.imread(f'{D}/{k}.jpg'); M=mask(im,c['mask']); near=cv2.distanceTransform(M.astype(np.uint8),cv2.DIST_L2,3); ys,xs=np.nonzero(near>=1.0)
    W=[]
    for x,y in c['way'][:-1]:
        i=np.argmin((xs-x)**2+(ys-y)**2-2*np.minimum(near[ys,xs],3)); dd=np.hypot(xs[i]-x,ys[i]-y); W.append((xs[i],ys[i]) if dd<9 else (x,y))
        if dd>=9: print(k,'off the line',x,y,round(dd))
    W.append(W[0]); P=[]
    for a,b in zip(W,W[1:]): P+=route(M,a,b,near)[:-1]
    P=np.array(P,float); seg=np.hypot(*(np.roll(P,-1,0)-P).T); s=np.concatenate([[0],np.cumsum(seg)]); n=600; u=np.linspace(0,s[-1],n,endpoint=False); Q=np.array([np.interp(u,s,np.append(P[:,i],P[0,i])) for i in(0,1)]).T
    Q=gaussian_filter1d(Q,2.2,axis=0,mode='wrap'); T=np.roll(Q,-1,0)-np.roll(Q,1,0); T/=np.hypot(*T.T)[:,None]; Q+=np.stack([-T[:,1],T[:,0]],1)*0.9   # keep to the right where two ways share a line
    pic=im.copy(); 
    for i in range(n): cv2.line(pic,tuple(int(v) for v in Q[i]),tuple(int(v) for v in Q[(i+1)%n]),tuple(int(v) for v in cv2.applyColorMap(np.uint8([[i*255//n]]),cv2.COLORMAP_JET)[0,0]),2)
    cv2.circle(pic,tuple(int(v) for v in Q[0]),7,(0,0,255),2); cv2.imwrite(f'{D}/_{k}.png',pic)
    L=np.hypot(*(np.roll(Q,-1,0)-Q).T).sum(); m=c['len']/L; t=Q[8]-Q[-8]; a=np.arctan2(t[1],t[0]); R=np.array([[np.cos(a),np.sin(a)],[-np.sin(a),np.cos(a)]]); X=((Q-Q[0])@R.T)*m; K=round(c['len']/25); ii=np.arange(K)*n/K; xy=np.array([np.interp(ii,np.arange(n+1),np.append(X[:,i],X[0,i])) for i in(0,1)]).T
    hh=None if c['box'] else gaussian_filter1d(np.interp(np.arange(K)/K,*zip(*NOV)),1.2,mode='wrap')
    if c['box']:
        xa,xb,h0,y0,h1,y1=c['box']; top=[]; F=mask(im,c['fill'])
        for x in range(xa+2,xb-1):
            col=np.nonzero(F[y1+1:y0,x])[0]; lim=None
            if c['fill']=='line':
                v=im[y1+1:y0-1,x].astype(float); q=int(np.argmax(v[:,0]-v[:,2])); top.append(h0+(y0-(y1+1+q))*(h1-h0)/(y0-y1)); continue
            if c['fill']=='red':
                v=im[y1+1:y0-1,x].astype(float); q=int(np.argmax((255-v[:,1])-np.median(255-v[:,1])+2*(v[:,2]-v[:,1]))); top.append(h0+(y0-(y1+1+q))*(h1-h0)/(y0-y1)); continue
            if len(col):
                # the first run of at least two pixels
                for q in col:
                    if c['fill'] in('red','line','dark') or F[y1+1+q:min(y0,y1+3+q),x].all(): lim=q; break
            top.append(np.nan if lim is None else h0+(y0-(y1+1+lim))*(h1-h0)/(y0-y1))
        top=np.array(top); ok=~np.isnan(top); top=np.interp(np.arange(len(top)),np.nonzero(ok)[0],top[ok]); med=np.array([np.median(top[max(0,i-1):i+2]) for i in range(len(top))]); hh=np.interp(np.arange(K)/K*(len(med)-1),np.arange(len(med)),med)
        f=HD[k]/(hh.max()-hh.min()); hh=hh.min()+(hh-hh.min())*f if 1<f<1.6 else hh   # small charts lose the tips: back to the official height difference
        up=np.diff(np.append(hh,hh[0])); print(k,c['name'],'HD %.0f TC %.0f'%(hh.max()-hh.min(),up[up>0].sum()),'start/end %.0f %.0f'%(hh[0],hh[-1]),'max %.0f'%hh.max())
    sp=[]
    for nm,p,a0,a1 in NAMES.get(k,[]):
        j=[i for i in range(n) if a0<=i/n<=a1]; b=min(j,key=lambda i:np.hypot(Q[i][0]-p[0],Q[i][1]-p[1])); sp.append([nm,round(b/n,3)])
    out[c['name']]=dict(spots=sp,len=c['len'],x=[round(v) for v in xy[:,0]],z=[round(v) for v in xy[:,1]],h=None if hh is None else [round(float(v),1) for v in hh])
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False,separators=(',',':'))
S=[cv2.resize(cv2.imread(f'{D}/_{k}.png'),(600,475)) for k in C]; S+=[S[0]*0]*(-len(S)%4); cv2.imwrite(f'{D}/sheet.jpg',np.vstack([np.hstack(S[i:i+4]) for i in range(0,len(S),4)]))
