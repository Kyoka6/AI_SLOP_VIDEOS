import {THREE,V,clamp,lerp,easeOut,n2} from './world.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {TexturePass} from 'three/addons/postprocessing/TexturePass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
const Q=new URLSearchParams(location.search);
export const W=+(Q.get('w')||1080),HH=Math.round(W*16/9),K=+(Q.get('k')||8);
export const FILM=Q.get('film');
export const TL=await(await fetch('/build/'+FILM+'/timeline.json')).json();
export const r=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
r.setSize(W,HH,false);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.toneMapping=THREE.NoToneMapping;r.outputColorSpace=THREE.LinearSRGBColorSpace;
export const cam=new THREE.PerspectiveCamera(50,W/HH,.05,3000);
export const look=(p,t,fov=50,up)=>{cam.position.copy(p);cam.fov=fov;cam.up.copy(up||V(0,1,0));cam.lookAt(t)};
export const shake=(t,a)=>{const m=V(n2(t*17,1)-.5,n2(t*19,5)-.5,n2(t*15,9)-.5).multiplyScalar(a);cam.position.add(m);cam.rotation.z+=a*.03*(n2(t*21,3)-.5)};
export function run({S,CAPS,DUR},pose,flash=()=>0,{fade:FADE=.7,bloom=[.4,.6,1.05],contrast=.22,saturation=1.18,exposure=1.35,tint=[0,0,0],vignette=.5,flashColor=[1,.97,.92],grain=1,captions={}}={}){
 const f3=a=>`vec3(${a.map(x=>x.toFixed(4)).join()})`,f1=x=>x.toFixed(4);
 const rt=new THREE.WebGLRenderTarget(W,HH,{type:THREE.HalfFloatType}),acc=new THREE.WebGLRenderTarget(W,HH,{type:THREE.FloatType,depthBuffer:false});
 const fsq=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{t:{value:rt.texture},w:{value:1/K}},vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`uniform sampler2D t;uniform float w;varying vec2 u;void main(){gl_FragColor=vec4(clamp(texture2D(t,u).rgb,vec3(0.),vec3(9.))*w,1.);}`,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,depthTest:false,depthWrite:false}));fsq.frustumCulled=false;
 const fs=new THREE.Scene();fs.add(fsq);const oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 const comp=new EffectComposer(r,new THREE.WebGLRenderTarget(W,HH,{type:THREE.HalfFloatType}));comp.setPixelRatio(1);comp.addPass(new TexturePass(acc.texture));comp.addPass(new UnrealBloomPass(new THREE.Vector2(W,HH),...bloom));
 const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},flash:{value:0},fade:{value:1},sd:{value:0}},vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D tDiffuse;uniform float flash,fade,sd;varying vec2 u;
vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
void main(){vec3 c=texture2D(tDiffuse,u).rgb*${f1(exposure)};c=aces(c);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,${f1(saturation)});c=mix(c,c*c*(3.-2.*c),${f1(contrast)});c+=${f3(tint)}*(1.-l);vec2 q=u-.5;c*=1.-dot(q,q)*${f1(vignette)};c=mix(c,${f3(flashColor)},flash);c+=(fract(sin(dot(gl_FragCoord.xy+sd,vec2(12.9898,78.233)))*43758.5453)-.5)/150.*${f1(grain)};gl_FragColor=vec4(c*fade,1.);}`});comp.addPass(grade);
 const out=document.getElementById('o');out.width=W;out.height=HH;const cx=out.getContext('2d');
 const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
 const names=Object.keys(S).filter(k=>k!=='end'),at=t=>{let n=0;names.forEach((k,i)=>{if(S[k]<=t+1e-6)n=i});return n};
 window.renderAt=t=>{const i=at(t),n=names[i],l=t-S[n],d=(i+1<names.length?S[names[i+1]]:S.end)-S[n];
  r.setRenderTarget(acc);r.setClearColor(0,0);r.clear();r.shadowMap.autoUpdate=false;
  for(let k=0;k<K;k++){const sc=pose(n,l+k/K*.55/30,d,S[n]);if(!k)r.shadowMap.needsUpdate=true;cam.updateProjectionMatrix();cam.setViewOffset(W,HH,halton(k+1,2)-.5,halton(k+1,3)-.5,W,HH);r.setRenderTarget(rt);r.setClearColor(0,1);r.autoClear=true;r.render(sc,cam);r.setRenderTarget(acc);r.autoClear=false;r.render(fs,oc)}
  r.setRenderTarget(null);r.autoClear=true;grade.uniforms.flash.value=flash(n,l,d,t);grade.uniforms.sd.value=(t*30%97)|0;grade.uniforms.fade.value=clamp((DUR-.1-t)/FADE);comp.render();cx.drawImage(r.domElement,0,0);
  let c=null;for(const q of CAPS)if(t>=q.t&&t<q.e)c=q;if(c){const s=W/1080*lerp(.86,1,easeOut((t-c.t)/.09));cx.save();cx.translate(W/2,HH*(captions.y||.775));cx.scale(s,s);cx.font=captions.font||'800 76px "Segoe UI","Helvetica Neue",Arial,sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';cx.shadowColor='rgba(0,0,0,.75)';cx.shadowBlur=16;cx.shadowOffsetY=5;cx.strokeStyle='rgba(0,0,0,.6)';cx.lineWidth=9;cx.strokeText(c.s,0,0);cx.shadowColor='transparent';cx.fillStyle=c.hot?(captions.hot||'#ffd23c'):(captions.color||'#fff');cx.fillText(c.s,0,0);cx.restore()}};
 window.grab=(t,name)=>{window.renderAt(t);return new Promise(k=>out.toBlob(async b=>{await fetch('/f/'+name,{method:'POST',body:b});k()},'image/jpeg',.96))};window.ready=true}

// ---------- helpers for new films
import {PMREMGenerator} from 'three';
// Soft studio reflections. boxes: [[x,y,z],[width,height],[r,g,b]] are glowing panels, which make metal look like metal
export function envMap(top,bottom,boxes=[]){const e=new THREE.Scene();e.add(new THREE.Mesh(new THREE.SphereGeometry(90,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{a:{value:new THREE.Color(...top)},b:{value:new THREE.Color(...bottom)}},vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 a,b;varying vec3 d;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.6,.7,normalize(d).y)),1.);}`})));
 for(const[p,s,c]of boxes){const m=new THREE.Mesh(new THREE.PlaneGeometry(...s),new THREE.MeshBasicMaterial({color:new THREE.Color(...c),side:THREE.DoubleSide}));m.position.set(...p);m.lookAt(0,0,0);e.add(m)}
 const g=new PMREMGenerator(r);return g.fromScene(e,.01,.1,300).texture}
export const envFromSky=sky=>{const e=new THREE.Scene();e.add(sky);return new PMREMGenerator(r).fromScene(e,0,.1,3000).texture};
// Sun with a sharp shadow that is refitted to each shot: aim(centre, halfSize) every frame
export function sunLight(scene,dir,{color=0xfff0d8,intensity=3.6,size=4096}={}){const l=new THREE.DirectionalLight(color,intensity);l.castShadow=true;l.shadow.mapSize.set(size,size);l.shadow.bias=-.0005;scene.add(l,l.target);
 l.aim=(c,e)=>{const s=l.shadow.camera;s.left=s.bottom=-e;s.right=s.top=e;s.near=.1;s.far=e*8;s.updateProjectionMatrix();l.shadow.normalBias=e*.0016;l.target.position.copy(c);l.position.copy(c).addScaledVector(dir,e*4)};return l}
// Camera position on a circle: angle 0 looks from +Z
export const orbit=(a,dist,y,c)=>V(Math.sin(a)*dist,y,Math.cos(a)*dist).add(c||V(0,0,0));
