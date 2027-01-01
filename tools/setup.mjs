// npm run setup: Python environment, AI models and soundfont (about 2 GB, once). Safe to run again.
import fs from 'fs';import path from 'path';import {spawnSync} from 'child_process';import {ROOT} from './lib.mjs';import {VENV} from './py.mjs';import {ensureModels} from './models.mjs';
const die=m=>{console.error('SETUP STOPPED: '+m);process.exit(1)};
if(+process.versions.node.split('.')[0]<20)die('Node 20 or newer is needed, this is '+process.version);
if(!fs.existsSync(path.join(ROOT,'node_modules','three')))die('Run "npm install" first');
if(!fs.existsSync(VENV)){const c=[['py',['-3']],['python3',[]],['python',[]],...(process.env.LocalAppData&&fs.existsSync(path.join(process.env.LocalAppData,'Programs/Python'))?fs.readdirSync(path.join(process.env.LocalAppData,'Programs/Python')).sort().reverse().map(d=>[path.join(process.env.LocalAppData,'Programs/Python',d,'python.exe'),[]]):[])];
  const ok=c.find(([x,a])=>{const r=spawnSync(x,[...a,'-c','import sys;print(sys.version_info>=(3,11))'],{encoding:'utf8'});return r.status===0&&r.stdout.trim()==='True'});if(!ok)die('Python 3.11 or newer was not found. Install it from python.org');
  console.log('creating .venv');if(spawnSync(ok[0],[...ok[1],'-m','venv',path.join(ROOT,'.venv')],{stdio:'inherit'}).status)die('could not create the Python environment')}
if(spawnSync(VENV,['-m','pip','install','-q','--disable-pip-version-check','-r',path.join(ROOT,'requirements.txt')],{stdio:'inherit'}).status)die('pip install failed');
if(spawnSync(VENV,['-c','import numpy,scipy.signal,PIL.Image,imageio_ffmpeg;imageio_ffmpeg.get_ffmpeg_exe()'],{stdio:'inherit'}).status)die('the Python packages do not load');
console.log('python ready');await ensureModels();console.log('models ready');
const {findChrome}=await import('./chrome.mjs');const ch=findChrome();console.log(ch?'browser: '+ch:'WARNING: no Chrome or Edge found. Install Chrome, or set CHROME_PATH');console.log('Setup finished. Next: open Claude Code here and type /new-video <your idea>');
