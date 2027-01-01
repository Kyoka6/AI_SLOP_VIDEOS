---
paths:
  - "films/**/*.js"
  - "engine/**/*.js"
---

# Rules for 3D code

**Time**
- A shot is a pure function of `t` (seconds since it began) and `d` (its length). Frames are rendered out of order by several browsers, 12 sub-frames each, so: no `Math.random()`, no `Date`, no variables that carry over from frame to frame. Use `rng(seed)` at load time, and `n2(x, y)` or the golden ratio (`(i*.618)%1`) for variation.
- Simulate with formulas: position = start + v t - g t²/2. Spread particles over their life with `u = (t*rate + i/n) % 1`.
- Times of events come from `S.<shot>` and `S.<mark>`. Shot lengths change whenever the voice is re-recorded, so express motion as a share of `d` or relative to a mark.
- `pose()` hides every prop and resets every uniform, rotation, scale and environment first. A shot shows what it needs. Anything not reset leaks into other shots.

**Picture quality**
- Surface detail comes from `mat()`: `color` for variation, `height` for bumps, `rough` for uneven shine. In those snippets `lp` is the local position, `wp` the world position, `fb()` fractal noise, `vn()` smooth noise. Use `lp` on moving things, or the pattern swims.
- Keep `bump` on metal at .15 or below. More looks dented.
- Metal is black without an environment. Always set `scene.environment` (`envFromSky` outdoors, `envMap` with bright panels in space or indoors).
- Glow: colours above 1 bloom. Stay between 1.5 and 3 for warm glow and 5 for a lamp; above that the picture washes out.
- Round the edges: `RoundedBoxGeometry` and `LatheGeometry`, hardly ever a bare box.
- Aim the shadow at the action with a tight half-size each shot (`sun.aim(centre, size)`). Loose shadows are blurry.
- Glass: front and back in separate meshes with their own `renderOrder`; flip the normal when it faces away, or the shell looks solid.
- Smoke, dust, steam, spray: `Puffs`, 50 to 400 per effect, alpha .3 to .8, always fading in and out. Evenly spaced rings look fake: vary speed, height and size.

**Camera**
- Check that no prop comes within about 2 units of the lens, and that the camera is not inside something.
- `orbit(angle, distance, height)` and `look(from, to, fov)`. Ease with `ss` and `easeOut`, and always drift a little.
- `shake(t, size * Math.exp(-age * 4))` after a hit. Constant shake stays below .15, scaled to the scene.

**Speed.** Thousands of copies go in one `Inst` (instanced mesh). Under about 20,000 instances and 3 million triangles a frame takes under a second.
