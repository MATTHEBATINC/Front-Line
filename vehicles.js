'use strict';
// ===== Vehicles (DEVELOPER ONLY): 21 models built as merged meshes (1-3 draw calls each) + the driver's controls. =====
// The server refuses every vehicle action unless this player unlocked dev tools (name + passcode), so nothing in here is trusted.
// The models and the VD table are taken from the single-player build; the controller below is adapted for multiplayer:
// the server confirms entering/leaving, your shots go through the server, and everybody sees your vehicle.
(() => {
const V = (x, y, z) => new T.Vector3(x, y, z), rnd = Math.random, PI = Math.PI, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, cl = (v, a, b) => Math.max(a, Math.min(b, v));
const MC={},mt=c=>MC[c]||(MC[c]=L(c));
const box=(g,w,h,d,x,y,z,c)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mt(c));m.position.set(x,y,z);g.add(m);return m};
const cyl=(g,r,l,x,y,z,c)=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,l,8).rotateX(PI/2),mt(c));m.position.set(x,y,z);g.add(m);return m};
// merged-mesh vehicle builder: every vehicle is 1-3 draw calls (solid, glow, glass) so it stays light on a Chromebook
const VT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,64,64);
 for(let i=0;i<260;i++){const q=196+Math.random()*59|0;x.fillStyle='rgb('+q+','+q+','+q+')';x.fillRect(Math.random()*64,Math.random()*64,1+Math.random()*2,1+Math.random()*2)}
 x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=3;x.strokeRect(0,0,64,64);x.strokeStyle='rgba(0,0,0,.12)';x.lineWidth=1;x.strokeRect(5,5,54,54);const t=new T.CanvasTexture(c);t.anisotropy=2;return t})();
const VM=new T.MeshPhongMaterial({vertexColors:true,map:VT,shininess:36,specular:0x2a2a2a}),VG=new T.MeshBasicMaterial({vertexColors:true}),VGL=new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.5,depthWrite:false});
function VB(){
 const Ls=[0,1,2].map(()=>({P:[],N:[],C:[],U:[],I:[],o:0})),mx=new T.Matrix4(),qt=new T.Quaternion(),eu=new T.Euler(),ps=new T.Vector3(),sc=new T.Vector3(),vv=new T.Vector3(),nm=new T.Matrix3(),cc=new T.Color();
 const add=(ly,g,col,x,y,z,rx,ry,rz,sx,sy,sz)=>{const l=Ls[ly],p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;mx.compose(ps.set(x||0,y||0,z||0),qt.setFromEuler(eu.set(rx||0,ry||0,rz||0)),sc.set(sx||1,sy||1,sz||1));nm.getNormalMatrix(mx);cc.set(col);
  for(let i=0;i<p.count;i++){vv.fromBufferAttribute(p,i).applyMatrix4(mx);l.P.push(vv.x,vv.y,vv.z);vv.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();l.N.push(vv.x,vv.y,vv.z);l.U.push(uv.getX(i),uv.getY(i));const k=ly==1?1:.55+.45*(vv.y*.5+.5);l.C.push(cc.r*k,cc.g*k,cc.b*k)}
  for(const q of g.index.array)l.I.push(q+l.o);l.o+=p.count;g.dispose()};
 const B=ly=>(w,h,d,c,x,y,z,rx,ry,rz)=>add(ly,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz),Y=ly=>(r,h,c,x,y,z,rx,ry,rz,r2)=>add(ly,new T.CylinderGeometry(r,r2==null?r:r2,h,10),c,x,y,z,rx,ry,rz),S=ly=>(r,c,x,y,z,sx,sy,sz)=>add(ly,new T.SphereGeometry(r,10,7),c,x,y,z,0,0,0,sx,sy,sz);
 const mesh=()=>{const g=new T.Group();Ls.forEach((l,i)=>{if(!l.P.length)return;const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(l.P,3));bg.setAttribute('normal',new T.Float32BufferAttribute(l.N,3));bg.setAttribute('color',new T.Float32BufferAttribute(l.C,3));bg.setAttribute('uv',new T.Float32BufferAttribute(l.U,2));bg.setIndex(l.I);const m=new T.Mesh(bg,[VM,VG,VGL][i]);m.castShadow=!i;m.renderOrder=i==2?2:0;g.add(m)});return g};
 return{a:add,b:B(0),c:Y(0),s:S(0),gb:B(1),gc:Y(1),gs:S(1),wb:B(2),ws:S(2),mesh}}
const WC={};
function wheel(g,r,wd,x,y,z,steer){const k=r+'_'+wd;if(!WC[k]){const v=VB();v.c(r,wd,0x1a1b1d,0,0,0,0,0,PI/2);for(let i=0;i<10;i++){const a=i*PI/5;v.b(wd+.04,r*.16,r*.34,0x101113,0,Math.cos(a)*r,Math.sin(a)*r,a)}v.c(r*.55,wd+.04,0x8a8d92,0,0,0,0,0,PI/2);for(let i=0;i<6;i++){const a=i*PI/3;v.c(r*.05,wd+.1,0xdddddd,0,Math.cos(a)*r*.38,Math.sin(a)*r*.38,0,0,PI/2)}v.c(r*.2,wd+.08,0x303338,0,0,0,0,0,PI/2);WC[k]=v.mesh()}
 const w=WC[k].clone();w.userData.r=r;const p=new T.Group();p.position.set(x,y,z);p.add(w);g.add(p);const U=g.userData;(U.wh=U.wh||[]).push(w);if(steer)(U.st=U.st||[]).push(p)}
function trk(v,s,len,n,K,M,D){const x=s*1.7,st=len/(n-1);v.b(.9,1,len+.8,K,x,.7,0);for(let i=0;i<n;i++){v.c(.48,.8,M,x,.55,-len/2+i*st,0,0,PI/2);v.c(.2,.84,0x6d7068,x,.55,-len/2+i*st,0,0,PI/2)}v.c(.58,.8,0x34362f,x,.85,-len/2-.5,0,0,PI/2);v.c(.6,.8,0x34362f,x,.85,len/2+.5,0,0,PI/2);for(let i=0;i<12;i++)v.b(.95,.06,.3,0x1a1b1d,x,1.24,-len/2-.4+i*(len+.8)/11);v.b(1,.1,len+1,D,x,1.34,0)}
function mkTruck(g,v,c,len,ax){const K=0x23262a,z=-len/2+1.1;
 v.b(2.6,.7,len,0x2b2d28,0,1.05,0);v.b(2.5,1.5,2.1,c,0,2.1,z);v.b(2.4,.12,2.2,c,0,2.9,z);v.wb(2.2,.7,.08,0xaad4ff,0,2.5,z-1.08,-.2);v.b(2.5,.5,.4,K,0,.95,z-1.3);for(let i=0;i<5;i++)v.b(.07,.4,.05,0x9a9a9a,-.8+i*.4,1.5,z-1.12);
 for(const s of[-1,1]){v.wb(.06,.6,1.3,0xaad4ff,s*1.26,2.5,z);v.b(.14,.4,.2,K,s*1.45,2.4,z-.9);v.gb(.3,.22,.1,0xfff2b0,s*.85,1.2,z-1.32);v.c(.1,2,K,s*1.1,3.4,z+.9);v.b(.7,.5,1.6,0x3a3d33,s*1.35,1.05,z+2.2);for(const a of ax)wheel(g,.7,.6,s*1.4,.7,a,a<z+1)}}
function mkHeli(g,c,sc){const v=VB(),k=0x23262a,D=0x2f3b2c;
 v.c(.65,3.6,c,0,2.3,.4,PI/2,0,0,.55);v.s(1,c,0,2.3,-2.2,.7,.62,1.5);v.ws(1,0x88ccff,0,2.6,-2.3,.6,.55,1.3);v.b(.05,.06,2,k,0,3.05,-2.2);for(let i=0;i<3;i++)v.b(1.1,.05,.05,k,0,2.85,-1.6-i*.7);
 v.c(.55,2.6,D,0,3,1.8,PI/2,0,0,.5);v.c(.2,5,D,0,2.8,5,PI/2,0,0,.4);v.b(.12,1.7,1.1,c,0,3.4,6.9,-.25);v.b(2.6,.1,.7,c,0,2.8,6.5);
 v.s(.28,k,0,1.5,-2.9);v.c(.05,1.1,0x15171a,0,1.45,-3.5,PI/2);v.gb(.3,.12,.1,0x66ccff,0,2,-3.15);v.gb(.14,.14,.14,0xff2a2a,0,3.7,7.2);
 for(const s of[-1,1]){v.c(.3,.5,k,s*.6,3.05,.6,PI/2);v.c(.2,.5,0x15171a,s*.45,3.05,3.3,PI/2);v.b(2,.12,.9,D,s*1.4,2.3,.3);v.b(.1,.4,.3,k,s*2.1,2.1,.3);v.c(.34,1.5,k,s*2.3,1.8,.3,PI/2);
  for(let i=0;i<7;i++)v.c(.08,1.58,0x0e0f11,s*2.3+(i?Math.cos(i*1.047)*.2:0),1.8+(i?Math.sin(i*1.047)*.2:0),.3,PI/2);
  v.c(.07,1.8,0xdddddd,s*2.9,2.1,.3,PI/2);v.gb(.09,.09,.09,s<0?0x22ff66:0xff3030,s*2.5,2.3,.3);
  v.b(.1,.1,3.6,0x15171a,s*1.2,.55,-.2);v.b(.08,1.2,.08,0x15171a,s*1.15,1.1,-1.2);v.b(.08,1.2,.08,0x15171a,s*1.15,1.1,.8)}
 v.b(2.4,.08,.08,k,0,1.6,-1.2);v.b(2.4,.08,.08,k,0,1.6,.8);
 const r=VB();r.c(.16,.7,0x15171a,0,0,0);r.c(.35,.25,k,0,.3,0);r.b(15,.05,.5,0x1a1c1f,0,.4,0);r.b(.5,.05,15,0x1a1c1f,0,.4,0);r.a(2,new T.CylinderGeometry(7.5,7.5,.02,24),0x445566,0,.4,0);
 const rt=r.mesh();rt.position.y=3.55;const tr=VB();tr.b(.06,1.5,.2,0x1a1c1f,0,0,0);tr.b(.06,.2,1.5,0x1a1c1f,0,0,0);const tm=tr.mesh();tm.position.set(.35,3.2,6.7);
 g.add(v.mesh(),rt,tm);g.userData.tr=tm;if(sc)g.scale.setScalar(sc);return rt}
const VD={
'Tank':{hp:700,spd:9,cam:3.2,cd:13,ck:[0,3.2,.2],tt:1,tc:1,hint:'W/S drive  A/D turn hull  Mouse aim turret  LMB cannon  RMB MG  Space brake',build(g){const v=VB(),H=0x556b3a,D=0x46582f,K=0x25272a,M=0x3b3e38;
 for(const s of[-1,1]){const x=s*1.85;v.b(.95,1.1,7.2,K,x,.8,0);
  for(let i=0;i<7;i++){v.c(.5,.98,M,x,.58,-2.9+i*.97,0,0,PI/2);v.c(.22,1.02,0x6d7068,x,.58,-2.9+i*.97,0,0,PI/2)}
  v.c(.62,.98,0x34362f,x,.95,-3.7,0,0,PI/2);v.c(.66,.98,0x34362f,x,.95,3.7,0,0,PI/2);for(let i=0;i<3;i++)v.c(.2,.9,M,x,1.4,-1.8+i*1.8,0,0,PI/2);
  for(let i=0;i<14;i++)v.b(1,.07,.34,0x1a1b1d,x,1.46,-3.4+i*.52);
  v.b(1.15,.12,7.6,D,x,1.62,0);v.b(.12,.7,6.4,D,s*2.4,1.25,0);for(let i=0;i<5;i++)v.b(.14,.6,1.1,H,s*2.42,1.3,-2.4+i*1.2);
  v.b(.4,.3,.3,K,s*1.1,2.05,-3.5);v.gb(.28,.2,.1,0xfff2b0,s*1.1,2.05,-3.67);v.c(.12,.42,0x7a7d74,s*1.45,2.2,3.2);v.c(.14,.7,K,s*1.1,2.1,3.55,PI/2)}
 v.b(2.8,.85,6.6,H,0,1.55,0);v.b(2.8,.14,2.6,D,0,1.8,-3.05,.45);v.b(2.6,.12,3.4,D,0,2.02,2.2);for(let i=0;i<6;i++)v.b(2.2,.04,.18,K,0,2.1,1.1+i*.4);v.b(.5,.4,.5,K,-1,2.1,-2);v.c(.06,6,0x3a3d33,-1.5,2.1,0,PI/2);
 const o=VB();o.b(2.8,.9,3.4,0x62793f,0,.45,.3);o.b(2.5,.55,2.2,0x5a7039,0,.6,-1.3,.14);o.b(1.5,.8,.8,D,0,.5,-1.95);
 for(const s of[-1,1])for(let i=0;i<4;i++)o.b(.2,.7,.5,D,s*1.45,.5,-1.2+i*.55);
 o.b(2.6,.7,1.6,0x4a5e33,0,.55,2.3);for(let i=0;i<5;i++)o.b(2.4,.06,.1,K,0,.92,1.8+i*.25);
 o.c(.2,5.6,K,0,.5,-4.7,PI/2);o.c(.24,2.4,0x34382c,0,.5,-3.6,PI/2);o.c(.3,.7,0x1b1d1f,0,.5,-7.5,PI/2);
 o.c(.5,.3,0x34382c,.7,1.05,.6);o.c(.04,1.2,K,.7,1.3,.1,PI/2);o.b(.5,.4,.5,K,-.7,1.05,-.5);o.gb(.2,.1,.05,0xff4a3a,-.7,1.05,-.78);
 for(let i=0;i<4;i++)o.c(.07,.3,K,-1.5,.9,-.9+i*.25,0,0,PI/2.5);o.c(.02,3.4,K,-1.2,2,2.6);o.c(.02,2.6,K,1.2,1.7,2.6);
 const t=o.mesh();t.position.y=2;g.add(v.mesh(),t);return t}},
'Jeep':{hp:300,spd:20,cam:2.2,cd:9,ck:[-.4,2.15,.3],hint:'W/S drive  A/D steer  Mouse aim  LMB or RMB gun  Space brake',build(g){const v=VB(),C=0x6b6a3a,D=0x55552f,K=0x23262a;
 v.b(2.2,.5,4.8,0x2f3023,0,.8,0);v.b(2,.6,1.7,C,0,1.2,-1.6);v.b(2.1,.1,1.8,D,0,1.52,-1.6);for(let i=0;i<4;i++)v.b(1.3,.03,.1,K,0,1.58,-1.1-i*.28);
 v.b(1.7,.5,.1,K,0,1.15,-2.5);for(let i=0;i<5;i++)v.b(.06,.4,.05,0x9a9a9a,-.6+i*.3,1.15,-2.56);v.b(2.3,.2,.3,0x2a2a2a,0,.75,-2.7);v.b(2.3,.2,.3,0x2a2a2a,0,.75,2.6);
 v.b(2.1,.7,1.8,C,0,1.3,1.5);v.b(2.1,.5,.12,D,0,1.6,2.4);v.wb(1.8,.75,.08,0xaad4ff,0,2,-.85,-.3);
 for(const s of[-1,1]){v.b(.5,.12,1.3,D,s*1.05,1.1,-1.6);v.b(.5,.12,1.3,D,s*1.05,1.1,1.6);v.b(.14,.8,1.8,C,s*1.03,1.5,-.1);v.wb(.06,.5,1.4,0xaad4ff,s*1.04,2,-.1);v.c(.045,1.2,K,s*.95,1.9,1.1);
  v.gb(.34,.3,.1,0xfff2b0,s*.7,1.25,-2.56);v.gb(.2,.14,.08,0xff3020,s*.85,1.15,2.45);v.b(.35,.5,.2,0x4a5a2a,s*1.2,1.3,2.1)}
 v.c(.045,2.1,K,0,2.4,1,0,0,PI/2);v.b(.7,.45,.7,0x3a3d33,-.5,1.3,.3);v.b(.7,.45,.7,0x3a3d33,.5,1.3,.3);v.b(.7,.7,.12,0x3a3d33,-.5,1.75,.65);v.b(.7,.7,.12,0x3a3d33,.5,1.75,.65);
 v.c(.12,.7,K,0,1.95,1.4);v.b(.9,.6,.08,0x2a2d25,0,2.55,1);v.c(.07,1.5,0x1a1c1f,0,2.4,.5,PI/2);v.b(.4,.3,.5,0x3a4a2a,.5,2.35,1.4);v.c(.5,.3,0x15171a,0,1.45,2.7,PI/2);v.c(.02,2.4,K,1,2.7,2.1);
 wheel(g,.55,.5,-1.15,.55,-1.4,1);wheel(g,.55,.5,1.15,.55,-1.4,1);wheel(g,.55,.5,-1.15,.55,1.4);wheel(g,.55,.5,1.15,.55,1.4);g.add(v.mesh())}},
'Attack Heli':{hp:400,fly:1,cam:2.8,cd:14,ck:[0,3.1,-1.7],hint:'WASD fly  Mouse aim  Space up  Shift down  LMB gun  RMB rockets',build(g){return mkHeli(g,0x3a4a3a)}},
'Fighter Jet':{hp:300,fly:2,max:110,cam:2.5,cd:16,ck:[0,2.9,-1.4],hint:'W/S throttle  A/D turn  Mouse or arrows pitch  LMB cannon  RMB missile  Space bomb',build(g){const v=VB(),c=0x8a9099,d=0x5d6168,K=0x2a2d30,R=0xc8402a;
 v.c(.7,3.4,c,0,2,-3.4,PI/2,0,0,.04);v.c(.78,6.4,c,0,2,.6,PI/2,0,0,.7);v.c(.62,2.4,d,0,2,4.6,PI/2,0,0,.78);v.b(2.4,.3,3,c,0,1.95,1.2);
 v.ws(.8,0x99ccff,0,2.55,-1.4,.62,.58,1.9);v.b(.06,.06,1.9,K,0,3.08,-1.4);for(let i=0;i<3;i++)v.b(1,.05,.05,K,0,2.9,-2.1+i*.7);v.b(.12,.1,6.2,R,0,2.72,.5);v.c(.02,1,K,0,2,-5.2,PI/2);v.c(.25,2.6,d,0,1.45,.8,PI/2,0,0,.25);
 v.c(.5,.9,0x34373a,0,2,5.7,PI/2);v.c(.46,.3,0x151618,0,2,6.2,PI/2);
 for(const s of[-1,1]){v.b(4.4,.1,2.8,c,s*3,1.92,1.5,0,-s*.55,0);v.b(4.2,.12,.6,d,s*3.3,1.9,2.9,0,-s*.55,0);v.b(.7,.06,.5,R,s*4.4,1.95,2.3,0,-s*.55,0);v.b(2.1,.1,1.2,d,s*1.5,2.1,4.7,0,-s*.4,0);
  v.b(.12,1.7,1.7,d,s*.7,3,4.1,0,0,-s*.32);v.b(.14,1.2,.6,0x6a6e75,s*.78,3.1,4.9,0,0,-s*.32);v.b(.6,.7,2,K,s*.9,1.8,-1.2);v.b(.5,.5,.3,0x15171a,s*.9,1.85,-2.25);
  v.b(.08,.3,.5,K,s*2.4,1.8,1.6);v.c(.1,2,0xdddddd,s*2.4,1.62,1.6,PI/2);v.b(.3,.02,.3,d,s*2.4,1.62,2.5);v.b(.02,.3,.3,d,s*2.4,1.62,2.5);v.gb(.08,.08,.08,s<0?0x22ff66:0xff3030,s*4.3,1.95,2.3)}
 const ab=VB();ab.gc(.05,2.5,0xffb050,0,0,1.25,PI/2,0,0,.4);const am=ab.mesh();am.position.set(0,2,6.2);g.add(v.mesh(),am);g.userData.ab=am}},
'Bomber':{hp:600,fly:2,max:70,cam:3.5,cd:26,ck:[0,3.9,-4],hint:'W/S throttle  A/D turn  Mouse or arrows pitch  LMB or Space drop bombs',build(g){const v=VB(),c=0x6a7480,d=0x4a525c,K=0x23262a,R=0xc8402a;
 v.c(1.5,9,c,0,2.6,1,PI/2,0,0,1.3);v.c(1.3,3,c,0,2.6,-5,PI/2,0,0,.4);v.c(.45,5,c,0,2.7,8,PI/2,0,0,1.5);v.ws(1.1,0x99ccff,0,2.7,-6,.9,.8,1.4);v.wb(2.2,.5,.08,0x99ccff,0,3.4,-3.2,-.3);v.b(1.2,.04,3,K,0,1.15,1.2);v.b(3,.9,3.4,c,0,2.2,1.5);
 for(const x of[-8.5,-4,4,8.5]){v.c(.55,3,d,x,2,0,PI/2);v.gc(.4,.1,0xffa040,x,2,-1.8,PI/2);v.a(2,new T.CylinderGeometry(1.5,1.5,.03,16),0x667788,x,2,-2,PI/2);v.b(3,.15,.05,K,x,2,-2)}
 for(const s of[-1,1]){v.b(13,.3,3.2,c,s*7.5,2.3,1.5,0,-s*.12,0);v.b(1.2,.02,3.1,R,s*10,2.46,1.6,0,-s*.12,0);v.gb(.12,.12,.12,s<0?0x22ff66:0xff3030,s*13.8,2.3,1.9);v.b(2.4,.2,1.2,d,s*2.5,3,10.2)}
 v.b(.3,3.6,2.4,c,0,4.5,9.5);v.b(.32,.6,2.4,R,0,3.4,9.5);v.b(6,.2,1.6,c,0,3,10);v.s(.5,d,0,4.1,2);v.s(.45,d,0,1.2,3);v.s(.4,d,0,2.8,12.2);v.c(.05,1,K,0,4.1,1.2,PI/2);v.c(.05,.8,K,0,2.8,12.8,PI/2);v.gb(.14,.14,.14,0xff2a2a,0,6.2,10);
 g.add(v.mesh())}},
'APC':{hp:900,spd:14,cam:3,cd:12,ck:[0,3.5,.3],tt:1,tc:1,hint:'W/S drive  A/D steer  Mouse aim turret  LMB gun  RMB grenade  Space brake',build(g){const v=VB(),c=0x4d5a3c,D=0x3f4a33,K=0x23262a;
 v.b(3.1,1,6.6,c,0,1.2,0);v.b(3,.2,2.4,D,0,1.85,-2.9,.5);v.b(2.9,.9,3.8,0x45523a,0,2,1.2);v.b(2.9,.15,3.8,D,0,2.5,1.2);v.wb(2.6,.35,.08,0x88aacc,0,2.35,-3.35,-.35);
 for(const s of[-1,1]){v.b(.15,1.3,5.6,D,s*1.55,1.4,.4);v.b(.3,.1,6,D,s*1.75,1.3,0);v.gb(.3,.2,.1,0xfff2b0,s*.9,1.5,-3.25);v.c(.07,.3,K,s*1.4,2.7,-.4);v.c(.02,2.8,K,s*1.2,3.5,3);for(let i=0;i<3;i++)v.c(.06,.3,K,s*1.6,2.5,-1.4+i*.2,0,0,PI/2.5)}
 v.c(.4,.12,K,.8,2.6,.8);v.c(.4,.12,K,-.8,2.6,1.8);v.b(2.4,.03,.05,K,0,1.6,3.3);v.b(2.3,.1,.3,0x2a2a2a,0,.85,-3.4);
 for(const s of[-1,1])for(let i=0;i<4;i++)wheel(g,.62,.55,s*1.65,.62,-2.4+i*1.6,i<2);
 const o=VB();o.b(1.8,.7,1.9,0x5a6a46,0,.35,0);o.b(1.2,.4,.5,K,0,.4,-1.1);o.c(.12,2.8,0x1a1c18,0,.4,-2.5,PI/2);o.c(.18,1,0x384a2c,0,.4,-1.6,PI/2);o.gb(.3,.1,.05,0xff4a3a,.5,.5,-.95);o.b(.5,.5,.5,0x384a2c,.6,.8,.3);o.c(.02,2,K,-.7,1.2,.6);
 const t=o.mesh();t.position.y=2.2;g.add(v.mesh(),t);return t}},
'Buggy':{hp:160,spd:30,cam:1.7,cd:8,ck:[0,1.95,.1],hint:'W/S drive  A/D steer  Shift nitro  Space brake  LMB or RMB gun',build(g){const v=VB(),C=0xd8742a,K=0x23262a;
 v.b(1.5,.35,3.2,C,0,.75,0);v.b(1.3,.4,1.2,C,0,.95,-1.3,-.2);v.b(1.1,.6,1,0x2a2d25,0,1,1.4);v.b(.6,.45,.7,0x1a1c1f,0,1.15,.2);v.b(.6,.6,.12,0x1a1c1f,0,1.4,.55);v.b(1.8,.08,.5,0x1a1c1f,0,1.7,2.1);v.b(.08,.5,.4,0x1a1c1f,-.8,1.5,2.1);v.b(.08,.5,.4,0x1a1c1f,.8,1.5,2.1);
 v.gb(.3,.2,.08,0xfff2b0,-.5,1.05,-1.95);v.gb(.3,.2,.08,0xfff2b0,.5,1.05,-1.95);v.gb(1.4,.08,.08,0xfff2b0,0,2.35,-.5);v.b(.5,.2,.1,0xf0f0f0,0,.85,-1.95);v.c(.04,1.4,K,0,2.3,.1,0,0,PI/2);v.c(.04,1.4,K,0,2.3,-.5,0,0,PI/2);
 for(const s of[-1,1]){v.c(.04,1.4,K,s*.7,1.6,-.2);v.c(.04,1.6,K,s*.7,2.1,.5,PI/2);v.c(.04,1.4,K,s*.7,1.6,1.1);v.c(.05,1,0x8a8d92,s*.4,.9,2.1,PI/2);v.b(.9,.08,.1,K,s*.9,.65,-1.2,0,0,s*.15);v.b(.9,.08,.1,K,s*.9,.65,1.2,0,0,s*.15)}
 wheel(g,.62,.6,-1.05,.62,-1.2,1);wheel(g,.62,.6,1.05,.62,-1.2,1);wheel(g,.62,.6,-1.05,.62,1.2);wheel(g,.62,.6,1.05,.62,1.2);g.add(v.mesh())}},
'Gunship':{hp:800,fly:1,cam:3.5,cd:17,ck:[0,4.2,-2.3],hint:'WASD fly  Mouse aim  Space up  Shift down  LMB minigun  RMB rockets',build(g){return mkHeli(g,0x4a4440,1.35)}},
'Technical':{hp:260,spd:24,cam:2.4,cd:9.5,ck:[-.4,2.4,-.1],hint:'W/S drive  A/D steer  Mouse aim  LMB or RMB heavy gun  Space brake',build(g){const v=VB(),c=0xa9884f,K=0x23262a,R=0x7a5a34;
 v.b(2.2,.5,5,0x3a3d33,0,.85,0);v.b(2.1,1,1.8,c,0,1.55,-.9);v.b(2.1,.5,1.6,c,0,1.2,-2.2);v.b(2.1,.12,1.9,R,0,2.1,-.9);v.wb(1.9,.55,.08,0xaad4ff,0,1.9,-1.78,-.3);v.b(1.7,.5,.1,K,0,1.2,-3.05);for(let i=0;i<4;i++)v.b(.06,.4,.05,0x9a9a9a,-.5+i*.33,1.2,-3.1);v.b(2.3,.25,.3,0x2a2a2a,0,.7,-3.1);
 v.c(.04,1.4,K,-.5,2.3,-1.3);v.c(.04,1.4,K,.5,2.3,-1.3);v.gb(.5,.15,.1,0xfff2b0,-.5,2.5,-1.3);v.gb(.5,.15,.1,0xfff2b0,.5,2.5,-1.3);
 for(const s of[-1,1]){v.wb(.06,.5,1,0xaad4ff,s*1.06,1.9,-.9);v.b(.1,.6,2.6,c,s*1.05,1.3,1.5);v.b(.4,.1,1.2,R,s*1.2,1.1,-2);v.gb(.3,.2,.1,0xfff2b0,s*.7,1.2,-3.1);v.b(.35,.5,.25,0x4a5a2a,s*1.2,1.5,2.2)}
 v.b(2.1,.6,.1,c,0,1.3,2.6);v.b(.2,.9,.2,K,0,1.7,1.4);v.c(.07,1.6,0x1a1c1f,0,2.2,.9,PI/2);v.b(.9,.5,.08,0x2a2d25,0,2.3,.55);v.b(.5,.35,.5,0x3a4a2a,.4,1.6,1.8);v.c(.5,.3,0x15171a,.6,1.7,2.5,PI/2);
 wheel(g,.6,.5,-1.2,.6,-1.6,1);wheel(g,.6,.5,1.2,.6,-1.6,1);wheel(g,.6,.5,-1.2,.6,1.6);wheel(g,.6,.5,1.2,.6,1.6);g.add(v.mesh())}},
'Rocket Truck':{hp:520,spd:12,cam:3.2,cd:13,ck:[-.5,2.6,-3.2],tt:1,hint:'W/S drive  A/D steer  Mouse aim launcher  LMB MG  RMB rocket volley  Space brake',build(g){const v=VB();mkTruck(g,v,0x55603f,7.6,[-3,.8,3]);
 for(const s of[-1,1]){v.b(.2,.9,.2,0x3a3d33,s*1.5,.6,1.8);v.b(.5,.08,.5,0x23262a,s*1.5,.1,1.8)}v.b(2.5,.3,3.6,0x3a3d33,0,1.5,1.7);
 const o=VB();o.b(2.2,.4,3.8,0x3a3d33,0,.2,0);o.b(2.3,1.7,3.6,0x4a5436,0,1.1,-.3,.4);for(let i=0;i<3;i++)for(let j=0;j<4;j++)o.c(.2,3.9,0x60694a,(i-1)*.68,.55+j*.4,-.4,PI/2+.4);o.c(.1,1.4,0x8a8d92,.8,.5,1.2,.6);o.b(.05,1,1.5,0x3f4a2e,1.2,.9,0);
 const t=o.mesh();t.position.set(0,1.7,1.4);g.add(v.mesh(),t);return t}},
'Hoverbike':{hp:140,spd:38,cam:1.9,cd:7.5,ck:[0,1.85,.3],hov:1,hint:'W/S throttle  A/D steer  Shift nitro  Space brake  LMB or RMB gun',build(g){const v=VB(),c=0x2b3a58,G=0x35e0ff,K=0x14161a;
 v.c(.4,3.4,c,0,.85,0,PI/2,0,0,.28);v.s(.5,c,0,.95,-1.7,.9,.6,1.8);v.wb(.7,.5,.06,0x66d9ff,0,1.4,-1.3,-.6);v.b(.5,.12,.9,K,0,1.1,.6);v.b(.6,.4,.5,c,0,1,1.3);v.gb(.5,.05,.05,0xff3020,0,1.1,1.6);v.gb(.3,.12,.08,0xfff2b0,0,.95,-2.55);v.c(.03,1,K,0,1.35,-.9,0,0,PI/2);v.gb(1.2,.05,2.6,G,0,.5,0);
 for(const s of[-1,1]){v.b(.18,.18,2.4,K,s*.65,.65,.4);v.b(.12,.5,.9,c,s*.7,1,.4,0,0,s*.3);v.gc(.22,.5,G,s*.65,.65,1.8,PI/2);for(let i=0;i<3;i++)v.gc(.26,.05,G,s*.65,.65,1.5+i*.18,PI/2);v.gb(.06,.06,2,G,s*.38,.9,-.2)}
 g.add(v.mesh())}},
'Stealth Jet':{hp:260,fly:2,max:150,cam:2,cd:15,ck:[0,2.5,-1.5],hint:'W/S throttle  A/D turn  Mouse or arrows pitch  LMB cannon  RMB missile  Space bomb',build(g){const v=VB(),c=0x2a2d33,d=0x1f2227,L=0x3a3e46;
 v.b(3,.4,6,c,0,2,.5);v.s(1,c,0,2,-2.6,1.4,.3,2.4);v.b(2,.3,2.6,c,0,2,-2.2,.1);v.ws(.7,0x445566,0,2.3,-1.4,.9,.5,1.6);for(let i=0;i<3;i++)v.b(1.3,.04,.05,d,0,2.5,-1.9+i*.5);v.b(1.6,.12,2.4,d,0,1.78,1.2);v.b(.9,.3,1.1,d,0,2.2,-.2);
 for(const s of[-1,1]){v.b(5,.12,2.2,c,s*3.6,1.95,1.4,0,-s*.75,0);v.b(5,.05,.3,L,s*3.8,2.02,.6,0,-s*.75,0);for(let i=0;i<4;i++)v.b(.9,.1,.5,d,s*(2.2+i*1.1),1.93,3.1+i*.55,0,-s*.75,0);v.b(.9,.35,1.3,d,s*.9,1.85,-.8);v.gb(1.2,.06,.2,0xff3a2a,s*.9,2.02,3.6);v.gb(.1,.05,.1,s<0?0x22ff66:0xff3030,s*5.5,1.95,2.6)}
 const ab=VB();ab.gc(.05,2.2,0xff8040,0,0,1.1,PI/2,0,0,.35);const am=ab.mesh();am.position.set(0,2,3.6);g.add(v.mesh(),am);g.userData.ab=am}},
'Mech':{hp:1200,spd:7,cam:6.5,cd:19,ck:[0,7.4,-.4],tt:1,tc:1,hint:'W/S walk  A/D turn  Mouse aim torso  LMB minigun  RMB cannon  Space brake',build(g){const v=VB(),c=0x6b6f78,d=0x3a3d44,K=0x23262a,A=0xc8402a;
 v.b(2.6,.9,2,d,0,3.9,0);v.b(1.4,.5,1.4,K,0,3.4,0);
 const lg=[-1,1].map(s=>{const l=VB();l.s(.55,d,0,0,0);l.b(.9,1.7,1,c,0,-1,0);l.b(.5,1.5,.12,d,0,-1,-.55);l.c(.12,1.2,0x8a8d92,.35,-.9,-.5);l.s(.45,d,0,-1.9,.1);l.b(.8,1.7,.9,c,0,-2.8,.15);l.b(.5,1.5,.1,d,0,-2.8,.65);l.c(.1,1.4,0x8a8d92,-.3,-2.7,.7);
  l.b(1.3,.4,2.2,0x2a2d33,0,-3.8,-.5);l.b(.35,.3,.7,0x2a2d33,-.4,-3.8,-1.7);l.b(.35,.3,.7,0x2a2d33,.4,-3.8,-1.7);const m=l.mesh();m.position.set(s*1.3,3.9,0);g.add(m);return m});
 g.userData.lg=lg;g.add(v.mesh());
 const o=VB();o.b(3,1.5,2.3,c,0,.9,0);o.b(2.5,.6,1.7,d,0,1.9,-.2);o.ws(.9,0x99ddff,0,1.8,-1.1,1,.55,.8);o.b(.06,.5,.06,K,0,1.8,-1.85);o.gb(.7,.08,.08,0xff5a2a,0,.6,1.2);o.c(.02,3,K,-1,2.4,1);
 for(const s of[-1,1]){o.b(1,.9,1.2,A,s*2,1.1,0);o.b(.6,.6,.7,d,s*2,.5,-.3);o.c(.22,3.2,K,s*2,.5,-2,PI/2);o.c(.32,1.4,d,s*2,.5,-1.2,PI/2);o.c(.3,.4,0x15171a,s*2,.5,-3.7,PI/2);o.gc(.24,.1,0xff7a30,s*2,.5,-3.85,PI/2)}
 for(let i=0;i<6;i++)o.c(.14,1,K,-.7+i%3*.7,1.5+(i/3|0)*.45,1.5,PI/2);
 const t=o.mesh();t.position.y=4.7;g.add(t);return t}},
'Quad':{hp:200,spd:26,cam:1.8,cd:7.5,ck:[0,1.8,.2],hint:'W/S drive  A/D steer  Shift nitro  Space brake  LMB or RMB gun',build(g){const v=VB(),C=0x2a6a3a,K=0x23262a;
 v.b(1,.4,2.2,C,0,.75,0);v.b(1.1,.35,.9,C,0,.95,-.9,-.15);v.b(.5,.2,.9,0x15171a,0,1.05,.4);v.b(.5,.5,.12,0x15171a,0,1.35,.8);v.c(.04,1.4,K,0,1.25,-.5,0,0,PI/2);v.c(.04,.5,K,0,1,-.45);
 for(const s of[-1,1]){v.c(.05,.2,0x15171a,s*.7,1.25,-.5,0,0,PI/2);v.b(.12,.1,.2,K,s*.55,1.35,-.6);v.b(.5,.1,1,0x1f4f2b,s*.85,.95,-.9);v.b(.5,.1,1,0x1f4f2b,s*.85,.95,.95);v.b(.1,.1,.9,K,s*.55,.6,-.95);v.b(.1,.1,.9,K,s*.55,.6,.95)}
 v.gb(.3,.15,.08,0xfff2b0,0,1,-1.4);v.b(.7,.3,.1,K,0,.65,-1.35);v.b(.9,.1,.9,0x2a2d30,0,1.05,1.3);v.b(.6,.4,.5,K,0,.9,.9);v.c(.07,.6,0x8a8d92,.3,.8,1.4,PI/2);v.c(.06,1.2,0x1a1c1f,0,1.45,1.2,PI/2);v.gb(.3,.08,.05,0xff3020,0,1.1,1.5);
 wheel(g,.5,.5,-.95,.5,-.95,1);wheel(g,.5,.5,.95,.5,-.95,1);wheel(g,.5,.5,-.95,.5,.95);wheel(g,.5,.5,.95,.5,.95);g.add(v.mesh())}},
'Artillery':{hp:600,spd:8,cam:3,cd:14,ck:[0,4.1,.9],tt:1,tc:1,hint:'W/S drive  A/D turn hull  Mouse aim  LMB heavy shell  RMB machine gun  Space brake',build(g){const v=VB(),H=0x6b6a45,D=0x5e5d3c,K=0x25272a,M=0x3b3e38;
 for(const s of[-1,1])trk(v,s,5.2,6,K,M,D);
 v.b(2.7,.9,6.4,H,0,1.25,0);v.b(2.6,.14,2.4,D,0,1.6,-3,.45);v.b(2.4,.3,2.6,D,0,1.8,2.4);for(let i=0;i<5;i++)v.b(2,.04,.16,K,0,1.97,1.5+i*.4);v.gb(.28,.18,.1,0xfff2b0,-.9,1.4,-3.35);v.gb(.28,.18,.1,0xfff2b0,.9,1.4,-3.35);
 v.b(2.4,.1,1.8,D,0,1.15,3.7,-.35);v.b(.2,.5,.2,K,-.8,.8,3.6);v.b(.2,.5,.2,K,.8,.8,3.6);
 const o=VB();o.b(2.8,1.4,2.8,0x7a7850,0,.7,.4);o.b(2.4,.3,2.2,H,0,1.5,.4);for(const s of[-1,1]){o.b(.12,.8,2.4,D,s*1.5,1.3,.4);o.c(.1,1.2,0x8a8d92,s*.6,.9,-.5,.3)}
 o.c(.34,2.4,0x34382c,0,1.3,-2,PI/2+.22);o.c(.24,7.4,K,0,1.3,-3.2,PI/2+.22);o.c(.36,.7,0x1b1d1f,0,2.1,-6.9,PI/2+.22);o.b(1,.6,.7,0x4a4a30,0,.5,1.9);o.c(.45,.2,0x4a4a30,.6,1.6,.8);o.c(.02,3,K,-1,2.2,1.6);
 const t=o.mesh();t.position.y=2;g.add(v.mesh(),t);return t}},
'Flak Truck':{hp:450,spd:13,cam:3.2,cd:13,ck:[-.5,2.6,-3],tt:1,hint:'W/S drive  A/D steer  Mouse aim flak  LMB flak cannon  RMB MG  Space brake',build(g){const v=VB(),c=0x4a5a46,K=0x23262a;mkTruck(g,v,c,7,[-2.8,.6,2.8]);v.b(2.3,.3,3,0x3a3d33,0,1.5,1.6);
 const o=VB();o.c(.9,.4,0x3a3d33,0,.2,0);o.b(1.8,.9,1.6,c,0,.8,0);for(const s of[-1,1]){o.b(.1,.9,1.4,c,s*1.1,1.3,-.3);o.c(.35,.4,K,s*1.2,.9,.8,0,0,PI/2)}
 for(const x of[-.55,.55])for(const y of[0,.4]){o.c(.1,3.2,K,x,1.1+y,-2,PI/2+.3);o.c(.15,.35,0x15171a,x,1.1+y+.5,-3.5,PI/2+.3)}o.gb(.2,.1,.05,0xff4a3a,0,1.35,-.9);o.c(.5,.08,0x8a8d92,-.8,1.9,.6,.6);o.c(.03,.8,K,-.8,1.5,.6);
 const t=o.mesh();t.position.set(0,1.7,1.4);g.add(v.mesh(),t);return t}},
'Scout Drone':{hp:90,fly:1,fs:34,cam:.8,cd:5,ck:[0,1.65,-.55],hint:'WASD fly  Mouse aim  Space up  Shift down  LMB gun  RMB mini rocket',build(g){const v=VB(),k=0x1a1c1f;
 v.b(.7,.25,.9,0x2a2d33,0,1.5,0);v.b(.5,.18,.5,0x3a3d44,0,1.65,.1);v.b(.4,.12,.5,0x2f4a6a,0,1.38,.1);v.s(.17,k,0,1.4,-.5);v.gs(.08,0x33aaff,0,1.4,-.64);v.gb(.12,.12,.12,0xff3a3a,.3,1.5,-.45);v.gb(.1,.1,.1,0x33ff66,-.3,1.5,-.45);v.c(.02,.9,k,.2,1.9,.4);
 for(const x of[-1,1])for(const z of[-1,1]){v.b(.12,.08,1.4,k,x*.5,1.55,z*.5,0,x*z*.785,0);v.c(.12,.2,0x3a3d44,x*.9,1.6,z*.9);v.a(2,new T.CylinderGeometry(.55,.55,.02,14),0x6688aa,x*.9,1.72,z*.9);v.b(1.1,.03,.08,k,x*.9,1.74,z*.9);v.b(.05,.4,.05,k,x*.4,1.3,z*.4);v.gb(.1,.04,.1,0xff8a30,x*.4,1.1,z*.4)}
 g.add(v.mesh())}},
'Hover Tank':{hp:800,spd:14,cam:3.2,cd:13,ck:[0,3.6,.2],hov:1,tt:1,tc:1,hint:'W/S glide  A/D turn  Mouse aim turret  LMB cannon  RMB MG  Space brake',build(g){const v=VB(),c=0x39465a,d=0x2f3a4b,G=0x35e0ff;
 v.b(3.6,.9,6.6,c,0,1.4,0);v.b(3.2,.14,2.4,d,0,1.95,-2.9,.4);v.b(3,.35,3,d,0,1.95,2);v.b(3.4,.4,5,0x1d2430,0,1,0);
 for(const s of[-1,1]){v.b(.5,.6,6,0x1d2430,s*1.9,1.2,0);v.gb(.06,.1,5.4,G,s*2.18,1.3,0);for(let i=0;i<4;i++)v.b(.12,.5,.8,d,s*2.05,1.5,-2.2+i*1.5);v.b(.9,.12,2,d,s*1.7,2.1,1.2,0,0,s*.2)}
 v.gb(2.4,.06,.1,G,0,1.5,-3.35);for(const x of[-1.4,1.4])for(const z of[-2.3,2.3]){v.gc(.5,.35,G,x,.75,z);v.c(.62,.3,0x1d2430,x,1,z)}
 const o=VB();o.b(2.6,.8,3,c,0,.4,.2);o.b(2.2,.4,1.8,d,0,.5,-1.2,.1);o.c(.16,5.2,0x1d2430,0,.45,-4,PI/2);for(let i=0;i<4;i++)o.gc(.28,.08,G,0,.45,-2.4-i*.8,PI/2);o.gb(.3,.06,.06,G,0,.9,-.8);o.ws(.5,0x66d9ff,.7,.95,.3,1,.5,1.2);
 const t=o.mesh();t.position.y=2;g.add(v.mesh(),t);return t}},
'Jetpack':{hp:60,fly:1,fs:26,cam:1.1,cd:4.5,ck:[0,1.8,0],hint:'WASD fly  Mouse aim  Space up  Shift down  LMB rifle  RMB grenade',build(g){const v=VB(),K=0x23262a;
 v.b(.8,1.1,.5,0x3a4a3a,0,1.4,.45);v.b(.7,.9,.4,0x4a5a46,0,1.5,0);v.b(.72,.3,.42,K,0,1.1,0);v.s(.22,0xd0a080,0,2.15,0);v.s(.26,0x2a2d33,0,2.2,.02,1,.9,1);v.gb(.3,.1,.05,0x66ccff,0,2.15,-.24);
 for(const s of[-1,1]){v.b(.25,.8,.25,0x2f3a2a,s*.2,.7,0);v.b(.28,.2,.5,K,s*.2,.25,-.1);v.b(.2,.7,.2,0x4a5a46,s*.5,1.5,0);v.c(.14,.8,K,s*.25,.85,.5);v.gc(.11,.7,0xff9a30,s*.25,.1,.5,0,0,0,.02);v.gc(.06,.5,0xffe080,s*.25,.2,.5,0,0,0,.01);v.c(.1,.5,0x8a8d92,s*.5,1.7,.45)}
 v.c(.05,1.2,K,.1,1.45,-.6,PI/2);v.b(.12,.2,.5,K,.1,1.4,-.1);g.add(v.mesh())}},
'Dropship':{hp:1500,fly:1,fs:15,cam:5,cd:24,ck:[0,5,-3],hint:'WASD fly  Mouse aim  Space up  Shift down  LMB twin guns  RMB rockets',build(g){return mkHeli(g,0x39404a,1.9)}},
'Night Hawk':{hp:500,fly:1,fs:28,cam:2.8,cd:14,ck:[0,3.1,-1.7],hint:'WASD fly  Mouse aim  Space up  Shift down  LMB gun  RMB rockets',build(g){return mkHeli(g,0x1d2024)}}};

const names = Object.keys(VD), VS = new Map(), BO = [], VN = ['Cockpit', 'Chase', 'High'], bgm = new T.SphereGeometry(.3, 6, 5);
let VH = null, nx = 0, view = 0, cfOn = false, vsT = 0;
// cockpit view: the whole vehicle turns into faint glass so hoods, noses and windshields never block the view out the front
const GH = new Map();
function ghost(g, on) { g.traverse(m => { if (!m.isMesh) return; const o = m.userData.om || (m.userData.om = m.material); if (Array.isArray(o)) return; if (!on) { m.material = o; return; } let q = GH.get(o); if (!q) { q = o.clone(); q.transparent = true; q.depthWrite = false; q.opacity = o.transparent ? o.opacity * .4 : .18; GH.set(o, q); } m.material = q; }); }
const cf = document.createElement('div'); cf.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;display:none;background:linear-gradient(0deg,#16191d 0,#16191d 8%,#0000 8.6%),linear-gradient(180deg,#16191d 0,#16191d 3%,#0000 3.6%),radial-gradient(ellipse at 50% 45%,#0000 55%,#000a 100%)'; document.body.appendChild(cf);
const vh = document.createElement('div'); vh.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);color:#fff;font:700 14px system-ui;text-shadow:0 1px 3px #000;text-align:center;pointer-events:none;display:none;z-index:5;white-space:pre'; document.body.appendChild(vh);
const fov = f => { if (C.fov !== f) { C.fov = f; C.updateProjectionMatrix(); } };

// ---- every vehicle in the room (mine and other people's) ----
function addV(id, k, x, y, z, hd, hp, drv, tm) {
  const d = VD[k]; if (!d) return; const old = VS.get(id); if (old) { old.drv = drv; return; }
  const g = new T.Group(); let tur = null; try { tur = d.build(g) || null; } catch (e) { console.warn('vehicle model:', e); g.add(new T.Mesh(new T.BoxGeometry(3, 2, 5), mt(0x556b3a))); }
  g.rotation.order = 'YXZ'; g.position.set(x, y, z); g.rotation.y = hd; S.add(g);
  VS.set(id, { id, k, d, g, tur, tm, x, y, z, hd, hp, s: 0, rx: 0, rz: 0, tu: 0, tx: x, ty: y, tz: z, thd: hd, trx: 0, trz: 0, ph: 0, c: { f: 0, g: 0, u: 0 }, drv: drv || 0 });
}
function delV(id) { const v = VS.get(id); if (!v) return; if (VH === v) restore(); S.remove(v.g); VS.delete(id); }
function restore() { VH = null; vh.style.display = 'none'; if (typeof gn !== 'undefined') gn.visible = !!meAlive; fov(75); cf.style.display = 'none'; cfOn = false; }
function enter(v) { VH = v; v.s = 0; v.c = { f: 0, g: 0, u: 0 }; v.gl = false; gn.visible = false; ads = 0; view = 0; vh.style.display = 'block'; msg(v.k + ': V changes view, H gets out', 3); }
// server says where you stand now (you got out, or the vehicle was destroyed under you)
function leaveTo(x, y, z, why) {
  const v = VH; restore(); P.x = x; P.y = y; P.z = z; P.vy = 0;
  if (v) { ghost(v.g, false); v.gl = false; v.g.visible = true; if (v.tur) v.tur.visible = true; v.drv = 0; }
  if (why) { msg(why, 2.5); }
}
function release() { if (!VH) return; const v = VH; restore(); ghost(v.g, false); v.gl = false; v.g.visible = true; if (v.tur) v.tur.visible = true; v.drv = 0; }
// H / the Veh button only gets you in or out of a vehicle. Summoning one is a dev power (park, below).
function toggle() {
  if (!run || spec) return;
  if (VH) { send({ t: 'vleave' }); return; }
  let b = null, bd = 12, other = false; for (const v of VS.values()) { if (v.drv) continue; if (v.tm != null && v.tm !== myTm) { other = true; continue; } const d = hyp(v.x - P.x, v.z - P.z); if (d < bd) { bd = d; b = v; } }
  if (b) send({ t: 'venter', id: b.id }); else msg(other ? 'That vehicle belongs to the other team' : 'No vehicle close enough. Walk up to one first.', 1.8);
}
function park(k) { if (!devOn || !run || spec || VH) return; send({ t: 'vspawn', k: k || names[nx++ % names.length] }); }

// ---- aiming and weapons (the server validates and applies every hit) ----
function aim() {
  const o = C.position, d = V(0, 0, -1).applyQuaternion(C.quaternion), wh = SH.rayBoxes(world, o.x, o.y, o.z, d.x, d.y, d.z, 200); let bt = wh ? wh.t : 200, be = null;
  for (const e of ents.values()) { if (e.tm === myTm || e.dead || e.fresh) continue; const r = rayEnt(e, o.x, o.y, o.z, d.x, d.y, d.z, bt); if (r && r.t < bt) { bt = r.t; be = e; } }
  if (!be) for (let t = 2; t < bt; t += 2) { // shells and bullets can hit the ground too
    if (o.y + d.y * t <= SH.hY(world, o.x + d.x * t, o.z + d.z * t)) { let a = t - 2, b = t; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (o.y + d.y * m <= SH.hY(world, o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; } bt = b; break; }
  }
  return { pt: V(o.x + d.x * bt, o.y + d.y * bt, o.z + d.z * bt), e: be, o, d };
}
const r2 = n => Math.round(n * 100) / 100;
function shot(slot, kind, nm) {
  const v = VH, a = aim(), mz = V(v.x + a.d.x * 4, v.y + v.d.cam * .7 + a.d.y * 4, v.z + a.d.z * 4), pt = [r2(a.pt.x), r2(a.pt.y), r2(a.pt.z)];
  tracer(mz, a.pt);
  if (kind === 'b') { sh(.2, 2600); spark(a.pt, a.e ? 1 : 0); if (a.e) hm = .15; send({ t: 'vf', s: slot, h: a.e ? [[a.e.id, 0, 1]] : [], tp: pt }); }
  else { sh(.6, 700); send({ t: 'vf', s: slot, x: pt, tp: pt }); }
}
function useSlot(slot, def) {
  const v = VH, kind = def[0];
  if (kind === 'm') { send({ t: 'vf', s: slot }); sh(.3, 500); return; }
  if (kind === 'v') { for (let q = 0; q < 4; q++) setTimeout(() => { if (VH === v) shot(slot, 's', def[4]); }, q * 160); return; }
  shot(slot, kind, def[4]);
  if (kind === 's' && def[1] >= 260) shk = Math.max(shk, def[1] >= 400 ? .9 : .6);
}

// ---- animation shared by my vehicle and other people's ----
function animV(v, dt, trn) {
  const d = v.d, U = v.g.userData;
  if (U.wh) for (const w of U.wh) w.rotation.x -= v.s * dt / w.userData.r;
  if (U.st) for (const p of U.st) p.rotation.y = -trn * .45;
  if (U.tr) U.tr.rotation.x += dt * 35;
  if (U.ab) { U.ab.scale.z = (.5 + Math.max(0, v.s) / (d.max || 1) * 1.5) * (.9 + rnd() * .2); U.ab.visible = v.s > 8; }
  if (U.lg) { v.ph = (v.ph || 0) + v.s * dt * .45; U.lg[0].rotation.x = sin(v.ph) * .5; U.lg[1].rotation.x = -sin(v.ph) * .5; v.g.position.y += Math.abs(sin(v.ph)) * .2; }
  if (d.fly == 1 && v.tur) v.tur.rotation.y += dt * 30;
}

// ---- driving (physics run here for responsiveness; the server clamps and relays) ----
function drive(dt) {
  const v = VH, d = v.d, fl = d.fly, i = { w: K.KeyW, a: K.KeyA, s: K.KeyS, d: K.KeyD, up: K.Space || jmp, dn: K.ShiftLeft || K.KeyC, f: F || K.KeyF, g: ads || Rb || K.KeyG };
  const thr = (i.w ? 1 : 0) - (i.s ? 1 : 0) - jy, trn = (i.d ? 1 : 0) - (i.a ? 1 : 0) + jx, k4 = Math.min(1, dt * 4); ads = 0;
  yaw += ((K.ArrowLeft ? 1 : 0) - (K.ArrowRight ? 1 : 0)) * 1.9 * dt; pitch = cl(pitch + ((K.ArrowUp ? 1 : 0) - (K.ArrowDown ? 1 : 0)) * 1.2 * dt, -1.4, 1.4);
  if (!fl) {
    const mv = Math.abs(v.s), bst = (v.k == 'Buggy' || v.k == 'Hoverbike' || v.k == 'Quad') && i.dn ? 1.7 : 1, tn = d.tt ? 1.1 : 1.5 * cl(mv / 7, .3, 1);
    v.hd -= trn * tn * (v.s < -1 ? -1 : 1) * dt;
    const tgt = i.up ? 0 : thr * d.spd * (thr < 0 ? .5 : 1) * bst; v.s += (tgt - v.s) * Math.min(1, dt * (i.up ? 5 : 1.6));
    const p = { x: v.x - sin(v.hd) * v.s * dt, z: v.z - cos(v.hd) * v.s * dt, y: v.y }; SH.col(world, p, 2.3);
    if (hyp(p.x - v.x, p.z - v.z) < mv * dt * .4) v.s *= .5;
    v.x = p.x; v.z = p.z; v.y = SH.hY(world, v.x, v.z) + (d.hov ? 1.3 + sin(performance.now() / 260) * .12 : 0);
    const sl = Math.atan2(SH.hY(world, v.x - sin(v.hd) * 2.5, v.z - cos(v.hd) * 2.5) - SH.hY(world, v.x + sin(v.hd) * 2.5, v.z + cos(v.hd) * 2.5), 5);
    v.rx += (sl - v.rx) * Math.min(1, dt * 6); v.rz += (-trn * .05 * cl(mv / 8, 0, 1) - v.rz) * k4;
    if (d.tt && v.tur) v.tur.rotation.y = yaw - v.hd;
  } else if (fl == 1) {
    const s = sin(yaw), c = cos(yaw); v.x += (c * trn - s * thr) * (d.fs || 22) * dt; v.z += (-s * trn - c * thr) * (d.fs || 22) * dt; v.y += ((i.up ? 1 : 0) - (i.dn ? 1 : 0)) * 11 * dt;
    const p = { x: v.x, z: v.z, y: v.y - 1 }; SH.col(world, p, 2.4); v.x = p.x; v.z = p.z; v.y = cl(v.y, SH.hY(world, v.x, v.z) + 1.5, 140); v.hd = yaw; v.s = 0;
    v.rx += (-thr * .2 - v.rx) * k4; v.rz += (-trn * .28 - v.rz) * k4;
  } else {
    yaw -= trn * 1.1 * dt; const air = v.y > SH.hY(world, v.x, v.z) + 4, cp = cos(pitch); v.s = cl(v.s + thr * 32 * dt, air ? 24 : 0, d.max);
    v.x -= sin(yaw) * cp * v.s * dt; v.z -= cos(yaw) * cp * v.s * dt; v.y += sin(pitch) * v.s * dt;
    const g = SH.hY(world, v.x, v.z) + 2.5; if (v.y < g) { v.y = g; pitch = Math.max(pitch, -.02); } v.y = Math.min(v.y, 170); v.x = cl(v.x, -220, 220); v.z = cl(v.z, -220, 220); v.hd = yaw;
    v.rx += (pitch * .8 - v.rx) * k4; v.rz += (-trn * .7 - v.rz) * k4;
  }
  v.g.position.set(v.x, v.y, v.z); v.g.rotation.set(v.rx, v.hd, v.rz);
  const gl = view == 0; if (v.gl !== gl) { v.gl = gl; ghost(v.g, gl); }
  animV(v, dt, trn); if (fl == 1 && v.tur) v.tur.visible = view != 0;
  // camera
  let cx, cy, cz, rz = 0;
  if (view == 0) { const a = d.tc ? yaw : v.hd, k = d.ck; cx = v.x + k[0] * cos(a) + k[2] * sin(a); cz = v.z - k[0] * sin(a) + k[2] * cos(a); cy = v.y + k[1]; if (fl) rz = v.rz * .6; }
  else { const D = (d.cd || 9) * (view == 2 ? 1.9 : 1), cp2 = cos(pitch); cx = v.x + sin(yaw) * cp2 * D; cz = v.z + cos(yaw) * cp2 * D; cy = v.y + d.cam * (view == 2 ? 1.8 : 1) + (view == 2 ? D * .25 : 0) - sin(pitch) * D; }
  const gy = SH.hY(world, cx, cz) + 1; if (cy < gy) cy = gy;
  C.position.set(cx, cy, cz); C.rotation.set(pitch, yaw, rz); C.updateMatrixWorld(); fov(view == 0 ? 84 : 76); P.x = v.x; P.z = v.z; P.y = v.y; P.vy = 0;
  const co = view == 0 && (fl || v.k == 'Mech'); if (co !== cfOn) { cfOn = co; cf.style.display = co ? 'block' : 'none'; }
  // weapons: slot f = fire / LMB, slot g = alt fire / RMB, slot u = Space (jets drop bombs)
  for (const k of ['f', 'g', 'u']) v.c[k] -= dt;
  const T2 = SH.VW[v.k], want = { f: i.f, g: i.g, u: i.up && (v.k == 'Fighter Jet' || v.k == 'Stealth Jet' || v.k == 'Bomber') };
  for (const slot of ['f', 'g', 'u']) {
    if (!want[slot]) continue; let s = slot, def = T2[slot]; if (typeof def === 'string') { s = def; def = T2[s]; }
    if (def && v.c[s] <= 0) { v.c[s] = def[3]; useSlot(s, def); }
  }
  if ((vsT -= dt) <= 0) { vsT = .05; send({ t: 'vs', p: [r2(v.x), r2(v.y), r2(v.z), r2(v.hd), r2(v.rx), r2(v.rz), r2(v.s), r2(v.tur ? v.tur.rotation.y : 0)] }); }
  vh.textContent = v.k + '    HP ' + Math.max(0, v.hp | 0) + (fl ? '    Alt ' + ((v.y - SH.hY(world, v.x, v.z)) | 0) + ' m' : '') + (fl == 2 || !fl ? '    Speed ' + (Math.abs(v.s) | 0) : '') + '\n' + d.hint + '\nV: view (' + VN[view] + ')   H: get out';
}

// ---- other people's vehicles + falling bombs: runs every frame ----
function step(dt) {
  for (const v of VS.values()) {
    if (v === VH) continue; const k = Math.min(1, dt * 10); let dh = v.thd - v.hd; dh -= Math.round(dh / (2 * PI)) * 2 * PI;
    v.x += (v.tx - v.x) * k; v.y += (v.ty - v.y) * k; v.z += (v.tz - v.z) * k; v.hd += dh * k; v.rx += (v.trx - v.rx) * k; v.rz += (v.trz - v.rz) * k;
    v.g.position.set(v.x, v.y, v.z); v.g.rotation.set(v.rx, v.hd, v.rz); if (v.d.tt && v.tur) v.tur.rotation.y = v.tu;
    if (hyp(v.x - C.position.x, v.z - C.position.z) < 130) animV(v, dt, cl(-v.rz * 9, -1, 1)); // skip the detail animation when far away
  }
  for (let n = BO.length - 1; n >= 0; n--) { const b = BO[n], p = b.m.position; b.vy -= 26 * dt; p.x += b.vx * dt; p.y += b.vy * dt; p.z += b.vz * dt; if (p.y <= SH.hY(world, p.x, p.z) + .3) { S.remove(b.m); BO.splice(n, 1); } }
}
function reset() { if (VH) restore(); VS.forEach(v => S.remove(v.g)); VS.clear(); BO.forEach(b => S.remove(b.m)); BO.length = 0; cf.style.display = 'none'; cfOn = false; vh.style.display = 'none'; }

addEventListener('keydown', e => {
  if (VH && /^Arrow/.test(e.code)) e.preventDefault(); if (e.repeat) return;
  if (e.code === 'KeyH') toggle(); if (e.code === 'KeyV' && VH) { view = (view + 1) % 3; msg('View: ' + VN[view], 1.5); } if (e.code === 'KeyJ' && devOn && run && !spec && !VH) park();
});

window.VEHM = {
  active: () => !!VH, drive, step, reset, release, toggle, names, summon: park,
  add: addV, del: delV,
  driver: (id, drv) => { const v = VS.get(id); if (v) v.drv = drv; },
  entered: id => { const v = VS.get(id); if (v) enter(v); else send({ t: 'vleave' }); },
  leaveTo,
  snap: list => { for (const a of list) { const v = VS.get(a[0]); if (!v || v === VH) continue; v.tx = a[1]; v.ty = a[2]; v.tz = a[3]; v.thd = a[4]; v.trx = a[5]; v.trz = a[6]; v.s = a[7]; v.tu = a[8]; v.drv = a[9]; } },
  hp: h => { if (VH && h >= 0) VH.hp = h; },
  bomb: (x, y, z, vx, vy, vz) => { const m = new T.Mesh(bgm, PL_D); m.position.set(x, y, z); S.add(m); BO.push({ m, vx, vy, vz }); }
};
})();
