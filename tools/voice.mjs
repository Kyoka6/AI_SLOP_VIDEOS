// node tools/voice.mjs <film> [--takes N] [--redo 3,5]
// Speaks the script with Chatterbox (local, MIT), several takes per sentence. Each take is transcribed back with
// Whisper, which gives word timings and proves the words are right; the best take wins.
// Output: build/<film>/voice/*.wav + voice.json. Takes are cached, so re-runs only redo changed sentences.
import fs from 'fs';import path from 'path';import os from 'os';import crypto from 'crypto';import {spawn} from 'child_process';
import {ROOT,MODELS,loadFilm,buildDir,readJSON,writeJSON,readWav,writeWav} from './lib.mjs';
import {TTS,ASR,ensureModels} from './models.mjs';
const args=process.argv.slice(2),slug=args[0],opt=k=>{const i=args.indexOf('--'+k);return i<0?null:args[i+1]};
const film=loadFilm(slug),v={ref:'fenrir',exaggeration:.7,temperature:.75,pace:3.1,takes:3,...film.voice},B=buildDir(slug),OUT=path.join(B,'voice'),TK=path.join(B,'takes');
const takes=+(opt('takes')||v.takes),SR=24000,refFile=path.join(ROOT,'voices',v.ref+'.wav');if(!fs.existsSync(refFile))throw Error(`No voice at voices/${v.ref}.wav`);
const chunks=s=>s.split('|').map(x=>x.trim()).filter(Boolean);
// ---- sentences: lines are spoken together until . ! or ? so the melody of the sentence survives the cuts
const sents=[];{let cur=null;film.lines.forEach((l,i)=>{cur??={lines:[]};cur.lines.push(i);const t=chunks(l.say).join(' ');if(/[.!?]["”]?$/.test(t)||i===film.lines.length-1){sents.push(cur);cur=null}})}
for(const s of sents){s.caps=s.lines.map(i=>chunks(film.lines[i].say));s.text=s.caps.flat().join(' ').replace(/\s+/g,' ');s.words=s.text.split(' ');
  const pr=v.pronounce||{};s.spoken=s.words.map(w=>{const m=/^(\W*)(.*?)(\W*)$/.exec(w);return m[2] in pr?m[1]+pr[m[2]]+m[3]:w}).join(' ');
  if(s.words.length>42)throw Error(`Sentence too long for one breath (${s.words.length} words, limit 42): "${s.text}"`);
  s.key=crypto.createHash('sha1').update(JSON.stringify([s.spoken,v.exaggeration,v.temperature,crypto.createHash('sha1').update(fs.readFileSync(refFile)).digest('hex'),3])).digest('hex').slice(0,12)}
const redo=new Set((opt('redo')||'').split(',').filter(Boolean).map(Number));
if(redo.size&&!process.env.VOICE_JOB)for(const i of redo)for(const f of fs.existsSync(TK)?fs.readdirSync(TK):[])if(f.startsWith(sents[i]?.key+'_'))fs.rmSync(path.join(TK,f)); // only this film's own cached takes
const seedOf=(s,k)=>parseInt(s.key.slice(0,6),16)%1e6+k*101+(film.voice?.seed||0)+(redo.size?Date.now()%1e5:0);
const jobs=sents.flatMap((s,i)=>Array.from({length:takes},(_,k)=>({i,k,file:path.join(TK,`${s.key}_${k}.wav`)}))).filter(j=>!fs.existsSync(j.file));

if(process.env.VOICE_JOB){ // ---------------- worker: generate takes
  const {AutoProcessor,ChatterboxModel,Tensor,env,random}=await import('@huggingface/transformers');env.localModelPath=MODELS;env.allowRemoteModels=false;
  const list=JSON.parse(process.env.VOICE_JOB),th=+process.env.VOICE_THREADS||4,P=await AutoProcessor.from_pretrained(TTS);
  const M=await ChatterboxModel.from_pretrained(TTS,{dtype:{embed_tokens:'fp32',speech_encoder:'fp32',language_model:'q4',conditional_decoder:'fp32'},device:'cpu',session_options:{intraOpNumThreads:th}});
  const ref=readWav(refFile);if(ref.sr!==SR)throw Error(`voices/${v.ref}.wav must be ${SR} Hz`);const sp=await M.encode_speech(new Tensor('float32',ref.data,[1,ref.data.length]));
  for(const j of list){const s=sents[j.i],t0=Date.now();random.seed(seedOf(s,j.k));
    const ex=Math.max(.3,v.exaggeration+[0,.08,-.08][j.k%3]);
    const w=await M.generate({...(await P(s.spoken)),audio_features:sp.audio_features,audio_tokens:sp.audio_tokens,speaker_embeddings:sp.speaker_embeddings,speaker_features:sp.speaker_features,exaggeration:ex,max_new_tokens:Math.min(900,90+s.words.length*22),repetition_penalty:1.2,do_sample:true,temperature:v.temperature,top_k:60});
    writeWav(j.file+'.tmp',[w.data],SR);fs.renameSync(j.file+'.tmp',j.file);console.log(`  sentence ${j.i} take ${j.k}: ${(w.data.length/SR).toFixed(1)}s of speech in ${((Date.now()-t0)/1e3).toFixed(0)}s`)}
  process.exit(0)}

await ensureModels();fs.mkdirSync(TK,{recursive:true});fs.mkdirSync(OUT,{recursive:true});
if(jobs.length){const n=Math.max(1,Math.min(3,Math.floor(os.freemem()/4.5e9),Math.ceil(jobs.length/2))),th=Math.max(2,Math.floor(os.availableParallelism()*.8/n));
  console.log(`voice: ${sents.length} sentences, ${jobs.length} takes to record with ${n} worker(s); loading takes about 2 minutes`);
  jobs.sort((a,b)=>sents[b.i].words.length-sents[a.i].words.length);
  await Promise.all(Array.from({length:n},(_,w)=>new Promise((ok,no)=>{const c=spawn(process.execPath,[process.argv[1],...args],{stdio:['ignore','inherit','inherit'],env:{...process.env,VOICE_JOB:JSON.stringify(jobs.filter((_,i)=>i%n===w)),VOICE_THREADS:String(th)}});c.on('exit',x=>x?no(Error('A voice worker failed (see the message above)')):ok())})))}

// ---------------- listen back: timings, accuracy, pitch
const {pipeline,env}=await import('@huggingface/transformers');env.localModelPath=MODELS;env.allowRemoteModels=false;
const asr=await pipeline('automatic-speech-recognition',ASR,{dtype:'fp32',device:'cpu'});
const ONES='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '),TENS='x x twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const num=n=>n<20?ONES[n]:n<100?TENS[n/10|0]+(n%10?' '+ONES[n%10]:''):n<1000?ONES[n/100|0]+' hundred'+(n%100?' '+num(n%100):''):n<1e6?num(n/1000|0)+' thousand'+(n%1000?' '+num(n%1000):''):n<1e9?num(n/1e6|0)+' million'+(n%1e6?' '+num(n%1e6):''):n<1e12?num(n/1e9|0)+' billion'+(n%1e9?' '+num(n%1e9):''):String(n);
const UNIT={km:'kilometers',kg:'kilograms',mph:'miles per hour',m:'meters',ok:'okay'};
const norm=w=>w.toLowerCase().replace(/(\d),(?=\d{3})/g,'$1').replace(/%/g,' percent').replace(/\d+/g,d=>' '+num(+d)+' ').replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean).flatMap(x=>(UNIT[x]||x).split(' '));
// Whisper splits "16,000" into two words: join them again
const joinNumbers=h=>h.reduce((o,c)=>{const p=o.at(-1);if(p&&/\d$/.test(p.text.trim())&&/^\s?,?\d{3}\b/.test(c.text)){p.text+=c.text.trim();p.b=c.b}else o.push({...c});return o},[]);
const like=(a,b)=>{if(a===b)return 0;const m=Array.from({length:a.length+1},(_,i)=>[i,...Array(b.length).fill(0)]);for(let j=0;j<=b.length;j++)m[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]!==b[j-1]));return Math.min(1,m[a.length][b.length]/Math.max(a.length,b.length)*1.4)};
function align(script,heard){ // edit distance over words -> time for every script word
  const A=script.flatMap((w,i)=>norm(w).map(x=>({x,i}))),H=heard.flatMap(h=>{const p=norm(h.text);return p.map((x,k)=>({x,a:h.a+(h.b-h.a)*k/p.length,b:h.a+(h.b-h.a)*(k+1)/p.length}))});
  const n=A.length,m=H.length,D=Array.from({length:n+1},(_,i)=>{const r=new Float32Array(m+1);r[0]=i;return r});for(let j=0;j<=m;j++)D[0][j]=j;
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)D[i][j]=Math.min(D[i-1][j-1]+like(A[i-1].x,H[j-1].x),D[i-1][j]+1,D[i][j-1]+1);
  const at=Array(script.length).fill(null);let i=n,j=m,bad=0;const miss=[];while(i>0||j>0){const c=i>0&&j>0?like(A[i-1].x,H[j-1].x):9;if(i>0&&j>0&&Math.abs(D[i][j]-D[i-1][j-1]-c)<1e-3){if(c>.5){bad++;miss.push(`${A[i-1].x}→${H[j-1].x}`)}const q=at[A[i-1].i];at[A[i-1].i]=q?{a:H[j-1].a,b:q.b}:{a:H[j-1].a,b:H[j-1].b};i--;j--}else if(i>0&&Math.abs(D[i][j]-D[i-1][j]-1)<1e-3){bad++;miss.push(`${A[i-1].x} missing`);i--}else{bad++;miss.push(`extra ${H[j-1].x}`);j--}}
  return{at,bad,miss,n}}
function pitch(x,sr){const d=4,s=sr/d,y=new Float32Array(x.length/d|0);for(let i=0;i<y.length;i++)y[i]=(x[i*d]+x[i*d+1]+x[i*d+2]+x[i*d+3])/4;const W=.05*s|0,P=[];for(let o=0;o+2*W<y.length;o+=.02*s|0){let e=0;for(let i=0;i<W;i++)e+=y[o+i]**2;if(e/W<4e-4)continue;let bk=0,bc=0;for(let k=s/320|0;k<s/80;k++){let c=0,f=0;for(let i=0;i<W;i++){c+=y[o+i]*y[o+i+k];f+=y[o+i+k]**2}c/=Math.sqrt(e*f)+1e-9;if(c>bc){bc=c;bk=k}}if(bc>.75)P.push(s/bk)}P.sort((a,b)=>a-b);return P.length?{med:P[P.length>>1],range:12*Math.log2(P[P.length*.9|0]/P[P.length*.1|0])}:{med:0,range:0}}
const env10=(x,sr)=>{const h=sr/100|0,e=[];for(let i=0;i+h<=x.length;i+=h){let s=0;for(let k=0;k<h;k++)s+=x[i+k]**2;e.push(Math.sqrt(s/h))}return e};
const all=[];
for(let i=0;i<sents.length;i++)for(let k=0;k<takes;k++){const s=sents[i],f=path.join(TK,`${s.key}_${k}.wav`),{data,sr}=readWav(f),n=Math.floor(data.length*16000/sr),x=new Float32Array(n);for(let q=0;q<n;q++){const p=q*sr/16000,j=p|0;x[q]=data[j]+(data[Math.min(j+1,data.length-1)]-data[j])*(p-j)}
  const r=await asr(x,{return_timestamps:'word'}),h=joinNumbers(r.chunks.map(c=>({text:c.text,a:c.timestamp[0],b:c.timestamp[1]??c.timestamp[0]+.25}))),al=align(s.words,h),e=env10(data,sr),pk=Math.max(...e),p=pitch(data,sr);
  const A=al.at;for(let q=0;q<A.length;q++)if(!A[q]){let l=q-1,g=q+1;while(l>=0&&!A[l])l--;while(g<A.length&&!A[g])g++;const a=l>=0?A[l].b:0,b=g<A.length?A[g].a:data.length/sr;const c=a+(b-a)*(q-l)/(g-l);A[q]={a:c,b:c+.1}}
  // true start and end of speech, from the sound itself
  const thr=Math.max(.012,pk*.05);let lo=e.findIndex(z=>z>thr);const lw=A.at(-1).b;let hi=Math.min(e.length-1,Math.round((lw+.45)*100));while(hi>0&&e[hi]<thr)hi--;for(let q=Math.round(lw*100);q<hi;q++)if(e.slice(q,q+12).every(z=>z<thr)){hi=q;break}
  const a=Math.max(0,lo/100-.03),b=Math.min(data.length/sr,hi/100+.10);let gap=0;for(let q=1;q<A.length;q++)gap=Math.max(gap,A[q].a-A[q-1].b);const pace=s.words.length/(b-a);
  all.push({i,k,f,A,a,b,bad:al.bad,miss:al.miss,n:al.n,pace,gap,cut:e.at(-1)>pk*.3?1:0,...p})}
const mids=all.filter(t=>!t.bad).map(t=>t.med).sort((a,b)=>a-b),mid=v.pitch||mids[mids.length>>1]||170,lines=[],report=[];
for(const s of sents){const i=sents.indexOf(s);let T=all.filter(t=>t.i===i);
  for(const t of T)t.score=t.bad*6+t.cut*8+Math.abs(t.pace-v.pace)*1.2+Math.abs(12*Math.log2(t.med/mid))*.8+Math.max(0,9-t.range)*.7+Math.max(0,t.gap-.55)*4;
  T.sort((x,y)=>x.score-y.score);const t=T[0],name=`s${i}.wav`;fs.copyFileSync(t.f,path.join(OUT,name));report.push({sentence:i,take:t.k,text:s.text,wrong:t.miss,pace:+t.pace.toFixed(2),pitch:Math.round(t.med),range:+t.range.toFixed(1)});
  // cut between lines at the quietest moment of the pause
  const{data,sr}=readWav(t.f),e=env10(data,sr);let w=0,prev=t.a;s.lines.forEach((li,q)=>{const caps=s.caps[q],st=[];const first=w;for(const c of caps){st.push(t.A[w].a);w+=c.split(/\s+/).length}
    let end=t.b;if(q<s.lines.length-1){const nx=t.A[w].a,pv=t.A[w-1].a;let b=nx,m=9;for(let z=Math.max(pv+.1,nx-.35);z<nx+.06;z+=.01){const u=(e[Math.round(z*100)]??0)+(e[Math.round(z*100)+1]??0);if(u<m){m=u;b=z+.01}}end=b}
    lines[li]={wav:name,a:+prev.toFixed(3),b:+end.toFixed(3),caps,st:st.map((z,y)=>+Math.max(prev,z-.03).toFixed(3)),endsSentence:q===s.lines.length-1};prev=end})}
writeJSON(path.join(B,'voice.json'),{voice:v,lines,report});
console.log('voice:');for(const r of report)console.log(`  ${r.wrong.length?'CHECK':'ok   '} #${r.sentence} take ${r.take} ${r.pace} words/s ${r.pitch}Hz range ${r.range}st  ${r.text}${r.wrong.length?`   [heard: ${r.wrong.join(', ')}]`:''}`);
if(report.some(r=>r.wrong.length))console.log('Some words were heard differently. That can be a spelling difference; if it sounds wrong, run again with --redo <numbers>, or reword.');
