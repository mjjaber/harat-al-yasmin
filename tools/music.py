# An original piece in maqam Bayati for oud, nay, qanun and soft frame drum. Rendered as a seamless loop.
import numpy as np, sys, subprocess
SR = 32000; BPM = 74; B = 60/BPM; BARS = 24; N = int(SR*B*4*BARS); rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)
C = {-3:-500,-2:-350,-1:-200,0:0,1:150,2:300,3:500,4:700,5:800,6:1000,7:1200,8:1350,9:1500}
f = lambda d, o=0: 146.83*2**((C[d]+1200*o)/1200)
def put(x, at, vol, pan=0):
    i = (int(at*SR)+np.arange(len(x))) % N; np.add.at(L, i, x*vol*np.sqrt((1-pan)/2)); np.add.at(R, i, x*vol*np.sqrt((1+pan)/2))
def pluck(fr, dur, bright=.5, damp=.996):
    p = SR/fr; n = int(p); ex = rng.uniform(-1, 1, n); k = int(3+(1-bright)*14); ex = np.convolve(np.tile(ex, 3), np.ones(k)/k, 'same')[n:2*n]; ex -= ex.mean()
    m = int(dur*SR); y = np.zeros(m+n+2); y[:n] = ex; frac = p-n
    for s in range(n, m, n-1):           # block-wise string loop
        e = min(s+n-1, m); i = np.arange(s, e); y[i] = damp*((1-frac)*.5*(y[i-n]+y[i-n+1])+frac*.5*(y[i-n]+y[np.maximum(i-n-1, 0)]))
    y = y[:m]; y *= np.minimum(1, np.arange(m)/60)*np.exp(-np.arange(m)/SR*1.3)*np.minimum(1, (m-np.arange(m))/900); return y/(np.abs(y).max()+1e-9)
def nay(fr, dur, fr0=None):
    m = int(dur*SR); t = np.arange(m)/SR; g = fr*np.ones(m)
    if fr0: g = fr+(fr0-fr)*np.exp(-t*16)
    vib = 1+.006*np.sin(2*np.pi*4.8*t)*np.clip((t-.35)*2, 0, 1); ph = 2*np.pi*np.cumsum(g*vib)/SR
    y = np.sin(ph)+.28*np.sin(2*ph)+.1*np.sin(3*ph); w = rng.normal(0, 1, m); w = np.convolve(w, np.ones(9)/9, 'same')
    return (y+w*.16)*np.clip(t/.13, 0, 1)*np.clip((dur-t)/.22, 0, 1)
def drum(kind):
    m = int(.4*SR); t = np.arange(m)/SR
    if kind == 'd': return np.sin(2*np.pi*(78*t+6*(1-np.exp(-t*30))))*np.exp(-t*13)
    w = np.diff(rng.normal(0, 1, m+1)); w = np.convolve(w, np.ones(4)/4, 'same'); return w*np.exp(-t*48)
A  = [(3,1.5),(4,.5),(3,1),(2,1),(1,1.5),(2,.5),(1,.5),(0,1.5),(0,.5),(1,.5),(2,1),(3,1),(4,1),(3,1),(2,.5),(1,.5),(0,2)]
A2 = [(3,.5),(4,.5),(5,1),(4,1),(3,1),(2,1),(3,.5),(2,.5),(1,2),(2,.5),(1,.5),(0,1),(-1,1),(0,1),(1,.5),(2,.5),(1,.5),(0,2.5)]
P  = [(4,2),(6,1),(5,1),(4,1),(5,.5),(4,.5),(3,2),(4,1),(6,1),(7,1.5),(6,.5),(5,1),(4,1),(3,.5),(4,1.5)]
P2 = [(7,1.5),(8,.5),(7,1),(6,1),(5,.5),(6,.5),(5,1),(4,2),(3,1),(4,.5),(3,.5),(2,1),(3,1),(2,.5),(1,.5),(0,3)]
Q  = [(4,3),(None,1),(3,1),(2,1),(1,2),(2,2),(3,1),(1,1),(0,3),(None,1)]
for sec, (mel, who) in enumerate([(A,'o'),(A2,'o'),(P,'on'),(P2,'on'),(Q,'n'),(A2,'oq')]):
    t = sec*16.; prev = None; assert sum(d for _, d in mel) == 16
    for deg, d in mel:
        if deg is not None:
            at = t*B
            if 'o' in who:
                put(pluck(f(deg), min(2.6, d*B+1), .45), at+rng.uniform(0, .012), .5, -.25)
                if d >= 1.5: put(pluck(f(deg), 1, .3), at+B*.75, .2, -.25); put(pluck(f(deg), 1, .3), at+B*1, .24, -.25)
            if 'n' in who: put(nay(f(deg, 1), d*B*.98, f(prev, 1) if prev is not None else None), at, .13, .3)
            if 'q' in who:
                for k in range(int(d*2)): put(pluck(f(deg, 1), 1.2, .8, .994), at+k*B/2, .1, .45)
        prev = deg; t += d
for bar in range(BARS):
    root = [0,0,0,0, 3,3,0,0, 4,3,4,3, 7,4,3,0, 0,1,2,0, 3,2,0,0][bar]; at = bar*4*B
    put(pluck(f(root, -1), 3, .2, .998), at, .42, 0); put(pluck(f(root, -1), 2, .2, .998), at+2.5*B, .24, 0)
    for b, k, v in [(0,'d',.34),(.5,'t',.07),(1.5,'t',.08),(2,'d',.24),(3,'t',.08),(3.5,'t',.035)]: put(drum(k), at+b*B, v*(1 if bar >= 4 else .5), .1)
n = int(1.6*SR); env = np.exp(-np.arange(n)/SR*3.4); F = lambda x, h: np.fft.irfft(np.fft.rfft(x)*np.fft.rfft(h, N), N)
def ir(): h = np.convolve(rng.normal(0, 1, n), np.ones(5)/5, 'same')*env; return h/np.sqrt((h**2).sum())
L, R = L+.3*F(L, ir()), R+.3*F(R, ir()); x = np.stack([L, R], 1); x = np.tanh(x/np.abs(x).max()*1.2)*.72
pre = SR//2; x = np.concatenate([x[-pre:], x, x[:pre]]); p = subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a','80k',sys.argv[1]], input=x.astype('<f4').tobytes()); print('music', N/SR, 's', p.returncode)
