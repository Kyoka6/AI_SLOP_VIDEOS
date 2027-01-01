---
name: film-finish
description: Render the final video of a film, check it, and hand it over. Use when the shots, voice and sound are ready, or when the user asks to render, export or re-export a film.
---

# Finish the film

## Before the full render
Preview every shot once more on the real timeline and go through this list:
- [ ] The first frame is already interesting
- [ ] Every shot shows what the voice says at that moment
- [ ] No black, empty, blown-out or repeated frames; nothing clips through the camera
- [ ] The captions never cover the subject
- [ ] The climax is the biggest moment in picture and sound
- [ ] The last shot is the most beautiful, and holds after the last word

## Render
`npm run film -- <film>` in the background. Voice takes are reused; the frames take a few minutes (the GPU runs at high load, which is normal and safe). If it stops, it says at which step; fix that and continue with `--from <step>`. Frames already rendered are kept unless the code or timeline changed.

## Check
`encode.py` verifies frame count, size, length, loudness, peaks, silent gaps, damage and the ending, and only then writes `output/<film>.mp4`. After "All checks passed", open `build/<film>/sheet.jpg` (two frames per second) and look for a flash, a missing object or a wrong shot.

## Hand over
Send `output/<film>.mp4`. Keep earlier versions the user liked: copy them to a name such as `output/<film>-v1.mp4` before rendering again.
