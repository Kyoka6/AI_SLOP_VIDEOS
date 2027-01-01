// Renders frames in headless Chrome.
//   node tools/render.mjs <film> preview [shot:0.5,shot:0.9,12.3] [--width 540] [--samples 4]   -> build/<film>/preview/*.jpg + preview.jpg
//   node tools/render.mjs <film> final [--workers 3] [--samples 12] [--fresh]                    -> build/<film>/frames/*.jpg (resumes)
import http from 'http';import fs from 'fs';import path from 'path';import crypto from 'crypto';import puppeteer from 'puppeteer-core';
import {ROOT,buildDir,filmDir,readJSON} from './lib.mjs';
const A=process.argv.slice(2),slug=A[0],mode=A[1]||'preview',opt=(k,d)=>{const i=A.indexOf('--'+k);return i<0?d:A[i+1]},has=k=>A.includes('--'+k);
const B=buildDir(slug),TLF=path.join(B,'timeline.json'),TL=readJSON(TLF),final=mode==='final',FPS=30;
import {findChrome} from './chrome.mjs';
const chrome=findChrome();if(!chrome)throw Error('Chrome or Edge was not found. Install Chrome, or set CHROME_PATH.');
const W=+opt('width',final?1080:540),K=+opt('samples',final?12:4),out=path.join(B,final?'frames':'preview');
if(W%2||Math.round(W*16/9)%2)throw Error('Choose a width whose height is even, such as 1080, 720, 540 or 360');
fs.mkdirSync(out,{recursive:true});const good=f=>{try{const s=fs.statSync(f).size;if(s<2000)return false;const h=fs.openSync(f),b=Buffer.alloc(2);fs.readSync(h,b,0,2,s-2);fs.closeSync(h);return b[0]===0xff&&b[1]===0xd9}catch{return false}};
// frames from older code or an older timeline must never be mixed into a new film
const src=[TLF,...['engine',path.relative(ROOT,filmDir(slug))].flatMap(d=>fs.readdirSync(path.join(ROOT,d),{recursive:true}).filter(f=>/\.(js|html)$/.test(f)).sort().map(f=>path.join(ROOT,d,f)))];
const stamp=crypto.createHash('sha1').update(src.map(f=>fs.readFileSync(f)).reduce((a,b)=>Buffer.concat([a,b]),Buffer.from(`${W},${K}`))).digest('hex'),sf=path.join(B,'frames.stamp');
if(!final||has('fresh')||!fs.existsSync(sf)||fs.readFileSync(sf,'utf8')!==stamp)for(const f of fs.readdirSync(out))if(/^[\w.-]+\.jpg$/.test(f))fs.rmSync(path.join(out,f));if(final)fs.writeFileSync(sf,stamp);
const at=s=>{const m=/^(\w+):([\d.]+)$/.exec(s);if(!m){if(isNaN(+s))throw Error(`"${s}" is not a time or shot:fraction`);return +s}const k=Object.keys(TL.S),i=k.indexOf(m[1]);if(i<0||m[1]==='end')throw Error(`No shot "${m[1]}". Shots: ${k.slice(0,-1).join(', ')}`);return TL.S[m[1]]+ +m[2]*(TL.S[k[i+1]]-TL.S[m[1]])};
const list=A[2]&&!A[2].startsWith('--')?A[2].split(','):Object.keys(TL.S).slice(0,-1).flatMap(k=>[k+':0.3',k+':0.8']);
const total=Math.round(TL.DUR*FPS),all=final?Array.from({length:total},(_,i)=>[i/FPS,String(i).padStart(5,'0')]):list.map((s,i)=>[Math.min(at(s),TL.DUR-.04),String(i).padStart(3,'0')+'_'+s.replace(/[^\w.]/g,'-')]);
const ty={'.js':'text/javascript','.html':'text/html','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'};
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
  if(q.method==='POST'&&u.startsWith('/f/')){const b=[];q.on('data',d=>b.push(d)).on('end',()=>{const f=path.join(out,path.basename(u)+'.jpg');fs.writeFileSync(f+'.tmp',Buffer.concat(b));fs.renameSync(f+'.tmp',f);s.end()});return}
  const f=path.normalize(path.join(ROOT,u));if(!f.startsWith(ROOT+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){s.statusCode=404;return s.end()}s.setHeader('content-type',ty[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(s)}).listen(0,'127.0.0.1');
await new Promise(r=>srv.on('listening',r));const errs=new Set(),t0=Date.now();
const gl=process.platform==='win32'?['--use-angle=d3d11']:process.platform==='darwin'?['--use-angle=metal']:['--use-angle=gl'];
const br=await puppeteer.launch({executablePath:chrome,headless:true,protocolTimeout:600000,args:[...gl,'--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--force-color-profile=srgb']});
try{for(let pass=0;pass<3;pass++){
  const jobs=all.filter(j=>!good(path.join(out,j[1]+'.jpg')));if(!jobs.length)break;const n=final?Math.min(+opt('workers',3),Math.ceil(jobs.length/20)):1,start=jobs.length;let done=0,rep=Date.now();if(pass)console.log(`  ${jobs.length} frame(s) left, trying again`);
  await Promise.all(Array.from({length:n},async(_,w)=>{let pg;try{pg=await br.newPage();pg.on('console',m=>{if(['error','warn'].includes(m.type())&&!/404|GPU stall|fallback/i.test(m.text()))errs.add(m.text().slice(0,1200))});pg.on('pageerror',e=>errs.add('ERROR '+(e.stack||e.message).slice(0,900)));
    await new Promise(r=>setTimeout(r,w*2500));await pg.goto(`http://127.0.0.1:${srv.address().port}/engine/page.html?film=${slug}&w=${W}&k=${K}`);
    for(let i=0;!(await pg.evaluate('!!window.ready'));i++){if([...errs].some(e=>e.startsWith('ERROR')||/Shader Error/.test(e)))throw Error('the film code failed (see below)');if(i>1200)throw Error('the scene took over 5 minutes to load');await new Promise(r=>setTimeout(r,250))}
    while(jobs.length){const j=jobs.shift();await pg.evaluate((a,b)=>window.grab(a,b),...j);done++;if(Date.now()-rep>15000){rep=Date.now();console.log(`  ${done}/${start} frames, about ${Math.round((Date.now()-t0)/done*(start-done)/1000)}s left`)}}
  }catch(e){errs.add(`worker ${w}: ${e.message}`)}finally{await pg?.close().catch(()=>{})}}));
  if([...errs].some(e=>e.startsWith('ERROR')||/Shader Error/.test(e)))break}
}finally{await br.close().catch(()=>{});srv.close();srv.closeAllConnections?.()}
for(const e of errs)console.log('  page: '+e);
const miss=all.filter(j=>!good(path.join(out,j[1]+'.jpg')));if(miss.length){console.log(`render FAILED: ${miss.length} of ${all.length} frames missing`);process.exit(1)}
console.log(`render: ${all.length} frames ok in ${((Date.now()-t0)/1000).toFixed(0)}s -> ${path.relative(ROOT,out)}`);process.exit(0);
