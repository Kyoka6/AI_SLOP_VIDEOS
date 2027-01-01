"""Synthesised sound effects. A film's sfx.py gets one FX object:

    def build(fx):
        S = fx.S                                  # shot start times, in seconds
        fx.add(fx.boom(), S['land'] + .45, .8)    # sound, time, loudness, pan (-1 left .. 1 right)

Every generator returns a mono numpy array at 48 kHz.
"""
import numpy as np
from scipy.signal import butter, sosfilt
SR = 48000
rg = np.random.default_rng(4)

def T(d): return np.arange(max(1, int(d * SR))) / SR
def noise(d): return rg.standard_normal(max(1, int(d * SR)))
def filt(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, 'hp', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(o, hi, 'lp', fs=SR, output='sos'), x)
    return x
def fade(x, a=.01, b=.01):
    """Fade in over a seconds and out over b seconds."""
    t = T(len(x) / SR)[:len(x)]
    return x * np.minimum(1, t / max(a, 1e-4)) * np.minimum(1, t[::-1] / max(b, 1e-4))

def whoosh(d=.5, lo=300, hi=4500):
    """Air rushing past: cuts, fast moves."""
    n = noise(d); t = T(d) / d; e = np.sin(np.pi * t) ** 2.2
    return (filt(n, lo, 1200) * (1 - t) + filt(n, 900, hi) * t) * e
def boom(d=1.6, f=38, g=1):
    """Heavy impact. Lower f = bigger object, higher g = dirtier."""
    t = T(d)
    return np.tanh((np.sin(2*np.pi*(f*t + 60/14*(1-np.exp(-14*t))))*np.exp(-t*3.2)*1.3 + filt(noise(d), None, 420)*np.exp(-t*4.5)*1.4)*g)
def clang(f=310, d=1.4):
    """Struck metal. f: 105 = giant plate, 420 = lever, 800 = bolt."""
    t = T(d)
    return sum(np.sin(2*np.pi*f*r*t+i)*np.exp(-t*(3+i*1.7))/(1+i*.5) for i, r in enumerate([1, 1.51, 2.37, 2.93, 4.12, 5.4]))/3
def drill(d, f=74):
    t = T(d)
    return np.tanh((((t*f) % 1*2-1)*.7 + filt(noise(d), 400, 3500)*.55)*(1+.5*np.sin(2*np.pi*23*t)))*np.minimum(1, t*12)*np.minimum(1, t[::-1]*12)
def pop():
    """One small pop, such as popcorn or a bubble."""
    d = .07; z = T(d); f = rg.uniform(260, 900)
    return np.sin(2*np.pi*(f*z + f*1.5/60*(1-np.exp(-60*z))))*np.exp(-z*70) + filt(noise(d), 1200)*np.exp(-z*220)*.7
def zap(d=.12, f=1800):
    z = T(d); return np.sin(2*np.pi*(f*z-f*2.2*z*z))*np.exp(-z*30)
def rumble(d, hi=300, lo=25):
    """Low roar that swells and fades: engines far away, ground shaking."""
    x = T(d); return filt(noise(d), lo, hi)*np.sin(np.pi*x/d)
def engine(d, hi=600):
    """Rocket or jet at full power."""
    return fade(np.tanh(filt(noise(d), 30, hi)*3.5), .15, .35)
def motor(d, f0=60, f1=130):
    """Machine spinning up from f0 to f1 hertz."""
    x = T(d); p = f0*x+(f1-f0)*x*x/(2*d); return fade(filt((p % 1)*2-1, None, 900)*.6 + filt(noise(d), 200, 2500)*.15, .08, .12)
def riser(d, f0=180, f1=1100):
    """Tension rising into a hit."""
    x = T(d); u = x/max(x[-1], 1e-6); ph = 2*np.pi*np.cumsum(f0+(f1-f0)*u**2.2)/SR
    return (np.sin(ph)+.4*np.sin(2.01*ph))*u**2*.35 + filt(noise(d), 2500)[:len(x)]*u**2*.35
def hiss(d, lo=2500, hi=9000):
    """Steam, sparks, spray."""
    return fade(filt(noise(d), lo, hi), .04, d*.5)
def alarm(d=.22, f=620):
    z = T(d); return np.sign(np.sin(2*np.pi*f*z))*np.minimum(1, z[::-1]*30)*.3
def chime(f=1174.7, d=.9):
    z = T(d); return (np.sin(2*np.pi*f*z)+.3*np.sin(2*np.pi*f*2.76*z)*np.exp(-z*9))*np.exp(-z*6)*np.minimum(1, z*300)
def splash(d=1.4):
    t = T(d); return fade(filt(noise(d), 400, 6000)*np.exp(-t*3.2)+filt(noise(d), 60, 400)*np.exp(-t*5)*1.5, .01, .2)
def wind(d):
    x = T(d); m = .6+.4*np.sin(2*np.pi*.37*x+1); return fade(filt(noise(d), 250, 1400)*m, .5, .6)

class FX:
    """Collects sounds on one stereo track."""
    def __init__(self, S, D, cue):
        self.S, self.D, self.cue = S, D, cue; self.N = int(D*SR); self.buf = np.zeros((2, self.N)); self.ducks = []
        for k in ('T', 'noise', 'filt', 'fade', 'whoosh', 'boom', 'clang', 'drill', 'pop', 'zap', 'rumble', 'engine', 'motor', 'riser', 'hiss', 'alarm', 'chime', 'splash', 'wind'):
            setattr(self, k, globals()[k])
        self.rg = rg
    def add(self, x, t, g=1, pan=0):
        i = int(t*SR)
        if i < 0: x = x[-i:]; i = 0
        n = min(len(x), self.N-i)
        if n > 0: self.buf[0, i:i+n] += x[:n]*g*np.sqrt((1-pan)/2); self.buf[1, i:i+n] += x[:n]*g*np.sqrt((1+pan)/2)
    def scatter(self, make, a, b, count, g=(.04, .2), variants=40):
        """Many small sounds at random times between a and b (kernels, sparks, snow)."""
        P = [make() for _ in range(min(variants, count))]
        for i in range(count): self.add(P[i % len(P)], a+(b-a)*rg.random(), rg.uniform(*g), rg.uniform(-.9, .9))
    def silence(self, a, b):
        """Near-silence in effects and music, used just before the big hit."""
        self.ducks.append((a, b))
