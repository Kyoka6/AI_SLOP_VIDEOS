---
name: film-voice
description: Record, change or fix the narrator of a film. Use when the voice sounds off, robotic, flat, too fast or too slow, mispronounces something, or when the user wants another voice.
---

# Record the voice

`node tools/voice.mjs <film>`: run it in the background, about 2 minutes to load, then 5 to 8 minutes for a 30 s film. Each sentence is recorded three times with Chatterbox, transcribed back with Whisper, and the best take is kept.

Read the report. Each line shows the take, pace, pitch and range:
- `CHECK` means a word was heard differently. Same sound, other spelling: fine. Otherwise redo it with `--redo <sentence numbers>`, or reword.
- Pace 2.6 to 4.2 words a second. Range 9 semitones or more; below 7 sounds flat.
- Pitch should stay within about 25 Hz from sentence to sentence, or it sounds like two people.

## Settings in film.json, `voice`

| The user says | Change |
|---|---|
| robotic, flat, boring | `exaggeration` up to .8, `temperature` .8 |
| too much, shouting, unstable | `exaggeration` .5, `temperature` .65 |
| too slow / too fast | `pace` 3.6 / 2.8 (picks faster or slower takes), and shorter sentences |
| a word is wrong | `pronounce`: {"word": "sounds like"} |
| another voice | `ref`: a file name in `voices/` |
| better quality at any cost | `--takes 6` |

**New voice:** `node tools/make-voice.mjs <name> <kokoro voice>`, such as `am_puck`, `bm_george`, `af_heart`. It writes a synthetic reference to `voices/<name>.wav`. To let the user choose, make two or three, record one sentence with each, and send the files. Never use a recording of a real person without their clear permission.

**Default:** `fenrir`, chosen by the user.

Then run `node tools/timeline.mjs <film>`. Every shot moves with the voice, so preview again.
