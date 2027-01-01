"""Sound effects for the Moon disco ball: short, readable example. Whooshes on the cuts are added for you."""
import numpy as np
from sfxlib import *


def build(fx):
    S = fx.S
    light = S['light']

    # cement: a low pour with wet gurgles on top
    d = S['tiles'] - S['cement']
    fx.add(fade(filt(noise(d), 60, 900), .35, .3), .15, .30)
    fx.scatter(lambda: pop() * .7, .4, S['tiles'], 70, g=(.03, .10))
    fx.add(boom(1.4, 42), .1, .5)

    # mirrors: hundreds of small glassy clicks, then big plates landing in the close-up
    fx.scatter(lambda: chime(X(1800, 4200), .18), S['tiles'] + .1, S['press'], 260, g=(.015, .06))
    for i in range(14):
        fx.add(clang(X(520, 900), .35), S['press'] + .1 + i * .07, .13, (-1) ** i * .5)

    # motor: lands hard, eight bolts, then spins up
    m = S['motor'] + .5
    fx.add(boom(1.8, 36, 1.3), m, .9)
    fx.add(clang(120, 2), m, .35)
    for i in range(8):
        fx.add(clang(720 + 40 * i, .25), m + .45 + i * .09, .18, .6 - .17 * i)
    fx.add(motor(1.5, 40, 150), m + 1.1, .22)

    # spotlight drifts in with little thruster puffs
    fx.add(rumble(1.8, 260), S['lamp'], .45)
    for i in range(4):
        fx.add(hiss(.3), S['lamp'] + .1 + i * .28, .10, (-1) ** i * .6)
    fx.add(clang(260, 1), S['lamp'] + 1.15, .22)

    # the switch: click, a breath of silence, then everything at once
    fx.add(clang(430, .4), light - .32, .4)
    fx.silence(light - .14, light)
    fx.add(boom(3, 34, 1.5), light, 1.0)
    fx.add(riser(.5, 300, 2400)[::-1], light, .30)
    fx.scatter(lambda: chime(1174.7 * 2 ** (rg.choice([0, 3, 5, 7, 10, 12]) / 12)), light, fx.D - 1, 130, g=(.012, .04))
    fx.add(motor(fx.D - light - .5, 90, 110), light + .2, .05)


def X(a, b):
    """A random number between a and b."""
    return rg.uniform(a, b)
