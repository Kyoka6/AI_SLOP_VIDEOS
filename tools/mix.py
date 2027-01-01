"""python tools/mix.py <film>  ->  build/<film>/mix.wav
Voice + orchestral stems + hybrid percussion + effects. Keeps the music's dynamics: loudness is set with one
fixed gain and a peak limiter, never with a compressor that would flatten the climax."""
import importlib.util, json, pathlib, re, sys
import numpy as np
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt, sosfiltfilt, lfilter
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT/'tools'))
import sfxlib as X
from sfxlib import SR, T, noise, filt
slug = sys.argv[1]; B = ROOT/'build'/slug; FD = ROOT/'films'/slug
film = json.loads((FD/'film.json').read_text('utf8')); J = json.loads((B/'timeline.json').read_text('utf8')); SCORE = json.loads((B/'score.json').read_text('utf8'))
S, D = {**J['S'], **J.get('M', {})}, J['DUR']; N = int(D*SR); mixcfg = film.get('mix', {}); db = lambda x: 10**(x/20)
def cue(v):
    if isinstance(v, (int, float)): return float(v)
    m = re.fullmatch(r'(\w+)\s*([+-]\s*[\d.]+)?', v.strip()); return S[m[1]]+(float(m[2].replace(' ', '')) if m[2] else 0)
def rms(x): return float(np.sqrt((x**2).mean())+1e-9)
def put(buf, x, t, g=1):
    i = max(0, int(t*SR)); n = min(x.shape[-1], N-i)
    if n > 0: buf[:, i:i+n] += g*(x[:, :n] if x.ndim == 2 else x[:n])

# ---------------------------------------------------------------- voice: light touch, so it stays human
vo = np.zeros((2, N)); rg = np.random.default_rng(11)
for l in J['VO']:
    sr, a = wavfile.read(B/'voice'/l['wav']); assert a.dtype == np.float32, l
    a = resample_poly(a.astype(float), SR, sr) if sr != SR else a.astype(float)
    a = a[int(l['a']*SR):int(l['b']*SR)]; f = int(.008*SR); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f)
    a = filt(a, 75); a /= rms(a[abs(a) > .02*abs(a).max()])/.1                       # same level for every line
    e = np.sqrt(filt(a*a, None, 10, 1).clip(1e-8)); a *= (np.maximum(e, .03)/.1)**-.22   # gentle levelling, about 1.3:1
    hi = filt(a, 2800, 7000); ex = filt(np.tanh(hi*14)/14, 5200)                        # new harmonics above 5 kHz: the speech model stops at 12 kHz and sounds dull
    a += .50*filt(a, 3200) + .9*ex + .08*filt(a, None, 190)                            # air, sparkle, a little chest
    put(vo, np.stack([a, a]), l['t'])
room = np.stack([rg.standard_normal(int(.22*SR))*np.exp(-T(.22)*26) for _ in (0, 1)]); room = np.stack([filt(r, 250, 6000) for r in room]); room /= np.sqrt((room**2).sum(1, keepdims=True))
vo += .09*np.stack([fftconvolve(vo[c], room[c])[:N] for c in (0, 1)])                  # a trace of room
vo = np.tanh(vo*1.15/np.percentile(abs(vo[abs(vo) > .01]), 99.9))*.9
env = (abs(vo).max(0) > .03).astype(float); env = maximum_filter1d(env, int(.18*SR)); env = sosfiltfilt(butter(1, 3.2, 'lp', fs=SR, output='sos'), env).clip(0, 1)

# ---------------------------------------------------------------- music
def hall(seed=5):
    r = np.random.default_rng(seed); n = int(2.6*SR); t = np.arange(n)/SR; out = []
    for c in (0, 1):
        w = r.standard_normal(n); ir = filt(w, 120, 500)*np.exp(-t*2.7)*1.1+filt(w, 500, 2500)*np.exp(-t*3.2)+filt(w, 2500, 9000)*np.exp(-t*5.5)*.7
        ir *= np.minimum(1, t/.018); ir = ir/np.sqrt((ir**2).sum())
        for k in range(9): ir[int((.009+.061*r.random())*SR)] += .10*r.choice([-1, 1])
        out.append(ir)
    return np.stack(out)
IR = hall(); W = lambda a, b: slice(max(0, int(a*SR)), min(N, int(b*SR)))
#        level in the climax (dB RMS), reverb send
STEM = dict(low=(-21, .06), perc=(-17.5, .20), harm=(-22, .34), ost=(-22.5, .22), color=(-25, .32), brass=(-20, .30), lead=(-18.5, .32))
clx, end = SCORE['climax'], SCORE['end']; mu = np.zeros((2, N)); lowbus = np.zeros((2, N))
for st in SCORE['stems']:
    _, a = wavfile.read(B/f'stem_{st}.wav'); a = a.T.astype(float)[:, :N]; a = np.pad(a, ((0, 0), (0, N-a.shape[1])))
    ref = rms(a[:, W(clx, end)]); tgt, send = STEM[st]
    g = db(tgt)/ref if ref > 1e-5 else db(tgt)/max(rms(a), 1e-4)*.7
    a *= min(g, 14)
    if st in ('harm', 'brass', 'lead', 'ost'): a = np.stack([filt(c, 110) for c in a])
    if st == 'ost': a = np.stack([c+.35*filt(c, 2500) for c in a])
    wet = np.stack([fftconvolve(a[c], IR[c])[:N] for c in (0, 1)])
    (lowbus if st == 'low' else mu)[:] += a+send*wet
# a quiet opening is good, an inaudible one is not: lift the start until it is at most 12 dB below the climax
all_ = mu+lowbus; gap = 20*np.log10(rms(all_[:, W(clx, end)])/rms(all_[:, W(0, max(1, SCORE['grooveAt']))])); lift_db = float(np.clip(gap-12, 0, 14))
x_ = np.arange(N)/SR; curve = db(lift_db*np.clip((SCORE['liftAt']-x_)/max(.5, SCORE['liftAt']-SCORE['grooveAt']), 0, 1)); mu *= curve; lowbus *= curve
# hybrid layer: sub kick under the taikos, riser, impact
bt, t0 = SCORE['beat'], SCORE['t0']; side = np.ones(N); hyb = np.zeros((2, N))
def kick(): t = T(.42); return np.tanh(1.5*np.sin(2*np.pi*(46*t+120/30*(1-np.exp(-30*t))))*np.exp(-t*8))+filt(noise(.42), 1800, 7000)*np.exp(-t*190)*.16
K = kick(); shape = 1-.55*np.exp(-T(.34)/.10); k = 0
while (t := t0+k*bt) < end-.05:
    tens = any(a-.05 <= t < b-.05 for a, b in SCORE['tension'])
    on = (t >= clx-.01) or (SCORE['buildAt']-.01 <= t < SCORE['liftAt']-.01) or (SCORE['grooveAt']-.01 <= t < SCORE['liftAt']-.01 and k % 2 == 0)
    if on and not tens:
        put(hyb, K, t, .30 if t >= clx-.01 else .22); i = max(0, int(t*SR)); n = min(len(shape), N-i); side[i:i+n] = np.minimum(side[i:i+n], shape[:n])
    if t >= clx-.01 and k % 2 == 1:                                                     # wide clap on the off beats
        put(hyb, np.stack([filt(noise(.3), 900, 7000)*np.exp(-T(.3)*17) for _ in (0, 1)]), t, .05)
    k += 1
lift = SCORE['liftAt']; L = clx-.10-lift
if L > .4:
    u = T(L)/L; put(hyb, np.stack([filt(noise(L), 700, 9000)*u**2.4 for _ in (0, 1)]), lift, .085); put(hyb, X.riser(L, 110, 440), lift, .10)
put(hyb, X.boom(2.8, 34, 1.3), clx, .42); cr = np.stack([filt(noise(3), 3500)*np.exp(-T(3)*1.7) for _ in (0, 1)]); put(hyb, cr, clx, .05)
mu = np.stack([c+.75*filt(c, 3200)+.5*filt(c, 7000) for c in mu])                       # open up the top: recorded orchestras in soundfonts are dark
mu = mu+lowbus*side+hyb

# ---------------------------------------------------------------- effects
fx = X.FX(S, D, cue); names = [k for k in J['S'] if k != 'end']
for k in names[1:]: fx.add(X.whoosh(.5), S[k]-.28, .2, X.rg.uniform(-.4, .4))           # a soft whoosh on every cut
if (FD/'sfx.py').exists():
    sp = importlib.util.spec_from_file_location('film_sfx', FD/'sfx.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); m.build(fx)
f = fx.buf; f += .14*np.stack([fftconvolve(f[c], IR[c])[:N] for c in (0, 1)])
gate = np.ones(N)
for a, b in fx.ducks: gate[W(a, b)] = .04
gate = uniform_filter1d(gate, int(.012*SR)); f = f*gate; mu = mu*gate

# ---------------------------------------------------------------- balance. Music dips under speech, most of all where words live (900-4500 Hz)
mg, fg = mixcfg.get('music', 1.0), mixcfg.get('fx', 1.0)
band = np.stack([sosfiltfilt(butter(1, [900, 4500], 'bp', fs=SR, output='sos'), c) for c in mu])
mu_d = (mu-.50*env*band)*(1-.55*env)*.74*mg; fx_d = f*.50*(1-.45*env)*fg; vo_d = vo*.80
mix = vo_d+mu_d+fx_d
g = int(.75*SR); mix[:, -g:] *= np.linspace(1, 0, g)**1.5; q = int(.012*SR); mix[:, :q] *= np.linspace(0, 1, q)

# ---------------------------------------------------------------- loudness: one gain + look-ahead limiter
def lufs(x):
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585]; b2, a2 = [1, -2, 1], [1, -1.99004745483398, .99007225036621]
    y = lfilter(b2, a2, lfilter(b1, a1, x)); n = int(.4*SR); P = np.array([(y[:, i:i+n]**2).mean(1).sum() for i in range(0, y.shape[1]-n, n//4)]); l = -.691+10*np.log10(P+1e-12)
    P = P[l > -70]; l = l[l > -70]; return -.691+10*np.log10(P[l > -.691+10*np.log10(P.mean())-10].mean())
def limit(x, c):
    pk = maximum_filter1d(abs(resample_poly(x, 4, 1, axis=1)).reshape(2, -1, 4).max((0, 2)), int(.006*SR)); return x*uniform_filter1d(np.minimum(1, c/np.maximum(pk, 1e-9)), int(.004*SR))
target = mixcfg.get('lufs', -14.0)
for _ in range(4): mix = limit(mix*db(target-lufs(mix)), db(-1.6))
sp = env > .8; qt = env < .1; L_ = lambda x, m: 20*np.log10(rms(x[:, m])) if m.any() else float('nan')
rep = dict(lufs=round(float(lufs(mix)), 2), peak_db=round(float(20*np.log10(abs(mix).max())), 2), voice_over_music_db=round(float(L_(vo_d, sp)-L_(mu_d, sp)), 1), voice_over_fx_db=round(float(L_(vo_d, sp)-L_(fx_d, sp)), 1),
  music_intro_db=round(float(L_(mu_d, (np.arange(N)/SR < SCORE['grooveAt']))), 1), music_climax_db=round(float(L_(mu_d, (np.arange(N)/SR > clx) & (np.arange(N)/SR < end))), 1))
wavfile.write(B/'mix.wav', SR, (mix.T).astype(np.float32)); wavfile.write(B/'music_only.wav', SR, (mu.T*.7/max(1e-9, abs(mu).max())).astype(np.float32)); (B/'mix.json').write_text(json.dumps(rep, indent=1)); print('mix:', rep)
