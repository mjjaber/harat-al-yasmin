# Street murmur: many recorded phrases laid over each other, softened, with a small echo. Loops seamlessly.
import json, sys, os, hashlib, subprocess, numpy as np
src, cache, out = sys.argv[1:4]; SR = 24000; N = SR*30; rng = np.random.default_rng(3); data = json.load(open(src, encoding='utf8'))
pool = [os.path.join(cache, hashlib.md5((json.dumps(data[v]['voice'])+s).encode()).hexdigest()+'.mp3') for v in ('m','f','m2','m3','f2','f3','k') for _, s in data[v]['lines'] if ' ' in s and len(s) > 9]
pool = [p for p in pool if os.path.exists(p)]; pick = rng.choice(pool, 64, replace=False)
lst = os.path.join(cache, 'mix.txt'); open(lst, 'w').write(''.join(f"file '{p.replace(os.sep, '/')}'\n" for p in pick))
raw = subprocess.run(['ffmpeg','-loglevel','error','-f','concat','-safe','0','-i',lst,'-f','f32le','-ar',str(SR),'-ac','1','-'], capture_output=True).stdout; x = np.frombuffer(raw, '<f4')
L = np.zeros(N); R = np.zeros(N); step = int(2.3*SR); parts = [x[i:i+step] for i in range(0, len(x)-step, step)]
for k in range(3):
    for i, p in enumerate(parts):
        w = np.hanning(len(p))**.4; at = (int(rng.integers(N))+np.arange(len(p))) % N; pan = rng.uniform(.1, .9); v = rng.uniform(.25, 1); np.add.at(L, at, p*w*v*(1-pan)); np.add.at(R, at, p*w*v*pan)
fr = np.fft.rfftfreq(N, 1/SR); shape = 1/(1+(fr/1150)**4)*(fr**2/(fr**2+160**2)); n = int(1.1*SR)
def soft(y):
    h = rng.normal(0, 1, n)*np.exp(-np.arange(n)/SR*5); h /= np.sqrt((h**2).sum()); Y = np.fft.rfft(y)*shape; return np.fft.irfft(Y*.55+Y*np.fft.rfft(h, N)*.75, N)
y = np.stack([soft(L), soft(R)], 1); y = np.tanh(y/np.sqrt((y**2).mean())*.16); pre = SR//2; y = np.concatenate([y[-pre:], y, y[:pre]])
p = subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a','56k',out], input=y.astype('<f4').tobytes()); print('crowd', len(pool), 'phrases', len(parts), 'parts', p.returncode)
