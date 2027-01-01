---
name: film-sound
description: Create or change a film's music, sound effects and mix. Use when the music is boring, too loud, the wrong mood, when effects are missing or out of sync, or when the voice is hard to hear.
---

# Music, effects and mix

Read `.claude/rules/sound.md` and `films/moon-disco-ball/sfx.py`.

## Effects
Write `build(fx)` in `films/<film>/sfx.py`. All generators are in `tools/sfxlib.py`: boom, clang, drill, pop, zap, rumble, engine, motor, riser, hiss, alarm, chime, splash, wind, whoosh, and `fx.scatter` for many small sounds. Go through the shots one by one: what hits, runs, flies, pours or sparkles?

## Music
Nothing to compose: `tools/music.mjs` writes a score for the timeline and plays it with recorded orchestra samples. It follows the film: sparse opening, groove, build, one rising bar, full theme at the climax, final chord that rings out. Settings in film.json, `music`:
- `mood`: epic, playful, wonder, dark. `key`: C to B. `seed`: any number, for another variation.
- `climax`: the mark of the payoff. `tension`: pairs of shots between which the music holds its breath ("But there's a problem").
- `end`: when the last chord lands, if the default isn't right.

| The user says | Change |
|---|---|
| wrong feeling | `mood` first, then `key` (lower is heavier) |
| too loud / too quiet | `"mix": {"music": 0.85}` / `1.15` |
| effects too loud | `"mix": {"fx": 0.8}` |
| doesn't hit with the picture | move the `climax` mark, not the music |

## Build and check
`npm run film -- <film> --from music --to mix` takes a few seconds. Check the printed line: climax "off by 0 ms", `lufs` about -14, `voice_over_music_db` 5 or more, `music_climax_db` at least 6 above `music_intro_db`. `build/<film>/music_only.wav` is the score alone.
