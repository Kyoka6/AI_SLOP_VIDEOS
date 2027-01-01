"""Sound effects for this film. See tools/sfxlib.py for the building blocks."""
import numpy as np
from sfxlib import *

def build(fx):
    S, D = fx.S, fx.D
    blow = S['blowAt']
    t=T(3.2);chop=filt(noise(3.2),60,700)*(.25+.75*(np.sin(2*np.pi*13*t)>0.2))*np.minimum(1,t*3)*np.minimum(1,t[::-1]*2);fx.add(filt(chop,None,900),0,.42,-.3)
    h=S['land']+.45;fx.add(boom(1.6),h,.8);fx.add(clang(170,1.8),h,.28)
    fx.add(drill(.9,74),S['drill'],.16,.2);fx.add(filt(drill(1.0,92),None,2500),S['rings'],.08);fx.add(filt(drill(1.15,58),None,1600),S['shaft'],.2)
    x=T(1.03);fx.add(filt(noise(1.03),700,5000)*x*.6+np.sin(2*np.pi*(260*x+220*x*x))*.12*x,S['pipe'],.2);fx.add(clang(120,1),S['pipe']+1.03,.25);fx.add(boom(1.2,45),S['pipe']+1.03,.5)
    x=T(1.75);fx.add(filt(noise(1.75),60,300)*x*.9+np.sin(2*np.pi*(70*x+50*x*x))*x*.25,S['heatup'],.35)
    for i in range(13):
        q=S['butter']+.42+i*.2;fx.add(boom(.6,60),q,.38,rg.uniform(-.4,.4));fx.add(filt(noise(.4),500,2600)*np.exp(-T(.4)*9)*np.minimum(1,T(.4)*40),q+.02,.18,rg.uniform(-.4,.4))
    x=T(2.0);fx.add(filt(noise(2.0),60,380)*np.sin(np.pi*x/2)**1,S['planes']-.2,.5)
    for i in range(900):
        q=S['planes']+.5+2.3*rg.random();f=rg.uniform(1500,4200);z=T(.03);fx.add(np.sin(2*np.pi*f*z)*np.exp(-z*180),q,.035*(1.7 if q>S['fill'] else .7),rg.uniform(-.8,.8))
    h=S['lid']+.42;fx.add(clang(225,2),h,.5);fx.add(boom(1.2,50),h,.75)
    for i in range(14):fx.add(clang(700+rg.uniform(-60,60),.25)*np.exp(-T(.25)*12),S['lid']+1.24+i*.035,.2,np.cos(i/14*6.28)*.7)
    x=T(blow-S['rise']);u=x/x[-1];fx.add(filt(noise(len(x)/SR+1e-6)[:len(x)],30,170)*u**1.3*2.2,S['rise'],.55)
    x=T(blow-S['gauge']);u=x/x[-1];ph=2*np.pi*np.cumsum(180+900*u**2.2)/SR;fx.add((np.sin(ph)+.4*np.sin(2.01*ph))*u**2*.35+filt(noise(len(x)/SR+1e-6)[:len(x)],2500)*u**2*.35,S['gauge'],.26)
    fx.silence(blow-.13, blow)   # the breath before the blast
    fx.add(boom(3.2,34,1.7),blow,1.15);fx.add(filt(noise(4),80,2200)*np.exp(-T(4)*1.1),blow,.42);fx.add(clang(140,2.2),blow,.25)
    P=[pop() for _ in range(60)]
    for i in range(1500):
        q=blow+.05+(D-blow-1.2)*rg.random()**1.15;fx.add(P[i%60],q,rg.uniform(.04,.2),rg.uniform(-.9,.9))
