import {THREE,V,clamp,ss,lerp,easeOut,easeIn,rng,n2,fbm,uT,blob,Inst,Puffs,RoundedBoxGeometry,magmaMat,mat} from 'engine/world.js';
import {H,RIM} from './models.js';
import * as M from './models.js';
import {r,cam,look,TL,run} from 'engine/core.js';
const S={...TL.S,...TL.M};
r.localClippingEnabled=true;cam.near=.3;cam.far=4000;
const scene=new THREE.Scene(),ug=new THREE.Scene();
const sky=M.sky();scene.add(sky);
{const e=new THREE.Scene();e.add(M.sky());const p=new THREE.PMREMGenerator(r);const t=p.fromScene(e,0,.1,3000).texture;scene.environment=t;ug.environment=t;scene.environmentIntensity=.62;ug.environmentIntensity=.12}
scene.fog=new THREE.Fog(0x9fcdf2,140,1500);
const sun=new THREE.DirectionalLight(0xfff0d8,3.6);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0004;sun.shadow.normalBias=.12;scene.add(sun,sun.target);
const potL=new THREE.PointLight(0xff5a10,0,90,1.6);scene.add(potL);
const ter=M.terrain(),sea=M.ocean(),tr=M.trees(),pot=M.pot(),lid=M.lid(),cl=M.clamps(),cut=M.cutaway(),gg=M.gauge();
const clG=new THREE.Group();cl.forEach(c=>clG.add(c));pot.add(clG);
gg.position.set(0,9.6,16);pot.add(gg);
scene.add(ter,sea,tr,pot,lid,cut);
const helis=[0,1,2,3].map(()=>{const h=M.heli();h.scale.setScalar(1.35);scene.add(h);return h});
const cabM=new THREE.MeshStandardMaterial({color:0x9aa2aa,metalness:.9,roughness:.35});
const cabs=helis.map(()=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,1,10),cabM);c.castShadow=true;scene.add(c);return c});
const stretch=(m,a,b)=>{m.position.copy(a).lerp(b,.5);m.scale.y=a.distanceTo(b);m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())};
const rigs=new Inst(M.rigGeo(),M.rigMat,400);scene.add(rigs.m);
const bit=M.drillBit(1,12),bigRig=new THREE.Mesh(M.rigGeo(),M.rigMat);bigRig.castShadow=bigRig.receiveShadow=true;scene.add(bit,bigRig);
const planes=new Inst(M.plane(),M.planeMat,40);scene.add(planes.m);
const kern=new Inst(M.kernelGeo(),M.kernelMat,14000);scene.add(kern.m);
const popHi=[1,2,3].map(s=>new Inst(blob(s*17,9,11,.62),M.popMat,1500)),popLo=[1,2,3].map(s=>new Inst(blob(s*17,4,11,.62),M.popMat,16000));[...popHi,...popLo].forEach(p=>scene.add(p.m));
const popHip=[1,2,3].map(s=>s);
const rocks=new Inst(blob(77,2,5,.4),mat({color:0x4a382c,roughness:.95},{height:`h=fb(lp*4.);`}),1200);scene.add(rocks.m);
const butterM=new THREE.MeshPhysicalMaterial({color:0xffc93a,roughness:.34,clearcoat:.5,clearcoatRoughness:.3,emissive:0x6a3c00,emissiveIntensity:.35});
const butter=new Inst(new RoundedBoxGeometry(5.2,15,5.2,5,.45),butterM,30);scene.add(butter.m);
const drops=new Inst(new THREE.SphereGeometry(1,12,8),butterM,900);scene.add(drops.m);
const pool=new THREE.Mesh(new THREE.CircleGeometry(14.4,96).rotateX(-Math.PI/2),mat({color:0xffb81c,roughness:.12,emissive:0x7a4200,emissiveIntensity:.4},{uniforms:{uT},height:`h=fb(vec3(wp.xz*.35,uT*1.6))*1.6+fb(vec3(wp.xz*1.1,uT*2.))*.3;`,bump:.7}));pool.receiveShadow=true;pot.add(pool);
const ring=new THREE.Mesh(new THREE.RingGeometry(.86,1,128).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(3,2.6,2),transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));scene.add(ring);
const puffs=new Puffs(1400,M.SUN);scene.add(puffs.m);
// underground
const wall=M.shaftWall(),ub=M.drillBit(2.1,70),pipe=new THREE.Mesh(new THREE.CylinderGeometry(1.75,1.75,120,40,1,true).translate(0,60,0),M.copper()),lip=new THREE.Mesh(new THREE.TorusGeometry(1.8,.22,12,48).rotateX(Math.PI/2),M.copper());
pipe.material.side=THREE.DoubleSide;pipe.add(lip);for(let i=1;i<8;i++){const c=lip.clone();c.position.y=i*13;pipe.add(c)}
const mg=new THREE.Mesh(new THREE.SphereGeometry(1,96,48).scale(22,11,6),magmaMat());mg.position.set(0,-76,-1.5);
const ul=new THREE.PointLight(0xffc08a,900,60,1.7),ul2=new THREE.PointLight(0xff4a10,700,60,1.6),ul3=new THREE.DirectionalLight(0x6aa8ff,1.1);ul2.position.set(0,-68,10);ul3.position.set(-6,8,7);
const upf=new Puffs(400,V(0,-.4,.9).normalize());ug.add(wall,ub,pipe,mg,ul,ul2,ul3,upf.m);ug.background=new THREE.Color(0x05060a);
ub.traverse(o=>o.isMesh&&(o.receiveShadow=false));
// ---------- sims
const G=20,_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=V(),_s=V();
const put=(I,x,y,z,s,rx,ry,rz,sy)=>{_e.set(rx,ry,rz);_q.setFromEuler(_e);_m.compose(_p.set(x,y,z),_q,_s.set(s,sy||s,s));I.set(_m)};
let lensR=150;const popPut=(i,x,y,z,s,a,b,c)=>{const p=cam.position,d=(x-p.x)**2+(y-p.y)**2+(z-p.z)**2;if(d<lensR)return;const k=i%3;put(d<900&&popHi[k].n<1500?popHi[k]:popLo[k],x,y,z,s,a,b,c)};
const potY=RIM;
let R=rng(11);
const jets=[];for(let i=0;i<5200;i++){const a=R()*6.283,burst=i<1500,ph=burst?.12+R()*.65:R()*.42,sp=burst?34+R()*32:30+R()*24;const rr=Math.sqrt(R())*11,b=R()*6.283,vx=Math.cos(a)*Math.sin(ph)*sp,vz=Math.sin(a)*Math.sin(ph)*sp,vy=Math.cos(ph)*sp;
  const j={x:rr*Math.cos(b),z:rr*Math.sin(b),y:potY+16,vx,vy,vz,t0:burst?R()*.35:.2+R()*8,s:.8+.75*R(),w:[R()*9-4.5,R()*9-4.5,R()*9-4.5]};
  let t=vy/G;for(;t<14;t+=.05){const x=j.x+vx*t,z=j.z+vz*t,y=j.y+vy*t-G*t*t/2;if(y<Math.max(0,H(x,z))+j.s*.4)break;}j.tl=t;jets.push(j)}
const blanket=[];while(blanket.length<30000){const a=R()*6.283,rr=17+Math.sqrt(R())*118,x=rr*Math.cos(a),z=rr*Math.sin(a),h=H(x,z);if(h<.6)continue;blanket.push({x,z,h,rr,s:1+.75*R(),u:R(),r:[R()*6,R()*6,R()*6],vx:R()*2-1,vz:R()*2-1,lift:R()<.35?R()*1.6:0})}
const heap=[];for(let i=0;i<1100;i++){const a=i*2.39996,k=Math.sqrt(i/1100),rr=k*15.6;heap.push([rr*Math.cos(a),17+7*(1-k*k)+R()*.8,rr*Math.sin(a),1.1+.6*R(),R()*6,R()*6,R()*6])}
const drawJets=t=>jets.forEach((j,i)=>{let u=t-j.t0;if(u<0)return;const f=Math.min(u,j.tl);popPut(i,j.x+j.vx*f,j.y+j.vy*f-G*f*f/2,j.z+j.vz*f,j.s*Math.min(1,.35+u*4),j.w[0]*f,j.w[1]*f,j.w[2]*f)});
const drawHeap=(g=1)=>heap.forEach((h,i)=>popPut(i,h[0],potY+17+(h[1]-17)*g-(1-g)*3,h[2],h[3],h[4],h[5],h[6]));
const drawBlanket=(t,land)=>blanket.forEach((b,i)=>{const T=land(b);let u=T-t;if(u>2.6)return;let y=b.h+b.s*.45+b.lift,x=b.x,z=b.z,sp=0;if(u>0){y+=u*26+u*u*4;x+=b.vx*u*4;z+=b.vz*u*4;sp=u*4}else if(u>-.5){const k=-u/.5;y+=Math.sin(k*Math.PI)*1.6*(1-k)}popPut(i,x,y,z,b.s,b.r[0]+sp,b.r[1]+sp*.7,b.r[2])});
const kfall=[];for(let i=0;i<13000;i++)kfall.push({a:R()*6.283,r:Math.sqrt(R()),u:R(),v:R(),w:R(),p:Math.floor(R()*9),k:R()});
const steam=(t,n,rate,life,x0,y0,z0,spread,rise,size,c,al,seed=0)=>{for(let i=0;i<n;i++){const t0=i/rate,u=(t-t0)/life;if(u<0||u>1)continue;const a=i*2.4+seed,q=(i*.618+seed)%1,q2=(i*.377+seed)%1;const rr=spread*(q+u*1.4);puffs.add(x0+Math.cos(a)*rr,y0+rise*(1-Math.pow(1-u,1.6))*(.6+.6*q2),z0+Math.sin(a)*rr,size*(.35+u*1.3)*(.7+.6*q),c[0],c[1],c[2],al*Math.min(1,u*9)*(1-u)**.8,i*.37+seed)}};
const burst=(t,n,x,y,z,R0,rise,size,c,al,life,seed=0)=>{const u=t/life;if(u<0||u>1)return;for(let i=0;i<n;i++){const a=i*2.39996+seed,q=(i*.618)%1,k=easeOut(u);puffs.add(x+Math.cos(a)*R0*k*(.7+.5*q),y+rise*k*q,z+Math.sin(a)*R0*k*(.7+.5*q),size*(.5+k)*(.7+.6*q),c[0],c[1],c[2],al*(1-u),i*.31+seed)}};
const DUST=[.55,.42,.32],WH=[1,1,1.02];
const shake=(t,a)=>{cam.position.x+=a*(n2(t*17,1)-.5);cam.position.y+=a*(n2(t*19,5)-.5);cam.position.z+=a*(n2(t*15,9)-.5);cam.rotation.z+=a*.02*(n2(t*21,3)-.5)};
const orb=(a,d,y)=>V(Math.sin(a)*d,y,Math.cos(a)*d);
const show=(...o)=>o.forEach(x=>x.visible=true);
const air=[pot,lid,clG,gg,pool,cut,rigs.m,bit,bigRig,planes.m,kern.m,rocks.m,butter.m,drops.m,ring,...helis,...cabs,...popHi.map(p=>p.m),...popLo.map(p=>p.m)];
function heliRig(t,y,ph=0){const c=V(0,y,0);helis.forEach((h,i)=>{const a=i*Math.PI/2+.78+ph;h.position.set(Math.cos(a)*27+Math.sin(t*1.7+i)*.5,y+46+Math.sin(t*2.1+i*2)*.7,Math.sin(a)*27);h.rotation.set(Math.sin(t*1.3+i)*.04,-a,.09);h.r[0].rotation.y=t*31+i;h.r[1].rotation.y=-t*31;stretch(cabs[i],V(Math.cos(a)*15.8,y+17.5,Math.sin(a)*15.8),h.position.clone().add(V(0,-1.6,0)));show(h,cabs[i])})}
const drillRing=t=>{rigs.begin();const D=[];for(const[R0,n]of[[26,38],[38,56],[51,74]])for(let i=0;i<n;i++){const a=i/n*6.283;D.push([R0*Math.cos(a),R0*Math.sin(a),a,i/n,R0])}D.forEach(([x,z,a,f,R0])=>{const app=ss(0,.12,t*1.9-f*.55-(R0-26)*.012);if(app<=0)return;put(rigs,x,H(x,z)-.4+(1-app)*9,z,.72*app+.001,0,-a+Math.PI,0)});rigs.end();show(rigs.m);return D};
// ---------- shots : f(t,u,abs)
const T=n=>S[n];
const shots={
 lower(t){const y=lerp(62,30,ss(-.3,2.1,t));pot.position.y=y;show(pot);heliRig(t,y);const w=easeOut(t/.55);const k=ss(0,1.9,t);
  look(V(lerp(-34,-8,k),lerp(13,20,k),lerp(118,104,k)),V(0,lerp(150,lerp(48,46,k),w),0),58)},
 land(t){const y=RIM+Math.max(0,.45-t)*22;pot.position.y=y;show(pot);heliRig(t+2,y,.35);const h=t-.45;if(h>0){burst(h,70,0,RIM-1,0,30,5,7,DUST,.75,1.6);ring.visible=true;ring.position.y=RIM+1;ring.scale.setScalar(15+h*60);ring.material.opacity=.12*(1-h/.5)*(h<.5)}
  look(orb(-.55+t*.3,66,36),V(0,RIM+7,0),52);if(h>0)shake(t,1.6*Math.exp(-h*3.5))},
 drill(t){pot.position.y=RIM;show(pot,bit,bigRig,rocks.m);const x=0,z=35,y=H(x,z);bigRig.position.set(x,y-.2,z);bigRig.rotation.y=-Math.PI/2-.5;bigRig.scale.setScalar(1);const d=V(3.5,0,0).applyAxisAngle(V(0,1,0),bigRig.rotation.y);const bx=x+d.x,bz=z+d.z,by=H(bx,bz);const dep=ss(.15,1,t)*2.2;bit.scale.setScalar(.72);bit.position.set(bx,by+2.1-dep*1.6,bz);bit.rotation.y=-t*22;
  bigRig.position.x+=.05*Math.sin(t*90);const hit=t-.3;rocks.begin();if(hit>0){steam(hit,60,60,.9,bx,by,bz,1.6,3.2,1.6,DUST,.6);for(let i=0;i<220;i++){const t0=i/200,f=hit-t0;if(f<0)continue;const a=i*2.4,s=3+4*((i*.618)%1);const yy=by+f*(6+5*((i*.37)%1))-9*f*f;if(yy<by-1)continue;put(rocks,bx+Math.cos(a)*s*f,yy,bz+Math.sin(a)*s*f,.1+.22*((i*.77)%1),f*9,i,f*7)}}rocks.end();
  look(V(bx+lerp(8,5.5,t),by+lerp(1.6,3,t),bz+lerp(13,10.5,t)),V(bx-.6,by+3.6,bz),56);shake(t,.35)},
 rings(t){pot.position.y=RIM;show(pot);const D=drillRing(t+.12);D.forEach(([x,z],i)=>{const u=((t*1.1+i*.37)%1);if(t>.45)puffs.add(x,H(x,z)+1+u*3,z,1+2*u,...DUST,.4*(1-u),i)});look(orb(.5+t*.35,92-t*6,78),V(0,8,0),50)},
 shaft(t){const y=lerp(-22,-68,Math.pow(clamp(t/1.15),1.15));ub.position.set(0,y+2,-.5);ub.rotation.y=-t*24;ub.visible=true;M.tip.value=y-.3;M.glowY.value=-74;for(let i=0;i<60;i++){const u=(t*2.2+i*.137)%1,a=i*2.4;upf.add(Math.cos(a)*(1.5+u*2.4),y+u*5-1,1+Math.sin(a)*1.4+u*2,.8+u*1.8,.5,.27,.15,.55*(1-u),i)}ul.position.set(1,y-1,8);ul.intensity=190;
  cam.position.set(Math.sin(t*2)*1.5,y+5,22);cam.fov=56;cam.lookAt(0,y-1.5,0);shake(t,.3);return ug},
 pipe(t){const y=lerp(-8,-73,easeIn(t/1.05)*.35+clamp(t/1.05)*.65);pipe.position.set(0,y,-.55);pipe.visible=true;M.tip.value=-90;M.front.value=y+ss(1,1.3,t)*24-3-(t<1?50:0);M.glowY.value=-74;ul.position.set(3,y+3,9);ul.intensity=420;const h=t-1.03;if(h>0){for(let i=0;i<40;i++){const a=i*2.4,q=(i*.618)%1;const k=easeOut(h*2.5);upf.add(Math.cos(a)*5*k,-68+q*7*k,2+Math.sin(a)*3*k,1+1.5*k,1.8,.4,.03,.8*clamp(1-h*2.4),i,1)}}
  cam.position.set(-3+t*2,y+7,20);cam.fov=58;cam.lookAt(0,y+1,0);if(h>0)shake(t,1.2*Math.exp(-h*4));return ug},
 heatup(t){cutSet();M.front.value=lerp(-34,28,ss(.1,1.45,t));M.heat.value=.25*ss(1.2,1.8,t);look(V(lerp(-24,8,ss(0,1.8,t)),lerp(-14,14,ss(0,1.5,t)),lerp(96,142,ss(0,1.7,t))),V(0,lerp(-22,2,ss(0,1.5,t)),0),52)},
 butter(t){pot.position.y=RIM;show(pot,pool,butter.m,drops.m);const lv=lerp(2.2,8,ss(.3,3,t));pool.position.y=lv;butter.begin();drops.begin();
  for(let i=0;i<13;i++){const hit=.42+i*.2,f=t-hit,a=i*2.4,rr=i%4==0?2:7.6,x=Math.cos(a)*rr,z=Math.sin(a)*rr;const yS=RIM+lv;let y;if(f<0)y=yS+6-f*46;else y=yS+6-9*easeOut(f*1.4)-f*2.2;if(y<yS-9)continue;put(butter,x,y,z,1,.16*Math.sin(i*5)+(f<0?f*.9:0),i,.2*Math.cos(i*3)+(f<0?f*.5:clamp(f)*.3));
   if(f>0&&f<1)for(let j=0;j<46;j++){const b=j*2.4+i,s=3+6*((j*.618)%1),yy=yS+f*(9+11*((j*.377)%1))-17*f*f;if(yy>yS-.4){const X=x+Math.cos(b)*(2.4+s*f),Z=z+Math.sin(b)*(2.4+s*f);if(Math.hypot(X,Z)<14)put(drops,X,yy,Z,.16+.36*((j*.77)%1),0,0,0)}}}
  butter.end();drops.end();const c=orb(-.5+t*.28,lerp(42,35,t/3),RIM+lerp(50,43,t/3));look(c,V(0,RIM+9,0),50);for(let i=0;i<13;i++){const f=t-.42-i*.2;if(f>0)shake(t,.5*Math.exp(-f*7))}},
 planes(t){pot.position.y=RIM;show(pot,planes.m,kern.m);planes.begin();const P=[];for(let i=0;i<9;i++){const k=i-4,x=-Math.abs(k)*13+t*46-46,z=k*17-20,y=82+Math.abs(k)*1.2+Math.sin(t*2+i)*.6;P.push([x,y,z]);put(planes,x,y,z,1.35,Math.sin(t*1.6+i)*.05,0,.03)}planes.end();
  kern.begin();for(let i=0;i<11000;i++){const k=kfall[i],t0=-1.7+k.u*3.3,f=t-t0;if(f<0)continue;const q=P[k.p],px=q[0]-46*f-9,y=q[1]-1.5-15*f*f-2*f;const g=ss(.1,1.5,f),x=lerp(px+46*f*.82+(k.v-.5)*(1+3*f),Math.cos(k.a)*k.r*11,g),z=lerp(q[2]+(k.w-.5)*(1+3.2*f),Math.sin(k.a)*k.r*11,g);if(y<Math.max(0,H(x,z)))continue;if(Math.hypot(x,z)<16.5&&y<RIM+18)continue;put(kern,x,y,z,.42+.3*k.k,f*5+i,i,f*4)}kern.end();
  look(V(lerp(26,34,t/1.7),lerp(44,40,t/1.7),lerp(112,118,t/1.7)),V(lerp(-10,0,ss(0,1.6,t)),lerp(66,56,ss(0,1.6,t)),0),62)},
 fill(t){pot.position.y=RIM;show(pot,pool,kern.m);pool.position.y=8+t*1.2;kern.begin();const lv=T=>lerp(6.5,14.5,clamp(T/1.35));for(let i=0;i<9000;i++){const k=kfall[i],TT=-.5+k.u*1.9,rr=k.r*13.5,x=Math.cos(k.a)*rr,z=Math.sin(k.a)*rr;const g=RIM+lv(TT)+(1-k.r*k.r)*2.2+k.v*.5;let u=TT-t,y=g;if(u>0){if(u>1)continue;y=g+u*44;const f=1-.5*Math.min(1,u*2);put(kern,x*f,y,z*f,.75+.3*k.k,u*7+i,i*2,u*5)}else{const b=u>-.25?Math.sin(-u/.25*3.14)*.7:0;put(kern,x,y+b,z,.75+.3*k.k,i*1.3,i*2.1,i*.7)}}kern.end();look(orb(.9-t*.35,38,RIM+lerp(40,46,t)),V(0,RIM+13,0),50);shake(t,.2)},
 lid(t){pot.position.y=RIM;show(pot,lid,clG,kern.m);kern.begin();for(let i=0;i<2600;i++){const k=kfall[i],rr=k.r*13.4;put(kern,Math.cos(k.a)*rr,RIM+14.3+(1-k.r*k.r)*2+k.v*.5,Math.sin(k.a)*rr,.8+.3*k.k,i,i*2,i*.7)}kern.end();const hit=.42;lid.position.set(0,RIM+18.2+Math.pow(clamp(1-t/hit),1.3)*48,0);lid.rotation.set(.12*clamp(1-t/hit),t*.4*(t<hit)+hit*.4*(t>=hit),0);const h=t-hit;if(h>0){burst(h,60,0,RIM+18,0,30,3,4.5,WH,.55,.8);lid.position.y+=.5*Math.exp(-h*9)*Math.abs(Math.sin(h*28))}
  cl.forEach((c,i)=>{const q=t-1.12-i*.035,f=clamp(q/.12);c.h.rotation.z=lerp(-2.1,0,f*f);if(q>.1&&q<.35)for(let j=0;j<3;j++){const p=c.position;puffs.add(p.x*1.05,RIM+19.4+(q-.1)*(3+j*3),p.z*1.05,.7+(q-.1)*4,1.2,1.1,1,.6*(1-(q-.1)/.25),i+j*.3,1)}});
  const k=ss(.75,1.5,t);look(orb(lerp(.25,.75,k)+t*.05,lerp(60,45,k),RIM+lerp(12,29,k)),V(0,RIM+lerp(17,17,k),0),lerp(54,50,k));if(h>0)shake(t,1.8*Math.exp(-h*4));if(t>1.2)shake(t,.6*Math.exp(-(t-1.2)*3))},
 rise(t){cutSet();show(lid,clG);closeLid();const y=lerp(-30,26,ss(0,1.25,t));M.front.value=y+4;M.heat.value=.15+.3*ss(.9,1.4,t);steam(t+1,40,18,1.6,0,RIM+18,0,14,12,5,WH,.3);look(V(8-t*4,y*.75-2,lerp(84,100,t)),V(0,y*.8+2,0),50);shake(t,.7)},
 glow(t){hot(lerp(.35,.85,ss(0,1.1,t)),t+2);look(orb(-.6+t*.3,lerp(60,50,t),RIM+lerp(-3,4,t)),V(0,RIM+8,0),54);shake(t,.5)},
 gauge(t){hot(.8+.15*t/2,t+3);show(gg);potL.intensity=0;const v=clamp(.45+.5*ss(0,1.75,t)+.035*Math.sin(t*37)*ss(.3,1.6,t)+.03*n2(t*20,2),0,1.03);gg.n.rotation.z=(135-270*v)*Math.PI/180;for(let k=0;k<2;k++)for(let i=0;i<22;i++){const u=(t*2.6+i/22)%1,s=k?1:-1;puffs.add(s*(3.6+u*5),RIM+13.4+u*4,16.4+u*1.5,.35+u*2.4,1,1,1,.5*(1-u)*ss(.5,1,t),i*.4+k)}look(V(lerp(2.6,.5,t/2),RIM+lerp(8,9.4,t/2),lerp(29,24.5,t/2)),V(0,RIM+9.7,16),44);shake(t,lerp(.15,.9,(t/2)**2))},
 blow(t){ // pre-rumble then launch at B
  const B=S.blowAt-S.blow,h=t-B;if(h<0){hot(1,t+4);pot.position.x=Math.sin(t*70)*.25*(1+t);lid.position.y+=Math.abs(Math.sin(t*41))*.5*(1+t);lid.position.x=pot.position.x}
  else{hot(lerp(1,.75,h/3),4);clG.visible=false;lid.visible=true;lid.position.set(h*7,RIM+18+h*62-h*h*7,h*4);lid.rotation.set(h*3.1,0,h*2.2);drawJets(h);if(h>.12)drawHeap(ss(.1,.5,h));
   steam(h,150,60,2.4,0,RIM+17,0,9,42,11,WH,.5);burst(h,80,0,RIM+18,0,44,10,9,[1.1,.95,.8],.7,1.5);if(h<.3)for(let i=0;i<14;i++)puffs.add(Math.cos(i*2.4)*8,RIM+20+i,Math.sin(i*2.4)*8,9+h*60,9,4.5,1.2,.75*(1-h/.3),i,1);
   ring.visible=h<.9;ring.position.y=RIM+18;ring.scale.setScalar(16+h*110);ring.material.opacity=.07*clamp(1-h/.9);
   rocks.begin();cl.forEach((c,i)=>{const p=c.position;put(rocks,p.x*(1+h*2.4),RIM+18+h*(14+i%5*4)-G*h*h/2,p.z*(1+h*2.4),.9,h*9+i,h*7,0)});rocks.end();show(rocks.m)}
  const k=easeOut(h/1.3);look(orb(.42+t*.05,h<0?84-t*4:lerp(82,122,k),h<0?22:lerp(20,15,k)),V(0,h<0?33:lerp(33,52,k),0),h<0?52:lerp(52,60,k));shake(t,h<0?.5+t*.8:3.2*Math.exp(-h*1.9)+.25)},
 rain(t){hot(.6,5,1);clG.visible=false;drawHeap();drawJets(t+2.2);steam(t+3,200,45,3,0,RIM+18,0,9,46,12,WH,.42);const z0=92;lensR=70;drawBlanket(t,b=>{const v=b.u*97%1;return v<.16?b.u*2.6-.3:v<.62?-9:99});const c=V(-30+t*6,0,z0+4);c.y=Math.max(H(c.x,c.z),0)+lerp(8.5,11,t/1.6);lensR=150;look(c,V(-4+t*3,lerp(25,21,t/1.6),0),66);M.TU.uPop.value=.35*t/1.6;M.TU.uPopR.value=200;shake(t,.35)},
 bury(t){hot(.5,5,1);clG.visible=false;drawHeap();drawJets(t+3.5);const f=t*52;drawBlanket(t,b=>(b.rr-18)/62+b.u*.95-.9);M.TU.uPop.value=.85;M.TU.uPopR.value=lerp(20,190,clamp(t/2.6));steam(t+4,260,40,3.4,0,RIM+18,0,9,46,12,WH,.4);
  const T1=S.end-S.bury,w=0*T1,a=.5+t*.16;look(orb(a,lerp(118,160,ss(0,5.5,t)),lerp(56,96,ss(0,5.5,t))),V(0,lerp(12,6,ss(0,5.5,t)),0),56);cam.rotateX(w*1.35)},
};
function cutSet(){pot.position.y=RIM;M.clip.constant=0;show(pot,cut);}
function closeLid(){lid.position.set(0,RIM+18.2,0);lid.rotation.set(0,0,0);cl.forEach(c=>c.h.rotation.z=0)}
function hot(h,t,nolid){M.heat.value=h;pot.position.y=RIM;show(pot,clG,gg);gg.n.rotation.z=-2;if(!nolid){show(lid);closeLid();steam(t,160,34,1.7,0,RIM+17.5,0,15.5,13,4,WH,.42)}potL.intensity=h*420;potL.position.set(0,RIM+1,22)}
const ext={drill:16,lid:45,land:48,gauge:26,glow:45,butter:34,fill:30,rain:110,bury:165,blow:130,lower:130,rings:80,planes:110};
function pose(name,t){
  air.forEach(o=>o.visible=false);ub.visible=pipe.visible=false;pot.position.set(0,RIM,0);lid.position.set(0,0,0);M.heat.value=0;M.front.value=-300;M.clip.constant=1e6;M.TU.uPop.value=0;potL.intensity=0;uT.value=S[name]+t;puffs.begin();upf.begin();[...popHi,...popLo].forEach(p=>p.begin());
  const sc=shots[name](t)||scene;
  [...popHi,...popLo].forEach(p=>{p.end();p.m.visible=p.n>0});puffs.end(cam);upf.end(cam);
  const e=ext[name]||90;const s=sun.shadow.camera;if(s.right!==e){s.left=s.bottom=-e;s.right=s.top=e;s.near=1;s.far=600;s.updateProjectionMatrix()}
  const c=name==='drill'?V(0,H(0,37),37):V(0,name==='rain'?10:20,name==='rain'?35:0);sun.target.position.copy(c);sun.position.copy(c).addScaledVector(M.SUN,260);sky.position.copy(cam.position);
  return sc}
run(TL,pose,(n,l,d,t)=>{const h=t-S.blowAt;return h>=0&&h<.16?.55*(1-h/.16):0},{bloom:[.32,.55,1.15],contrast:.28,tint:[-.012,.004,.02],vignette:.55,flashColor:[1,.95,.85],grain:0});
