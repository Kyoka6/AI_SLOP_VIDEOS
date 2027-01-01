// node tools/timeline.mjs <film>: turns the recorded voice + film.json into build/<film>/timeline.json
//   S    shot name -> start time (plus "end")      M  named moments ("marks")
//   VO   voice clips to place                      CAPS  captions      DUR  film length
import path from 'path';import {loadFilm,buildDir,readJSON,writeJSON} from './lib.mjs';
const slug=process.argv[2],F=loadFilm(slug),B=buildDir(slug),V=readJSON(path.join(B,'voice.json'));
if(V.lines.length!==F.lines.length)throw Error('The script changed after the voice was recorded. Run: node tools/voice.mjs '+slug);
const cp=s=>s.split('|').map(x=>x.trim()).filter(Boolean);
F.lines.forEach((l,i)=>{if(cp(l.say).join('|')!==V.lines[i].caps.join('|'))throw Error(`Line ${i} ("${l.say}") is not what was recorded. Run: node tools/voice.mjs ${slug}`)});
const hot=new Set((F.hot||[]).map(s=>s.toLowerCase())),clean=s=>s.replace(/[.,;:!?]+$/,''),S={},M={},VO=[],CAPS=[],at={};let t=F.start??.12,last=null;
V.lines.forEach((l,i)=>{const c=F.lines[i],L=t-l.a;VO.push({wav:l.wav,a:l.a,b:l.b,t:+t.toFixed(4)});
  if(c.shot){if(c.shot in S||c.shot==='end')throw Error(`Shot name "${c.shot}" is used twice (or is "end")`);S[c.shot]=i?Math.max(0,t-(c.lead??.1)):0;last=c.shot}else if(!i)throw Error('The first line needs a "shot"');
  l.caps.forEach((s,j)=>{const a=L+l.st[j],e=j+1<l.caps.length?L+l.st[j+1]:L+l.b+.12;CAPS.push({t:a,e,s:clean(s),hot:hot.has(clean(s).toLowerCase())});(at[c.shot??`line${i}`]??=[]).push(a)});
  t=L+l.b+(c.gap||0)+(l.endsSentence?.26:.02)});
for(let i=0;i+1<CAPS.length;i++)CAPS[i].e=Math.min(CAPS[i].e,CAPS[i+1].t);
const when=(n,v)=>{if(typeof v==='number')return v;const m=/^(\w+):(\d+)\s*([+-]\s*[\d.]+)?$/.exec(v);if(!m||!at[m[1]]||!(+m[2] in at[m[1]]))throw Error(`"${n}": "${v}" must look like "shot:captionNumber+seconds", captions count from 0. Known: ${Object.entries(at).map(([k,a])=>`${k}:0-${a.length-1}`).join(', ')}`);return at[m[1]][+m[2]]+(m[3]?+m[3].replace(/\s/g,''):0)};
for(const[n,v]of Object.entries(F.shots||{})){if(n in S)throw Error(`Shot "${n}" is defined twice`);S[n]=when(n,v)}for(const[n,v]of Object.entries(F.marks||{}))M[n]=when(n,v);
const DUR=Math.round((VO.at(-1).t+VO.at(-1).b-VO.at(-1).a+(F.hold??2.5))*30)/30,so=Object.fromEntries(Object.entries(S).sort((a,b)=>a[1]-b[1]));so.end=DUR;
const k=Object.keys(so);for(let i=0;i+1<k.length;i++){const d=so[k[i+1]]-so[k[i]];if(d<.45)console.log(`  CHECK shot "${k[i]}" lasts only ${d.toFixed(2)}s`);if(d>7&&i+2<k.length)console.log(`  CHECK shot "${k[i]}" lasts ${d.toFixed(1)}s, which is slow for this style`)}
writeJSON(path.join(B,'timeline.json'),{S:so,M,VO,CAPS,DUR});
console.log(`timeline: ${DUR.toFixed(2)}s, ${k.length-1} shots, ${CAPS.length} captions`);console.log('  '+k.map(n=>`${n} ${so[n].toFixed(2)}`).join('  '));
