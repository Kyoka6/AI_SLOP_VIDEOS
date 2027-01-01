// npm test: quick check that the kit works. Every film: valid script, timeline, all scene code loads and renders, score and effects build.
// Uses estimated timings in a separate "selftest-" copy, so real recordings and frames are never touched.
import fs from 'fs';import path from 'path';import {spawn} from 'child_process';import {ROOT,buildDir,filmDir} from './lib.mjs';import {VENV} from './py.mjs';
const films=process.argv[2]?[process.argv[2]]:fs.readdirSync(path.join(ROOT,'films')).filter(f=>!f.startsWith('selftest-')&&fs.existsSync(path.join(filmDir(f),'film.json')));let bad=0;
const run=async(n,c,a)=>{let o='';const code=await new Promise(k=>{const p=spawn(c,a,{cwd:ROOT,env:{...process.env,PYTHONUTF8:'1',PYTHONDONTWRITEBYTECODE:'1'}});p.stdout.on('data',d=>o+=d);p.stderr.on('data',d=>o+=d);p.on('error',e=>{o+=e.message;k(1)});p.on('close',k)}),warn=/page: (?!.*(GPU|driver))/.test(o);if(code||warn){bad++;console.log(`FAIL ${n}\n${o.trim().split('\n').slice(-12).join('\n')}`);return false}console.log(`ok   ${n}`);return true};
const ffm=`import sys,importlib.util,pathlib;sys.path.insert(0,'tools');import json,numpy as np,sfxlib as X
s=sys.argv[1];J=json.load(open(f'build/{s}/timeline.json'));p=pathlib.Path(f'films/{s}/sfx.py');fx=X.FX({**J['S'],**J['M']},J['DUR'],None)
if p.exists():
    q=importlib.util.spec_from_file_location('f',p);m=importlib.util.module_from_spec(q);q.loader.exec_module(m);m.build(fx)
    assert np.isfinite(fx.buf).all() and abs(fx.buf).max()>.01,'effects are silent or broken'`;
const one=async f=>{const s='selftest-'+f.replace(/^_/,''),d=filmDir(s),b=buildDir(s);for(const x of[d,b])fs.rmSync(x,{recursive:true,force:true});
  try{fs.cpSync(filmDir(f),d,{recursive:true});if(await run(f+': script and timeline',process.execPath,['tools/draft.mjs',s]))await Promise.all([run(f+': all shots render',process.execPath,['tools/render.mjs',s,'preview','--width','360','--samples','2']),run(f+': score',process.execPath,['tools/music.mjs',s]),run(f+': sound effects',VENV,['-c',ffm,s])])}
  finally{for(const x of[d,b])fs.rmSync(x,{recursive:true,force:true})}};
const q=[...films];await Promise.all([0,1].map(async()=>{while(q.length)await one(q.shift())})); // two films at a time keeps the GPU comfortable
console.log(bad?`\n${bad} check(s) FAILED`:'\nAll checks passed');process.exit(bad?1:0);
