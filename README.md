# AI_SLOP_VIDEOS

Type an idea, get a finished vertical 3D short: an overly serious narrator explains how to do something ridiculous, one giant step at a time.

Everything is made from code on your own computer: 3D art, animation, narrator, orchestral music, sound effects, captions. There are no subscriptions and no stock footage.

## Make a video

Once, on a new computer (needs [Node 20+](https://nodejs.org), [Python 3.11+](https://python.org), Chrome, and a decent graphics card):

```powershell
npm install
npm run setup
```

The setup downloads about 2 GB of AI models and instruments. After that, open this folder in Claude Code and type:

```
/new-video turn the Moon into a giant disco ball
```

The result lands in `output/`. On an RTX 3070, recording the voice takes about 8 minutes and the final render 2 to 4. Building the scenes takes the rest, and depends on the idea.

## Change a video

Just say what you want: "make the voice calmer", "the lid shot is too dark", "more epic music". Claude picks the right skill:

| Skill | For |
|---|---|
| `/new-video` | a whole video from an idea, link or file |
| `/film-script` | words, captions, timing |
| `/film-voice` | narrator |
| `/film-shots` | art, animation, camera |
| `/film-sound` | music, effects, balance |
| `/film-finish` | final render and checks |

There are also three helpers: `film-critic` (reviews with fresh eyes), `shot-artist` and `sound-designer` (work in parallel).

## Films so far

| Film | Idea |
|---|---|
| `volcano-popcorn` | Fill a volcano with the world's biggest pot of popcorn |
| `earth-snow-globe` | Turn the Earth into a snow globe. Idea: "Shake The Earth" by [@Kyoka_anime](https://youtube.com/shorts/RWS9WfJHtv4) |
| `moon-disco-ball` | Turn the Moon into a disco ball. Made from that one sentence, and the best example to read |

Rebuild any of them with `npm run film -- <film>`.

## By hand

```powershell
npm run new -- my-film
node tools/draft.mjs my-film
node tools/render.mjs my-film preview
npm run film -- my-film
```

How it all fits together is in [CLAUDE.md](CLAUDE.md), the style in [.claude/rules](.claude/rules), past mistakes in [docs/lessons.md](docs/lessons.md), and licences in [docs/third-party.md](docs/third-party.md).
