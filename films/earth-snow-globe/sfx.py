"""Sound effects for this film. See tools/sfxlib.py for the building blocks."""
import numpy as np
from sfxlib import *

def build(fx):
    S, D = fx.S, fx.D
    x=T(1.5);fx.add((np.sin(2*np.pi*(140*x+180*x*x))*.3+filt(noise(1.5),1500,6000)*.25)*np.sin(np.pi*x/1.5),S['plan']+.2,.3)
    for q in(1.5,1.62):fx.add(zap(.2,1500),S['plan']+q,.18)
    p=S['press'];x=T(.62);fx.add(filt(noise(.62),60,500)*x*1.6,p,.6);fx.add(boom(1.8,36,1.4),p+.62,1.0);fx.add(clang(105,2),p+.62,.4)
    x=T(S['cut']-p-.7);u=x/x[-1];fx.add((((x*(38+30*u))%1*2-1)*.35+filt(noise(len(x)/SR+1e-6)[:len(x)],80,700)*.9)*(.35+.65*u)*np.minimum(1,x[::-1]*8),p+.7,.34);fx.add(filt(noise(len(x)/SR+1e-6)[:len(x)],3500)*np.exp(-x*1.2),p+.68,.2)
    d=(S['launch']-S['cut'])*.74;x=T(d);fx.add((filt(noise(d),2500,9000)*(.6+.4*np.sin(2*np.pi*47*x))+.35*np.sin(2*np.pi*(1150*x+25*np.sin(40*x))))*np.minimum(1,x*20)*np.minimum(1,x[::-1]*20),S['cut'],.2);fx.add(clang(520,1.2),S['cut']+d,.32)
    d=S['join']-S['launch']+.5;x=T(d);fx.add(np.tanh(filt(noise(d),25,520)*4*(1+.4*filt(noise(d),None,9)*8))*np.minimum(1,x*5)*np.minimum(1,x[::-1]*2.5),S['launch']-.05,.62);fx.add(boom(1.5,40),S['launch'],.5)
    d=S['spin']-S['join']
    for i in range(46):
        q=S['join']+.1+(d-.35)*(i/46)**.85;fx.add(clang(rg.uniform(380,900),.3)*np.exp(-T(.3)*10),q,.13,rg.uniform(-.8,.8));fx.add(zap(.1,rg.uniform(1500,2800)),q+.03,.07,rg.uniform(-.8,.8))
    fx.add(clang(150,1.6),S['spin']-.35,.3)
    p=S['spin']
    for q in(.55,.95,1.35,1.75,2.15):
        z=T(.22);fx.add(np.sign(np.sin(2*np.pi*(620 if int(q*10)%2 else 465)*z))*np.minimum(1,z[::-1]*30)*.3,p+q,.17)
    d=S['engines']-p;x=T(d);fx.add(filt(noise(d),50,260)*np.sin(np.pi*x/d)*(1+.6*np.sin(2*np.pi*11*x)),p,.7)
    p=S['engines'];d=S['bolt']-p;x=T(d);fx.add(np.tanh(filt(noise(d),35,900)*3)*np.minimum(1,np.maximum(0,x-.15)*5)*np.exp(-x*.45)*np.minimum(1,x[::-1]*4),p,.5);fx.add(boom(1.4,44),p+.2,.75)
    for k,f in enumerate((523,659,784)):z=T(.5);fx.add(np.sin(2*np.pi*f*z)*np.exp(-z*8),p+d*.44+.15+k*.09,.14)
    p=S['bolt'];fx.add(clang(210,1.3),p+.62,.42);fx.add(boom(1,52),p+.62,.5)
    for i in range(4):z=T(.33);fx.add(np.sign(np.sin(2*np.pi*(95*z+90*z*z)))*(.5+.5*np.sign(np.sin(2*np.pi*31*z)))*.35,p+.8+i*.2,.2,.3*(-1)**i);fx.add(zap(.08,900),p+1.15+i*.2,.2)
    p=S['load'];d=S['handle']-p-.45;x=T(d);fx.add((filt(noise(d),900,7000)*.5+filt(noise(d),120,500)*.8)*np.minimum(1,x*4)*np.minimum(1,x[::-1]*3),p+.45,.33);x=T(.7);fx.add(filt(((x*(60+50*x))%1*2-1),None,500)*np.sin(np.pi*x/.7),p,.2)
    p=S['handle'];fx.add(whoosh(.7,200,3000),p-.1,.45);fx.add(boom(2,37,1.5),p+.55,1.0);fx.add(clang(130,2.4),p+.55,.5)
    p=S['on'];fx.add(clang(420,.4)*np.exp(-T(.4)*8),p+.12,.4);x=T(1.8);fx.add(np.sin(2*np.pi*(110*x+110*x*x))*np.sin(np.pi*x/1.8)*.4+filt(noise(1.8),1200,8000)*np.sin(np.pi*x/1.8)*.6,p+.15,.3)
    p=S['wow']
    for i in range(150):
        q=p-.8+(D-1.2-p)*rg.random();f=1174.7*2**(rg.choice([0,2,5,7,9,12,14])/12);z=T(.9);fx.add((np.sin(2*np.pi*f*z)+.3*np.sin(2*np.pi*f*2.76*z)*np.exp(-z*9))*np.exp(-z*6)*np.minimum(1,z*300),q,rg.uniform(.012,.04),rg.uniform(-.9,.9))
    fx.add(boom(1.4,45),p,.5)
    p=S['shake'];fx.add(whoosh(.6,200,2500),p,.3);fx.add(clang(180,1.2),p+.62,.45);a1=min(D-p-3,4.3)
    q=p+.95;n=0
    while q<p+a1:
        fx.add(whoosh(.42,250,5000),q-.1,.55,.8*(-1)**n);fx.add(boom(.5,55),q,.3);fx.add(filt(noise(.3),3000)*np.exp(-T(.3)*12),q+.08,.22,-.7*(-1)**n);q+=np.pi/11.5;n+=1
