---
paths:
  - "films/**/sfx.py"
  - "tools/music.mjs"
  - "tools/mix.py"
  - "tools/sfxlib.py"
---

# Rules for sound

- Every visible impact has a sound at the same mark or shot time. Hits are layers: `boom` (weight) + `clang` or `splash` (material) + something small and bright.
- Loudness guide: climax boom 1.0 to 1.2, impacts .5 to .9, machines .2 to .4, small details .02 to .2. Spread small sounds left and right.
- Silence is the strongest effect: `fx.silence(hit - .13, hit)` once, right before the climax. Not more than twice in a film.
- Whooshes on cuts are automatic. Don't add more.
- The voice must win. `mix.py` prints `voice_over_music_db`: keep it at 5 or more. If it is lower, set `"mix": {"music": 0.85}` in film.json.
- `music_climax_db` must be at least 6 dB above `music_intro_db`; the rise is what makes the payoff work.
- Never use a compressor or dynamic loudness filter on the whole mix. One gain and a limiter to -14 LUFS, as `mix.py` does.
- The score is original and generated. Don't copy a known tune into a theme.
