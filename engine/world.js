import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export {THREE,mergeGeometries,RoundedBoxGeometry};
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const lerp=(a,b,t)=>a+(b-a)*t;
export const easeOut=x=>1-Math.pow(1-clamp(x),3), easeIn=x=>Math.pow(clamp(x),3);
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
export function n2(x,y){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)}
export const fbm=(x,y,o=4)=>{let a=.5,s=0;for(let i=0;i<o;i++){s+=a*n2(x,y);x=x*2.03+11;y=y*2.03+7;a*=.5}return s};
// ---------- GLSL
export const NOISE=`
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.04+3.1;a*=.5;}return s;}
vec3 bmp(vec3 P,vec3 N,float h,float s){vec3 sx=dFdx(P),sy=dFdy(P);vec3 R1=cross(sy,N),R2=cross(N,sx);float d=dot(sx,R1);d*=(gl_FrontFacing?1.:-1.);vec3 g=sign(d)*(dFdx(h)*R1+dFdy(h)*R2);return normalize(abs(d)*N-s*g);}
`;
// inject: color code (modifies diffuseColor), height h, emissive e. wp = world pos, lp = local pos
export function mat(params,{color='',height='',bump=1,emis='',rough='',uniforms={},vert='',vhead='',key}={}){
  const m=new THREE.MeshStandardMaterial(params);
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    const u=Object.keys(uniforms).map(k=>`uniform float ${k};`).join('');
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\n${u}varying vec3 wp;varying vec3 lp;${vhead}`)
     .replace('#include <begin_vertex>',`#include <begin_vertex>\n${vert}\nlp=transformed;`)
     .replace('#include <project_vertex>',`#include <project_vertex>\nvec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
wp=(modelMatrix*wq).xyz;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\n${u}varying vec3 wp;varying vec3 lp;${NOISE}`)
     .replace('#include <color_fragment>',`#include <color_fragment>\n${color}`)
     .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n${rough}`)
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n${height?`{float h=0.;${height}\nnormal=bmp(-vViewPosition,normal,h,${bump.toFixed(3)});}`:''}`)
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${emis}`);
  };
  m.customProgramCacheKey=()=>key||(color+height+emis+rough+vert+bump);
  return m;
}
export const uT={value:0};
export const magmaGLSL=`vec3 magma(vec3 p,float t){vec3 q=p*.35;float a=fb(q+vec3(0,-t*.5,t*.2));float b=fb(q*1.7+a*2.5+vec3(t*.3));float c=smoothstep(.28,.62,b);return mix(vec3(.12,.006,.0),mix(vec3(1.15,.13,.008),vec3(2.3,.75,.07),smoothstep(.45,.75,b)),c);}`;
export function magmaMat(){return new THREE.ShaderMaterial({uniforms:{uT,uGain:{value:1}},vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fragmentShader:`uniform float uT,uGain;varying vec3 wp;${NOISE}${magmaGLSL}void main(){gl_FragColor=vec4(magma(wp,uT)*uGain,1.);}`})}
// ---------- geometry helpers
export function paint(g,c){g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3),k=new THREE.Color(c);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');return g}
export const at=(g,x,y,z,rx=0,ry=0,rz=0)=>{g.applyMatrix4(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(1,1,1)));return g};
export const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
export const cyl=(a,b,h,n=20)=>new THREE.CylinderGeometry(a,b,h,n);
export function blob(seed,detail,lobes,amp){ // union of spheres from origin
  const R=rng(seed),L=[];for(let i=0;i<lobes;i++){const u=R()*2-1,p=R()*6.283,q=Math.sqrt(1-u*u);const d=V(q*Math.cos(p),u,q*Math.sin(p)).multiplyScalar(amp*(.75+.5*R()));L.push([d,.42+.26*R()])}
  let g=mergeVertices((()=>{const k=new THREE.IcosahedronGeometry(1,detail);k.deleteAttribute('uv');k.deleteAttribute('normal');return k})());
  const p=g.attributes.position,col=new Float32Array(p.count*3),v=V();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();let r=.42;for(const[c,s]of L){const b=v.dot(c),d=b*b-c.dot(c)+s*s;if(d>0)r=Math.max(r,b+Math.sqrt(d))}
    r+=.05*(n2(v.x*6+9,v.y*6+v.z*5+9)-.5);p.setXYZ(i,v.x*r,v.y*r,v.z*r);
    const k=ss(.45,.85,r);col.set([lerp(.86,1,k),lerp(.5,.93,k),lerp(.13,.74,k)],i*3)}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();return g}
export function auger(R,len,pitch,core){ // helical flight
  const n=Math.floor(len/pitch*28),pos=[],idx=[];
  for(let i=0;i<=n;i++){const a=i/28*Math.PI*2,y=i/28*pitch;const c=Math.cos(a),s=Math.sin(a);pos.push(c*core,y+.12,s*core,c*R,y,s*R,c*R,y-.14,s*R,c*core,y-.2,s*core)}
  for(let i=0;i<n;i++)for(let k=0;k<3;k++){const a=i*4+k;idx.push(a,a+1,a+4,a+1,a+5,a+4)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(idx);g.computeVertexNormals();return g}
export class Inst{
  constructor(g,m,max,shadow=true){this.m=new THREE.InstancedMesh(g,m,max);this.m.castShadow=this.m.receiveShadow=shadow;this.m.frustumCulled=false;this.n=0;this.max=max}
  begin(){this.n=0} set(M){if(this.n<this.max)M.toArray(this.m.instanceMatrix.array,this.n++*16)} end(){this.m.count=this.n;this.m.instanceMatrix.needsUpdate=true}
}
// ---------- soft particles
export class Puffs{
  constructor(max,sun){this.max=max;const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
    this.a=new Float32Array(max*4);this.b=new Float32Array(max*4);this.c=new Float32Array(max*2);
    g.setAttribute('pa',new THREE.InstancedBufferAttribute(this.a,4));g.setAttribute('pb',new THREE.InstancedBufferAttribute(this.b,4));g.setAttribute('pc',new THREE.InstancedBufferAttribute(this.c,2));
    this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{sun:{value:sun}},
     vertexShader:`attribute vec4 pa,pb;attribute vec2 pc;varying vec2 q;varying vec4 col;varying vec2 sd;varying vec3 R,U,F;void main(){q=position.xy;col=pb;sd=pc;R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);F=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);vec4 m=viewMatrix*vec4(pa.xyz,1.);m.xy+=position.xy*pa.w;gl_Position=projectionMatrix*m;}`,
     fragmentShader:`uniform vec3 sun;varying vec2 q;varying vec4 col;varying vec2 sd;varying vec3 R,U,F;${NOISE}void main(){float r=length(q);if(r>1.)discard;vec3 p=vec3(q*1.6,sd.x*13.7);float n=fb(p+fb(p*1.3)*.8);float d=smoothstep(1.,.25,r+ (n-.48)*1.3);vec2 k=q*1.1+vec2(fb(p*2.+4.)-.48,fb(p*2.+9.)-.48)*1.4;vec3 N=normalize(R*k.x+U*k.y+F*sqrt(max(.05,1.-dot(k,k))));float l=.42+.75*max(0.,dot(N,sun))+.15*N.y;gl_FragColor=vec4(col.rgb*mix(l,1.,sd.y),col.a*d);}`}));
    this.m.frustumCulled=false;this.m.renderOrder=5;this.L=[]}
  begin(){this.L.length=0}
  add(x,y,z,s,r,g,b,a,seed,em=0){if(a>.004&&this.L.length<this.max)this.L.push([x,y,z,s,r,g,b,a,seed,em])}
  end(cam){const p=cam.position;for(const l of this.L)l.d=(l[0]-p.x)**2+(l[1]-p.y)**2+(l[2]-p.z)**2;this.L.sort((a,b)=>b.d-a.d);this.L.forEach((l,i)=>{this.a.set(l.slice(0,4),i*4);this.b.set(l.slice(4,8),i*4);this.c.set([l[8],l[9]],i*2)});const g=this.m.geometry;g.instanceCount=this.L.length;for(const k of['pa','pb','pc'])g.attributes[k].needsUpdate=true}
}
