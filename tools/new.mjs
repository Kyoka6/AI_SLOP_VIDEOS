// npm run new -- <film-name>: starts a film from films/_template
import fs from 'fs';import path from 'path';import {ROOT} from './lib.mjs';
const s=process.argv[2];if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s||''))throw Error('Give a short name in lower case with dashes, such as: moon-disco-ball');
const d=path.join(ROOT,'films',s);if(fs.existsSync(d))throw Error(`films/${s} already exists`);fs.cpSync(path.join(ROOT,'films','_template'),d,{recursive:true});console.log(`Created films/${s}. Next: write the script in films/${s}/film.json`);
