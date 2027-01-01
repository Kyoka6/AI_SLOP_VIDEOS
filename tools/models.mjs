// Downloads the local AI models and the soundfont once, with resume and size checks. Nothing is uploaded.
import fs from 'fs';import path from 'path';import {MODELS,SOUNDFONT} from './lib.mjs';
export const TTS='onnx-community/chatterbox-ONNX',ASR='onnx-community/whisper-base.en_timestamped';
const hf=(r,f)=>[`https://huggingface.co/${r}/resolve/main/${f}`,path.join(MODELS,r,f)];
const need=[
 ...['config.json','generation_config.json','preprocessor_config.json','tokenizer.json','tokenizer_config.json','onnx/embed_tokens.onnx','onnx/embed_tokens.onnx_data','onnx/speech_encoder.onnx','onnx/speech_encoder.onnx_data','onnx/language_model_q4.onnx','onnx/language_model_q4.onnx_data','onnx/conditional_decoder.onnx','onnx/conditional_decoder.onnx_data'].map(f=>hf(TTS,f)),
 ...['config.json','generation_config.json','preprocessor_config.json','tokenizer.json','tokenizer_config.json','onnx/encoder_model.onnx','onnx/decoder_model_merged.onnx'].map(f=>hf(ASR,f)),
 ['https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf3',SOUNDFONT]];
async function get(url,file){
  const ok=file+'.ok';if(fs.existsSync(file)&&fs.existsSync(ok)&&fs.statSync(file).size===+fs.readFileSync(ok,'utf8'))return 0;
  fs.mkdirSync(path.dirname(file),{recursive:true});const part=file+'.part';if(fs.existsSync(file)&&!fs.existsSync(part))fs.renameSync(file,part);
  let total=null;for(let tr=0;tr<12;tr++){try{
    const have=fs.existsSync(part)?fs.statSync(part).size:0,r=await fetch(url,{headers:have?{Range:`bytes=${have}-`}:{}});
    if(r.status===416){const h=/\/(\d+)$/.exec(r.headers.get('content-range')||'');if(h&&+h[1]===have){total=have;break}fs.rmSync(part);continue}
    if(r.status===404)return -1;if(!r.ok)throw Error('HTTP '+r.status);
    const ap=r.status===206,cr=/\/(\d+)$/.exec(r.headers.get('content-range')||''),cl=r.headers.get('content-encoding')?null:+r.headers.get('content-length')||null;total=ap?+cr[1]:cl;
    const w=fs.createWriteStream(part,{flags:ap?'a':'w'});try{for await(const c of r.body)if(!w.write(c))await new Promise(k=>w.once('drain',k))}finally{await new Promise(k=>w.end(k))}
    const got=fs.statSync(part).size;if(total==null||got===total){total=got;break}total=null;throw Error(`got ${got} bytes`)
  }catch(e){total=null;console.log(`  retrying ${path.basename(file)}: ${e.message}`);await new Promise(k=>setTimeout(k,1500*(tr+1)))}}
  if(total==null)throw Error('Could not download '+url);fs.renameSync(part,file);fs.writeFileSync(ok,String(total));return total}
export async function ensureModels(log=console.log){
  const q=[...need],t=[];let n=0;await Promise.all([0,1,2,3].map(async()=>{while(q.length){const[u,f]=q.shift(),b=await get(u,f);if(b>1e6){n+=b;log(`  got ${path.basename(f)} (${(b/1e6).toFixed(0)} MB)`)}}}));
  return n}
if(process.argv[1]?.endsWith('models.mjs'))console.log('models ready, downloaded',((await ensureModels())/1e6).toFixed(0),'MB');
