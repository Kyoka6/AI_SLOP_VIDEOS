// Ready-made props: sky, ocean, helicopter, cargo plane, drill rig, drill bit, pressure gauge, steel, copper.
import {THREE,mergeGeometries,RoundedBoxGeometry,V,clamp,ss,lerp,fbm,mat,uT,paint,at,box,cyl,auger} from './world.js';
export const SUN=V(-.55,.62,.56).normalize();
export const vc=(o={})=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.15,...o});
export const clip=new THREE.Plane(V(0,0,-1),1e6);
export function sky(){return new THREE.Mesh(new THREE.SphereGeometry(1800,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{sun:{value:SUN}},vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`uniform vec3 sun;varying vec3 d;float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p);p=p*2.04+3.1;a*=.5;}return s;}
void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(vec3(.62,.86,1.05),vec3(.07,.36,.82),smoothstep(0.,.22,y));c=mix(c,vec3(.012,.1,.36),smoothstep(.12,.85,y));
float s=max(0.,dot(n,sun));c+=vec3(1.,.9,.7)*(pow(s,8.)*.25+pow(s,60.)*.6+pow(s,1500.)*20.);
if(y>0.){vec3 p=vec3(n.xz/(y+.13)*1.5,2.);float k=fb(p);float k2=fb(p+vec3(sun.xz*.12,0.));float a=smoothstep(.52,.72,k)*smoothstep(0.02,.1,y)*(1.-smoothstep(.3,.7,y));c=mix(c,vec3(1.15,1.18,1.22)*(1.-.5*smoothstep(.5,.8,k2)),a*.85);}
else c=mix(vec3(.5,.7,.85),vec3(.10,.12,.07),smoothstep(0.,-.12,y));
gl_FragColor=vec4(c,1.);}`}))}
export function ocean(){const m=new THREE.Mesh(new THREE.PlaneGeometry(5000,5000).rotateX(-Math.PI/2),mat({color:0x04263f,roughness:.16,metalness:.1,clippingPlanes:[clip]},{uniforms:{uT},color:`{float r=length(wp.xz);float f=smoothstep(150.,112.,r+fb(wp*.05)*12.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.36,.42),f*.8);}`,height:`{float d=smoothstep(500.,60.,length(vViewPosition));h=(fb(vec3(wp.xz*.35,uT*.5))*.7+fb(vec3(wp.xz*1.2+uT*.3,uT))*.25)*d;}`,bump:.8}));m.receiveShadow=true;return m}
export const heat={value:0};
export const steelFx=(o={},k=1)=>mat({color:0xb9bfc6,metalness:1,roughness:.3,side:THREE.DoubleSide,...o},{uniforms:{uHeat:heat},color:`diffuseColor.rgb*=.72+.5*fb(lp*vec3(.35,2.2,.35));`,rough:`roughnessFactor=clamp(roughnessFactor+(fb(lp*vec3(.6,5.,.6))-.45)*.45,.12,.9);`,height:`h=fb(lp*vec3(.4,.5,.4))*.3;`,bump:.13,emis:`{float g=clamp(uHeat*1.55-lp.y/17.,0.,1.);g*=g;g*=.75+.6*fb(lp*.5);totalEmissiveRadiance+=mix(vec3(.6,.035,.003),vec3(1.5,.38,.03),g*g)*g*${k.toFixed(1)};}`});
export const steel=steelFx();
export const red=()=>new THREE.MeshPhysicalMaterial({color:0xc4140c,roughness:.3,clearcoat:1,clearcoatRoughness:.12});
export function heli(){const o=0x3a4128,d=0x15180f,L=[];
  const f=new THREE.CapsuleGeometry(1.35,6.2,10,24).rotateZ(Math.PI/2);f.scale(1,1.05,.95);L.push(paint(f,o));L.push(paint(box(2,1.1,1.5).translate(3.2,1.5,0),o),paint(at(box(2.4,3,1),-3.6,2.2,0,0,0,.12),o));
  L.push(paint(new THREE.SphereGeometry(1.18,20,14).scale(1.05,.8,1).translate(3.75,.35,0),0x0b1a26));
  for(const s of[-1,1]){L.push(paint(cyl(.45,.5,2.4,16).rotateZ(Math.PI/2).translate(-3.2,1.7,s*1.35),d),paint(new THREE.CapsuleGeometry(.4,4,6,12).rotateZ(Math.PI/2).translate(-.3,-.75,s*1.35),o));for(const x of[2.4,-2.6])L.push(paint(new THREE.TorusGeometry(.34,.18,8,16).translate(x,-1.75,s*1),d),paint(box(.12,.9,.12).translate(x,-1.3,s),d))}
  L.push(paint(cyl(.2,.25,1,12).translate(3.2,2.3,0),d),paint(cyl(.2,.25,1.2,12).translate(-3.8,4,0),d));
  const G=new THREE.Group(),b=new THREE.Mesh(mergeGeometries(L),vc({roughness:.45,metalness:.2}));b.castShadow=true;G.add(b);
  const rg=()=>{const a=[];for(let i=0;i<3;i++)a.push(paint(box(5,.07,.42).translate(2.5,0,0).rotateY(i*2.094),d));a.push(paint(cyl(.3,.3,.3,12),d));return mergeGeometries(a)};
  G.r=[[3.2,2.9],[-3.8,4.7]].map(([x,y])=>{const r=new THREE.Mesh(rg(),vc());r.position.set(x,y,0);r.castShadow=true;G.add(r);return r});return G}
export function plane(){const w=0x8d969c,d=0x23282c,L=[];const P=[[0,-9],[.5,-8.8],[1.1,-6.5],[1.55,-3],[1.6,5],[1.45,7],[.9,8.6],[0,9.2]].map(a=>new THREE.Vector2(...a));
  L.push(paint(new THREE.LatheGeometry(P,24).rotateZ(-Math.PI/2),w));
  const wing=(sp,c1,c2,sw,th)=>{const g=box(1,1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const s=p.getZ(i)>0?1:-1,t=(s+1)/2;const c=lerp(c1,c2,t);p.setXYZ(i,p.getX(i)*c-t*sw,p.getY(i)*lerp(th,th*.35,t),t*sp)}g.computeVertexNormals();return g};
  for(const s of[1,-1]){const a=wing(12,3.4,1.5,2.4,.5).translate(1.2,1.2,0),b=wing(4.4,2,1,1.6,.25).translate(-7.6,3.9,0);if(s<0){for(const g of[a,b]){g.scale(1,1,-1);const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}}}L.push(paint(a,w),paint(b,w));for(const z of[4.4,8])L.push(paint(cyl(.62,.5,2.4,18).rotateZ(-Math.PI/2).translate(1.9-z*.18,.55,s*z),0xd8dde0),paint(cyl(.5,.5,.1,18).rotateZ(Math.PI/2).translate(3.12-z*.18,.55,s*z),d))}
  L.push(paint(at(wing(3.6,2.8,1.6,1.8,.3),-6.6,.8,0,-Math.PI/2),0xc4140c));L.push(paint(new THREE.SphereGeometry(1,16,10).scale(1,.5,.95).translate(7,.75,0),0x0b1a26));
  return mergeGeometries(L)}
export const planeMat=vc({roughness:.35,metalness:.4});
export const YE=0xe88a08,DK=0x1a1a1a;
export function rigGeo(){const L=[paint(new RoundedBoxGeometry(4.2,1.7,3,3,.2).translate(-.4,1.9,0),YE),paint(new RoundedBoxGeometry(1.5,1.7,1.3,3,.15).translate(.7,3.3,.8),0x142430),paint(box(1.7,.22,1.5).translate(.7,4.25,.8),YE),paint(box(1.8,1.2,2.6).translate(-1.7,3.2,0),DK)];
  for(const s of[-1,1])L.push(paint(new RoundedBoxGeometry(5.4,1.15,.95,4,.45).translate(0,.6,s*1.45),DK));
  L.push(paint(box(.9,9.5,.9).translate(3.1,5,0),YE),paint(at(box(3.4,.4,.4),1.9,5.6,0,0,0,.6),0xb8bcc0),paint(box(1.7,1.1,1.5).translate(3.5,8.4,0),DK));
  for(let i=0;i<7;i++)L.push(paint(box(1,.1,1).translate(3.1,1.4+i*1.2,0),DK));return mergeGeometries(L)}
export const rigMat=vc({roughness:.38,metalness:.25});
export function drillBit(R=1.9,len=30){const G=new THREE.Group();const st=new THREE.MeshStandardMaterial({color:0x9aa0a6,metalness:1,roughness:.28,side:THREE.DoubleSide}),y=new THREE.MeshStandardMaterial({color:YE,metalness:.3,roughness:.35});
  const f=new THREE.Mesh(auger(R,len,2.4,.5),y);G.add(f,new THREE.Mesh(cyl(.6,.6,len,24).translate(0,len/2,0),st),new THREE.Mesh(new THREE.ConeGeometry(R*.95,2.6,32).rotateX(Math.PI).translate(0,-1.2,0),st));
  const T=[];for(let i=0;i<26;i++){const a=i*2.4,k=1-i/26,r=R*.95*k;T.push(new THREE.ConeGeometry(.2,.6,6).rotateZ(-2.2).translate(r,-2.5+2.5*k,0).rotateY(a))}G.add(new THREE.Mesh(mergeGeometries(T),st));G.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});return G}
export const front={value:-100};
export const copper=(clr=0xc4622d)=>mat({color:clr,metalness:1,roughness:.26},{uniforms:{uFront:front},color:`diffuseColor.rgb*=.75+.5*fb(lp*vec3(1.,.3,1.));`,height:`h=fb(lp*vec3(2.,.5,2.))*.15;`,bump:.6,emis:`{float g=smoothstep(uFront+1.5,uFront-9.,wp.y);totalEmissiveRadiance+=mix(vec3(.6,.04,.003),vec3(1.9,.55,.05),g*g)*g*(.7+.7*fb(wp*.8));}`});
export function gauge(word='POP!'){const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');x.translate(512,512);x.fillStyle='#f4efe2';x.beginPath();x.arc(0,0,512,0,7);x.fill();
  const A=t=>(-225+270*t)*Math.PI/180;for(const[a,b,k]of[[0,.5,'#3f9b46'],[.5,.75,'#e8a812'],[.75,1,'#cf1b12']]){x.strokeStyle=k;x.lineWidth=64;x.beginPath();x.arc(0,0,400,A(a),A(b));x.stroke()}
  x.strokeStyle='#1b1b1b';x.fillStyle='#1b1b1b';x.textAlign='center';x.textBaseline='middle';for(let i=0;i<=50;i++){const a=A(i/50),m=i%5==0;x.lineWidth=m?12:5;x.beginPath();x.moveTo(Math.cos(a)*(m?345:380),Math.sin(a)*(m?345:380));x.lineTo(Math.cos(a)*432,Math.sin(a)*432);x.stroke();if(i%10==0){x.font='bold 74px Segoe UI';x.fillText(i*2,Math.cos(a)*265,Math.sin(a)*265)}}
  x.font='bold 50px Segoe UI';x.fillText('PRESSURE',0,-130);x.fillStyle='#cf1b12';x.font='900 110px Segoe UI';x.fillText(word,0,250);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const G=new THREE.Group();const br=new THREE.MeshStandardMaterial({color:0xc99a3a,metalness:1,roughness:.25});
  G.add(new THREE.Mesh(new THREE.CircleGeometry(3,96),new THREE.MeshStandardMaterial({map:t,roughness:.5})),new THREE.Mesh(new THREE.TorusGeometry(3.1,.36,20,96),br));const bk=new THREE.Mesh(cyl(3.2,2.6,1,64).rotateX(Math.PI/2).translate(0,0,-.55),br);G.add(bk);
  for(let i=0;i<8;i++){const a=i*.785+.39;G.add(new THREE.Mesh(new THREE.SphereGeometry(.16,12,8).translate(Math.cos(a)*3.1,Math.sin(a)*3.1,.36),steel))}
  const n=new THREE.Group();n.add(new THREE.Mesh(box(.14,2.9,.06).translate(0,.95,.22),new THREE.MeshStandardMaterial({color:0x111111,roughness:.4})),new THREE.Mesh(cyl(.3,.3,.2,24).rotateX(Math.PI/2).translate(0,0,.25),br));G.add(n);G.n=n;G.traverse(o=>{if(o.isMesh)o.castShadow=true});return G}
