// "Turn the Moon into a giant disco ball": made with the kit, and written to be read. The Moon is at the origin, radius 10.
import {THREE,V,clamp,ss,lerp,easeOut,n2,rng,uT,mat,Inst,Puffs,NOISE,box,cyl,RoundedBoxGeometry} from 'engine/world.js';
import {cam,look,shake,run,TL,orbit,sunLight,envMap} from 'engine/core.js';
import {gauge} from 'engine/parts.js';
import {stars,earthKit} from 'engine/space.js';
const S={...TL.S,...TL.M},R=10,UP=V(0,1,0);
cam.near=.1;cam.far=3000;

// ---------- space, light, reflections
const scene=new THREE.Scene(),SUN=V(-.6,.45,.66).normalize(),sky=stars(SUN);scene.add(sky);
const studio=envMap([.05,.08,.16],[.04,.05,.10],[[[-45,30,40],[26,40],[8,7.6,7]],[[48,12,14],[10,46],[.8,1.6,3.4]],[[10,-46,20],[50,18],[.9,.25,.7]],[[20,50,-10],[16,16],[3.5,3,1.6]],[[-30,-8,-50],[20,30],[.3,1.4,1.6]]]);
const party=envMap([.10,.03,.16],[.03,.08,.16],[[[-45,30,40],[18,30],[9,2.2,6]],[[48,12,14],[14,40],[1.2,5,9]],[[10,-46,20],[50,18],[7,4.4,1]],[[20,50,-10],[20,20],[9,8,5]],[[0,6,60],[16,16],[6,6,7]],[[-30,-8,-50],[20,30],[2,8,4]]]);
scene.environment=studio;const sun=sunLight(scene,SUN,{color:0xfff1dd,intensity:3.4});scene.add(new THREE.HemisphereLight(0x5f8fd8,0x1a2c50,.3));
const earthSun=SUN.clone(),snow={value:0},earth=earthKit({radius:40,sun:earthSun,time:uT,snow}),earthAt=new THREE.Group();earthAt.add(earth.earthG,earth.clouds,earth.atm);scene.add(earthAt);

// ---------- the Moon, and the cement that flows over it. uCoat: -1.2 = bare, 1.2 = covered
const uCoat={value:-2};
const craters=`float cr(vec3 p){vec3 i=floor(p),f=fract(p);float h=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(float(x),float(y),float(z));vec3 o=vec3(h3(i+g+1.7),h3(i+g+5.1),h3(i+g+9.3));float r=.18+.34*h3(i+g+3.3);float d=length(g+o-f)/r;h+=smoothstep(1.,.75,d)*(-.55+.35*d*d)*r+exp(-pow((d-1.)*5.,2.))*.24*r;}return h;}`;
const coat=`float edge=(1.-uCoat)*.5*20.-10.+(fb(lp*.5)-.48)*7.+(fb(vec3(lp.x*1.6,lp.y*.25,lp.z*1.6))-.48)*6.;float ct=smoothstep(-.25,.25,lp.y-edge);float lip=exp(-pow((lp.y-edge-.35)*1.3,2.));`;
const moon=new THREE.Mesh(new THREE.SphereGeometry(R,256,160),mat({color:0xffffff,roughness:.95},{uniforms:{uCoat},
 color:`{${coat}float m=smoothstep(.40,.60,fb(lp*.23+2.));vec3 c=mix(vec3(.30,.29,.28),vec3(.11,.11,.115),m)*(.65+.7*fb(lp*2.2));c+=max(0.,cr(lp*.55))*.5;diffuseColor.rgb=mix(c,vec3(.27,.275,.285)*(.8+.4*fb(lp*1.3)),ct);}`,
 rough:`{${coat}roughnessFactor=mix(.95,.26+.25*fb(lp*3.),ct);}`,
 height:`${coat}float rk=cr(lp*.55)*1.1+cr(lp*1.5)*.45+fb(lp*3.)*.18;h=mix(rk,.35+lip*.35+fb(lp*.9)*.5,ct);`,bump:1}));
moon.castShadow=moon.receiveShadow=true;
const ball=new THREE.Group();ball.add(moon);scene.add(ball);

// the shader needs the crater function "cr" defined above main()
{const old=moon.material.onBeforeCompile;moon.material.onBeforeCompile=s=>{old(s);s.fragmentShader=s.fragmentShader.replace('void main() {',craters+'\nvoid main() {')}}

// ---------- props
const steel=new THREE.MeshStandardMaterial({color:0xaeb6bf,metalness:1,roughness:.26}),dark=new THREE.MeshStandardMaterial({color:0x1b1f26,metalness:.7,roughness:.45}),yellow=new THREE.MeshStandardMaterial({color:0xf09a12,metalness:.25,roughness:.38}),red=new THREE.MeshPhysicalMaterial({color:0xc21a12,roughness:.28,clearcoat:1,clearcoatRoughness:.1}),brass=new THREE.MeshStandardMaterial({color:0xd6a245,metalness:1,roughness:.25});
const lathe=(p,m,n=64)=>new THREE.Mesh(new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(...a)),n),m);
const shadow=o=>{o.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});return o};
// cement pipe: mouth at y = 0, pointing down
const pipe=new THREE.Group();pipe.add(lathe([[1.5,0],[2,0],[2.1,.3],[2.1,1.2],[1.7,1.5],[1.7,40],[1.5,40],[1.5,0]],yellow),lathe([[1.72,3],[2.05,3.1],[2.05,3.9],[1.72,4]],steel),lathe([[1.72,9],[2.05,9.1],[2.05,9.9],[1.72,10]],steel));for(let i=0;i<10;i++){const b=new THREE.Mesh(cyl(.16,.16,.25,6),brass);b.position.set(Math.cos(i*.628)*1.9,1.45,Math.sin(i*.628)*1.9);pipe.add(b)}shadow(pipe);
const pour=new THREE.Mesh(new THREE.CylinderGeometry(1.35,1.75,1,48,40,true),mat({color:0x4a4c50,roughness:.3,side:THREE.DoubleSide},{uniforms:{uT},height:`h=fb(vec3(lp.x*1.4,wp.y*.5+uT*9.,lp.z*1.4))*.9;`,bump:1}));
// mirrors: one flat tile per cell, in rings like a real disco ball
const tiles=[];{const q=rng(5),rows=46;for(let i=1;i<rows;i++){const th=i/rows*Math.PI,n=Math.round(Math.sin(th)*rows*2);for(let j=0;j<n;j++){const a=(j+.5*(i%2))/n*6.2832;tiles.push({d:V().setFromSphericalCoords(1,th,a),u:q(),v:q(),w:q(),th,a})}}}
const mirrors=new Inst(new THREE.BoxGeometry(.60,.16,.60),new THREE.MeshStandardMaterial({color:0xf2f5fa,metalness:1,roughness:.045}),tiles.length);ball.add(mirrors.m);
const _q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_m=new THREE.Matrix4(),_s=V(),_e=new THREE.Euler(),_b=new THREE.Matrix4();
// progress(tile) -> 0 = far away, 1 = glued on
const layTiles=progress=>{mirrors.begin();for(const k of tiles){const p=clamp(progress(k));if(p<=0)continue;const e=1-p,out=e*e*16;const east=V(Math.cos(k.a),0,-Math.sin(k.a)),z=east.clone().cross(k.d);_b.makeBasis(east,k.d,z);_q.setFromRotationMatrix(_b);_q2.setFromEuler(_e.set((k.v-.5)*.10+e*k.v*9,0,(k.w-.5)*.10+e*k.w*7));_q.multiply(_q2);_m.compose(k.d.clone().multiplyScalar(R+.16+out).addScaledVector(east,out*(k.u-.5)*.9),_q,_s.setScalar(Math.min(1,p*3)));mirrors.set(_m)}mirrors.end();mirrors.m.visible=true};
const done=()=>1;
// motor: sits on the top of the ball, y = 0 is its base
const motor=new THREE.Group(),rotor=new THREE.Group();motor.add(lathe([[0,0],[2.6,0],[2.7,.15],[2.7,.5],[2.3,.7],[1.9,.75],[0,.75]],steel),lathe([[0,.75],[1.75,.75],[1.9,.95],[1.9,3.1],[1.7,3.4],[0,3.4]],red),lathe([[0,3.4],[1.2,3.4],[1.25,3.55],[1.0,3.9],[0,4]],dark));for(let i=0;i<22;i++){const f=new THREE.Mesh(new RoundedBoxGeometry(.12,1.9,.34,2,.04),dark);f.position.set(Math.cos(i*.2856)*1.95,2.0,Math.sin(i*.2856)*1.95);f.rotation.y=-i*.2856;motor.add(f)}
const bolts=[];for(let i=0;i<8;i++){const b=new THREE.Group();b.position.set(Math.cos(i*.785+.2)*2.35,.72,Math.sin(i*.785+.2)*2.35);b.add(new THREE.Mesh(cyl(.19,.19,.2,6),brass),new THREE.Mesh(cyl(.08,.08,.9,10).translate(0,-.45,0),steel));motor.add(b);bolts.push(b)}
rotor.add(lathe([[.0,0],[.34,0],[.34,40],[0,40]],steel),lathe([[.35,.6],[.7,.65],[.7,1.1],[.35,1.15]],yellow));rotor.position.y=3.9;motor.add(rotor);shadow(motor);scene.add(motor);
// spotlight: shines along -Z
const lamp=new THREE.Group(),uOn={value:0};{const b=new THREE.Group();b.rotation.x=-Math.PI/2;b.add(lathe([[0,-4],[1.6,-4],[2.2,-3.6],[2.5,-2.4],[3.1,0],[3.5,2.2],[3.5,2.9],[3.25,2.9],[3.25,2.2],[2.9,.4],[0,.2]],yellow),lathe([[3.5,1.7],[3.75,1.75],[3.75,2.35],[3.5,2.4]],dark),lathe([[2.52,-2.3],[2.8,-2.25],[2.95,-1.3],[2.8,-1.2]],steel));
 for(let i=0;i<12;i++){const f=new THREE.Mesh(box(.14,1.5,.8),dark);f.position.set(Math.cos(i*.5236)*2.25,-3.1,Math.sin(i*.5236)*2.25);f.rotation.y=-i*.5236;b.add(f)}
 const lens=new THREE.Mesh(new THREE.SphereGeometry(4.2,64,24,0,6.2832,0,.88).translate(0,-.72,0),new THREE.ShaderMaterial({uniforms:{uOn},vertexShader:`varying vec3 p,n,v;void main(){p=position;n=normalize(normalMatrix*normal);vec4 w=modelViewMatrix*vec4(position,1.);v=normalize(-w.xyz);gl_Position=projectionMatrix*w;}`,fragmentShader:`uniform float uOn;varying vec3 p,n,v;void main(){float r=length(p.xz)/3.25;float ring=.5+.5*cos(r*44.);float f=pow(1.-max(0.,dot(n,v)),3.);vec3 off=vec3(.05,.07,.10)+vec3(.10,.13,.17)*ring+vec3(.5,.7,1.)*f;gl_FragColor=vec4(mix(off,vec3(5.5,5.,4.)*(1.15-.5*r)*(.8+.2*ring),uOn),1.);}`}));b.add(lens);lamp.add(b);
 for(const s of[-1,1]){const a=new THREE.Mesh(new RoundedBoxGeometry(.5,1.2,5,3,.12),dark);a.position.set(s*3.9,0,1);lamp.add(a);for(let i=0;i<3;i++){const p=new THREE.Mesh(box(3.6,.1,4.2),new THREE.MeshStandardMaterial({color:0x1440b0,metalness:.1,roughness:.42}));p.position.set(s*(6.6+i*3.9),0,1.6);const fr=new THREE.Mesh(box(3.8,.07,4.4),steel);fr.position.copy(p.position);p.rotation.x=fr.rotation.x=1.0;fr.translateY(-.05);lamp.add(p,fr)}}}
shadow(lamp);scene.add(lamp);
// light beam, a soft cone along -Z of the lamp
const beamM=(c,k)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uK:{value:k},uC:{value:new THREE.Color(...c)}},vertexShader:`attribute vec3 tint;varying vec3 n,v,t;varying float y;void main(){y=uv.y;t=tint;vec4 q=vec4(position,1.);vec3 m=normal;
#ifdef USE_INSTANCING
q=instanceMatrix*q;m=mat3(instanceMatrix)*m;
#endif
vec4 w=modelViewMatrix*q;n=normalize(normalMatrix*m);v=normalize(-w.xyz);gl_Position=projectionMatrix*w;}`,fragmentShader:`uniform float uK;uniform vec3 uC;varying vec3 n,v,t;varying float y;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),1.6);gl_FragColor=vec4(uC*t*f*uK*pow(1.-y,1.5)*smoothstep(0.,.03,y),1.);}`});
const tint=(g,n,f)=>{const a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(f(i),i*3);g.setAttribute('tint',g.index&&f.inst?new THREE.InstancedBufferAttribute(a,3):new THREE.BufferAttribute(a,3));return g};
const coneG=new THREE.CylinderGeometry(9,3.1,40,64,1,true).translate(0,20,0);tint(coneG,coneG.attributes.position.count,()=>[1,1,1]);const cone=new THREE.Mesh(coneG.rotateX(-Math.PI/2),beamM([1,.93,.78],.55));cone.position.z=-2.6;lamp.add(cone);
// reflected rays that turn with the ball
const NR=64,rayG=new THREE.CylinderGeometry(1.5,.12,46,12,1,true).translate(0,23,0);{const f=i=>new THREE.Color().setHSL((i*.618)%1,.85,.6).toArray();f.inst=true;tint(rayG,NR,f)}
const rayM=beamM([1,1,1],1),rays=new THREE.InstancedMesh(rayG,rayM,NR);rays.frustumCulled=false;rays.renderOrder=6;for(let i=0;i<NR;i++){const y=1-2*(i+.5)/NR,q=Math.sqrt(1-y*y),a=i*2.4;const d=V(q*Math.cos(a),y*.9,q*Math.sin(a)).normalize();_q.setFromUnitVectors(UP,d);_m.compose(d.multiplyScalar(R),_q,_s.set(.7+.6*((i*.37)%1),1,.7+.6*((i*.37)%1)));rays.setMatrixAt(i,_m)}ball.add(rays);
// coloured dots sweeping over the Earth
const uAng={value:0},uDots={value:0},uC={value:V()};const dots=new THREE.Mesh(new THREE.SphereGeometry(40.45,160,100),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uAng,uDots},vertexShader:`varying vec3 w,n;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}`,fragmentShader:`uniform float uAng,uDots;varying vec3 w,n;${NOISE}void main(){vec3 d=normalize(w);float a=atan(d.x,d.z)+uAng;float th=acos(clamp(d.y,-1.,1.));float row=th*30.;float ri=floor(row);float cnt=floor(sin((ri+.5)/30.)*94.);float u=fract(a/6.28318+.5*mod(ri,2.)/cnt)*cnt;float id=floor(u);vec2 f=vec2(fract(u)-.5,fract(row)-.5);float hv=h3(vec3(id,ri,2.));float s=smoothstep(.36,.18,length(f))*step(.34,hv);vec3 c=clamp(abs(fract(hv*7.3+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);c=mix(vec3(1.),c,.8);float k=max(0.,dot(n,-d));gl_FragColor=vec4(c*s*pow(k,.6)*uDots*(.7+.6*fract(hv*31.)),1.);}`}));dots.renderOrder=4;earthAt.add(dots);
const dial=gauge('GROOVY');scene.add(dial);
const sparks=new Inst(cyl(.03,.005,1,5).translate(0,.5,0),new THREE.MeshBasicMaterial({color:new THREE.Color(3,1.9,.7)}),500,false);scene.add(sparks.m);
const puffs=new Puffs(900,SUN);scene.add(puffs.m);

// ---------- helpers
const props=[pipe,pour,mirrors.m,motor,lamp,cone,rays,dots,earthAt,dial,sparks.m];scene.add(pipe,pour);const show=(...o)=>o.forEach(x=>x.visible=true);
const putEarth=(x,y,z,s,turn)=>{earthAt.visible=true;earthAt.position.set(x,y,z);earthAt.scale.setScalar(s);earth.earthG.rotation.y=turn;earth.clouds.rotation.y=turn*1.02};
const burst=(age,n,o,speed,life,len)=>{for(let i=0;i<n;i++){if(age<0||age>life)break;const a=i*2.4,q=(i*.618)%1,v=V(Math.cos(a)*(.5+q),.35+.9*((i*.377)%1),Math.sin(a)*(.5+q)).multiplyScalar(speed*(.5+.7*q));const p=o.clone().addScaledVector(v,age);p.y-=6*age*age;v.y-=12*age;_q.setFromUnitVectors(UP,v.clone().normalize().negate());_m.compose(p,_q,_s.set(1,len*(1-age/life),1));sparks.set(_m)}};
const glueOrder=k=>.5-k.d.dot(V(.25,.55,.8).normalize())*.42+(k.u-.5)*.16; // the side facing the camera comes first
const spin={value:0},SPEED=.55;

// ---------- shots: t = seconds since the shot began, d = length of the shot
const shots={
 cement(t,d){putEarth(-70,-40,-190,.55,2.2);const go=.35,k=ss(go,d+.5,t);uCoat.value=lerp(-1.25,1.0,k);show(pipe,pour);const y=R+5.5+18*Math.pow(clamp(1-t/.45),2);pipe.position.set(0,y,0);const len=Math.max(.01,(y-R+.4)*clamp((t-go+.1)/.18));pour.scale.y=len;pour.position.set(0,y-len/2,0);pour.visible=t>go-.1;
  if(t>go)for(let i=0;i<60;i++){const u=(t*1.6+i/60)%1,a=i*2.4;puffs.add(Math.cos(a)*(1.6+u*2.6),R+.2+u*1.1-u*u*1.2,Math.sin(a)*(1.6+u*2.6),.35+u*.9,.5,.5,.53,.5*(1-u),i)}
  look(orbit(lerp(-.5,-.15,t/d),lerp(27,47,easeOut(t/d)),lerp(17,10,easeOut(t/d))),V(0,lerp(8,1.5,easeOut(t/d)),0),52);shake(t,.10)},
 tiles(t,d){putEarth(-70,-40,-190,.55,2.2);uCoat.value=1.3;layTiles(k=>(t/d*1.25-glueOrder(k)*1.05+.1)/.16);look(orbit(lerp(-.25,.15,t/d),lerp(50,44,t/d),9),V(0,0,0),50);shake(t,.06)},
 press(t,d){uCoat.value=1.3;const c=V(.25,.62,.75).normalize();layTiles(k=>{const a=Math.acos(clamp(k.d.dot(c),-1,1));return a>.24?1:(t-.02-k.u*.55-a*.6)/.28});const o=c.clone().multiplyScalar(R);look(o.clone().addScaledVector(c,lerp(5.4,4.6,t/d)).add(V(-3.2+t*.9,-2.6,.6)),o.clone().add(V(.1,.1,0)),54);shake(t,.07)},
 motor(t,d){putEarth(60,-30,-200,.6,1.2);uCoat.value=1.3;layTiles(done);motor.visible=true;const hit=.5,g=Math.pow(clamp(1-t/hit),1.6),h=t-hit;motor.position.y=R+.25+g*15;motor.rotation.y=g*1.2;bolts.forEach((b,i)=>{const u=clamp((h-.25-i*.09)/.25);b.position.y=.72+.75*(1-u);b.rotation.y=u*20});sparks.begin();if(h>0){burst(h,120,V(0,R+.6,0),11,.55,.8);bolts.forEach((b,i)=>burst(h-.5-i*.09,14,V(b.position.x,R+1.2,b.position.z),5,.3,.35))}sparks.end();show(sparks.m);
  look(orbit(lerp(.55,.15,t/d),lerp(14,19,t/d),R+lerp(6.5,7.5,t/d)),V(0,R+lerp(1.6,.4,t/d),0),54);if(h>0)shake(t,.9*Math.exp(-h*5)+.02)},
 lamp(t,d){putEarth(-18,-62,-120,1,1.9+t*.02);uCoat.value=1.3;show(lamp);const k=easeOut(t/1.1);lamp.position.set(lerp(26,1.5,k),lerp(5,1,k),0);lamp.rotation.set(-.10,Math.PI+lerp(-.9,.42,ss(0,d,t)),lerp(.35,.04,k));for(let i=0;i<30;i++){const u=(t*2+i/30)%1,s=i%2?1:-1;puffs.add(lamp.position.x+s*4.4+u*5*(1-k)+s*u*1.2,lamp.position.y-.4-u*.8,-3.5-u*1.5,.15+u*.9,1,1.05,1.2,.5*(1-u)*(1-ss(.9,1.5,t)),i)}
  look(V(lerp(-4,1,t/d),lerp(5,3.4,t/d),lerp(27,23,t/d)),V(lerp(1.6,.8,t/d),.2,0),56)},
 on(t,d){const L=S.light-S.on,h=t-L;uCoat.value=1.3;layTiles(done);motor.visible=lamp.visible=true;motor.position.y=R+.25;putEarth(-70,-60,-190,.9,1.4);
  lamp.scale.setScalar(.5);lamp.position.set(-6.2,13.5,13);lamp.lookAt(0,1,0);lamp.rotateY(Math.PI);const on=h<0?0:h<.06?1:h<.12?.25:1;uOn.value=on;cone.visible=on>.1;cone.material.uniforms.uK.value=.5*on;const a=h>0?SPEED*h*Math.min(1,h/1.2):0;ball.rotation.y=a;rotor.rotation.y=a*6;if(h>0){scene.environment=party;rays.visible=true;rayM.uniforms.uK.value=.9*ss(.05,.5,h);scene.environmentIntensity=1+1.2*Math.exp(-h*3)}
  const k=h<0?0:easeOut(h/1.6);look(orbit(lerp(.16,-.12,k)+t*.03,lerp(47,62,k),lerp(7,9,k)),V(lerp(-3,0,k),1.5,0),50);shake(t,h<0?.04:1.1*Math.exp(-h*3.2)+.08)},
 party(t,d){uCoat.value=1.3;layTiles(done);motor.visible=true;motor.position.y=R+.25;scene.environment=party;earthSun.set(-.55,.25,-.8).normalize();const k=ss(0,d*.8,t),a=1.2+SPEED*t;ball.rotation.y=a;rotor.rotation.y=a*6;rays.visible=dots.visible=true;rayM.uniforms.uK.value=.5;uAng.value=-a;uDots.value=1.5*ss(0,.4,t);putEarth(6,-66,-34,1,2.6+t*.03);
  look(V(lerp(-16,7,k),lerp(-3,9,k),lerp(66,92,k)),V(lerp(0,1,k),lerp(-10,-21,k),-8),55);shake(t,.05)},
};
const size={press:4,motor:8,lamp:16,party:16,on:24};

function pose(name,t,d,start){
 props.forEach(o=>o.visible=false);uT.value=start+t;uOn.value=uDots.value=0;ball.rotation.set(0,0,0);motor.rotation.set(0,0,0);lamp.scale.setScalar(1);scene.environment=studio;scene.environmentIntensity=1;earthSun.copy(SUN);moon.visible=name!=='lamp';
 puffs.begin();shots[name](t,d);scene.updateMatrixWorld(true);puffs.end(cam);sky.position.copy(cam.position);
 sun.aim(name==='press'?V(.25,.62,.75).normalize().multiplyScalar(R):name==='motor'?V(0,R+1,0):V(0,0,0),size[name]||18);return scene}
run(TL,pose,(n,l)=>{const h=l-(S.light-S.on);return n==='on'&&h>0&&h<.16?.6*(1-h/.16):0},{bloom:[.5,.6,1.0]});
