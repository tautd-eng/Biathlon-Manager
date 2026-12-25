import numpy as np, json, scipy.sparse as sp
for w in (0,1):
    d=np.load(f'raw{w}.npz');Q=d['Q'].copy();bw=d['bw'];tri=d['tri'];kind=d['kind'];n=len(Q)
    body=tri[kind==0]; eye=tri[kind==1]
    ec=Q[np.unique(eye)]; ec=ec[ec[:,0]>0]; E=(ec.min(0)+ec.max(0))/2; er=(ec.max(0)-ec.min(0))/2; print('eye',E,er)
    e=np.vstack([body[:,[0,1]],body[:,[1,2]],body[:,[2,0]]]);A=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr();A.data[:]=1;deg=np.maximum(1,np.asarray(A.sum(1)).ravel())
    # only what hangs together with the outside: no mouth cavity
    def normals(Q,t):
        N=np.zeros_like(Q);f=np.cross(Q[t[:,1]]-Q[t[:,0]],Q[t[:,2]]-Q[t[:,0]])
        for i in range(3): np.add.at(N,t[:,i],f)
        return N/(np.linalg.norm(N,axis=1)[:,None]+1e-12)
    def smooth(Q,wt,it,mu=-.0):
        for _ in range(it):
            L=np.asarray(A@Q)/deg[:,None]-Q; Q=Q+wt[:,None]*.55*L
            if mu: L=np.asarray(A@Q)/deg[:,None]-Q; Q=Q+wt[:,None]*mu*L
        return Q
    head=bw[:,3]; hand=bw[:,14]+bw[:,15]; foot=bw[:,8]+bw[:,9]
    cl=1/(1+np.exp((Q[:,1]-1.535)/.006))*(1-np.clip(head*1.0-.2,0,1)*(Q[:,1]>1.53))
    suit=np.clip(cl,0,1)*(1-hand)*(1-foot*.7)
    Q=smooth(Q,suit,7,-.35)
    # a race suit presses everything flat
    g=np.exp(-((Q[:,1]-1.29)/.09)**2)*(Q[:,2]>.0)*suit*(1 if w else .5); Q=smooth(Q,g,26 if w else 8)
    if w: g=np.exp(-((Q[:,1]-1.27)/.075)**4)*np.clip((Q[:,2]-.0)/.04,0,1)*suit; Q=smooth(Q,g,600)
    g=np.exp(-((Q[:,1]-.88)/.07)**2)*np.exp(-(Q[:,0]/.07)**2)*suit; Q=smooth(Q,g,22)
    N=normals(Q,body); Q=Q+N*(.0035*suit+.004*hand)[:,None]
    line=lambda P:P[:,1]-(E[1]+.026+(P[:,2]-E[2])*.36)
    # collar stands off the neck a little
    c=np.exp(-((Q[:,1]-1.535)/.02)**2)*(np.abs(Q[:,0])<.09); Q=Q+N*(c*.004*(head+bw[:,2]))[:,None]
    keep=np.ones(len(body),bool)
    cy=Q[body].mean(1); fw=(foot[body].mean(1)>.5)&(cy[:,1]<.125); keep&=~fw
    # inside of the mouth and the nose: faces that look backwards behind the lips
    inner=(cy[:,1]<E[1]-.03)&(cy[:,1]>E[1]-.11)&(np.abs(cy[:,0])<.03)&(cy[:,2]<E[2]-.012)&(cy[:,2]>-.02)&(cy[:,1]>1.545); keep&=~inner
    # the cap: a knitted dome drawn over skull and ears
    cz=E[2]-.092; ctr=np.array([0,E[1]+.012,cz]); sk=np.unique(body[(cy[:,1]>1.56)]); R=Q[sk]-ctr
    nu,nv=30,13; dirs=[]
    for j in range(nv+1):
        for i in range(nu):
            a_=2*np.pi*i/nu; # azimuth, 0 = front
            f=np.cos(a_); rim=np.radians(-8+25*f); el=np.pi/2+(rim-np.pi/2)*(j/nv)
            dirs.append([np.sin(a_)*np.cos(el),np.sin(el),np.cos(a_)*np.cos(el)])
    dirs=np.array(dirs); rn=np.linalg.norm(R,axis=1); U=R/rn[:,None]; rad=np.array([ (lambda c:(rn*c)[c>.93].max())(U@q) for q in dirs])
    G=rad.reshape(nv+1,nu)
    for _ in range(5): G=np.vstack([np.full((1,nu),G[0].mean()),(G[:-2]+G[2:]+G[1:-1]*2)/4,G[-1:]*.7+G[-2:-1]*.3]); G=(np.roll(G,1,1)+np.roll(G,-1,1)+2*G)/4
    G+=.0045; fr=np.array([max(0,np.cos(2*np.pi*i/nu)) for i in range(nu)]); C=ctr+dirs*G.reshape(-1,1)
    # rolled edge: out, down and back in to the skin
    last=C[-nu:]; D2=dirs[-nu:]; C=np.vstack([C,last+np.array([0,-.004,0])-D2*.002,last-D2*.012+np.array([0,-.002,0])]); rows=nv+3
    ct=[]
    for j in range(rows-1):
        for i in range(nu):
            a0,b0,c0,d0=j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+i,(j+1)*nu+(i+1)%nu; ct+=[(a0,c0,b0),(b0,c0,d0)]
    ct=np.array(ct); X=Q-ctr; Xn=np.linalg.norm(X,axis=1); az=np.arctan2(X[:,0],X[:,2]); f=np.cos(az); rim=np.radians(-8+25*f); el=np.arcsin(np.clip(X[:,1]/(Xn+1e-9),-1,1)); under=(el>rim+.1)&(Q[:,1]>1.57); keep&=~under[body].all(1)
    capv=np.arange(len(C)); en=n+len(C); evs=np.unique(eye); em=-np.ones(n,int); em[evs]=np.arange(len(evs))+en
    V=np.vstack([Q,C,Q[evs]]); B=np.vstack([bw,np.tile(np.eye(16)[3],(len(C),1)),bw[evs]*0+np.eye(16)[3]])
    T=np.vstack([body[keep],ct+n,em[eye]]); part=np.r_[np.where(hand>.5,2,np.where((head>.3)&(Q[:,1]>1.5),1,0)),np.full(len(capv),3),np.full(len(evs),4)]
    NN=np.zeros_like(V); NN[:n]=normals(Q,body); f=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); M=np.zeros_like(V)
    for i in range(3): np.add.at(M,T[:,i],f)
    M/=np.linalg.norm(M,axis=1)[:,None]+1e-12; NN[n:]=M[n:]
    u=np.unique(T); r=-np.ones(len(V),int); r[u]=np.arange(len(u)); V,NN,B,part=V[u],NN[u],B[u],part[u]; T=r[T]
    o=np.argsort(-B,axis=1)[:,:4]; bwt=np.take_along_axis(B,o,1); bwt/=bwt.sum(1)[:,None]
    json.dump(dict(p=np.round(V,5).ravel().tolist(),n=np.round(NN,4).ravel().tolist(),i=T.ravel().tolist(),b=o.ravel().tolist(),w=np.round(bwt,4).ravel().tolist(),part=part.tolist(),eye=E.tolist(),er=er.tolist()),open(f'b{w}.json','w')); print(w,len(V),len(T),V.min(0),V.max(0))
    np.savez(f'raw{w}c.npz',Q=V,tri=T)
