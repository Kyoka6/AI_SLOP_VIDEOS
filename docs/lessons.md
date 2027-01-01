# Lessons

Mistakes made while building these films, and what fixed them. Add to this list when something new goes wrong.

## Story and timing
- **The film seemed to cut off at the end.** It was built to loop, so it stopped right after the last word. Now: a full closing sentence, a held shot, a picture fade, and a final chord that rings out. `encode.py` fails if less than a second follows the last word.
- **Copying a reference too closely.** A Short was given as a source for its *idea*; its art was weak. Keep the idea and the order of steps, and redo everything else at the quality of the other films.

## Voice
- **Windows' built-in voice sounded wrong** and **Kokoro sounded clean but flat.** Now Chatterbox speaks, with Fenrir as reference. Measured pitch range rose from about 10 to 12 semitones towards the 15 of a real narrator, and its centre from 141 Hz to about 167 Hz.
- **Each line recorded separately sounds like a list.** Record whole sentences, and cut them at the quietest point of the pauses.
- **One take is a gamble.** Record three, transcribe them, keep the best. Whisper also supplies the word timings for the captions.
- **Heavy processing makes a voice robotic.** Light levelling, a little air, a trace of room. Nothing more.
- Chatterbox has no natural sound above 12 kHz, so `mix.py` adds a little harmonic sparkle.
- Its `conditional_decoder` takes about two minutes to load, whatever the optimisation setting. That is normal; it is not stuck.

## Music and mix
- **Oscillator music sounds cheap.** Recorded orchestra samples (MuseScore_General) with real chord progressions, voice leading and a theme made the biggest difference.
- **The climax felt weak** because a loudness filter levelled the whole film. One gain plus a limiter keeps the rise.
- **Music and picture drifted.** The tempo is now calculated from the climax time, so the hit is on a downbeat.
- Soundfont orchestras are dark: the music gets a high shelf. Compare the spectrum with a good reference when in doubt.

## Picture
- **Everything glowed white.** Emissive colours of 5 to 10 plus bloom wash out. Use 1.5 to 3.
- **Steel looked dented.** The noise bump was too strong; .13 is right for brushed steel.
- **Camera inside or too close to objects**, and popcorn stuck on the lens. Keep particles away from the camera and check the whole shot, not just its middle.
- **Glass looked like a solid pale ball.** Normals faced the wrong way: `if (dot(N, v) < 0.) N = -N;`
- **The camera aimed between two engines.** When objects sit in a ring, calculate the angle of one of them, including the ring's own rotation.
- **A splash looked like a neat donut.** Vary launch speed, distance, size and life of every puff.
- **A close-up showed only bare ground.** Most of the object should already be finished; animate only the last few pieces.

- **Solar panels looked pink, then blinding.** Flat metal mirrors whatever glowing panel it faces. Turn it, or use a dark, rougher material.

## Rendering
- Browser windows that load at the same moment can time out. They start 2.5 s apart, missing frames are retried, and frames are checked before encoding.
- Old frames must not be mixed with new ones. `render.mjs` keeps a fingerprint of the code and timeline, and starts over when it changes.
- Windows may block some Python packages (an application control policy did). Don't work around the protection; use the Node version of the tool, as this project does for all AI models.
- The GPU runs at high load for a few minutes. That is ordinary use and doesn't harm it.
