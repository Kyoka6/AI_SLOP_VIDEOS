// A small complete film that shows every pattern. Replace the props and shots, keep the structure.
// Rules that matter: shots are pure functions of time (no Math.random, no state kept between frames), +Y is up,
// and every prop is hidden before each shot, so a shot must show() what it uses.
import {THREE,V,clamp,ss,lerp,easeOut,n2,uT,mat,Puffs,RoundedBoxGeometry} from 'engine/world.js';
import {r,cam,look,shake,run,TL,orbit,sunLight,envFromSky} from 'engine/core.js';
import {SUN,sky,ocean,heli,gauge,steelFx} from 'engine/parts.js';
const S={...TL.S,...TL.M};            // shot starts and named moments, in seconds
cam.near=.3;cam.far=4000;r.localClippingEnabled=true;

// ---------- world
const scene=new THREE.Scene(),dome=sky();scene.add(dome,ocean());scene.environment=envFromSky(sky());scene.environmentIntensity=.6;scene.fog=new THREE.Fog(0x9fcdf2,140,1500);
const sun=sunLight(scene,SUN),puffs=new Puffs(900,SUN);scene.add(puffs.m);

// ---------- props
const shadow=o=>{o.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});return o};
const ball=new THREE.Group();ball.add(new THREE.Mesh(new THREE.SphereGeometry(10,96,64),steelFx({},0)));
for(const y of[-5.5,5.5])ball.add(new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(100-y*y)+.1,.35,12,96).rotateX(Math.PI/2).translate(0,y,0),new THREE.MeshPhysicalMaterial({color:0xc4140c,roughness:.3,clearcoat:1})));
const dial=gauge('SPLASH');dial.scale.setScalar(.85);dial.position.set(0,1,10.3);ball.add(dial);
const copter=heli(),cable=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,1,10),new THREE.MeshStandardMaterial({color:0x9aa2aa,metalness:.9,roughness:.35}));
const props=[ball,copter,cable].map(shadow);scene.add(...props);
const show=(...o)=>o.forEach(x=>x.visible=true);
const hang=y=>{ball.position.y=y;copter.position.set(0,y+36,0);copter.r[0].rotation.y=uT.value*31;copter.r[1].rotation.y=-uT.value*31;cable.position.set(0,y+22,0);cable.scale.y=25;show(ball,copter,cable)};
// white water thrown up by the ball; age = seconds since it hit
const spray=age=>{for(let i=0;i<420;i++){const a=i*2.39996,q=(i*.618)%1,w=(i*.377)%1,life=.8+1.3*q,u=age/life;if(u<0||u>1)continue;const up=10+24*w*w,y=age*up-16*age*age;if(y<-1)continue;const d=9.6+age*(3+13*q);puffs.add(Math.cos(a)*d,y,Math.sin(a)*d,.5+1.1*q+2.2*u,1,1.03,1.08,.85*(1-u)**1.3,i)}};

// ---------- shots: t = seconds since the shot began, d = length of the shot
const shots={
 drop(t,d){const hit=S.splash-S.drop,y=t<hit?lerp(46,8,Math.pow(t/hit,1.6)):6+2*Math.exp(-(t-hit)*3)*Math.cos((t-hit)*7);hang(y);spray(t-hit);
  look(orbit(lerp(-.5,-.2,t/d),62,7),V(0,lerp(24,11,ss(0,hit,t)),0),55);if(t>hit)shake(t,1.4*Math.exp(-(t-hit)*3.5))},
 close(t,d){hang(6);dial.n.rotation.z=(135-270*clamp(.2+.7*ss(0,d,t)+.03*n2(t*22,2)))*Math.PI/180;look(V(lerp(5,1,t/d),8.5,24),V(0,6.9,10),44);shake(t,.12+.3*t/d)},
 payoff(t,d){const y=6+1.1*Math.sin(t*1.6);ball.position.y=y;ball.rotation.z=.07*Math.sin(t*1.3);show(ball);spray(t%2.4);look(orbit(.5+t*.1,lerp(40,92,easeOut(t/d)),lerp(9,30,easeOut(t/d))),V(0,6,0),52)},
};
const size={drop:55,close:16,payoff:45}; // half the width the shadow must cover in each shot

function pose(name,t,d,start){
 props.forEach(o=>o.visible=false);ball.rotation.set(0,0,0);uT.value=start+t;puffs.begin();
 shots[name](t,d);
 puffs.end(cam);dome.position.copy(cam.position);sun.aim(V(0,name==='close'?6:10,0),size[name]||50);return scene}
run(TL,pose,(n,l)=>n==='drop'&&l>S.splash-S.drop?Math.max(0,.3*(1-(l-(S.splash-S.drop))/.12)):0);
