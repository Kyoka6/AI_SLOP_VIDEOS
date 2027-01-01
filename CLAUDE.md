# AI_SLOP_VIDEOS

Turns one sentence into a finished vertical short (1080x1920, 30 fps, 20 to 45 s): a deadpan narrator explains, step by step, how to do something absurdly huge ("fill a volcano with popcorn"), shown in detailed 3D with fast cuts, big captions, an orchestral score and synced sound. Everything runs on this computer. No paid services, no stock footage.

**To make a video, use the `/new-video` skill.** The user normally gives only an idea; you do the rest and deliver `output/<film>.mp4`.

## How a film is built

| Step | Command | Makes |
|---|---|---|
| 0. Once per computer | `npm install`, then `npm run setup` | Python env, AI models, soundfont (about 2 GB) |
| 1. Start | `npm run new -- <film>` | `films/<film>/` from the template |
| 2. Script | edit `film.json` | words, captions, shot names, music mood |
| 3. Voice | `node tools/voice.mjs <film>` | narration with word timings |
| 4. Timeline | `node tools/timeline.mjs <film>` | when every shot and caption happens |
| 5. Picture | edit `shots.js`, `node tools/render.mjs <film> preview` | 3D scenes, test frames |
| 6. Sound | edit `sfx.py`, `npm run film -- <film> --from music --to mix` | score, effects, mix |
| 7. Finish | `npm run film -- <film>` | `output/<film>.mp4`, checked |

`npm run film -- <film> --from <step>` continues from any step: voice, timeline, music, mix, render, encode. Finished voice takes and frames are reused.

## Where things are

- `engine/` shared 3D code. `core.js` renderer, camera, captions. `world.js` maths, materials, particles. `parts.js` sky, ocean, vehicles, gauges, metals. `space.js` Earth, stars, rockets, satellites.
- `tools/` the pipeline. `films/<film>/` one folder per film: `film.json`, `shots.js`, `sfx.py`.
- `films/moon-disco-ball` is the example to read first. `films/_template` is the smallest complete film.
- `voices/` reference voices. `build/`, `output/`, `.cache/`, `.venv/` are generated and never committed.
- `.claude/rules/` holds the style rules. `docs/lessons.md` holds every mistake made so far; read it before touching the engine.

## Always

1. The picture follows the voice: record before building shots, and take every time from `TL.S` / `TL.M`, never a typed-in number of seconds.
2. Look at your work. Render previews, open the image, fix what is wrong, and repeat before the final render.
3. Never say a video is finished until `tools/encode.py` printed "All checks passed" and you have looked at `build/<film>/sheet.jpg`.
4. You cannot hear. Report what was measured (words recognised, loudness, balance) and ask the user to listen.
5. New film = new files in `films/<film>/`. Change `engine/` or `tools/` only when a film needs something reusable, then run `npm test`.
6. Ideas from someone else's video: keep the idea, make all art, words and sound new, and suggest crediting them.
7. Don't clone a real person's voice. The voices here are synthetic.
