// Props that only this film uses: the island, pot, lid, clamps, shaft, cutaway and corn.
import {THREE,mergeGeometries,RoundedBoxGeometry,V,clamp,ss,lerp,rng,n2,fbm,mat,uT,magmaMat,paint,at,box,cyl,blob} from 'engine/world.js';
import {SUN,vc,clip,steel,steelFx,red,copper,front} from 'engine/parts.js';
export * from 'engine/parts.js';
export const RIM=23;
export function H(x,z){
  const r=Math.hypot(x,z),a=Math.atan2(z,x);
  const edge=128+26*(fbm(Math.cos(a)*1.7+5,Math.sin(a)*1.7+5)-.47)*2;
  let land=1.6+3.2*fbm(x*.03+9,z*.03+3)+ss(70,120,r)*5*Math.max(0,fbm(x*.022+31,z*.022+8)-.42)*3;
  land=lerp(-7,land,1-ss(edge-16,edge+8,r));
  let c;
  if(r<9)c=RIM-5*(1-(r/9)**2);
  else{c=30*Math.pow(Math.max(0,1-r/66),1.72);
    const m=ss(10,18,r)*(1-ss(48,66,r));
    c+=m*((Math.abs(fbm(Math.cos(a)*7+20,Math.sin(a)*7+r*.02+20)-.47)*-9+1.1)+(fbm(x*.16,z*.16)-.47)*3);}
  return Math.max(land,c+land*ss(20,60,r)*.6);
}
export function terrain(){
  const S=340,N=640,g=new THREE.PlaneGeometry(S,S,N,N).rotateX(-Math.PI/2),p=g.attributes.position,c=new Float32Array(p.count*3),C=new THREE.Color();
  for(let i=0;i<p.count;i++)p.setY(i,H(p.getX(i),p.getZ(i)));
  g.computeVertexNormals();const nr=g.attributes.normal;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z),k=fbm(x*.08,z*.08);
    const grass=[lerp(.055,.13,k),lerp(.10,.17,k),.025],rock=[lerp(.10,.24,k),lerp(.075,.15,k),lerp(.065,.12,k)];
    let m=ss(56,34,r+ (k-.47)*40);const sand=1-ss(.5,1.5,y);const o=[0,1,2].map(j=>lerp(lerp(grass[j],rock[j],m),[.62,.5,.3][j],sand));c.set(o,i*3)}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));
  const m=new THREE.Mesh(g,mat({vertexColors:true,roughness:.95,clippingPlanes:[clip],side:THREE.DoubleSide},{uniforms:TU,color:`{float a=fb(wp*.9),b=fb(wp*4.);diffuseColor.rgb*=.45+1.15*a*(.5+b);float r=length(wp.xz);float cr=smoothstep(12.,8.,r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.022,.02),cr);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.86,.62)*(.6+.6*a),uPop*smoothstep(uPopR,uPopR-14.,r+a*12.));}`,height:`h=fb(wp*vec3(.8,1.6,.8))*1.1+fb(wp*3.1)*.35;`,bump:1}));
  m.receiveShadow=m.castShadow=true;return m}
export const TU={uPop:{value:0},uPopR:{value:0}};
export function trees(){
  const R=rng(5),g=blob(3,2,9,.55),cc=g.attributes.color;for(let i=0;i<cc.count;i++){const k=.45+.55*ss(-.5,.8,g.attributes.position.getY(i));cc.setXYZ(i,k,k,k)}
  const m=mat({vertexColors:true,roughness:.9,clippingPlanes:[clip]},{color:`diffuseColor.rgb*=.5+fb(lp*5.)*1.1;`,height:`h=fb(lp*6.)*.5;`,bump:1});
  const n=36000,I=new THREE.InstancedMesh(g,m,n),M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),C=new THREE.Color();let k=0;
  const pal=[0x2f4a16,0x3b5a1c,0x24400f,0x4a5a1a,0x6a4a16,0x7a3616,0x34511a];
  while(k<n){const a=R()*6.283,r=44+Math.sqrt(R())*100,x=r*Math.cos(a),z=r*Math.sin(a),h=H(x,z);if(h<1.5||R()>ss(42,64,r))continue;if(fbm(x*.045+3,z*.045)<.36)continue;const s=.62+.6*R();e.set(R()*.3,R()*6.3,R()*.3);q.setFromEuler(e);M.compose(V(x,h+s*.75,z),q,V(s,s*1.25,s));I.setMatrixAt(k,M);C.set(pal[Math.floor(R()*pal.length)]).multiplyScalar(.7+.6*R());I.setColorAt(k,C);k++}
  I.castShadow=I.receiveShadow=true;I.frustumCulled=false;return I}
export function pot(){
  const G=new THREE.Group(),P=[[0,0],[12.6,0],[13.8,.35],[14.6,1.1],[14.95,2.2],[15,3.4],[15,16.6],[15.1,16.9],[15.8,17.1],[16,17.35],[16,17.75],[15.8,18],[14.6,18],[14.4,17.8],[14.3,17.4],[14.3,3.4],[13.8,2],[12.6,1.4],[0,1.3]].map(a=>new THREE.Vector2(...a));
  const b=new THREE.Mesh(new THREE.LatheGeometry(P,128),steel);G.add(b);
  for(const y of[4.6,14.6]){const t=new THREE.Mesh(new THREE.TorusGeometry(15.05,.28,12,128).rotateX(Math.PI/2).translate(0,y,0),steel);G.add(t)}
  const rv=[];for(let i=0;i<48;i++)for(const y of[5.5,13.7]){const a=i/48*6.283;rv.push(new THREE.SphereGeometry(.22,8,6).translate(15*Math.cos(a),y,15*Math.sin(a)))}G.add(new THREE.Mesh(mergeGeometries(rv),steel));
  for(const s of[-1,1]){const h=new THREE.Mesh(new THREE.TorusGeometry(3.4,.75,16,48,Math.PI).rotateZ(-Math.PI/2),red());h.scale.x=1.15;h.position.set(s*15.4,11.5,0);if(s<0)h.rotation.y=Math.PI;G.add(h);for(const d of[-3.4,3.4]){const k=new THREE.Mesh(new RoundedBoxGeometry(1.2,1.9,1.9,3,.25),steel);k.position.set(s*15.4,11.5+d,0);G.add(k)}}
  G.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});return G}
export function lid(){const G=new THREE.Group(),P=[[0,5.2],[4,5],[8,4.1],[12,2.5],[14.6,.9],[15.9,.45],[16.3,.2],[16.3,-.1],[15.9,-.2],[14.2,-.2],[13.8,0]].map(a=>new THREE.Vector2(...a));
  G.add(new THREE.Mesh(new THREE.LatheGeometry(P,128),steelFx({},0)));
  const k=new THREE.Mesh(new THREE.LatheGeometry([[0,3],[1.6,3],[1.2,.6],[1,0]].reverse().map(a=>new THREE.Vector2(...a)),32),steelFx({},0));k.position.y=4.9;G.add(k);
  const s=new THREE.Mesh(new THREE.SphereGeometry(2.3,40,24).scale(1,.72,1),red());s.position.y=8.4;G.add(s);
  const t=new THREE.Mesh(new THREE.TorusGeometry(11,.22,10,96).rotateX(Math.PI/2).translate(0,3,0),steelFx({},0));G.add(t);
  G.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});return G}
export function clamps(){const A=[];for(let i=0;i<14;i++){const p=new THREE.Group(),a=(i+.5)/14*Math.PI*2;p.position.set(Math.cos(a)*16.1,16,Math.sin(a)*16.1);p.rotation.y=-a;const h=new THREE.Group();const m=new THREE.Mesh(mergeGeometries([paint(new RoundedBoxGeometry(.7,3.2,1.5,3,.2).translate(.5,1.6,0),0xc4140c),paint(new RoundedBoxGeometry(2.2,.7,1.5,3,.2).translate(-.35,3,0),0xc4140c),paint(cyl(.4,.4,2,16).rotateX(Math.PI/2).translate(.5,0,0),0x999999)]),vc({roughness:.3,metalness:.3}));m.castShadow=true;h.add(m);p.add(h);p.h=h;A.push(p)}return A}
export const tip={value:-1e3},glowY={value:-60};
export function shaftWall(){ // groove carved above tip
  const g=new THREE.PlaneGeometry(56,190,280,950).translate(0,-55,0);
  const m=new THREE.Mesh(g,mat({color:0x5a3a28,roughness:.9,flatShading:true},{uniforms:{uTip:tip,uGlow:glowY},vhead:NZ,vert:`{float x=transformed.x;float n=vfb(vec3(transformed.xy*.16,1.))*7.-3.4+vfb(vec3(transformed.xy*.6,4.))*1.6;float rr=2.35+.25*vfb(vec3(0.,transformed.y*1.5,x));float in1=step(abs(x),rr)*step(uTip,transformed.y);transformed.z=mix(max(n,-1.),-sqrt(max(0.,rr*rr-x*x))-.4,in1);}`,
   color:`{float s=fb(vec3(wp.xy*vec2(.3,.9),2.));float c=fb(wp*2.2);diffuseColor.rgb=mix(vec3(.05,.05,.075),vec3(.34,.17,.09),smoothstep(.3,.65,s))*(.4+1.2*c);}`,height:`h=fb(wp*1.4)*1.2+abs(fb(wp*.7+5.)-.47)*3.;`,bump:.8,
   emis:`{float d=length((wp.xy-vec2(0.,uGlow))*vec2(1.,.8));totalEmissiveRadiance+=vec3(.42,.06,.005)*exp(-d*.17)*(.15+fb(wp*1.5));}`}));m.receiveShadow=true;return m}
const NZ=`float vh3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float vvn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(vh3(i),vh3(i+vec3(1,0,0)),f.x),mix(vh3(i+vec3(0,1,0)),vh3(i+vec3(1,1,0)),f.x),f.y),mix(mix(vh3(i+vec3(0,0,1)),vh3(i+vec3(1,0,1)),f.x),mix(vh3(i+vec3(0,1,1)),vh3(i+vec3(1,1,1)),f.x),f.y),f.z);}float vfb(vec3 p){return .5*vvn(p)+.25*vvn(p*2.03+3.)+.125*vvn(p*4.1+7.);}`;
export const CH={y:-34,rx:21,ry:10};
export function cutaway(){const G=new THREE.Group(),s=new THREE.Shape();s.moveTo(-160,-140);for(let x=-160;x<=160;x+=.5)s.lineTo(x,H(x,0));s.lineTo(160,-140);
  const cap=new THREE.Mesh(new THREE.ShapeGeometry(s),mat({roughness:.95},{color:`{vec3 p=wp;float top=smoothstep(2.,60.,length(wp.xy-vec2(0.,10.)));float b=fb(vec3(p.x*.06,p.y*.32+fb(p*.08)*3.,1.));float c=fb(p*.8);vec3 k=mix(vec3(.10,.065,.055),vec3(.33,.19,.12),smoothstep(.3,.62,b));diffuseColor.rgb=k*(.45+1.1*c)*.55;}`,height:`h=fb(wp*.7)*2.+fb(wp*2.5)*.6;`,bump:1.1,emis:`{float d=length((wp.xy-vec2(0.,-34.))*vec2(.55,1.))-10.;totalEmissiveRadiance+=vec3(.5,.06,.004)*exp(-max(d,0.)*.15)*(.35+fb(wp*.6));}`}));G.add(cap);
  const S2=new THREE.Shape();for(let i=0;i<=120;i++){const a=i/120*6.2832,k=1+.16*(fbm(Math.cos(a)*2+9,Math.sin(a)*2+9)-.47)*2,x=Math.cos(a)*CH.rx*k,y=CH.y+Math.sin(a)*CH.ry*k;i?S2.lineTo(x,y):S2.moveTo(x,y)}
  G.add(new THREE.Mesh(new THREE.ShapeGeometry(S2).translate(0,0,.12),magmaMat()));
  const cm=copper();G.pipes=[];for(let i=-3;i<=3;i++){const c=new THREE.CatmullRomCurve3([V(i*4.6,CH.y,0),V(i*4.4,-14,0),V(i*3.6,6,0),V(i*2.9,17,0),V(i*2.9,RIM+.6,0)]);const p=new THREE.Mesh(new THREE.TubeGeometry(c,60,.72,14),cm);p.position.z=.3;p.castShadow=true;G.add(p);G.pipes.push(p)}
  return G}
export function kernelGeo(){const P=[[0,-1.05],[.22,-1],[.34,-.8],[.5,-.45],[.74,0],[.84,.4],[.74,.78],[.42,1],[0,1.05]].map(a=>new THREE.Vector2(...a)),g=new THREE.LatheGeometry(new THREE.SplineCurve(P).getPoints(14),16).scale(1,1,.68),p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const k=ss(-.95,-.35,p.getY(i));c.set([lerp(.95,.98,k),lerp(.8,.42,k),lerp(.5,.02,k)],i*3)}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g}
export const kernelMat=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.32,clearcoat:.7,clearcoatRoughness:.2,emissive:0x3a1400,emissiveIntensity:.35});
export const popMat=mat({vertexColors:true,roughness:.75,emissive:0x7d5f38,emissiveIntensity:.42},{height:`h=fb(lp*4.)*.35;`,bump:.7});