---
name: new-video
description: Make a complete vertical 3D "impossible mega-engineering" short from a one-line idea, or remake the idea of an existing video or link in this style. Use whenever the user wants a new video, another video like these, or gives an idea such as "turn the Moon into a disco ball".
argument-hint: <idea, link or video file>
---

# Make a new video

Idea: $ARGUMENTS

Deliver a finished, checked `output/<film>.mp4`. Don't stop for approval of the script or style unless the idea is truly unclear; say in one line what you are making and go. Keep the user's words: anything they specified (length, voice, ending, subject) overrides the defaults here.

## 1. Get ready
- If `.venv` or `.cache/models` is missing, run `npm install` and `npm run setup` (about 2 GB, once). Tell the user about the download first.
- Read `.claude/rules/style.md`, `docs/lessons.md`, and all of `films/moon-disco-ball/` (the example).
- **If the user gave a video or link:** look at it first. File: take frames with ffmpeg (`.venv` has it through `imageio_ffmpeg`) at 1 per second, and view them as a sheet. Link: open it in a browser tool if there is one. Write down its idea, steps, order and length. Keep only the idea. All art, words and sound are made new. Suggest crediting the author.

## 2. Plan
Write this down for yourself before any code:
- the one absurd object, and the single most beautiful final image
- 6 to 10 beats: spoken line, what moves, camera, main sound
- the climax: which word, which picture, and what is silent just before it
- what the kit already has (`engine/parts.js`, `engine/space.js`) and what must be built

## 3. Script: skill `film-script`
`npm run new -- <film>`, then write `film.json`.

## 4. Voice: skill `film-voice`
Start the recording in the background; it takes 5 to 10 minutes. Meanwhile build the shots using a stand-in timeline: `node tools/draft.mjs <film>`.

## 5. Shots: skill `film-shots`
Build props, then shots. Preview, look, fix, repeat. Use the real timeline as soon as the voice is ready.

## 6. Sound: skill `film-sound`
Effects on every impact, then score and mix. Read the printed numbers.

## 7. Review
Give `build/<film>/preview.jpg` to the `film-critic` agent if you can start agents; otherwise go through the list in `film-finish` yourself. Fix everything it calls a must-fix.

## 8. Finish: skill `film-finish`
Full render, encode, checks, contact sheet.

## Report to the user
The file, its length, the checks that passed, and anything you could not check (you cannot hear it). Two or three sentences.
