---
paths:
  - "films/**/film.json"
---

# Rules for film.json

```jsonc
{
  "title": "Moon disco ball",
  "voice": {"ref": "fenrir", "exaggeration": 0.7, "temperature": 0.75, "pace": 3.2},
  "lines": [
    {"shot": "cement", "say": "First, cover|the entire Moon|in wet cement,", "gap": 0.15},
    {"shot": "on", "say": "Now|switch it on!", "gap": 1.9}
  ],
  "shots": {"press": "tiles:2-0.05"},   // extra cuts: shot : caption number (from 0) +/- seconds
  "marks": {"light": "on:1+0.45"},      // moments that are not cuts, used by shots.js, sfx.py and the music
  "hold": 4.2,                            // seconds after the last word
  "hot": ["wet cement"],                  // captions shown in gold, without end punctuation
  "music": {"mood": "epic", "key": "A", "climax": "light", "tension": [["spin", "engines"]]}
}
```

**Writing**
- 45 to 110 words in total. Spoken at about 3 words a second.
- Instructions, present tense, "you": "Lower a giant steel pot onto a volcano". Short, concrete, physical words.
- Connect steps the way people talk: "then", "and", "Next,", "so", "But there's a problem."
- Let sentences run over two or three shots. They are recorded in one breath, which is what makes the voice sound human. At most 42 words per sentence.
- One exclamation mark where the narrator would really lift his voice, such as "Congratulations!" and the switch-on. All of them everywhere sounds fake.
- Use numbers as words ("sixteen thousand"). Names the voice gets wrong: add `"pronounce": {"Fuji": "Foo-jee"}` to `voice`.
- Specific beats big: "a motor the size of Texas", "sixteen thousand kilometers wide".

**Captions.** `|` splits the line into captions of 1 to 4 words and at most 24 letters, at natural breaks. Never split "the | pot".

**Shots.** A line with `shot` starts a cut just before its first word. A line without one continues the last shot. `gap` adds seconds of pure picture after the line: .15 to .4 after an impact, 1.5 to 2.5 after the climax.

**Music moods.** `epic` (minor, heroic), `playful` (major, bouncy), `wonder` (major, celesta and choir), `dark` (minor, tense). `climax` is the exact moment of the payoff; the tempo is calculated so that it lands on a downbeat.
