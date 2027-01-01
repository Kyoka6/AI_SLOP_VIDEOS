// Shared helpers for the tools. Everything runs from the repo root, whatever folder it was called from.
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
export const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
process.chdir(ROOT);
export const MODELS=path.join(ROOT,'.cache','models');
export const SOUNDFONT=path.join(ROOT,'.cache','soundfont','MuseScore_General.sf3');
export const filmDir=s=>path.join(ROOT,'films',s), buildDir=s=>path.join(ROOT,'build',s);
export const readJSON=f=>{try{return JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))}catch(e){throw Error(`${path.relative(ROOT,f)}: ${e.message}`)}};
export const writeJSON=(f,o)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,JSON.stringify(o,null,1))};
export function loadFilm(slug){
  if(!slug||!/^[a-z0-9_-]+$/.test(slug))throw Error('Give the film folder name, such as: earth-snow-globe');
  const f=path.join(filmDir(slug),'film.json');if(!fs.existsSync(f))throw Error(`No film at films/${slug}/film.json`);
  return readJSON(f)}
// 32-bit float WAV. chans = array of Float32Array (1 or 2 channels)
export function writeWav(file,chans,sr){
  const n=chans[0].length,c=chans.length,b=Buffer.alloc(44+n*c*4);
  b.write('RIFF',0);b.writeUInt32LE(36+n*c*4,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(3,20);b.writeUInt16LE(c,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*c*4,28);b.writeUInt16LE(c*4,32);b.writeUInt16LE(32,34);b.write('data',36);b.writeUInt32LE(n*c*4,40);
  const f=new Float32Array(b.buffer.slice(b.byteOffset+44,b.byteOffset+44+n*c*4));for(let i=0;i<n;i++)for(let k=0;k<c;k++)f[i*c+k]=chans[k][i];
  Buffer.from(f.buffer).copy(b,44);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,b)}
// Reads mono or stereo PCM16/float32 WAV, returns {data (first channel), sr}
export function readWav(file){
  const b=fs.readFileSync(file);let p=12,ch=1,sr=0,bits=16,fmt=1;
  while(p+8<=b.length){const id=b.toString('latin1',p,p+4),n=b.readUInt32LE(p+4);
    if(id==='fmt '){fmt=b.readUInt16LE(p+8);ch=b.readUInt16LE(p+10);sr=b.readUInt32LE(p+12);bits=b.readUInt16LE(p+22)}
    if(id==='data'){const s=bits/8*ch,N=Math.floor(Math.min(n,b.length-p-8)/s),o=new Float32Array(N);
      for(let i=0;i<N;i++)o[i]=bits===32?b.readFloatLE(p+8+i*s):b.readInt16LE(p+8+i*s)/32768;return{data:o,sr}}
    p+=8+n+(n&1)}
  throw Error('Not a WAV file: '+file)}
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// "shot", "shot+0.5" or a plain number -> seconds
export function cue(S,v){if(v==null)return null;if(typeof v==='number')return v;const m=/^([\w]+)\s*([+-]\s*[\d.]+)?$/.exec(v.trim());
  if(!m||!(m[1] in S))throw Error(`Unknown time "${v}". Use a shot name, such as "blow" or "blow+0.3". Shots: ${Object.keys(S).join(', ')}`);
  return S[m[1]]+(m[2]?+m[2].replace(/\s/g,''):0)}
