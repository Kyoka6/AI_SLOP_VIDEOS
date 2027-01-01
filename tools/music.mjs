// node tools/music.mjs <film>
// Writes an original orchestral score for the film's timeline and renders it with recorded instruments
// (MuseScore_General soundfont). Output: build/<film>/stem_*.wav + score.json. Mixing happens in mix.py.
import fs from 'fs';import path from 'path';
import {SpessaSynthProcessor,SoundBankLoader,BasicSoundBank} from 'spessasynth_core';
import {SOUNDFONT,buildDir,loadFilm,readJSON,writeJSON,writeWav,rng,cue} from './lib.mjs';
const slug=process.argv[2],film=loadFilm(slug),B=buildDir(slug),TL=readJSON(path.join(B,'timeline.json'));
const SR=48000,{DUR}=TL,S={...TL.S,...TL.M},cfg=film.music||{};
// ---------------------------------------------------------------- moods
const SC={minor:[0,2,3,5,7,8,10],major:[0,2,4,5,7,9,11]};
// prog: chord roots as scale degrees, one per bar. theme: 8 bars of [beat,length,scale degree]
const THEME_MINOR=[[[0,1.5,0],[1.5,.5,1],[2,1,2],[3,1,4]],[[0,1.5,5],[1.5,.5,4],[2,2,2]],[[0,1.5,4],[1.5,.5,5],[2,1,6],[3,1,4]],[[0,1.5,3],[1.5,.5,2],[2,2,1]],
 [[0,1.5,7],[1.5,.5,6],[2,1,4],[3,1,2]],[[0,1,5],[1,1,4],[2,2,2]],[[0,2,4],[2,2,6]],[[0,1.5,6],[1.5,.5,7],[2,2,8]]];
const THEME_MAJOR=[[[0,1,4],[1,.5,4],[1.5,.5,5],[2,1,4],[3,1,2]],[[0,1.5,1],[1.5,.5,0],[2,1,-1],[3,1,1]],[[0,1,2],[1,.5,2],[1.5,.5,3],[2,1,2],[3,1,0]],[[0,1.5,3],[1.5,.5,2],[2,1,3],[3,1,5]],
 [[0,1,7],[1,.5,7],[1.5,.5,6],[2,1,4],[3,1,2]],[[0,1,4],[1,1,6],[2,2,8]],[[0,1.5,7],[1.5,.5,6],[2,1,5],[3,1,2]],[[0,1,3],[1,1,5],[2,2,7]]];
const MOODS={
 epic:   {mode:'minor',prog:[0,5,2,6],theme:THEME_MINOR,bpm:[116,132],intro:'pulse', color:'bells',  choir:1,  swing:0, last:'major'},
 playful:{mode:'major',prog:[0,4,5,3],theme:THEME_MAJOR,bpm:[118,136],intro:'pizz',  color:'mallets',choir:.55,swing:0, last:'major'},
 wonder: {mode:'major',prog:[0,5,3,4],theme:null,       bpm:[108,126],intro:'music box',color:'celesta',choir:1, swing:0, last:'major'},
 dark:   {mode:'minor',prog:[0,0,5,6],theme:null,       bpm:[108,126],intro:'pulse', color:'none',   choir:1,  swing:0, last:'minor'},
};
const KEYS={C:0,'C#':1,Db:1,D:2,Eb:3,'D#':3,E:4,F:5,'F#':6,Gb:6,G:7,Ab:8,'G#':8,A:9,Bb:10,'A#':10,B:11};
const moodName=cfg.mood||'epic',mood=MOODS[moodName];if(!mood)throw Error(`Unknown mood "${moodName}". Use one of: ${Object.keys(MOODS).join(', ')}`);
const keyName=cfg.key||'D';if(!(keyName in KEYS))throw Error(`Unknown key "${keyName}"`);
const key=KEYS[keyName],scale=SC[mood.mode];
const climax=cue(S,cfg.climax);if(climax==null)throw Error('film.json needs music.climax, such as "blow+0.3"');
const END=Math.max(climax+2,cue(S,cfg.end)??DUR-3.1),tension=(cfg.tension||[]).map(([a,b])=>[cue(S,a),cue(S,b)]);
// ---------------------------------------------------------------- tempo: climax on a downbeat
let best=null;{const mid=(mood.bpm[0]+mood.bpm[1])/2;for(const div of[4,2,1]){for(let n=1;n<400;n++){const bpm=n*div*60/climax;if(bpm<mood.bpm[0]-1e-6||bpm>mood.bpm[1]+1e-6)continue;const c=Math.abs(bpm-mid);if(!best||c<best.c)best={c,bpm}}if(best)break}best??={bpm:mid}}
const bt=60/best.bpm,bar=4*bt,CB=Math.round(climax/bar),t0=climax-CB*bar; // t0: start offset of bar 0 (close to 0)
const EB=Math.max(CB+1,Math.round((END-t0)/bt)/4),endT=t0+EB*bar;          // final chord on a beat
// ---------------------------------------------------------------- instruments
const R=rng(cfg.seed??7),ev={};
const I={ // name: [stem, bank, program, drum?, volume 0-127, pan 0-127]
 basses:['low',50,48,0,112,70],celli:['ost',40,48,0,112,78],violas:['ost',30,48,0,104,54],violins:['ost',20,48,0,104,40],violins2:['ost',25,48,0,100,48],
 pizz:['ost',0,45,0,118,58],marimba:['color',0,12,0,112,76],harp:['color',0,46,0,112,44],celesta:['color',0,8,0,112,76],musicbox:['color',0,10,0,112,64],glock:['color',0,9,0,92,80],bells:['color',0,14,0,92,50],xylo:['color',0,13,0,92,84],
 pad:['harm',0,49,0,108,64],trem:['harm',0,44,0,104,64],choir:['harm',0,52,0,116,64],ooh:['harm',0,53,0,104,64],
 horns:['brass',0,60,0,114,50],trombones:['brass',0,57,0,104,78],trumpet:['brass',0,56,0,92,70],tuba:['low',0,58,0,104,68],
 lead:['lead',20,49,0,122,46],lead2:['lead',20,48,0,112,80],flute:['lead',0,73,0,96,82],
 sbass:['low',0,38,0,96,64],timp:['perc',0,47,0,120,70],taiko:['perc',0,116,0,124,54],bassdrum:['perc',8,116,0,120,64],kit:['perc',0,48,1,112,64],power:['perc',0,16,1,98,64]};
const N=(inst,t,d,note,vel,hum=1)=>{if(t<-.001||t>DUR||!(vel>0))return;const j=hum*(R()-.5)*.014;(ev[inst]??=[]).push([Math.max(0,t+j),0,note,Math.round(Math.min(127,Math.max(1,vel*(1+hum*(R()-.5)*.14))))],[Math.max(.02,t+j+d),1,note,0])};
const CC=(inst,t,c,v)=>(ev[inst]??=[]).push([Math.max(0,t),2,c,Math.round(Math.min(127,Math.max(0,v)))]);
const swell=(inst,a,b,v0,v1)=>{for(let i=0;i<=24;i++)CC(inst,a+(b-a)*i/24,11,v0+(v1-v0)*(i/24)**1.4)};
const deg=(d,oct)=>12*(oct+1)+key+scale[((d%7)+7)%7]+12*Math.floor(d/7);
const fold=(n,lo,hi)=>{while(n<lo)n+=12;while(n>hi)n-=12;return n};
const chord=b=>mood.prog[((b%4)+4)%4];
// Voice leading: pick the chord inversion closest to the last one
let lastV=null;const voicing=(r,lo=52,hi=74)=>{const pcs=[0,2,4].map(k=>deg(r+k,0)%12);let bst=null;for(let s=lo;s<lo+12;s++){if(!pcs.includes(s%12))continue;const v=[s];let n=s;while(v.length<4){n++;if(pcs.includes(n%12))v.push(n)}if(v[3]>hi+4)continue;const c=lastV?v.reduce((a,x,i)=>a+Math.abs(x-lastV[i]),0):Math.abs(v[0]-57);if(!bst||c<bst.c)bst={v,c}}return lastV=bst.v};
const inT=t=>tension.some(([a,b])=>t>=a-.05&&t<b-.05);
// Generated theme for moods without a written one: chord tones on strong beats, neighbours between
const genTheme=()=>{const q=rng((cfg.seed??7)*31+5),rh=[[[0,1.5],[1.5,.5],[2,1],[3,1]],[[0,1],[1,1],[2,2]],[[0,2],[2,1],[3,1]],[[0,1.5],[1.5,.5],[2,2]]];let p=4;return Array.from({length:8},(_,b)=>{const c=chord(b),T=[0,2,4,7,9].map(k=>{let d=(c+k)%7;return[d,d+7]}).flat();return rh[[0,1,0,3,2,1,0,3][b]].map(([s,l])=>{if(s%2===0){const o=T.filter(d=>Math.abs(d-p)<=4&&d>=0&&d<=10&&d!==p);p=o.sort((x,y)=>Math.abs(x-p)-Math.abs(y-p))[Math.floor(q()*Math.min(3,o.length))]??p}else p+=q()<.6?1:-1;p=Math.max(0,Math.min(10,p));return[s,l,p]})})};
const theme=mood.theme||genTheme();
// ---------------------------------------------------------------- arrangement, bar by bar
const b1=Math.max(1,Math.round(CB*.24)),b2=Math.max(b1+1,Math.round(CB*.58)),pre=CB-1; // intro | groove | build | one-bar lift | climax
const OST=[0,0,2,0,4,0,2,0],OST2=[0,4,7,4,9,7,4,2];
for(let b=0;b<EB;b++){
 const T=t0+b*bar,c=chord(b),big=b>=CB,lift=b===pre&&CB>2,lvl=big?1:b/CB,v=voicing(c),cut=Math.min(4,(EB-b)*4);
 const tens=!big&&!lift&&inT(T+.1),play=s=>s<cut;
 const root=fold(deg(c,1),28,40);
 if(tens){ // the "but there is a problem" section: pedal, tremolo, heartbeat
  N('trem',T,bar*1.02,fold(deg(0,4),60,71),58+20*lvl);N('trem',T,bar*1.02,fold(deg(0,4),60,71)+(mood.mode==='minor'?1:3),46+20*lvl);swell('trem',T,T+bar,70,112);
  N('basses',T,bar,fold(deg(0,1),28,40),84);N('celli',T,bar,fold(deg(0,2),38,49),70);
  for(const s of[0,.5,2,2.5])N('bassdrum',T+s*bt,.5,41,s%1?56:88);for(let s=0;s<4;s++)N('pizz',T+(s+.5)*bt,.2,fold(deg([0,1,0,-1][s],4),60,76),62);
  continue}
 if(lift){ // everything thins out and rises into the climax
  N('trem',T,bar*.9,v[1]+12,96);N('trem',T,bar*.9,v[2]+12,92);swell('trem',T,T+bar*.88,48,127);N('choir',T,bar*.88,v[1],92);N('choir',T,bar*.88,v[2],90);swell('choir',T,T+bar*.88,40,127);
  for(let s=0;s<14;s++)N('timp',T+s*bt/4,.2,fold(deg(4,2),40,53),34+s*6.2);for(let s=0;s<14;s++)N('kit',T+s*bt/4,.1,38,22+s*5.4);
  for(let s=0;s<14;s++)N('violins',T+s*bt/4,bt*.2,deg(c+s*.5|0,5),54+s*4);N('basses',T,bar*.85,root,92);continue}
 // low end
 if(b>=b1||big){for(let s=0;s<8;s++)if(play(s/2))N('basses',T+s*bt/2,bt*.42,root+(s===7?12:0),(s%4===0?106:78)*(.72+.28*lvl));if(b>=b2||big)for(let s=0;s<8;s++)if(play(s/2))N('sbass',T+s*bt/2,bt*.4,root,(s%2?74:92)*(big?1:.72))}
 else{N('basses',T,bar*.96,root,66);}
 if(big){N('tuba',T,Math.min(bar*.95,cut*bt),root+12,98)}
 // ostinato
 const os=b>=b2||big?.25:.5,pat=b>=b2||big?OST2:OST,nn=4/os;
 if(mood.intro==='pulse'||b>=b1)for(let s=0;s<nn;s++){if(!play(s*os))continue;const acc=s%(nn/4)===0?1:s%2?.66:.8,n=fold(deg(c+pat[s%8],3),43,67);N('celli',T+s*os*bt,os*bt*.8,n-(n>57?12:0),(54+44*lvl)*acc);if(b>=b1)N('violas',T+s*os*bt,os*bt*.8,n,(48+40*lvl)*acc);if((b>=b2||big)&&s%2===0)N('violins',T+s*os*bt,os*bt*.9,n+12,(44+40*lvl)*acc)}
 if(mood.intro==='pizz'&&!big){for(const s of[0,1,1.5,2,3,3.5])if(play(s))N('pizz',T+s*bt,.3,fold(deg(c+[0,2,4,2,4,7][[0,1,1.5,2,3,3.5].indexOf(s)],4),58,80),s%2?76:92);for(const s of[.5,2.5])N('pizz',T+s*bt,.3,root+24,84)}
 if(mood.intro==='music box'&&!big)for(let s=0;s<8;s++)N(b<b1?'musicbox':'celesta',T+s*bt/2,bt,deg(c+[0,2,4,7,9,7,4,2][s],5),(s%4===0?88:68)*(b>=b2?.9:1));
 // color
 if(mood.color==='mallets'&&b>=b1)for(const s of[0,.75,1.5,2,2.75,3.5])if(play(s))N('marimba',T+s*bt,.3,fold(deg(c+[0,2,4,7,4,2][[0,.75,1.5,2,2.75,3.5].indexOf(s)],4),62,84),s%2?70:88);
 if(mood.color==='mallets'&&big)theme[(b-CB)%8].forEach(([s,l,d])=>{if(play(s))N('xylo',T+s*bt,.3,deg(d,6),78)});
 if(mood.color==='celesta'&&big)for(let s=0;s<16;s++)if(play(s/4))N('celesta',T+s*bt/4,bt*.5,deg(c+[0,2,4,7,9,11,9,7][s%8],5),s%4?58:82);
 if(mood.color==='bells'&&(b===0||big&&(b-CB)%2===0))N('bells',T,3,fold(deg(c,4),58,70),b===0?74:92);
 if(big)theme[(b-CB)%8].forEach(([s,l,d])=>{if(play(s)&&l>=1)N('glock',T+s*bt,1,deg(d,6),54)});
 // harmony
 const pv=b<b1?50:62+34*lvl;v.slice(0,b<b1?3:4).forEach(n=>N('pad',T,Math.min(bar*1.03,cut*bt),n,pv));
 if(b>=b2||big)v.slice(1).forEach(n=>N('choir',T,Math.min(bar*1.02,cut*bt),fold(n,55,74),(big?104:70)*mood.choir));
 if(b>=b2&&!big)v.slice(0,3).forEach(n=>N('horns',T,bar*.95,fold(n,48,65),74+20*lvl));
 if(big){v.slice(0,3).forEach(n=>{N('trombones',T,Math.min(bar*.5,cut*bt),fold(n,45,62),100)});if(play(2))v.slice(0,3).forEach(n=>N('trombones',T+2*bt,Math.min(bar*.45,cut*bt),fold(n,45,62),92));if(play(3.5))v.slice(0,3).forEach(n=>N('trombones',T+3.5*bt,bt*.4,fold(n,45,62),88))}
 // theme: hinted quietly in the groove, stated fully at the climax
 if(big)theme[(b-CB)%8].forEach(([s,l,d])=>{if(!play(s))return;const L=Math.min(l,cut-s)*bt*.97;N('lead',T+s*bt,L,deg(d,5),112);N('lead2',T+s*bt,L,deg(d,4),100);N('horns',T+s*bt,L,fold(deg(d,4),53,74),108);N('trumpet',T+s*bt,L*.9,deg(d,4),88)});
 else if(b>=b1)theme[(b-b1)%8].forEach(([s,l,d])=>N(b<b2?'flute':'lead',T+s*bt,l*bt*.95,deg(d,b<b2?5:4),b<b2?60:78));
 // percussion
 if(b>=b1||big){const P=big?[[0,1],[.75,.6],[1.5,.7],[2,.95],[2.75,.6],[3,.75],[3.5,.7],[3.75,.6]]:b>=b2?[[0,1],[1.5,.66],[2,.9],[3,.6],[3.5,.7]]:[[0,1],[1.5,.6],[2.5,.7]];for(const[s,a]of P)if(play(s)){N('taiko',T+s*bt,.6,s===0?41:45,(72+50*lvl)*a);if(a>.85)N('bassdrum',T+s*bt,.8,40,(66+46*lvl)*a)}}
 if(b>=b2||big){for(let s=0;s<8;s++)if(play(s/2))N('kit',T+s*bt/2,.1,38,(s%4===2?92:38+R()*16)*(big?1:.66));for(let s=0;s<(big?16:8);s++){const q=s*(big?.25:.5);if(play(q))N('power',T+q*bt,.05,42,(s%4===0?60:38)*(big?1:.7))}}
 if(big){for(const s of[1,3])if(play(s))N('power',T+s*bt,.2,40,92);if((b-CB)%4===0)N('kit',T,2,49,(b===CB?122:88));if(b===CB)N('kit',T,2,57,112);if(play(3)&&(b-CB)%2===1)for(let s=0;s<4;s++)N('timp',T+(3+s/4)*bt,.3,fold(deg(4,2),40,53),70+s*12);N('timp',T,1,fold(deg(c,2),40,53),108)}
 if([b1,b2].includes(b)&&!big)N('kit',T,2,49,70);
}
// harp run into the climax, then a real ending: cadence chord that rings out
if(CB>2)for(let i=0;i<14;i++)N('harp',climax-.62+i*.042,1,deg(i,4),58+i*3);
{const maj=mood.last==='major',r=key,T=endT,tri=maj?[0,4,7]:[0,3,7],L=3;
 for(let i=0;i<9;i++)N('harp',T-.02+i*.035,3,60+r-12+tri[i%3]+12*Math.floor(i/3),86,0);
 for(const o of[36,48])N('basses',T,L,fold(r+o-12,28,o===36?40:52),104,0);N('tuba',T,L,fold(r+24,34,45),96,0);N('timp',T,1.5,fold(r+36,40,53),118,0);N('bassdrum',T,1,40,116,0);N('taiko',T,1,41,116,0);N('kit',T,2,49,96,0);N('bells',T,3,60+r,90,0);N('glock',T,2,84+r,70,0);
 for(const k of tri){N('pad',T,L,fold(48+r+k,48,60),104,0);N('pad',T,L,fold(60+r+k,60,72),100,0);N('choir',T,L,fold(60+r+k,58,70),108,0);N('horns',T,L,fold(48+r+k,50,62),106,0);N('trombones',T,L*.8,fold(48+r+k,45,57),92,0)}
 N('lead',T,L,72+r,108,0);N('trumpet',T,L*.7,fold(60+r+7,64,76),84,0);for(const i of['pad','choir','horns','lead','trombones','basses','trumpet'])swell(i,T+.35,T+2.9,124,26)}
// ---------------------------------------------------------------- render each stem
const b=fs.readFileSync(SOUNDFONT);await BasicSoundBank.ready;const bank=SoundBankLoader.fromArrayBuffer(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
const len=Math.ceil(DUR*SR),stems=[...new Set(Object.keys(ev).map(i=>I[i][0]))],info={};
for(const st of stems){
 const names=Object.keys(ev).filter(i=>I[i][0]===st),syn=new SpessaSynthProcessor(SR,{effectsEnabled:false,eventsEnabled:false,maxBufferSize:128});await syn.ready;syn.soundBankManager.addSoundBank(bank,'main');
 const chan=names.map((_,i)=>i>=9?i+1:i),all=[];let need=Math.max(...chan)+1;
 names.forEach((n,i)=>{const ch=I[n][3]?9:chan[i];if(I[n][3]&&names.slice(0,i).some(m=>I[m][3]))all.ch2=true;ev[n].forEach(e=>all.push([...e,ch,n]))});
 // two drum kits in one stem need two renders: give each kit its own pass
 const passes=names.filter(n=>I[n][3]).length>1?[names.filter(n=>n!=='power'),['power']]:[names];const L=new Float32Array(len),Rr=new Float32Array(len);
 for(const ps of passes){const sy=passes.length>1?new SpessaSynthProcessor(SR,{effectsEnabled:false,eventsEnabled:false,maxBufferSize:128}):syn;if(sy!==syn){await sy.ready;sy.soundBankManager.addSoundBank(bank,'main')}
  names.forEach((n,i)=>{if(!ps.includes(n))return;const[,bk,pg,dr,vol,pan]=I[n],ch=dr?9:chan[i];if(!dr)sy.controllerChange(ch,0,bk);sy.programChange(ch,pg);sy.controllerChange(ch,7,vol);sy.controllerChange(ch,10,pan);sy.controllerChange(ch,11,120)});
  const q=all.filter(e=>ps.includes(e[5])).sort((x,y)=>x[0]-y[0]||y[1]-x[1]);let k=0;
  for(let s=0;s<len;s+=128){const n=Math.min(128,len-s);while(k<q.length&&q[k][0]*SR<s+64){const[,ty,a,v,ch]=q[k++];ty===0?sy.noteOn(ch,a,v):ty===1?sy.noteOff(ch,a):sy.controllerChange(ch,a,v)}
   const l=new Float32Array(n),r=new Float32Array(n);sy.process(l,r,0,n);for(let i=0;i<n;i++){L[s+i]+=l[i];Rr[s+i]+=r[i]}}}
 let pk=0,rm=0;for(let i=0;i<len;i++){pk=Math.max(pk,Math.abs(L[i]),Math.abs(Rr[i]));rm+=L[i]*L[i]+Rr[i]*Rr[i]}
 if(!(pk>1e-4))throw Error(`Stem ${st} is silent`);info[st]={peak:+pk.toFixed(3),rms:+Math.sqrt(rm/len/2).toFixed(4)};writeWav(path.join(B,`stem_${st}.wav`),[L,Rr],SR)}
writeJSON(path.join(B,'score.json'),{mood:moodName,key:keyName,mode:mood.mode,bpm:+best.bpm.toFixed(2),beat:bt,bar,t0,climax,climaxBar:CB,grooveAt:t0+b1*bar,buildAt:t0+b2*bar,liftAt:t0+pre*bar,end:endT,tension,stems,info});
console.log(`music: ${keyName} ${mood.mode}, ${best.bpm.toFixed(1)} bpm, climax at ${climax.toFixed(2)}s = bar ${CB} (off by ${(Math.abs(t0)*1000).toFixed(0)} ms), ending ${endT.toFixed(2)}s`);console.log(info);
