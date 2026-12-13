# Damla -- music + sound design, 100% numpy. usage: python3 synth.py music.wav
import numpy as np, wave, sys
SR=48000; D=48.0; N=int(SR*D); t=np.arange(N)/SR
rng=np.random.default_rng(12)
f=lambda n:440*2**((n-69)/12)
def ss(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
def env(t0,t1,a=1.,r=1.5): return ss(t0-a,t0,t)*(1-ss(t1,t1+r,t))
def filt(x,cut,hp=False):
    X=np.fft.rfft(x); fr=np.fft.rfftfreq(len(x),1/SR)
    c=cut if np.isscalar(cut) else None
    g=1/(1+(fr/cut)**4)**0.5
    X*= (1-g) if hp else g
    return np.fft.irfft(X,len(x))
def tvlp(x,cut_t):  # time-varying one-pole lowpass (cutoff per sample)
    a=np.exp(-2*np.pi*np.clip(cut_t,20,20000)/SR); y=np.zeros_like(x); s=0.
    # vectorised in blocks
    B=256
    for i in range(0,len(x),B):
        aa=a[i]; seg=x[i:i+B]
        out=np.empty_like(seg)
        for j in range(len(seg)): s=aa*s+(1-aa)*seg[j]; out[j]=s
        y[i:i+B]=out
    return y
L=np.zeros(N);R=np.zeros(N)
def add(l,r=None,g=1.):
    global L,R
    if r is None: r=l
    L+=l*g; R+=r*g
def note(n,t0,dur,amp,kind='sine',pan=.5,dec=3.):
    i0=int(t0*SR); n_=int(dur*SR); i1=min(N,i0+n_)
    if i0>=N: return
    tt=np.arange(i1-i0)/SR; fr=f(n)
    if kind=='bell':  # FM glass bell
        s=np.sin(2*np.pi*fr*tt+1.8*np.exp(-tt*3)*np.sin(2*np.pi*fr*3.5*tt))*np.exp(-tt*dec)
    elif kind=='pluck':
        s=(np.sin(2*np.pi*fr*tt)+.3*np.sin(4*np.pi*fr*tt)*np.exp(-tt*8))*np.exp(-tt*dec)
    elif kind=='bub':
        s=np.sin(2*np.pi*np.cumsum(fr*(1+1.2*(1-np.exp(-tt*25))))/SR)*np.exp(-tt*dec)
    else:
        s=np.sin(2*np.pi*fr*tt)*np.exp(-tt*dec)
    a=np.minimum(1,tt/0.004)
    L[i0:i1]+=s*a*amp*(1-pan); R[i0:i1]+=s*a*amp*pan
def pad(notes,t0,t1,amp,cut,a=1.2,r=1.8,det=(-.08,0,.07)):
    l=np.zeros(N);rr=np.zeros(N)
    for n in notes:
        for d,p in zip(det,(0.2,0.5,0.8)):
            ph=rng.random(); s=2*((f(n+d)*t+ph)%1)-1; l+=s*(1-p); rr+=s*p
    e=env(t0,t1,a,r)*amp/len(notes)
    add(filt(l*e,cut),filt(rr*e,cut))
# harmony: D lydian world. D  Bm  G  A | ... galaxy: G  A  D/F#  Bm -> D
prog=[(0,4.2,[50,57,62,66,69]),(4.2,8.3,[47,54,59,62,66]),
      (8.3,13.3,[43,50,55,59,62,69]),(13.3,18.6,[45,52,57,61,64]),
      (18.6,23,[50,57,62,64,66,69]),(23,27.5,[47,54,59,62,66,71]),
      (27.5,32.5,[43,50,55,59,62,66]),(32.5,37.4,[45,52,57,61,64,69]),
      (37.4,40.4,[43,50,55,59,62,67,71]),(40.4,43.2,[45,52,57,61,64,69,73]),(43.2,46.3,[42,50,54,57,62,66,69]),(46.3,48,[38,50,57,62,66,69,74])]
for a,b,ns in prog:
    sec='leaf' if a<8.3 else 'sea' if a<18.6 else 'cry' if a<27.5 else 'abyss' if a<37.4 else 'gal'
    cut={'leaf':1400,'sea':650,'cry':2200,'abyss':500,'gal':3200}[sec]
    amp={'leaf':.10,'sea':.13,'cry':.11,'abyss':.15,'gal':.20}[sec]
    pad(ns,a,b,amp,cut,a=0.9 if a>0 else 0.05,r=1.2)
# sub bass
for a,b,ns in prog:
    if a<8.3: continue
    s=np.sin(2*np.pi*f(ns[0]-12)*t)*env(a,b,0.4,0.6)*(0.16 if a<37.4 else 0.22); add(s)
# leaf: drips + music box
for k,(tt,n) in enumerate([(0.6,86),(1.9,81),(2.7,90),(3.8,86),(4.6,93),(5.5,88),(6.1,90),(6.9,86),(7.4,93),(7.8,98)]):
    note(n,tt,2.5,0.10,'pluck',pan=0.3+0.4*((k*0.618)%1),dec=3.5)
for tt in [1.05,4.4,7.0]: note(98,tt,0.6,0.09,'bub',pan=0.6,dec=18)
for k in range(14):  # birds far away
    t0=0.3+rng.random()*6.8; dur=0.07+rng.random()*0.05; i=(t>=t0)&(t<t0+dur); tt=t[i]-t0; fr0=3000+rng.random()*1800
    s=np.sin(2*np.pi*np.cumsum(fr0+1400*np.sin(tt/dur*np.pi))/SR)*np.sin(tt/dur*np.pi)*0.018; p=rng.random(); L[i]+=s*(1-p); R[i]+=s*p
# sea: bubbly arpeggio (muffled) + random bubbles
arp=[62,66,69,74,69,66,71,69]
for k in range(int((18.4-8.6)/0.25)):
    t0=8.6+k*0.25; ch=[c for c in prog if c[0]<=t0<c[1]][0][2]; n=ch[k%len(ch)]+12
    note(n,t0,1.2,0.05*ss(8.6,10,t0),'pluck',pan=0.2+0.6*((k*0.37)%1),dec=5)
for k in range(70):
    t0=8.4+rng.random()*10; note(84+rng.integers(0,16),t0,0.25,0.025+0.03*rng.random(),'bub',pan=rng.random(),dec=22)
# crystal: glass bell arpeggio 16ths + pulse
for k in range(int((27.4-18.7)/0.125)):
    t0=18.7+k*0.125; ch=[c for c in prog if c[0]<=t0<c[1]][0][2]; n=ch[(k*3)%len(ch)]+24-(12 if k%8==4 else 0)
    note(n,t0,1.5,0.035*(1+0.6*(k%4==0)),'bell',pan=0.15+0.7*((k*0.618)%1),dec=4)
def kick(t0,amp=0.5):
    i0=int(t0*SR); n=int(0.5*SR); tt=np.arange(min(n,N-i0))/SR
    s=np.sin(2*np.pi*np.cumsum(45+110*np.exp(-tt*30))/SR)*np.exp(-tt*7)*amp; L[i0:i0+len(s)]+=s; R[i0:i0+len(s)]+=s
for k in range(int((27.3-19.2)/0.5)): kick(19.2+k*0.5,0.42)
for k in range(int((46.2-40.4)/0.5)): kick(40.4+k*0.5,0.5)
for k in range(int((46.2-42.4)/0.25)):  # hats in the galaxy run
    t0=42.4+k*0.25+0.125; i=(t>=t0)&(t<t0+0.06); tt=t[i]-t0; nz=rng.standard_normal(i.sum())*np.exp(-tt*70)*0.035; L[i]+=nz; R[i]+=np.roll(nz,5)
# abyss: whale glides + sparkle chimes
for (t0,n0,n1,dur,p) in [(28.2,50,55,3.5,.3),(31.0,57,52,3.2,.7),(33.6,55,62,3.0,.4)]:
    i=(t>=t0)&(t<t0+dur); tt=t[i]-t0; fr=f(n0)+(f(n1)-f(n0))*ss(0,dur,tt)
    s=np.sin(2*np.pi*np.cumsum(fr*(1+0.004*np.sin(tt*30)))/SR)*np.sin(np.pi*tt/dur)**2*0.06
    s=s+0.4*np.sin(2*np.pi*np.cumsum(fr*2.01)/SR)*np.sin(np.pi*tt/dur)**3*0.06
    L[i]+=s*(1-p); R[i]+=s*p
for k in range(40):
    t0=28+rng.random()*9; note([81,86,88,93,95,98][rng.integers(0,6)],t0,1.5,0.02+0.02*rng.random(),'bell',pan=rng.random(),dec=3)
# galaxy: arpeggio
for k in range(int((46.2-37.6)/0.125)):
    t0=37.6+k*0.125; ch=[c for c in prog if c[0]<=t0<c[1]][0][2]; n=ch[k%len(ch)]+12+(12 if (k//8)%2 else 0)
    note(n,t0,0.8,0.045*ss(37.6,40,t0)*(1.3 if t0>43 else 1),'pluck',pan=0.2+0.6*((k*0.618)%1),dec=6)
# transitions: risers, impacts, splash
def riser(t0,t1,amp,top=1800):
    e=ss(t0,t1,t)*(t<t1+0.02); nz=filt(rng.standard_normal(N),3000); nz/=np.abs(nz).max()
    sw=np.sin(2*np.pi*np.cumsum(120+top*ss(t0,t1,t)**2)/SR)*0.2
    return (nz*0.6+sw)*e**2*amp
def boom(t0,amp,tail=1.3,low=34):
    i=t>=t0; tt=t[i]-t0
    s=np.sin(2*np.pi*(low+70*np.exp(-tt*10))*tt)*np.exp(-tt*tail)*amp; nz=rng.standard_normal(i.sum())*np.exp(-tt*5)*amp*0.25
    L[i]+=s+nz; R[i]+=s+np.roll(nz,240)
for (a,b,amp) in [(6.6,8.3,0.28),(17.2,18.65,0.3),(26.2,27.45,0.25),(35.8,37.4,0.3),(42.6,46.3,0.5)]:
    r1=riser(a,b,amp); add(r1,np.roll(r1,200))
# splash into the drop: noise burst through closing filter + bloop
i=t>=8.32; tt=t[i]-8.32; nz=rng.standard_normal(i.sum()); spl=nz*np.exp(-tt*9)*0.25; spl=filt(np.pad(spl,(N-len(spl),0)),2500)[N-len(spl):]
L[i]+=spl; R[i]+=np.roll(spl,90); note(74,8.34,1.0,0.25,'bub',pan=0.5,dec=5); boom(8.34,0.5,2.0,40)
boom(18.68,0.55,1.6); note(98,18.68,3,0.06,'bell',0.3,2); note(105,18.7,3,0.05,'bell',0.7,2)
boom(27.45,0.5,1.2,30); boom(37.4,0.6,1.0); boom(46.32,1.0,0.6,32)
# underwater rumble bed + crystal air bed
wat=filt(rng.standard_normal(N),380); wat/=np.abs(wat).max(); we=0.10*env(8.4,18.6,0.2,0.5)+0.08*env(27.5,37.4,0.6,0.8)
add(wat*we,np.roll(wat,4000)*we)
# loop tail: one last drip as the leaf comes back
note(98,47.35,0.6,0.08,'bub',pan=0.55,dec=18); note(86,47.3,1.5,0.06,'pluck',0.4,3)
def reverb(x,sec=3.,seed=0):
    n=int(SR*sec); ir=np.random.default_rng(seed).standard_normal(n)*np.exp(-np.arange(n)/SR*6.9/sec); ir[:240]*=np.linspace(0,1,240)
    m=len(x)+n; F=np.fft.rfft(x,m)*np.fft.rfft(ir,m); y=np.fft.irfft(F,m)[:len(x)]; return y/np.abs(ir).sum()*30
wet=0.35+0.25*ss(27,29,t)
L2=L+reverb(L,3.6,1)*wet; R2=R+reverb(R,3.6,2)*wet
# muffled underwater feel: lowpass master in the sea + abyss sections via crossfade
Lm=filt(L2,900); Rm=filt(R2,900); k=0.55*(env(8.35,18.55,0.15,0.25))
L2=L2*(1-k)+Lm*k; R2=R2*(1-k)+Rm*k
fi=ss(0,0.05,t); fo=1-ss(47.4,48.0,t); L2*=fi*fo; R2*=fi*fo
m=max(np.abs(L2).max(),np.abs(R2).max()); L2/=m*1.05; R2/=m*1.05
out=(np.stack([L2,R2],1)*32767).astype(np.int16)
with wave.open(sys.argv[1],'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
print('ok')
