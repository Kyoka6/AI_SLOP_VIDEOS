"""Sound effects for this film. Whooshes on the cuts are added for you. See tools/sfxlib.py for every sound."""
from sfxlib import *


def build(fx):
    S = fx.S                                                # shot starts and marks, in seconds
    fx.add(wind(S['close']), 0, .10)                        # air, high above the sea
    fx.silence(S['splash'] - .08, S['splash'])              # a tiny breath makes the hit feel bigger
    fx.add(boom(1.8, 36, 1.3), S['splash'], .9)
    fx.add(splash(1.8), S['splash'], .5)
    fx.add(riser(S['payoff'] - S['close'], 160, 700), S['close'], .18)
    fx.add(splash(1.4), S['payoff'] + .1, .25)
