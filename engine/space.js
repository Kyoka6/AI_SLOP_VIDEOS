// Space kit: starfield, a detailed Earth (real coastlines, clouds, city lights, atmosphere), satellites, rockets, flames.
import {THREE,NOISE,paint,at,box,cyl,mergeGeometries,RoundedBoxGeometry} from './world.js';
import {feature} from 'topojson-client';
// Sky sphere for space. Each frame: space.position.copy(cam.position)
export function stars(SUN){const space=new THREE.Mesh(new THREE.SphereGeometry(1500,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{sun:{value:SUN}},vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 sun;varying vec3 d;${NOISE}
float st(vec3 n,float s,float th){vec3 p=n*s,i=floor(p),f=fract(p)-.5;float h=h3(i+.5);vec3 o=vec3(h3(i+3.1),h3(i+7.7),h3(i+11.3))-.5;return step(th,h)*smoothstep(.13,.0,length(f-o*.6))*(.4+2.2*fract(h*91.));}
void main(){vec3 n=normalize(d);float b=exp(-pow(dot(n,normalize(vec3(.5,.75,.25))),2.)*7.);float f=fb(n*3.+fb(n*5.)),g=fb(n*9.+3.);vec3 c=vec3(.0035,.009,.028)+vec3(.012,.04,.13)*smoothstep(.3,.75,f)*(.3+b)+vec3(.13,.09,.16)*b*pow(g*f*2.6,2.)*.55;c+=(st(n,95.,.965)*.9+st(n,190.,.955)*.5*(.3+b))*mix(vec3(.7,.85,1.),vec3(1.,.85,.65),g);gl_FragColor=vec4(c,1.);}`}));return space}
// Coastline mask: red = land, green = soft shallows
let maskP=null;const landMask=()=>maskP??=(async()=>{const topo=await(await fetch('/node_modules/world-atlas/land-50m.json')).json(),land=feature(topo,topo.objects.land);
const mc=document.createElement('canvas');mc.width=8192;mc.height=4096;{const x=mc.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,8192,4096);const draw=()=>{x.beginPath();for(const f of(land.features||[land]))for(const poly of(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates))for(const ring of poly){ring.forEach(([a,b],i)=>{const X=(a+180)/360*8192,Y=(90-b)/180*4096;i?x.lineTo(X,Y):x.moveTo(X,Y)});x.closePath()}x.fill('evenodd')};
 x.fillStyle='#0f0';x.filter='blur(26px)';draw();x.filter='none';x.globalCompositeOperation='lighter';x.fillStyle='#f00';draw()}
const mt=new THREE.CanvasTexture(mc);mt.anisotropy=16;mt.wrapS=THREE.RepeatWrapping;
return mt})();
const mt=await landMask();
// Earth of any radius. Turn it with earthG.rotation.y (and clouds.rotation.y). sun = unit vector, time/snow = {value}
export function earthKit({radius=10,sun,time={value:0},snow={value:0}}){const uSnow=snow,uMask={value:mt},uSun={value:sun},uT=time,E=radius;
const earthG=new THREE.Group();
const earthM=new THREE.MeshStandardMaterial({roughness:1,metalness:0});earthM.onBeforeCompile=s=>{s.uniforms.uM=uMask;s.uniforms.uSnow=uSnow;s.uniforms.uSun=uSun;
 s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec2 eu;varying vec3 lp;varying vec3 wn;`).replace('#include <begin_vertex>',`#include <begin_vertex>\neu=uv;lp=normalize(position)*10.;wn=normalize(mat3(modelMatrix)*normal);`);
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nuniform sampler2D uM;uniform float uSnow;uniform vec3 uSun;varying vec2 eu;varying vec3 lp;varying vec3 wn;${NOISE}\nfloat gL,gS,gH;`)
 .replace('#include <color_fragment>',`#include <color_fragment>
{float w1=fb(lp*3.)-.48,w2=fb(lp*14.)-.48;vec2 q=eu+vec2(fb(lp*11.+5.)-.48,w2)*.0016;vec2 m=texture2D(uM,q).rg;float L=smoothstep(.35,.65,m.r);float lat=asin(clamp(lp.y/10.,-1.,1.))*57.3;float al=abs(lat);
float hum=fb(lp*1.1+20.)+w2*.35;float mt=1.-abs(fb(lp*2.3+9.)*2.-1.);mt=smoothstep(.72,.98,mt+w2*.25);
vec3 forest=mix(vec3(.018,.075,.018),vec3(.07,.15,.03),fb(lp*8.)),sav=mix(vec3(.20,.18,.06),vec3(.12,.16,.045),fb(lp*6.)),des=mix(vec3(.50,.33,.16),vec3(.66,.49,.27),fb(lp*5.)),tun=vec3(.20,.19,.13);
float dz=smoothstep(12.,19.,al+w1*14.)*(1.-smoothstep(29.,37.,al+w1*16.))*smoothstep(.36,.5,hum+.03);
vec3 c=mix(forest,sav,smoothstep(.45,.6,hum));c=mix(c,des,dz);c=mix(c,tun,smoothstep(54.,68.,al+w1*18.));c=mix(c,vec3(.23,.17,.12)*(.6+fb(lp*20.)),mt*.75);
float ice=max(smoothstep(66.,75.,al+w1*22.),smoothstep(.85,1.,mt)*smoothstep(32.,55.,al)*.7);float ic2=step(lat,-60.);ice=max(ice,ic2);c=mix(c,vec3(.86,.91,.96),ice);
float sn=smoothstep(1.02,.86,fb(lp*2.6)*.8+fb(lp*13.)*.3+ (1.-uSnow)*1.35);c=mix(c,vec3(.9,.94,1.),sn);
vec3 oc=mix(vec3(.004,.022,.085),vec3(.008,.05,.13),fb(lp*1.7));oc=mix(oc,vec3(.02,.24,.29),smoothstep(.04,.5,m.g)*.75);oc=mix(oc,vec3(.75,.85,.92),smoothstep(74.,80.,al+w1*14.));
gL=L;gH=fb(lp*4.)*.35+mt*.5+fb(lp*17.)*.16;gS=max(ice,sn);diffuseColor.rgb=mix(oc,c*(.75+.5*fb(lp*24.)),L);}`)
 .replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(.40,.92,gL);`)
 .replace('#include <normal_fragment_maps>',`{normal=bumpE(-vViewPosition,normal,gL*gH,.32);}`)
 .replace('void main() {',`vec3 bumpE(vec3 P,vec3 N,float h,float s){return bmp(P,N,h,s);}\nvoid main() {`)
 .replace('#include <emissivemap_fragment>',`{float f=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),3.);float dl=smoothstep(-.2,.6,dot(wn,uSun));totalEmissiveRadiance+=vec3(.10,.32,.85)*f*1.1*dl;float ct=smoothstep(.62,.74,fb(lp*7.)*.6+fb(lp*30.)*.5)*gL*(1.-gS);totalEmissiveRadiance+=vec3(1.4,.75,.25)*ct*smoothstep(.02,-.18,dot(wn,uSun))*.9;}`)};
const earth=new THREE.Mesh(new THREE.SphereGeometry(E,256,160),earthM);earth.receiveShadow=true;earthG.add(earth);
const cloudM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT,uSun},vertexShader:`varying vec3 p;varying vec3 n;varying vec3 vv;void main(){p=normalize(position)*10.;n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vv=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`uniform float uT;uniform vec3 uSun;varying vec3 p,n,vv;${NOISE}
float cl(vec3 q){q.y*=1.6;float s=fb(q*.32+4.);vec3 w=vec3(fb(q*.55+s*2.),fb(q*.55+7.),fb(q*.55+13.))-.48;float a=fb(q*.62+w*2.6+uT*.01),b=fb(q*2.6+w*5.);return smoothstep(.565,.84,a*.8+b*.36);}
void main(){float c=cl(p);float c2=cl(p+uSun*.12);float d=dot(n,uSun);float l=smoothstep(-.12,.45,d);vec3 col=mix(vec3(.55,.66,.85),vec3(1.02,1.,.97),clamp(1.-c2*.65+c*.2,0.,1.))*l*1.05;col*=mix(vec3(1.4,.75,.45),vec3(1.),smoothstep(-.02,.3,d));gl_FragColor=vec4(col,c*.93*smoothstep(-.25,.1,d));}`});
const clouds=new THREE.Mesh(new THREE.SphereGeometry(E*1.009,192,120),cloudM);clouds.renderOrder=1;
const atm=new THREE.Mesh(new THREE.SphereGeometry(E*1.05,128,80),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uSun},vertexShader:`varying vec3 n,v;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);v=normalize(w.xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`uniform vec3 uSun;varying vec3 n,v;void main(){float k=clamp(dot(n,v),0.,1.);float f=pow(smoothstep(0.,.34,k),2.2);gl_FragColor=vec4(vec3(.12,.42,1.)*f*1.5*smoothstep(-.35,.5,dot(n,uSun)),1.);}`}));atm.renderOrder=1;
 return{earthG,earth,clouds,atm}}
// Long axis is Z, dish on top (+Y), about 5 units wide
export function satelliteGeo(){const L=[paint(new RoundedBoxGeometry(.8,.8,1.1,2,.06),0xc88a2a)];for(const s of[-1,1]){L.push(paint(box(.5,.06,.06).translate(s*.6,0,0),0xcccccc));for(let i=0;i<3;i++){L.push(paint(box(.72,.03,.9).translate(s*(1.2+i*.78),0,0),0x0b2c7a),paint(box(.76,.022,.94).translate(s*(1.2+i*.78),0,0),0xb8c4d2))}}L.push(paint(new THREE.LatheGeometry([[0,0],[.25,.05],[.45,.2],[.52,.32]].map(a=>new THREE.Vector2(...a)),20).translate(0,.45,.1),0xe8ecf0),paint(cyl(.03,.03,.4,6).translate(0,.7,.1),0x999999),paint(cyl(.16,.22,.4,12).rotateX(Math.PI/2).translate(0,0,.7),0x222222));return mergeGeometries(L)}
// Nose up (+Y), engines at y = -3.4, about 6 units tall. Use with a vertexColors material
export function rocketGeo(){const w=0xe9ecef,L=[paint(new THREE.LatheGeometry([[0,-3],[.42,-3],[.5,-2.8],[.5,1.6],[.62,1.9],[.62,2.3],[.3,2.5],[0,2.5]].map(a=>new THREE.Vector2(...a)),28),w)];for(const y of[-1.6,.2,1.3])L.push(paint(cyl(.507,.507,.16,28).translate(0,y,0),0xc21a12));for(let i=0;i<4;i++){const a=i*Math.PI/2+.4,x=Math.cos(a)*.72,z=Math.sin(a)*.72;L.push(paint(new THREE.LatheGeometry([[0,-3.1],[.24,-3.1],[.26,-2.9],[.26,-.6],[.14,-.1],[0,.05]].map(a=>new THREE.Vector2(...a)),18).translate(x,0,z),i%2?w:0xd8dce0),paint(cyl(.13,.24,.35,14).translate(x,-3.25,z),0x222428),paint(cyl(.265,.265,.12,18).translate(x,-1.1,z),0x22262b))}for(let i=0;i<4;i++){const a=i*Math.PI/2;L.push(paint(at(box(.08,1.2,.12).translate(0,.6,0),Math.cos(a)*.35,2.2,Math.sin(a)*.35,Math.sin(a)*.75,0,-Math.cos(a)*.75),0xf09a12))}return mergeGeometries(L)}
// Additive rocket flame for a cone that points down from y = 0 to y = -1
export function flameMat(uT){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uT,uP:{value:1}},vertexShader:`varying vec3 p;varying vec3 n,v;void main(){p=position;vec4 q=vec4(position,1.);
#ifdef USE_INSTANCING
q=instanceMatrix*q;n=mat3(instanceMatrix)*normal;
#else
n=normal;
#endif
vec4 w=modelMatrix*q;n=normalize(mat3(modelMatrix)*n);v=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`uniform float uT,uP;varying vec3 p,n,v;${NOISE}void main(){float y=-p.y;float f=pow(abs(dot(normalize(n),normalize(v))),1.4);float k=fb(vec3(p.x*4.,p.y*2.+uT*26.,p.z*4.));float a=f*smoothstep(1.,.15,y+(.48-k)*.7)*uP;vec3 c=mix(vec3(1.,1.6,2.8),vec3(2.4,.75,.14),smoothstep(.05,.55,y));gl_FragColor=vec4(c*a,1.);}`})}
