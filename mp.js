// Front Line Online client layer. Loaded after the game scripts by index.html.
(()=>{'use strict';
if(window.__MP)return;window.__MP=1;
const g$=id=>document.getElementById(id),TRY=f=>{try{return f()}catch(e){console.warn('mp:',e)}};
const ST={ws:null,on:0,dep:0,ph:'join',slot:-1,team:0,host:-1,roster:[],dev:0,mods:[],mod:0,sc:[0,0],ent:{},sk:[0,0],mv:[],dv:[],my:{m:-1,d:-1,g:-1,u:0},
  skipMe:0,left:60,n:0,tl0:600,t0:0,seed:1,wasDead:0,lastBy:-1,gh:[],veh:[],pend:null,size:10,priv:0,code:'',leader:-1,f:1,gv:[],uv:[],mode:0,mut:0,prev:null};
window.__FLST=ST;
// ---------- the game's own game modes and mutators, voted in the lobby ----------
const MODES=[],MUTS=[];
TRY(()=>{MODES.push({n:'Team Deathmatch',d:'Standard 10 minute match',t:0,ft:0},{n:'Melee Mayhem',d:'Everyone fights with blades',t:0,ft:0});
  for(const q of window.__FLXMS||[])if(!q.hill&&q.n!=='Dev Arena')MODES.push({n:q.n,d:q.d,t:q.t||0,ft:q.ft||0});      // Hardpoint (zone scoring) and Dev Arena (dev guns) don't fit online
  document.querySelectorAll('#mu button').forEach(b=>MUTS.push({n:b.textContent,d:b.title||''}))});
const modeName=i=>(MODES[i]||MODES[0]||{n:'Team Deathmatch'}).n,mutText=b=>{const a=MUTS.filter((q,i)=>(b>>i)&1).map(q=>q.n);return a.length?'  ['+a.join(', ')+']':''};
const SLEEVE_BLUE=0x3d5a80,SLEEVE_RED=0x8a3b32;
function teamLook(on){window.__FLswap=!!on;const to=on?SLEEVE_RED:SLEEVE_BLUE;                  // team 2 wears red and sees red sleeves, team 1 blue, for everyone
  TRY(()=>SL.color.setHex(to));
  TRY(()=>{const seen=new Set(),roots=[C];if(typeof W!=='undefined')W.forEach(w=>w&&w.g&&roots.push(w.g));if(typeof MEL!=='undefined')MEL.forEach(w=>w&&w.g&&roots.push(w.g));
    for(const r of roots)r.traverse(o=>{if(!o.isMesh)return;for(const q of Array.isArray(o.material)?o.material:[o.material]){     // in high quality the game gives every gun private copies of its materials, so SL alone never reaches those sleeves: recolor the copies too
      if(!q||!q.color||seen.has(q))continue;seen.add(q);const h=q.color.getHex();if(h===SLEEVE_BLUE||h===SLEEVE_RED)q.color.setHex(to)}})})}
const clickBtn=(sel,txt)=>{const b=[...document.querySelectorAll(sel)].find(x=>x.textContent===txt);if(b)b.click();return b};
function applyRules(){TRY(()=>{                                                              // press the game's own mode and mutator buttons so every rule is set the way the game expects
  if(!ST.prev)ST.prev={mode:(document.querySelector('#md button.on')||{}).textContent||'Team Deathmatch',mut:[...document.querySelectorAll('#mu button')].map(b=>b.className==='on'?1:0)};
  clickBtn('#md button',modeName(ST.mode));
  document.querySelectorAll('#mu button').forEach((b,i)=>{if(((ST.mut>>i)&1)!==(b.className==='on'?1:0))b.click()})})}
function restoreRules(){TRY(()=>{const p=ST.prev;if(!p)return;ST.prev=null;                // give the player their own single-player settings back
  clickBtn('#md button',p.mode);document.querySelectorAll('#mu button').forEach((b,i)=>{if(p.mut[i]!==(b.className==='on'?1:0))b.click()})})}
const send=o=>{if(ST.ws&&ST.ws.readyState===1)ST.ws.send(JSON.stringify(o))};
const amHost=()=>ST.host===ST.slot,nm=i=>{const r=ST.roster.find(x=>x[0]===i);return r?r[1]:'?'};

// ---------- UI ----------
const css=document.createElement('style');
css.textContent='#mpo{position:fixed;inset:0;z-index:50;background:#000d;display:flex;align-items:center;justify-content:center;color:#e9e6d8;font:600 15px "Trebuchet MS",system-ui,sans-serif;overflow:auto}#mpo.m{background:#0007;justify-content:flex-end;align-items:flex-start;padding:12px}.mpb{background:#1b1f16;border:2px solid #d8b04a;border-radius:10px;padding:14px;max-width:min(580px,94vw);max-height:92vh;overflow-y:auto;text-align:center;touch-action:auto}.mpb h2{margin:0 0 6px;color:#d8b04a}.mpb h3{margin:10px 0 4px;font-size:12px;letter-spacing:.12em;opacity:.8}.mpb button,.mpb input,#mph button{font:inherit;margin:3px;padding:7px 11px;border-radius:7px;border:1px solid #d8b04a;background:#2a2f22;color:inherit;cursor:pointer;-webkit-user-select:text;user-select:text}.mpb button.on{background:#d8b04a;color:#12150f}.mpb input{cursor:text}#mph{position:fixed;left:12px;bottom:100px;z-index:60;display:none}#mph button{background:#000a;display:block}.mpr{display:flex;gap:12px;text-align:left;font-size:13px}.mpr>div{flex:1}';
const box=document.createElement('div');box.id='mpo';
box.innerHTML='<div class="mpb" id="mpj"><h2>Front Line Online</h2><div>Two teams of 10. Empty spots are filled by AI.</div><input id="mpn" maxlength="14" placeholder="Your name" autocomplete="off"><br><input id="mpc" maxlength="8" placeholder="Dev passcode" type="password" autocomplete="off" style="display:none"><br><button id="mpg">Join public match (10v10)</button><button id="mpf">Play with friends</button><div id="mpfs" style="display:none"><h3>FRIENDS ROOM</h3><div id="mpsz"></div><button id="mpcr">Create room</button><br><input id="mpcode" maxlength="4" placeholder="Room code" autocomplete="off" style="text-transform:uppercase;width:7em"><button id="mpjr">Join room</button></div><div id="mpe"></div></div><div class="mpb" id="mpl" style="display:none"><h2 id="mpt"></h2><div id="mps"></div><h3>VOTE GAME MODE</h3><div id="mpgm"></div><h3>VOTE MUTATORS (more than half must pick one)</h3><div id="mpmu"></div><h3>VOTE MAP</h3><div id="mpm"></div><h3>VOTE MODIFIER</h3><div id="mpd"></div><h3>PLAYERS</h3><div class="mpr"><div id="mp1"></div><div id="mp2"></div></div><br><button id="mpy">Pick loadout</button><button id="mpsw" style="display:none">Switch team</button><button id="mpinv" style="display:none">Copy invite link</button><button id="mpgo" style="display:none">Start match now</button><button id="mpz" style="display:none">Close</button></div>';
const hud=document.createElement('div');hud.id='mph';
hud.innerHTML='<button id="mpk">Skip time (0/0)</button><button id="mpv">Vote</button><button id="mpq" style="display:none">Dev: summon vehicle</button>';
document.body.append(css,box,hud);
[g$('mpn'),g$('mpc'),g$('mpcode')].forEach(i=>['keydown','keyup','keypress'].forEach(k=>i.addEventListener(k,e=>e.stopPropagation())));
function panel(mode){ // join | lobby | vote | off
  box.style.display=mode==='off'?'none':'flex';box.className=mode==='vote'?'m':'';
  g$('mpj').style.display=mode==='join'?'':'none';g$('mpl').style.display=mode==='lobby'||mode==='vote'?'':'none';
  g$('mpz').style.display=mode==='vote'?'':'none';g$('mpy').style.display=mode==='lobby'?'':'none';
  if(mode!=='off')draw()}
function vb(id,list,counts,key,type){const d=g$(id);d.textContent='';
  for(const[i,n,,ds]of list){const b=document.createElement('button');b.textContent=n+' ('+(counts[i]||0)+')';if(ds)b.title=ds;if(ST.my[key]===i)b.className='on';
    b.onclick=()=>{ST.my[key]=i;send({t:type,i});draw()};d.appendChild(b)}}
function vbu(){const d=g$('mpmu');d.textContent='';MUTS.forEach((q,i)=>{const b=document.createElement('button');b.textContent=q.n+' ('+((ST.uv&&ST.uv[i])||0)+')';b.title=q.d;if((ST.my.u>>i)&1)b.className='on';b.onclick=()=>{ST.my.u^=1<<i;send({t:'vu',i});draw()};d.appendChild(b)})}
function col(id,t){const d=g$(id);d.textContent='';const h=document.createElement('b');h.textContent=t===ST.team?'Your team':'Enemy team';d.appendChild(h);
  for(const[i,n,tm,hu]of ST.roster)if(tm===t){const p=document.createElement('div');p.textContent=n+(hu?'':' (AI)')+(i===ST.slot?' (you)':'');d.appendChild(p)}}
function draw(){
  if(box.style.display==='none'||g$('mpl').style.display==='none')return;
  const lobby=ST.ph!=='match';
  g$('mpt').textContent=ST.priv&&lobby&&ST.ph!=='over'?'Friends room '+ST.code+'  ('+ST.size+'v'+ST.size+')':lobby?(ST.ph==='over'?'Next lobby opening...':'Lobby: match starts in '+Math.ceil(ST.left)+'s'):'Vote for the next match';
  g$('mps').textContent=ST.n+'/'+ST.size*2+' players here. '+(ST.priv?'The room leader starts the match; AI fills empty spots.':'AI fills empty spots and steps aside when players join.')+'  [client build '+BUILD+', server '+(ST.sv?'v'+ST.sv:'version not detected')+']'+(ST.sv<SRV_MIN?'  If other players do not see your crouch, height or knife swings, upload the newest server.js and redeploy.':'');
  const pl=ST.priv&&lobby&&ST.ph!=='over';g$('mpinv').style.display=ST.priv&&lobby?'':'none';g$('mpsw').style.display=pl?'':'none';g$('mpgo').style.display=pl&&ST.leader===ST.slot?'':'none';
  vb('mpgm',MODES.map((q,i)=>[i,q.n,0,q.d]),ST.gv,'g','vg');vbu();
  vb('mpm',MP.map((m,i)=>[i,m.n,m.br]).filter(x=>!x[2]),ST.mv,'m','vm');
  vb('mpd',ST.mods.map((n,i)=>[i,n]),ST.dv,'d','vd');col('mp1',ST.team);col('mp2',1-ST.team)}
g$('mpn').oninput=()=>{g$('mpc').style.display=g$('mpn').value.trim().toLowerCase()==='mathias'?'':'none'};
// friends rooms: pick 2v2 / 5v5 / 10v10, create a room, share the code or link, join with a code
let fsize=5;const unlock=()=>{for(const id of['mpg','mpf','mpcr','mpjr'])g$(id).disabled=false};
function drawSz(){const d=g$('mpsz');d.textContent='';for(const s of[2,5,10]){const b=document.createElement('button');b.textContent=s+'v'+s;if(s===fsize)b.className='on';b.onclick=()=>{fsize=s;drawSz()};d.appendChild(b)}}
drawSz();
const joinWith=o=>{TRY(()=>au());for(const id of['mpg','mpf','mpcr','mpjr'])g$(id).disabled=true;g$('mpe').textContent='Connecting...';connect(g$('mpn').value,g$('mpc').value,o)};
g$('mpg').onclick=()=>joinWith({mode:'pub'});
g$('mpf').onclick=()=>{const s=g$('mpfs');s.style.display=s.style.display==='none'?'':'none'};
g$('mpcr').onclick=()=>joinWith({mode:'create',size:fsize});
g$('mpjr').onclick=()=>{const c=g$('mpcode').value.trim();if(c.length<4){g$('mpe').textContent='Type the 4-character room code.';return}joinWith({mode:'join',room:c})};
g$('mpgo').onclick=()=>send({t:'go'});g$('mpsw').onclick=()=>send({t:'team'});
g$('mpinv').onclick=()=>{const u=location.origin+location.pathname+'?room='+ST.code,b=g$('mpinv');
  (navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>{b.textContent='Link copied!';setTimeout(()=>{b.textContent='Copy invite link'},1800)},()=>{TRY(()=>window.prompt('Copy this invite link:',u))})};
{const q=new URLSearchParams(location.search).get('room');if(q){g$('mpcode').value=q.slice(0,4).toUpperCase();g$('mpfs').style.display=''}}
g$('mpy').onclick=()=>{box.style.display='none';TRY(()=>menu('Loadout','Pick your weapons, then go back to the lobby.','Back to lobby',0,1))};
g$('mpz').onclick=()=>panel('off');g$('mpv').onclick=()=>panel('vote');
g$('mpk').onclick=()=>{ST.skipMe^=1;send({t:'skip'});skipBtn()};
g$('mpq').onclick=()=>{if(ST.dev&&window.__FLpark)TRY(()=>{const v=window.__FLpark();window.__FLdev(v)})};
addEventListener('keydown',e=>{if(ST.on&&ST.dep&&e.code==='KeyK'&&!e.repeat&&!/INPUT/.test(document.activeElement.tagName))g$('mpk').click()});
function skipBtn(){const b=g$('mpk');b.textContent='Skip time ('+ST.sk[0]+'/'+ST.sk[1]+')  K';b.style.background=ST.skipMe?'#d8b04a':'#000a';b.style.color=ST.skipMe?'#12150f':''}

// ---------- dev gate (the server also enforces it) ----------
const BUILD='1220b',SRV_MIN=2,STALE='This server looks out of date: other players will not see your crouch, height or knife swings. Upload the newest server.js to GitHub and redeploy on Render.';
const isDev=n=>/^Dev /.test(n||'');
function hideDev(){document.querySelectorAll('#lo button').forEach(b=>{b.style.display=!ST.dev&&/(^|\s)Dev /.test(b.textContent)?'none':''})}
TRY(()=>new MutationObserver(hideDev).observe(g$('lo'),{childList:true,subtree:true}));
// Mathias (dev): every gun, melee weapon, grenade, camo and shop item, and every perk at max tier
function devUnlock(){TRY(()=>{const s=window.__FLshop&&window.__FLshop();if(!s)return;
  if(!window.__FLdevSV)window.__FLdevSV={o:Object.assign({},s.SV.o),u:s.SV.u.slice()};            // remember the real unlocks: only these get saved
  s.items().forEach(x=>{s.SV.o[x.k]=1});s.CAMOS.forEach(c=>{s.SV.o['c:'+c[0]]=1});
  for(let i=0;i<12;i++)PRU[i]=s.SV.u[i]=3;
  s.save();s.refresh();s.badge();s.upd()})}
function devGuard(){if(ST.dev||!W[wi]||!isDev(W[wi].n))return;const j=W.findIndex(w=>!isDev(w.n));if(j>=0){W[wi].g.visible=false;wi=j;W[wi].g.visible=true}}

// ---------- hooks into the game ----------
const addAI0=addAI;addAI=function(tm){if(ST.on)return;return addAI0.apply(this,arguments)};          // the server decides who is AI
let REG=null;                                                                                 // the walkable grid split into connected areas: spawns only in the biggest one, so nobody starts sealed in
function region(){if(REG)return REG;const n=GN*GN,lab=new Int32Array(n),sz=[0];let c=0;
  for(let s=0;s<n;s++){if(NG[s]||lab[s])continue;c++;sz[c]=0;const q=[s];lab[s]=c;
    for(let h=0;h<q.length;h++){const k=q[h],x=k%GN,z=(k/GN)|0;sz[c]++;
      if(x>0&&!NG[k-1]&&!lab[k-1]){lab[k-1]=c;q.push(k-1)}if(x<GN-1&&!NG[k+1]&&!lab[k+1]){lab[k+1]=c;q.push(k+1)}
      if(z>0&&!NG[k-GN]&&!lab[k-GN]){lab[k-GN]=c;q.push(k-GN)}if(z<GN-1&&!NG[k+GN]&&!lab[k+GN]){lab[k+GN]=c;q.push(k+GN)}}}
  let best=1;for(let i=2;i<=c;i++)if(sz[i]>sz[best])best=i;return REG={lab,best}}
const spt0=spt;spt=function(tm){const t=ST.on&&ST.team===1?tm^1:tm;
  if(!ST.on||ST.f>=1||BRM)return spt0.call(this,t);
  const H=ZN,s=t?-1:1,ok=(x,z)=>Math.abs(x)<H-2&&Math.abs(z)<H-2&&!NG[Math.floor(z+ZN)*GN+Math.floor(x+ZN)]&&region().lab[Math.floor(z+ZN)*GN+Math.floor(x+ZN)]===region().best&&!BX.some(b=>Math.abs(x-b.x)<b.w+1.5&&Math.abs(z-b.z)<b.d+1.5);   // never inside or touching a wall or building
  for(let k=0;k<300;k++){const x=(Math.random()-.5)*H*1.4,z=s*(H-10+Math.random()*7);if(ok(x,z))return[x,z]}                     // the team's end of the map
  for(let zz=H-4;zz>-H+4;zz-=2)for(let xx=-H+4;xx<H-3;xx+=2)if(ok(xx,s*zz))return[xx,s*zz];                                       // else the nearest open spot to that end
  return[0,s*(H-6)]};
// ---- 2v2 (very small) and 5v5 (small): the same map generated at full size, then compressed. Positions shrink by f, buildings and props by less so they stay usable.
function squash(f,before){
  const sf=Math.pow(f,window.__SQE||.8),flat=o=>Math.abs(Math.abs(o.rotation.x)-Math.PI/2)<.02;
  const stage=(name,fn)=>{try{fn()}catch(e){console.warn('squash '+name,e);window.__FLsqErr=(window.__FLsqErr||'')+name+': '+e.message+'; '}};   // each step on its own, so one failure never leaves a half-scaled map
  stage('colliders',()=>{for(const b of BX){const k=b.inv?f:sf;b.x*=f;b.z*=f;b.w*=k;b.d*=k}for(const o of JP){o.x*=f;o.z*=f}});
  stage('zones',()=>{for(const q of(window.__FLWZ||[]).concat(window.__FLLZ||[])){for(const k of['x0','z0','x1','z1','cx','cz','r'])if(q[k]!=null)q[k]*=f;if(q.holes)q.holes=q.holes.map(h=>h.map(v=>v*f))}});
  const place=o=>{
    if(o.isLight){o.position.x*=f;o.position.z*=f;return}
    if(o.isInstancedMesh){const a=o.instanceMatrix.array;for(let k=0;k<o.count;k++){a[k*16+12]*=f;a[k*16+14]*=f}o.instanceMatrix.needsUpdate=true;o.position.x*=f;o.position.z*=f;return}
    const origin=Math.abs(o.position.x)+Math.abs(o.position.z)<1e-4;
    if(origin&&(o.isGroup||o.type==='Object3D')&&o.children.length){o.children.slice().forEach(place);return}
    let k=o.userData&&o.userData.zone?f:sf;
    if(origin&&o.geometry){o.geometry.computeBoundingSphere();if(o.geometry.boundingSphere&&o.geometry.boundingSphere.radius>30)k=f}   // geometry already built in world coordinates
    o.position.x*=f;o.position.z*=f;
    if(flat(o)){o.scale.x*=k;o.scale.y*=k}else{o.scale.x*=k;o.scale.z*=k}};
  stage('objects',()=>{for(const o of S.children.slice())if(!before.has(o))try{place(o)}catch(e){window.__FLsqErr=(window.__FLsqErr||'')+'obj: '+e.message+'; '}});
  stage('terrain',()=>{                                                                      // resample the height grid and the ground mesh so hills stay under the moved buildings
    const w=TN2+1,old=HT.slice(),g=gr.geometry,p=g.attributes.position,c=g.attributes.color,oc=c&&c.array.slice(),cl=(v,a,b)=>v<a?a:v>b?b:v;
    for(let j=0;j<w;j++)for(let i=0;i<w;i++){
      const u=cl((i-TW)/f+TW,0,w-1.001),v=cl((j-TW)/f+TW,0,w-1.001),i0=u|0,j0=v|0,fu=u-i0,fv=v-j0,k=j*w+i,a=j0*w+i0,b=a+1,d=a+w,e=d+1;
      HT[k]=(old[a]*(1-fu)+old[b]*fu)*(1-fv)+(old[d]*(1-fu)+old[e]*fu)*fv;p.setZ(k,HT[k]);
      if(oc)for(let q=0;q<3;q++)c.array[k*3+q]=(oc[a*3+q]*(1-fu)+oc[b*3+q]*fu)*(1-fv)+(oc[d*3+q]*(1-fu)+oc[e*3+q]*fu)*fv}
    p.needsUpdate=true;if(c)c.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()});
  stage('grid',()=>{ZN=Math.round(62*f);GN=ZN*2;nav();REG=null;S.updateMatrixWorld(true)})}
const build0=build;build=function(i){
  ZN=62;GN=124;                                                                                 // maps are always generated at full size ...
  if(!ST.on)return build0.apply(this,arguments);
  const r0=Math.random;let s=ST.seed>>>0;Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};   // same map for everyone
  window.__FLsqErr='';REG=null;const before=new Set(S.children);
  try{const r=build0.apply(this,arguments);if(ST.f<1)TRY(()=>squash(ST.f,before));return r}finally{Math.random=r0}};   // ... and squashed afterwards for the small formats
function revive(e,x,z){e.dead=0;e.rt=0;e.pyc=null;e.tg=null;e.lt=0;e.kd=0;e.dr=0;e.kq=0;e.hp=e.mh||100;e.hpS=e.hp;e.lh=e.hp;e.frz=0;e.burn=0;
  if(x!=null){e.x=x;e.z=z;e.tx=x;e.tz=z}
  const g=e.g;g.rotation.set(0,e.yw||0,0);g.visible=true;S.add(g);g.position.set(e.x,hY(e.x,e.z),e.z);
  for(const p of[e.a1,e.a2,e.l1,e.l2])if(p)p.rotation.set(0,0,0)}
function near(v){let b=-1,bd=1e9;if(v.tm){b=ST.slot;bd=(P.x-v.x)**2+(P.z-v.z)**2}
  for(const o of E)if(o.slot!=null&&o.tm!==v.tm&&!o.dead){const d=(o.x-v.x)**2+(o.z-v.z)**2;if(d<bd){bd=d;b=o.slot}}return b}
const dmgOut=l=>send({t:'d',l,w:W[wi]?W[wi].n:''});
const ai0=ai;ai=function(e,dt){
  if(!ST.on||e.slot==null)return ai0.call(this,e,dt);
  if(!e.hu&&amHost()){
    if(!e.dead)ai0.call(this,e,dt);
    else{e.rt=(e.rt||0)+dt;                                                                                // the game drops a bot from its list 1.5 s after it dies, so the bot is kept
      if(e.rt>3.5)revive(e,...spt(e.tm));                                                                  // here and brought back after 3.5 s
      else if(e.dead<1.3)ai0.call(this,e,dt);                                                              // death animation
      else e.g.visible=false}
    if(!e.dead)TRY(()=>showHeld(e));return}   // the host simulates the AI
  const g=e.g;if(e.dead){g.visible=false;dropGhost(e);return}                                                       // everyone else shows puppets
  const k=Math.min(1,dt*12),dx=e.tx-e.x,dz=e.tz-e.z;
  e.x+=dx*k;e.z+=dz*k;e.yw+=Math.atan2(Math.sin(e.tyw-e.yw),Math.cos(e.tyw-e.yw))*k;
  const gy=e.hu&&e.py!=null?(e.pyc=e.pyc==null?e.py:e.pyc+(e.py-e.pyc)*Math.min(1,dt*14)):hY(e.x,e.z);          // real players stand on whatever they are standing on
  g.position.set(e.x,gy,e.z);g.rotation.y=e.yw;
  e.mvv=(e.mvv||0)+(Math.min(1,Math.hypot(dx,dz)*3)-(e.mvv||0))*k;e.wk+=dt*e.mvv*8;
  const w=Math.sin(e.wk)*e.mvv;if(e.l1)pose(e,dt,w);showVeh(e,k);TRY(()=>showHeld(e))};          // bots on other people's screens hold their gun with both hands too
const kl0=kl;kl=function(e,pl,by){
  if(!ST.on||e.slot==null)return kl0.apply(this,arguments);
  if(e.dead)return;
  if(!e.hu&&amHost()){kl0.apply(this,arguments);e.kd=1;send({t:'ax',v:e.slot,by:pl?ST.slot:near(e)});return}   // host-owned bot died
  const n=performance.now();if(e.kq&&n-e.kq<400)return;e.kq=n;                                          // someone else's player: server confirms the kill
  const dd=e.vk?Math.max(1,e.hpS-e.hp):e.hpS+50;e.hp=e.hpS;dmgOut([[e.slot,dd,pl?ST.slot:near(e)]])};
let pkT=0;   // knife swings are announced from the frame loop below, which sees every swing however it was started (V key, melee click, touch button) ...
let lastAt=0;const shoot0=shoot;shoot=function(){const c0=P.cd,r=shoot0.apply(this,arguments);if(ST.on&&ST.dep&&P.cd>c0){const n=performance.now();if(n-lastAt>60){lastAt=n;send({t:'at',k:0})}}return r};   // ... or fire
const go0=g$('go').onclick;
g$('go').onclick=()=>{
  if(!ST.on){panel('lobby');g$('menu').style.display='none';return}
  if(ST.dep&&over&&!pd){ST.on=0;ST.ph='over';hud.style.display='none';g$('menu').style.display='none';panel('lobby');return}   // the game already ended this match itself (first-to score or time): wait for the lobby
  if(!ST.dep){ST.dep=1;over=1;applyRules();go0();begin()}else go0();
  hud.style.display='block';skipBtn()};

// shared parked vehicles: same spots for everyone, one driver at a time (the server decides), only Mathias can summon extra ones
const HV=[];
function homeInit(){HV.length=0;                                                     // no vehicles at the start of any match: only dev-summoned ones (late joiners get those from the server)
  ST.veh.forEach((q,i)=>{if(i<6||!q[5]||!FLV.VD[q[5]])return;HV[i]={k:q[5],x:q[1],z:q[2],hd:q[3],v:null,team:q[6]>=0?q[6]:undefined};if(q[0]==='p')spawnV(i,q[1],q[2],q[3],q[4])})}
function spawnV(i,x,z,hd,hp){const h=HV[i];if(!h)return;dropV(i);const v=window.__FLpark(h.k,x,z,hd);v.mid=i;v.team=h.team;if(hp>0)v.hp=hp;h.v=v}
function dropV(i){const h=HV[i],v=h&&h.v;if(!v||window.__FLVH===v)return;h.v=null;const q=window.__FLVS.indexOf(v);if(q>=0)window.__FLVS.splice(q,1);S.remove(v.g)}
window.__FLenter=(v,enter)=>{if(!ST.on||v.mid==null){enter(v);return}if(v.team!=null&&v.team!==ST.team){msg('That vehicle belongs to the other team',2.5);return}
  if(ST.pend&&performance.now()-ST.pend.t<2000)return;ST.pend={i:v.mid,v,enter,t:performance.now()};send({t:'vc',i:v.mid})};
window.__FLleave=(v,crash)=>{if(ST.on&&v.mid!=null)send(crash?{t:'vx',i:v.mid}:{t:'vr',i:v.mid,x:+v.x.toFixed(1),z:+v.z.toFixed(1),hd:+v.hd.toFixed(2),hp:Math.round(v.hp)})};
window.__FLwreck=v=>{if(ST.on&&v.mid!=null)send({t:'vx',i:v.mid})};
window.__FLcan=v=>!ST.on||v.team==null||v.team===ST.team;                                  // dev vehicles: only the summoner's team may drive
window.__FLdev=v=>{if(!ST.on||!ST.dev||!v)return;                                           // Mathias in a match: the server shares it with everyone
  const q=window.__FLVS.indexOf(v);if(q>=0)window.__FLVS.splice(q,1);S.remove(v.g);
  send({t:'vn',k:v.k,x:+v.x.toFixed(1),z:+v.z.toFixed(1),hd:+v.hd.toFixed(2)})};
function pose(e,dt,w){                                                                  // how another real player looks: crouch, aim, recoil, knife swing, looking up and down
  const c=e.crc=(e.crc||0)+((e.cr||0)-(e.crc||0))*Math.min(1,dt*12),mv=e.mvv||0;
  e.mt=Math.max(0,(e.mt||0)-dt);e.rc=Math.max(0,(e.rc||0)-dt*6);e.kn=Math.max(0,(e.kn||0)-dt);e.aimT=Math.max(.35,(e.aimT||.35)-dt*.7);
  const sw=e.kn>0?Math.sin((1-e.kn/.45)*Math.PI):0,B=e.aimT,pt=Math.max(-1,Math.min(1,e.pt||0));
  e.hip.position.y=.95-.42*c+Math.abs(Math.cos(e.wk))*.04*mv*(1-c);
  e.l1.rotation.x=w*.9*(1-c)+c*1.05;e.l2.rotation.x=-w*.9*(1-c)+c*1.05;e.k1.rotation.x=-c*1.9;e.k2.rotation.x=-c*1.9;
  e.tr.rotation.x=-.1*mv+c*.3+pt*.35-e.rc*.4;e.tr.rotation.y=-.15*B+Math.sin(e.wk)*.1*mv-sw*.6;e.hd.rotation.x=-.05+pt*.45-c*.25;
  e.a1.rotation.x=.8+.55*B-w*.15-sw*2.2;e.a1.rotation.z=.5*B;e.e1.rotation.x=.9-.5*B+sw*.6;
  e.a2.rotation.x=.9+.45*B+w*.15;e.a2.rotation.z=-.25*B;e.e2.rotation.x=.9-.4*B;
  e.rf.position.z=-.3+e.rc*.35;e.mf.visible=e.mt>0;
}                                                                                       // the weapon in the hand (gun, or the melee weapon while swinging) is drawn by showHeld()
// ---------- what a soldier carries: the real model of the gun (or of the melee weapon while swinging), for real players and for bots ----------
const HAND_COLORS=[0x3d5a80,0x8a3b32,0x1a1a1c],handFreeOf=new WeakMap();      // sleeve (both teams) and glove colors: only used to cut the hands off if the game's own hand tags are missing
function handFree(src){                                                        // the first-person model of a weapon without the player's hands and sleeves
  let t=handFreeOf.get(src);if(t&&t.userData.n===src.children.length)return t;
  t=new T.Group();t.userData.n=src.children.length;const tagged=src.children.some(o=>o.userData&&o.userData.arm);
  for(const o of src.children){
    if(tagged?(o.userData&&o.userData.arm):(o.isMesh&&o.material&&o.material.color&&HAND_COLORS.includes(o.material.color.getHex())))continue;
    t.add(o.clone(true))}                                                      // clones share the geometry and materials, so camo and colors stay in step
  handFreeOf.set(src,t);return t}
function swapHeld(e,key,list,idx){                                             // hang the model of list[idx] on the soldier's weapon hand (key 'gm' = gun, 'mm' = melee weapon)
  if(e[key]){e.rf.remove(e[key]);e[key]=null}
  const w=list&&list[idx];if(!w||!w.g||!w.g.children)return null;
  const t=handFree(w.g);if(!t.children.length)return null;                      // nothing left after removing the hands: keep the stock gun or blade
  const m=t.clone(true);m.userData.src=w.n;e.rf.add(m);e[key]=m;return w}
function showHeld(e){                                                          // every frame, for every soldier
  const rf=e.rf;if(!rf||!e.mf||rf.visible===false)return;
  if(!e.gen)e.gen=rf.children.filter(o=>o!==e.mf);                             // the stock box rifle (and Melee Mayhem's plain blade): hidden once the real model is on, but kept because the game's hit tests use them
  rf.scale.z=1;                                                                // the game stretches the stock rifle to the gun's length; the real models already have their own size
  const mayhem=typeof MD!=='undefined'&&MD.cur==3,melee=mayhem||e.kn>0;       // Melee Mayhem: blades all the time; otherwise a melee weapon only while swinging
  const gi=e.hu&&e.hw!=null?e.hw:e.wp,mi=e.hu?(e.ms|0):0;
  if(gi!=null&&e.gi!==gi){e.gi=gi;const w=swapHeld(e,'gm',typeof W!=='undefined'?W:null,gi);if(w)e.mf.position.z=-(Math.abs(w.fz||.53)+.04)}   // the flash sits at the real muzzle
  if(melee&&e.mi!==mi){e.mi=mi;swapHeld(e,'mm',typeof MEL!=='undefined'?MEL:null,mi)}
  if(melee&&!e.mm&&!e.kb&&!e.gen.some(o=>o.material===KM)){e.kb=new T.Mesh(new T.BoxGeometry(.03,.09,.55),KM);e.kb.position.set(0,0,-.25);rf.add(e.kb)}   // plain blade if a melee model is missing
  for(const o of e.gen)o.visible=o.material===KM?(melee&&!e.mm):(!melee&&!e.gm);
  if(e.kb)e.kb.visible=melee&&!e.mm;
  if(e.gm)e.gm.visible=!melee;
  if(e.mm){e.mm.visible=melee;e.mm.rotation.x=e.kn>0?1-1.9*(1-e.kn/.45):0}    // the blade chops down during a swing
  if(melee)e.mf.visible=false}
function dropGhost(e){if(e.vg){S.remove(e.vg);e.vg=null}if(e.sparts)e.parts=e.sparts}
function showVeh(e,k){const g=e.g;                                                      // other players' vehicles
  if(!e.vk){dropGhost(e);g.visible=true;return}
  if(!e.vg||e.vgk!==e.vk){if(e.vg)S.remove(e.vg);const vg=new T.Group();TRY(()=>FLV.VD[FLV.names[e.vk-1]].build(vg));vg.rotation.order='YXZ';vg.updateMatrixWorld(true);
    const bb=new T.Box3().setFromObject(vg),sz=bb.getSize(new T.Vector3()),ct=bb.getCenter(new T.Vector3()),
      hb=new T.Mesh(new T.BoxGeometry(Math.max(2,sz.x),Math.max(1.6,sz.y),Math.max(2,sz.z)),new T.MeshBasicMaterial({visible:false}));
    hb.position.copy(ct);hb.userData.e=e;vg.add(hb);                                    // the whole vehicle is the hit box (same trick as the game's AI vehicles)
    if(!e.sparts)e.sparts=e.parts;e.parts=[hb];
    S.add(vg);ST.gh.push(vg);Object.assign(e,{vg,vgk:e.vk,vy0:e.vy,vh0:e.vhd})}
  e.vy0+=(e.vy-e.vy0)*k;e.vh0+=Math.atan2(Math.sin(e.vhd-e.vh0),Math.cos(e.vhd-e.vh0))*k;
  e.vg.position.set(e.x,e.vy0,e.z);e.vg.rotation.y=e.vh0;g.visible=false}
function begin(){
  tl=Math.max(5,ST.tl0-(performance.now()-ST.t0)/1000);ST.ent={};for(const g of ST.gh)S.remove(g);ST.gh=[];
  for(const[i,name,team,hu]of ST.roster){if(i===ST.slot)continue;
    const tm=team===ST.team?0:1,[x,z]=spt(tm),e=mkE(x,z,0,tm);
    Object.assign(e,{slot:i,nm:name,hu:hu?1:0,tx:x,tz:z,tyw:0,hpS:100,seen:0,age:1});
    if(e.bs)e.g.scale.setScalar(e.bs);if(hu){e.dead=1;e.g.visible=false}                                // shown on its first update
    E.push(e);ST.ent[i]=e}
  homeInit();msg((ST.size<10?ST.size+'v'+ST.size+' map. ':'')+'Modifier: '+ST.mods[ST.mod],4)}
function onStart(m){
  Object.assign(ST,{ph:'match',on:1,dep:0,slot:m.slot,team:m.team,host:m.host,roster:m.roster,mod:m.mod,sc:m.sc,tl0:m.tl,t0:performance.now(),seed:m.seed,veh:m.veh||[],mode:m.mode|0,mut:m.mut|0,size:m.size||10,f:({2:.5,5:.72}[m.size]||1),ent:{},wasDead:0,skipMe:0});
  teamLook(ST.team===1);ST.my.m=ST.my.d=ST.my.g=-1;ST.my.u=0;mi=Math.min(m.map|0,MP.length-1);panel('off');hud.style.display='none';
  TRY(()=>menu('Match ready','Map: '+MP[mi].n+' ('+(m.size||10)+'v'+(m.size||10)+')   Mode: '+modeName(m.mode|0)+mutText(m.mut|0)+'   Modifier: '+ST.mods[m.mod]+(m.tl<590?'   (already in progress)':''),'Deploy',0,1))}

// ---------- network messages ----------
function on(m){switch(m.t){
  case 'w':Object.assign(ST,{slot:m.slot,team:m.team,host:m.host,mods:m.mods,dev:!!m.dev,ph:m.ph,size:m.size||10,priv:m.priv?1:0,code:m.code||'',leader:m.leader,n:m.n||ST.n||1,sv:m.ver|0});window.__DEV=ST.dev;if(ST.dev)devUnlock();
    g$('mpq').style.display=ST.dev?'':'none';hideDev();g$('mpe').textContent=m.note||'';panel(m.ph==='match'?'off':'lobby');break;
  case 'L':Object.assign(ST,{ph:'lobby',left:m.left,n:m.n,mv:m.mv,dv:m.dv,gv:m.gv||[],uv:m.uv||[],roster:m.roster,host:m.host,size:m.size||10,priv:m.priv?1:0,code:m.code||'',leader:m.leader});draw();break;
  case 'start':onStart(m);break;
  case 'err':g$('mpe').textContent=m.msg;unlock();break;
  case 'T':ST.sc=m.sc;ST.sk=m.sk;ST.mv=m.mv;ST.dv=m.dv;ST.gv=m.gv||[];ST.uv=m.uv||[];ST.n=m.sk[1];if(ST.dep)tl=m.tl;skipBtn();draw();break;
  case 's':{const e=ST.ent[m.i];if(!e)break;const v=m.v;e.tx=v[0];e.tz=v[1];e.tyw=v[2];e.vk=v[6]|0;e.vhd=v[7]||0;e.vy=v[8]||0;e.py=v[9];e.cr=v[10]||0;e.pt=v[11]||0;{const hv=v[5]|0;e.hw=hv&255;e.ms=(hv>>8)&15}e.sat=performance.now();if(v.length<12&&!ST.shortWarn){ST.shortWarn=1;TRY(()=>msg(STALE,10))}
    if(v[4]){if(!e.dead){e.dead=1;e.g.visible=false}}else if(e.dead)revive(e,v[0],v[1]);else if(!e.seen){e.x=v[0];e.z=v[1]}
    e.seen=1;break}
  case 'a':if(!amHost())for(const[i,x,z,yw,hp,dead,wp]of m.v){const e=ST.ent[i];if(!e||e.hu)continue;if(wp!=null&&typeof W!=='undefined'&&W[wp])e.wp=wp;
    e.tx=x;e.tz=z;e.tyw=yw;if(dead){if(!e.dead){e.dead=1;e.g.visible=false}}else if(e.dead)revive(e,x,z);else if(!e.seen){e.x=x;e.z=z}e.seen=1}break;
  case 'd':{ // damage sent to me, or to a bot that I host
    if(m.to===ST.slot){if(ST.dep&&!pd){ST.lastBy=m.by;const a=ST.ent[m.by];if(a){HX=a.x;HZ=a.z}hurt(m.d)}}
    else{const e=ST.ent[m.to];if(e&&!e.hu&&amHost()&&!e.dead){e.hp-=m.d;if(e.hp<=0){kl0(e,0,nm(m.by));e.kd=1;send({t:'ax',v:e.slot,by:m.by})}}}break}
  case 'k':{ST.sc=m.sc;const e=ST.ent[m.v];
    if(e&&!e.kd){e.kd=1;                                                                  // (the victim's own state packet may already have marked it dead)
      if(m.by===ST.slot){e.dead=0;kl0(e,1,W[wi]?W[wi].n:'You')}else feed(nm(m.by)+' > '+nm(m.v));
      e.dead=e.dead||.001;if(e.hu||!amHost())e.g.visible=false}
    else if(!e&&m.v===ST.slot&&m.by>=0)feed(nm(m.by)+' > You');break}
  case 'r':{ST.host=m.host;ST.roster=m.roster;
    if(ST.on&&ST.dep)for(const[i,name,team,hu]of m.roster){const e=ST.ent[i];if(!e)continue;e.nm=name;
      if(hu&&!e.hu){e.hu=1;e.seen=0;e.dead=1;e.g.visible=false}            // a player took this AI spot
      else if(!hu&&e.hu){e.hu=0;revive(e)}}                                  // a player left: AI takes the spot back
    draw();break}
  case 'vg':{const p=ST.pend;ST.pend=null;                                                // answer to my "I want to drive that"
    if(m.ok&&p&&p.i===m.i&&window.__FLVS.includes(p.v)&&!pd&&run)p.enter(p.v);
    else if(m.ok&&p)send({t:'vr',i:m.i,x:p.v.x,z:p.v.z,hd:p.v.hd,hp:p.v.hp});else if(!m.ok)msg(m.why==='team'?'That vehicle belongs to the other team':'Someone is already driving that vehicle',2.5);break}
  case 'vn':{if(!FLV.VD[m.k])break;HV[m.i]={k:m.k,x:m.x,z:m.z,hd:m.hd,v:null,team:m.team};spawnV(m.i,m.x,m.z,m.hd);break}   // a dev vehicle appeared
  case 'at':{const e=ST.ent[m.i];if(e&&e.hu&&!e.dead){if(m.k===1)e.kn=.45;else{e.mt=.06;e.rc=1;e.aimT=1}}break}   // another player fired or swung a knife
  case 'vo':case 'vx':dropV(m.i);break;                                                   // taken by another player / wrecked
  case 'vp':spawnV(m.i,m.x,m.z,m.hd,m.hp);break;                                         // another player parked it here
  case 'vh':{const h=HV[m.i];if(h)spawnV(m.i,h.x,h.z,h.hd);break}                         // respawned at its base
  case 'over':{ST.on=0;ST.ph='over';ST.sc=m.sc;TS[0]=m.sc[ST.team];TS[1]=m.sc[1-ST.team];if(ST.dep&&tl>0)tl=.01;hud.style.display='none';break}
  case 'lobbyreset':Object.assign(ST,{on:0,dep:0,ph:'lobby',roster:m.roster,host:m.host,skipMe:0});ST.my.m=ST.my.d=ST.my.g=-1;ST.my.u=0;restoreRules();teamLook(false);g$('menu').style.display='none';panel('lobby');break}}
function connect(name,code,o){o=o||{mode:'pub'};
  const old=ST.ws;if(old){old.onclose=old.onmessage=old.onerror=null;try{old.close()}catch(_){}}
  const ws=ST.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host);
  ws.onopen=()=>send({t:'join',name,code,mode:o.mode,size:o.size,room:o.room,maps:MP.map(m=>({br:m.br?1:0})),modes:MODES.map(q=>[q.t,q.ft])});
  ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(_){return}TRY(()=>on(m))};
  ws.onclose=()=>{ST.on=0;ST.dep=0;hud.style.display='none';g$('menu').style.display='none';restoreRules();teamLook(false);panel('join');unlock();g$('mpe').textContent='Disconnected. Press a Join button to reconnect.'};
  ws.onerror=()=>{g$('mpe').textContent='Could not reach the server.'}}

// ---------- per-frame work: sync, modifiers, lag governor ----------
function sync(){
  if(!ST.dep)return;
  const dead=pd||P.hp<=0?1:0;
  const vv=window.__FLVH;send({t:'s',v:[+P.x.toFixed(1),+P.z.toFixed(1),+yaw.toFixed(2),Math.max(0,P.hp|0),dead,(wi&255)+((typeof SEL==='number'?SEL&15:0)<<8),vv?FLV.names.indexOf(vv.k)+1:0,vv?+vv.hd.toFixed(2):0,vv?+vv.y.toFixed(1):0,+P.y.toFixed(2),+(window.__FLCR||0).toFixed(2),+pitch.toFixed(2)]});
  if(dead&&!ST.wasDead)send({t:'x',by:ST.lastBy});ST.wasDead=dead;
  const l=[];for(const e of E){if(e.slot==null||e.dead||(!e.hu&&amHost()))continue;             // damage I dealt to other people's players and bots
    const d=e.hpS-e.hp;if(d>.5){l.push([e.slot,Math.round(d),amHost()?near(e):ST.slot]);e.hp=e.hpS}}
  if(l.length)dmgOut(l);
  if(amHost()){const a=[];for(const e of E)if(e.slot!=null&&!e.hu)a.push([e.slot,+e.x.toFixed(1),+e.z.toFixed(1),+e.yw.toFixed(2),Math.max(0,e.hp|0),e.dead?1:0,e.wp|0]);send({t:'a',v:a})}}
let fa=16,lv=0,gt=0,fr=0,base=null;
function gov(dt){
  fa+=(dt*1000-fa)*.05;if(base==null)base=QS;
  if(lv>=2&&(fr=(fr+1)%4)===0)TRY(()=>{R.shadowMap.needsUpdate=true});
  if((gt+=dt)<2)return;gt=0;
  const up=fa>27&&lv<4,dn=fa<15&&lv>0;if(!up&&!dn)return;lv+=up?1:-1;
  TRY(()=>{QS=Math.max(.5,base-.18*lv);R.setPixelRatio(QS);R.shadowMap.autoUpdate=lv<2;dispatchEvent(new Event('resize'))});
  TRY(()=>{if(typeof cp!=='undefined')cp.passes.forEach(p=>{if(p.threshold!==undefined)p.enabled=lv<3})})}
let last=performance.now(),acc=0;
(function loop(){requestAnimationFrame(loop);const n=performance.now(),dt=Math.min(.1,(n-last)/1000);last=n;
  TRY(()=>{gov(dt);devGuard();if(!ST.on)return;
    TS[0]=ST.sc[ST.team];TS[1]=ST.sc[1-ST.team];
    if(ST.dep){const kt=+kT||0;if(kt>pkT+.05)send({t:'at',k:1});pkT=kt}else pkT=0;          // ... the knife timer jumping up means a swing just started
    if(ST.dep){if(ST.mod===1)dd=Math.max(dd,3);else if(ST.mod===2)spd=Math.max(spd,3);else if(ST.mod===3)shd=Math.max(shd,3);
      if(!run&&amHost())for(const e of E)if(e.slot!=null&&!e.hu)ai(e,dt)}                              // bots keep moving while the host has the menu open
    if((acc+=dt)>=.1){acc=0;sync()}})})();
// ---------- F3: small readout of what this client receives about the other players (for finding sync problems) ----------
const dbg=document.createElement('pre');dbg.id='mpdbg';dbg.style.cssText='position:fixed;left:8px;top:8px;z-index:70;margin:0;padding:6px 8px;background:#000b;color:#9f9;font:11px/1.35 monospace;pointer-events:none;display:none;white-space:pre';document.body.appendChild(dbg);
let dbgOn=0;addEventListener('keydown',e=>{if(e.code==='F3'&&ST.on){e.preventDefault();dbgOn^=1;dbg.style.display=dbgOn?'block':'none'}});
setInterval(()=>{if(!dbgOn)return;TRY(()=>{const L=['F3 readout   build '+BUILD+'   server v'+(ST.sv||'?')+'   slot '+ST.slot+'  team '+ST.team+'  host '+(amHost()?'me':ST.host),'me: height '+P.y.toFixed(2)+'  crouch '+(window.__FLCR||0).toFixed(2)+'  knife timer '+(+kT||0).toFixed(2)];
  for(const e of E)if(e.hu)L.push(nm(e.slot)+(e.dead?' (dead/hidden)':'')+': height '+(e.py==null?'NOT RECEIVED':(+e.py).toFixed(2))+'  crouch '+(+e.cr||0).toFixed(2)+'  knife '+(+e.kn||0).toFixed(2)+'  holds '+(((typeof W!=='undefined'&&W[e.hw])||{}).n||'?')+'  last update '+(e.sat?((performance.now()-e.sat)/1000).toFixed(1)+'s ago':'never'));
  dbg.textContent=L.join('\n')})},250);
panel('join');
})();
