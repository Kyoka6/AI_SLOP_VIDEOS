// npm run film -- <film> [--from voice|timeline|music|mix|render|encode] [--to step] [--workers 3]
// Runs every step in order and stops at the first problem. Finished voice takes and frames are reused.
import {loadFilm} from './lib.mjs';import {runNode,runPy} from './py.mjs';
const A=process.argv.slice(2),slug=A[0],opt=(k,d)=>{const i=A.indexOf('--'+k);return i<0?d:A[i+1]};loadFilm(slug);
const steps={voice:()=>runNode('tools/voice.mjs',slug),timeline:()=>runNode('tools/timeline.mjs',slug),music:()=>runNode('tools/music.mjs',slug),mix:()=>runPy('tools/mix.py',slug),render:()=>runNode('tools/render.mjs',slug,'final','--workers',opt('workers','3')),encode:()=>runPy('tools/encode.py',slug)};
const N=Object.keys(steps),a=N.indexOf(opt('from','voice')),b=N.indexOf(opt('to','encode'));if(a<0||b<a)throw Error('Steps are: '+N.join(', '));
for(const s of N.slice(a,b+1)){const t=Date.now();console.log(`\n== ${s}`);const c=steps[s]();if(c){console.error(`\nSTOPPED at "${s}". Fix the problem above, then run: npm run film -- ${slug} --from ${s}`);process.exit(1)}console.log(`   (${((Date.now()-t)/1000).toFixed(0)}s)`)}
