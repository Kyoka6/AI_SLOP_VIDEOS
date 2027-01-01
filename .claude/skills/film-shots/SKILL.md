---
name: film-shots
description: Build or fix the 3D art, animation, cameras and effects of a film (films/<film>/shots.js). Use for new scenes, bad looking art, wrong camera angles, missing objects, lighting or motion problems.
---

# Build the shots

Read `.claude/rules/shots.md`, then `films/moon-disco-ball/shots.js` from top to bottom. Copy its structure: world, props, helpers, `shots`, `pose`, `run`.

## Order of work
1. **World:** light, environment, background. Preview one shot until an empty scene already looks good.
2. **Hero object** with real detail: panels, bolts, bands, surface noise. Spend the most effort here.
3. **Props** for each step. Look in the kit first:
   - `engine/parts.js`: `sky`, `ocean`, `heli`, `plane`, `rigGeo`, `drillBit`, `gauge(word)`, `steelFx`, `copper`
   - `engine/space.js`: `stars`, `earthKit`, `satelliteGeo`, `rocketGeo`, `flameMat`
   - `engine/world.js`: `mat`, `Inst`, `Puffs`, `magmaMat`, `blob`, `auger`, `paint`, `rng`, `n2`, `ss`, `lerp`
   - `engine/core.js`: `look`, `orbit`, `shake`, `sunLight`, `envMap`, `envFromSky`, `run`
   - other films: glass shell, snow, laser and press in `earth-snow-globe`; island, pot, popcorn and lava in `volcano-popcorn`
4. **Shots** one by one. Write the climax and the last shot first; they matter most.

## Preview loop
```
node tools/render.mjs <film> preview                         # two frames of every shot
node tools/render.mjs <film> preview lid:0.2,lid:0.5,blow:0.9  # chosen moments, as a share of the shot
node tools/py.mjs tools/sheet.py build/<film>/preview build/<film>/preview.jpg 7 280
```
Then open `build/<film>/preview.jpg` and look at it properly. For motion, preview five or six close moments of one shot. For fine detail, add `--width 1080`.

Ask of every frame: Is the subject clear in half a second? Is it big enough, and above the caption? Does anything look flat, blown out, black, or cut through something else? Does it match the words on screen? Is it different from the shot before?

Expect three or more rounds. A first pass is never the final.

If a page error is printed, the line number is in `films/<film>/shots.js`. Shader errors quote the GLSL line.

If you made something other films could use, move it to `engine/parts.js` or `engine/space.js`, then run `npm test`.
