import json,sys,numpy as np
D='/tmp/mh/src/makehuman/data/'
V=[];F=[];cur=''
for l in open(D+'3dobjs/base.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): cur=l.split()[1]
    elif l.startswith('f ') and cur in('body','helper-l-eye','helper-r-eye'):
        q=[int(x.split('/')[0])-1 for x in l.split()[1:]]; F.append((q,cur))
V=np.array(V)
def tgt(p,k):
    global V
    for l in open(D+'targets/'+p):
        if l[0] in '#\n': continue
        a=l.split(); V2[int(a[0])]+=k*np.array([float(x) for x in a[1:4]])
W=json.load(open(D+'rigs/default_weights.mhw'))['weights']; SK=json.load(open(D+'rigs/default.mhskel'))
SHO=[0.198,0.166]; HIP=[0.092,0.099]
for w in (0,1):
    V2=V.copy(); s='female' if w else 'male'
    for r,k in (('caucasian',.86),('asian',.07),('african',.07)): tgt(f'macrodetails/{r}-{s}-young.target',k)
    tgt(f'macrodetails/universal-{s}-young-maxmuscle-minweight.target',.45); tgt(f'macrodetails/universal-{s}-young-averagemuscle-minweight.target',.25); tgt(f'macrodetails/universal-{s}-young-averagemuscle-averageweight.target',.30)
    for m,k in(('averagemuscle-averageweight',.35),('maxmuscle-minweight',.2)):
        tgt(f'macrodetails/proportions/{s}-young-{m}-idealproportions.target',k)
    bodyv=sorted({i for q,g in F for i in q}); lo=V2[bodyv].min(0); hi=V2[bodyv].max(0); H=hi[1]-lo[1]
    sc=(1.80 if not w else 1.80)/H; P=(V2-[0,lo[1],0])*sc
    J={k:P[v].mean(0) for k,v in SK['joints'].items()}; j=lambda b,e='head':J[SK['bones'][b][e]] if SK['bones'][b][e] in J else J[b+'____'+e]
    print(s,'H',H,{n:np.round(j(n),3).tolist() for n in('root','spine03','spine01','neck01','head','upperleg01.L','lowerleg01.L','foot.L','upperarm01.L','lowerarm01.L','wrist.L','finger3-1.L')})
    # targets: my rest skeleton
    def seg(a,b,A,B,keep=None):  # map a->A, b->B: rotation of direction + stretch along it
        u=(b-a);L=np.linalg.norm(u);u=u/L;v=(B-A);M=np.linalg.norm(v);v=v/M
        c=np.cross(u,v);d=u@v;K=np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]);R=np.eye(3)+K+K@K/(1+d)
        S=R@(np.eye(3)+(M/L-1)*np.outer(u,u)); T=np.eye(4);T[:3,:3]=S;T[:3,3]=A-S@a;return T
    def rot(c,ax,a): ax=np.array(ax,float);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);R=np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K;T=np.eye(4);T[:3,:3]=R;T[:3,3]=c-R@c;return T
    hipm=(j('upperleg01.L')+j('upperleg01.R'))/2; shm=(j('upperarm01.L')+j('upperarm01.R'))/2; nk=j('neck01'); hd=j('head')
    y0,y1=hipm[1],shm[1]; ks=(1.42-0.92)/(y1-y0)
    torso=np.eye(4); torso[1,1]=ks; torso[1,3]=0.92-ks*y0; kx=1.0; 
    zt=-(hipm[2]*.5+shm[2]*.5); torso[2,3]=zt
    hdT=np.eye(4); hdT[:3,3]=[0,1.598-hd[1],zt-0.022]; 
    X={'H':(0,torso),'T':(1,torso),'C':(2,torso),'N':(3,hdT)}
    for si,x,S in(('L',1,0),('R',-1,1)):
        X['th'+si]=(4+S,seg(j('upperleg01.'+si),j('lowerleg01.'+si),np.array([x*HIP[w],.92,0]),np.array([x*HIP[w],.49,0])))
        X['sh'+si]=(6+S,seg(j('lowerleg01.'+si),j('foot.'+si),np.array([x*HIP[w],.49,0]),np.array([x*HIP[w],.08,0])))
        f=np.eye(4); f[:3,3]=np.array([x*HIP[w],.08,0])-j('foot.'+si); X['ft'+si]=(8+S,f)
        X['ua'+si]=(10+S,seg(j('upperarm01.'+si),j('lowerarm01.'+si),np.array([x*(SHO[w]-.004),1.398,0]),np.array([x*SHO[w],1.13,0])))
        X['fa'+si]=(12+S,seg(j('lowerarm01.'+si),j('wrist.'+si),np.array([x*SHO[w],1.13,0]),np.array([x*SHO[w],.87,0])))
        a,b=j('wrist.'+si),j('finger3-1.'+si); X['ha'+si]=(14+S,seg(a,b,np.array([x*SHO[w],.87,0]),np.array([x*SHO[w],.87-np.linalg.norm(b-a),0])))
    n=len(P); acc=np.zeros((n,3)); tot=np.zeros(n); bw=np.zeros((n,16)); Ph=np.c_[P,np.ones(n)]; fing={}
    def fk(b):
        if b in fing: return fing[b]
        si=b[-1];x=1 if si=='L' else -1; k=int(b[6]);i=int(b[8]); par=X['ha'+si][1] if i==1 else fk(f'finger{k}-{i-1}.{si}')
        c=(par@np.r_[j(b),1])[:3]
        if k==1: R=[0,rot(c,[0,1,0],-x*.35)@rot(c,[1,0,0],.95),rot(c,[0,0,1],-x*.35)@rot(c,[1,0,0],.3),rot(c,[0,0,1],-x*.75)][i]
        else: R=rot(c,[0,0,1],-x*[0,1.15,1.45,1.0][i])
        fing[b]=R@par; return fing[b]
    def mapb(b):
        si=b[-1]
        if b.startswith('finger'): return X['ha'+si][0],fk(b)
        for p,k in(('metacarpal','ha'),('wrist','ha'),('lowerarm','fa'),('upperarm','ua'),('upperleg','th'),('lowerleg','sh'),('foot','ft'),('toe','ft')):
            if b.startswith(p): return X[k+si]
        if b.startswith(('root','pelvis','spine05')): return X['H']
        if b.startswith(('spine04','spine03')): return X['T']
        if b.startswith(('spine0','breast','clavicle')): return X['C']
        if b.startswith('shoulder01'): return ('mix',X['C'],X['ua'+si])
        if b.startswith('neck01'): return ('mix',X['C'],X['N'])
        return X['N']
    for b,l in W.items():
        m=mapb(b); ms=[(m[1],.5),(m[2],.5)] if m[0]=='mix' else [(m,1)]
        ix=np.array([a[0] for a in l]);wt=np.array([a[1] for a in l])
        for (bi,T),k in ms: acc[ix]+=(Ph[ix]@T.T)[:,:3]*(wt*k)[:,None]; bw[ix,bi]+=wt*k; tot[ix]+=wt*k
    ok=tot>1e-6; Q=P.copy(); Q[ok]=acc[ok]/tot[ok][:,None]; bw[ok]/=tot[ok][:,None]
    for i in np.where(~ok)[0]: bw[i,3]=1
    tri=[];kind=[]
    for q,g in F:
        k=0 if g=='body' else 1
        for t in((q[0],q[1],q[2]),(q[0],q[2],q[3])): tri.append(t);kind.append(k)
    tri=np.array(tri);kind=np.array(kind)
    fj={k:(hdT@np.r_[J[k],1])[:3] for k in J if k.split('____')[0] in('eye.L','oris05','oris01','oris03.L','oris07.L','special03','jaw','levator06.L')}; print({k:np.round(v,3).tolist() for k,v in fj.items()})
    np.savez(f'/tmp/body/raw{w}.npz',Q=Q,bw=bw,tri=tri,kind=kind)
    u=np.unique(tri[kind==0]); print(Q[u].min(0),Q[u].max(0), 'eye',Q[np.unique(tri[kind==1])].mean(0))
