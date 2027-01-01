---
name: film-script
description: Write or change the narration, captions, shot list, timing and music mood of a film (films/<film>/film.json). Use for a new script, a different ending, other wording, longer or shorter films, or caption changes.
---

# Write the script

1. Read `.claude/rules/script.md` (format and writing rules) and `films/moon-disco-ball/film.json`.
2. Write the lines. Read them in your head at 3 words a second. Cut every word that isn't doing something.
3. Check the arc: hook at once, each step bigger than the last, one climax, "Congratulations!", and a last line with the punchline at its very end.
4. Name one shot per line, in lower case letters and digits, for what happens in it: `drill`, `lid`, `blow`. Add `shots` for extra cuts in lines longer than about 4 seconds.
5. Add a mark for every exact moment that picture and sound share (impact, switch-on).
6. Run `node tools/draft.mjs <film>`: it estimates the timing without recording and warns about shots that are too short or too long. Aim for 20 to 45 s.

After wording changes, record again (`film-voice`); only changed sentences are redone. Changes to `gap`, `hold`, `hot`, `shots` or `marks` need only `npm run film -- <film> --from timeline`.
