// node tools/draft.mjs <film>: estimates the timing from the script alone, so shots can be built before the voice is recorded.
// The real voice replaces it as soon as tools/voice.mjs has run.
import fs from 'fs';import path from 'path';import {loadFilm,buildDir,readJSON,writeJSON} from './lib.mjs';import {runNode} from './py.mjs';
const slug=process.argv[2],F=loadFilm(slug),f=path.join(buildDir(slug),'voice.json');
if(fs.existsSync(f)&&!readJSON(f).draft){console.log('The voice is already recorded, so its real timing is used. To see an estimate for a changed script, record again.');process.exit(runNode('tools/timeline.mjs',slug))}
const lines=F.lines.map(l=>{const caps=l.say.split('|').map(x=>x.trim()).filter(Boolean);let x=.03;const st=caps.map(c=>{const a=x;x+=c.split(/\s+/).reduce((s,w)=>s+.14+.035*w.replace(/\W/g,'').length,0)+(/[,.!?]$/.test(c)?.16:0);return a});return{wav:'draft.wav',a:0,b:x+.06,caps,st,endsSentence:/[.!?]["”]?$/.test(caps.at(-1))}});
writeJSON(f,{draft:true,lines,report:[]});process.exit(runNode('tools/timeline.mjs',slug));
