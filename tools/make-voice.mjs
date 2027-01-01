// node tools/make-voice.mjs <name> <kokoro voice> [speed]: makes a synthetic reference voice at voices/<name>.wav
// Voices: am_fenrir am_puck am_michael am_adam am_onyx bm_george bm_fable af_heart af_bella af_nicole bf_emma ...
import fs from 'fs';import path from 'path';import {ROOT,writeWav} from './lib.mjs';import {KokoroTTS} from 'kokoro-js';
const [,,name,voice,speed='1.05']=process.argv;if(!/^[a-z0-9_-]+$/.test(name||'')||!voice)throw Error('Usage: node tools/make-voice.mjs <name> <kokoro voice>');
const out=path.join(ROOT,'voices',name+'.wav');if(fs.existsSync(out))throw Error(`voices/${name}.wav already exists`);
const tts=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX-timestamped',{dtype:'fp32',device:'cpu'});
const a=await tts.generate("Okay, so here's the crazy part. Nobody has ever tried this before, and honestly? You can see why! It takes ten thousand engines, a whole lot of steel, and one very, very big button.",{voice,speed:+speed});
writeWav(out,[a.audio],24000);console.log(`voices/${name}.wav, ${(a.audio.length/24000).toFixed(1)}s. Use it with "voice": {"ref": "${name}"}`);
