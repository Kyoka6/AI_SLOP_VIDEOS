import fs from 'fs';import path from 'path';import {spawnSync} from 'child_process';import {ROOT} from './lib.mjs';
export const VENV=path.join(ROOT,'.venv',process.platform==='win32'?'Scripts/python.exe':'bin/python');
export function runPy(...a){if(!fs.existsSync(VENV))throw Error('Python is not set up yet. Run: npm run setup');return spawnSync(VENV,a,{stdio:'inherit',cwd:ROOT,env:{...process.env,PYTHONUTF8:'1',PYTHONDONTWRITEBYTECODE:'1'}}).status}
export const runNode=(...a)=>spawnSync(process.execPath,a,{stdio:'inherit',cwd:ROOT}).status;
// node tools/py.mjs tools/x.py args...
if(process.argv[1]?.endsWith('py.mjs'))process.exit(runPy(...process.argv.slice(2))??1);
