// Front Line Online server. Flat repo: index.html, mp.js, server.js, package.json (no folders).
const http=require('http'),fs=require('fs'),zlib=require('zlib'),path=require('path'),{WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000,CODE=String(process.env.DEV_CODE||'0128'),LOBBY=+process.env.LOBBY_SECS||60,OVER=12,SIZE=10,N=SIZE*2,NV=6,NMUT=6;
const VER=2;   // protocol version the client checks: 2 = 12-value state packets (height, crouch, look angle) plus knife/fire events
const MODS=['Standard','Double Damage','Speed Rush','Shielded','Short Match (5 min)'];
const AIN='Ash Bear Colt Dune Echo Fox Gale Hawk Iron Jett Kite Lynx Moth Nash Onyx Pike Quill Rook Sage Tusk'.split(' ');
// Only these two files are ever served, so server.js and package.json are never exposed.
const FILES={'/':['index.html','text/html; charset=utf-8'],'/mp.js':['mp.js','text/javascript; charset=utf-8']},cache={};
for(const k in FILES)try{const b=fs.readFileSync(path.join(__dirname,FILES[k][0]));cache[k]={b,z:zlib.gzipSync(b,{level:9})}}catch(e){console.error('missing file',FILES[k][0])}
const srv=http.createServer((q,r)=>{
  let u=q.url.split('?')[0];if(u==='/health'){r.end('ok');return}if(u==='/index.html')u='/';
  const c=cache[u];if(!c){r.writeHead(404);r.end('Not found');return}
  const gz=/gzip/.test(q.headers['accept-encoding']||'');
  r.writeHead(200,Object.assign({'Content-Type':FILES[u][1],'Cache-Control':'no-cache'},gz?{'Content-Encoding':'gzip'}:{}));r.end(gz?c.z:c.b)});
const wss=new WebSocketServer({server:srv,maxPayload:16384,perMessageDeflate:false});
const rooms=[],fails={};let rid=0;
const CODECH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',newCode=()=>{let c;do{c=Array.from({length:4},()=>CODECH[Math.random()*CODECH.length|0]).join('')}while(rooms.some(r=>r.code===c));return c};
const mkRoom=(size,priv)=>({id:++rid,ph:'lobby',size,n:size*2,priv:!!priv,code:'',leader:-1,len:priv?300:LOBBY,t0:Date.now(),t1:0,hs:-1,maps:[],modes:[],map:0,mod:0,mode:0,mut:0,ft:0,seed:1,end:0,sc:[0,0],mv:{},dv:{},md:{},uv:{},skip:new Set(),veh:Array.from({length:NV},()=>({st:'h',x:0,z:0,hd:0,hp:0,by:-1,t:0})), // st: h home, p parked, d driven, x wrecked
  slots:Array.from({length:size*2},(_,i)=>({i,team:i<size?0:1,ws:null,name:AIN[i%AIN.length],dead:0,dev:0}))});
const hum=r=>r.slots.filter(s=>s.ws),
  send=(w,o)=>{if(w&&w.readyState===1)w.send(typeof o==='string'?o:JSON.stringify(o))},
  all=(r,o,ex)=>{const m=JSON.stringify(o);for(const s of r.slots)if(s.ws&&s.ws!==ex)send(s.ws,m)},
  roster=r=>r.slots.map(s=>[s.i,s.name,s.team,s.ws?1:0]),
  cnt=(v,n)=>{const c=Array(n).fill(0);for(const k in v)if(v[k]<n)c[v[k]]++;return c};
const nMaps=r=>Math.max(1,r.maps.length),nModes=r=>Math.max(1,r.modes.length),
  cntBits=(v,n)=>{const c=Array(n).fill(0);for(const k in v)for(let i=0;i<n;i++)if((v[k]>>i)&1)c[i]++;return c};
function pick(v,n,ok){const c=cnt(v,n),ids=[...Array(n).keys()].filter(ok);if(!ids.length)ids.push(0);
  const mx=Math.max(...ids.map(i=>c[i])),top=ids.filter(i=>c[i]===mx);return top[Math.random()*top.length|0]}
const startMsg=(r,s)=>({t:'start',map:r.map,mod:r.mod,seed:r.seed,tl:Math.max(0,(r.end-Date.now())/1000),sc:r.sc,slot:s.i,team:s.team,host:r.hs,size:r.size,mode:r.mode,mut:r.mut,roster:roster(r),veh:r.veh.map(v=>[v.st,v.x,v.z,v.hd,v.hp,v.k||null,v.team==null?-1:v.team])});
function start(r){
  r.map=pick(r.mv,nMaps(r),i=>!(r.maps[i]&&r.maps[i].br));r.mod=pick(r.dv,MODS.length,()=>true);
  r.mode=Object.keys(r.md).length?pick(r.md,nModes(r),()=>true):0;                       // no votes: Team Deathmatch
  {const hs=hum(r).length,cu=cntBits(r.uv,NMUT);r.mut=0;for(let i=0;i<NMUT;i++)if(cu[i]*2>hs)r.mut|=1<<i}   // a mutator is on if more than half the players voted for it
  r.mv={};r.dv={};r.md={};r.uv={};r.skip=new Set();r.sc=[0,0];r.seed=Math.random()*1e9|0;r.ph='match';
  {const q=r.modes[r.mode]||[0,0];r.ft=q[1]||0;let len=q[0]||600;if(r.mod===4)len=Math.min(len,300);r.end=Date.now()+len*1000}   // the mode sets the length and the first-to scorefor(const s of r.slots)s.dead=0;r.veh.length=NV;for(const v of r.veh)Object.assign(v,{st:'h',by:-1,t:0});
  for(const s of r.slots)if(s.ws)send(s.ws,startMsg(r,s))}
function join(w,m){
  let name=String(m.name||'').replace(/[^A-Za-z0-9 _.\-]/g,'').trim().slice(0,14)||'Player',dev=0,note='';
  if(name.toLowerCase()==='mathias'){ // dev tools: only the name Mathias plus the passcode, checked here on the server
    const f=fails[w.ip]||(fails[w.ip]={n:0,t:0});if(Date.now()-f.t>6e5)f.n=0;
    if(f.n<8&&String(m.code||'')===CODE){dev=1;name='Mathias'}
    else{f.n++;f.t=Date.now();name='Guest';note='Wrong or missing passcode: you joined as Guest without dev tools.'}}
  let r;
  if(m.mode==='create'){r=mkRoom([2,5,10].includes(m.size)?m.size:10,1);r.code=newCode();rooms.push(r)}     // friends room
  else if(m.mode==='join'){const c=String(m.room||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,4);r=rooms.find(x=>x.priv&&x.code===c);
    if(!r){send(w,{t:'err',msg:'No friends room with that code.'});return}
    if(hum(r).length>=r.n){send(w,{t:'err',msg:'That room is full.'});return}}
  else r=rooms.find(r=>!r.priv&&r.ph!=='match'&&hum(r).length<r.n)||rooms.find(r=>!r.priv&&hum(r).length<r.n)||(rooms.push(mkRoom(SIZE,0)),rooms[rooms.length-1]);
  const h=[0,1].map(t=>r.slots.filter(s=>s.ws&&s.team===t).length),t0=h[0]<=h[1]?0:1,lt=r.priv&&r.leader>=0?r.slots[r.leader].team:-1,t=lt>=0&&r.slots.some(x=>!x.ws&&x.team===lt)?lt:t0, // friends start on the leader's team
    s=r.slots.find(s=>!s.ws&&s.team===t)||r.slots.find(s=>!s.ws);
  if(!r.maps.length&&Array.isArray(m.maps))r.maps=m.maps.slice(0,40).map(x=>({br:x&&x.br?1:0}));
  if(!r.modes.length&&Array.isArray(m.modes))r.modes=m.modes.slice(0,64).map(x=>[Math.max(0,Math.min(3600,(x&&+x[0])|0)),Math.max(0,Math.min(1000,(x&&+x[1])|0))]);
  if(!hum(r).length&&r.ph==='lobby')r.t0=Date.now();
  s.ws=w;s.name=name;s.dev=dev;s.dead=0;w.room=r;w.slot=s.i;if(r.hs<0)r.hs=s.i;if(r.leader<0)r.leader=s.i;
  send(w,{t:'w',slot:s.i,team:s.team,dev,note,mods:MODS,host:r.hs,ph:r.ph,size:r.size,priv:r.priv,code:r.code,leader:r.leader,n:hum(r).length,ver:VER});
  if(r.ph==='match')send(w,startMsg(r,s)); // joining mid-match takes over an AI spot
  all(r,{t:'r',roster:roster(r),host:r.hs},w)}
function leave(w){
  const r=w.room;if(!r)return;const s=r.slots[w.slot];w.room=null;
  s.ws=null;s.dead=0;s.name=AIN[s.i%AIN.length];delete r.mv[s.i];delete r.dv[s.i];delete r.md[s.i];delete r.uv[s.i];r.skip.delete(s.i); // the spot goes back to AI
  r.veh.forEach((v,i)=>{if(v.st==='d'&&v.by===s.i){v.st='x';v.t=v.dev?Infinity:Date.now()+30000;all(r,{t:'vx',i})}});
  if(r.hs===s.i){const n=hum(r)[0];r.hs=n?n.i:-1}
  if(r.leader===s.i){const n=hum(r)[0];r.leader=n?n.i:-1}
  if(hum(r).length)all(r,{t:'r',roster:roster(r),host:r.hs})}
function died(r,v,by){
  if(r.ph!=='match')return;const vs=r.slots[v];if(!vs||vs.dead)return;vs.dead=1;
  r.sc[1-vs.team]++;all(r,{t:'k',v,by:r.slots[by]?by:-1,sc:r.sc})}
function dmg(r,s,m){
  if(r.ph!=='match'||!Array.isArray(m.l))return;
  for(const x of m.l.slice(0,24)){
    const to=r.slots[x[0]],d=Math.min(+x[1]||0,s.dev?3000:700);let by=x[2];
    if(!to||d<=0)continue;
    if(s.i!==r.hs||!(r.slots[by]&&!r.slots[by].ws))by=s.i;       // only the host may name a bot as the attacker
    if(to.i!==by&&r.slots[by].team===to.team)continue;           // no friendly fire
    if(!s.dev&&/^Dev /.test(String(m.w||'')))continue;           // dev weapons are Mathias-only
    send(to.ws||(r.hs>=0?r.slots[r.hs].ws:null),{t:'d',to:to.i,d,by})}}
function moveTeam(r,s,w){                                                              // friends lobby: switch to the other team if it has a free (AI) spot
  const f=r.slots.find(x=>!x.ws&&x.team===1-s.team);if(!f)return;
  Object.assign(f,{ws:s.ws,name:s.name,dev:s.dev,dead:0});s.ws=null;s.name=AIN[s.i%AIN.length];s.dev=0;s.dead=0;
  for(const o of[r.mv,r.dv,r.md,r.uv])if(s.i in o){o[f.i]=o[s.i];delete o[s.i]}
  if(r.hs===s.i)r.hs=f.i;if(r.leader===s.i)r.leader=f.i;w.slot=f.i;
  send(w,{t:'w',slot:f.i,team:f.team,dev:f.dev,note:'',mods:MODS,host:r.hs,ph:r.ph,size:r.size,priv:r.priv,code:r.code,leader:r.leader,ver:VER});
  all(r,{t:'r',roster:roster(r),host:r.hs},w)}
wss.on('connection',(w,q)=>{
  w.ip=String(q.headers['x-forwarded-for']||q.socket.remoteAddress||'').split(',')[0].trim();w.ts=[];w.alive=true;
  w.on('pong',()=>{w.alive=true});
  w.on('message',d=>{
    const now=Date.now();w.ts=w.ts.filter(t=>now-t<1000);if(w.ts.push(now)>90)return;
    let m;try{m=JSON.parse(d)}catch(e){return}
    if(!m||typeof m!=='object')return;
    if(m.t==='join'){if(!w.room)join(w,m);return}
    const r=w.room;if(!r)return;const s=r.slots[w.slot];
    switch(m.t){
      case 'vm':if(Number.isInteger(m.i)&&m.i>=0&&m.i<nMaps(r)&&!(r.maps[m.i]&&r.maps[m.i].br))r.mv[s.i]=m.i;break;
      case 'vd':if(Number.isInteger(m.i)&&m.i>=0&&m.i<MODS.length)r.dv[s.i]=m.i;break;
      case 'vg':if(Number.isInteger(m.i)&&m.i>=0&&m.i<nModes(r))r.md[s.i]=m.i;break;
      case 'vu':if(Number.isInteger(m.i)&&m.i>=0&&m.i<NMUT)r.uv[s.i]=(r.uv[s.i]|0)^(1<<m.i);break;
      case 'skip':if(r.ph==='match'){r.skip.has(s.i)?r.skip.delete(s.i):r.skip.add(s.i)}break;
      case 's':if(Array.isArray(m.v)){if(!m.v[4])s.dead=0;all(r,{t:'s',i:s.i,v:m.v.slice(0,12).map(Number)},w)}break;
      case 'a':if(s.i===r.hs&&Array.isArray(m.v)){for(const a of m.v)if(a&&!a[5]&&r.slots[a[0]])r.slots[a[0]].dead=0;all(r,{t:'a',v:m.v.slice(0,r.n)},w)}break;
      case 'd':dmg(r,s,m);break;
      case 'vc':{const v=Number.isInteger(m.i)&&r.veh[m.i];                        // claim a map vehicle: first come, first served
        if(v&&v.team!=null&&v.team!==s.team){send(w,{t:'vg',i:m.i,ok:0,why:'team'});break}   // dev vehicles: summoner's team only
        if(r.ph==='match'&&v&&(v.st==='h'||v.st==='p')){v.st='d';v.by=s.i;send(w,{t:'vg',i:m.i,ok:1});all(r,{t:'vo',i:m.i,by:s.i},w)}else send(w,{t:'vg',i:m.i,ok:0});break}
      case 'vr':{const v=Number.isInteger(m.i)&&r.veh[m.i];                        // the driver got out: it stays parked there
        if(v&&v.st==='d'&&v.by===s.i){Object.assign(v,{st:'p',x:+m.x||0,z:+m.z||0,hd:+m.hd||0,hp:+m.hp||0,by:-1});all(r,{t:'vp',i:m.i,x:v.x,z:v.z,hd:v.hd,hp:v.hp},w)}break}
      case 'vx':{const v=Number.isInteger(m.i)&&r.veh[m.i];                        // wrecked: back at its base after 30 s
        if(v&&v.st!=='x'&&(v.st!=='d'||v.by===s.i)){v.st='x';v.t=v.dev?Infinity:Date.now()+30000;all(r,{t:'vx',i:m.i})}break}
      case 'x':died(r,s.i,m.by);break;
      case 'vn':{if(!s.dev||r.ph!=='match')break;                                   // Mathias summons a vehicle: everyone sees it, his team drives it
        const k=String(m.k||'').slice(0,24);if(!k)break;
        const up=r.veh.map((v,i)=>[v,i]).filter(x=>x[0].dev&&x[0].st!=='x');
        if(up.length>=8){up[0][0].st='x';up[0][0].t=Infinity;all(r,{t:'vx',i:up[0][1]})}   // at most 8 at a time
        const v={st:'p',x:+m.x||0,z:+m.z||0,hd:+m.hd||0,hp:0,by:-1,t:0,k,team:s.team,dev:1};r.veh.push(v);
        all(r,{t:'vn',i:r.veh.length-1,k,x:v.x,z:v.z,hd:v.hd,team:v.team});break}
      case 'go':if(r.priv&&s.i===r.leader&&r.ph==='lobby')r.t0=0;break;                // the room leader starts the match now
      case 'team':if(r.priv&&r.ph==='lobby')moveTeam(r,s,w);break;
      case 'at':if(m.k===0||m.k===1)all(r,{t:'at',i:s.i,k:m.k},w);break;                    // fired a gun / swung a knife
      case 'ax':if(s.i===r.hs&&Number.isInteger(m.v)&&r.slots[m.v]&&!r.slots[m.v].ws)died(r,m.v,m.by);break}});
  w.on('close',()=>leave(w));w.on('error',()=>{})});
setInterval(()=>{
  const now=Date.now();
  for(const r of rooms){const hs=hum(r);if(!hs.length)continue;
    if(r.ph==='lobby'){
      let left=Math.max(0,r.len-(now-r.t0)/1000);if(hs.length===r.n)left=Math.min(left,3); // full lobby starts after 3 seconds
      all(r,{t:'L',left,n:hs.length,size:r.size,priv:r.priv,code:r.code,leader:r.leader,mv:cnt(r.mv,nMaps(r)),dv:cnt(r.dv,MODS.length),gv:cnt(r.md,nModes(r)),uv:cntBits(r.uv,NMUT),roster:roster(r),host:r.hs});
      if(left<=0)start(r)} // empty spots are AI
    else if(r.ph==='match'){
      if(r.skip.size>=hs.length)r.end=now; // everyone present voted to skip
      if(r.ft&&(r.sc[0]>=r.ft||r.sc[1]>=r.ft))r.end=now; // a first-to mode ends as soon as a team gets there
      r.veh.forEach((v,i)=>{if(v.st==='x'&&now>=v.t){v.st='h';all(r,{t:'vh',i})}});
      const tl=Math.max(0,(r.end-now)/1000);
      all(r,{t:'T',tl,sc:r.sc,sk:[r.skip.size,hs.length],mv:cnt(r.mv,nMaps(r)),dv:cnt(r.dv,MODS.length),gv:cnt(r.md,nModes(r)),uv:cntBits(r.uv,NMUT)});
      if(tl<=0){r.ph='over';r.t1=now;all(r,{t:'over',sc:r.sc})}}
    else if(r.ph==='over'&&now-r.t1>OVER*1000){
      r.ph='lobby';r.t0=now;r.skip=new Set();for(const s of r.slots){s.dead=0;if(!s.ws)s.name=AIN[s.i%AIN.length]}
      all(r,{t:'lobbyreset',roster:roster(r),host:r.hs})}}
  for(let i=rooms.length-1;i>=0;i--)if(!hum(rooms[i]).length)rooms.splice(i,1)},1000);
setInterval(()=>{for(const w of wss.clients){if(!w.alive){w.terminate();continue}w.alive=false;try{w.ping()}catch(e){}}},25000);
process.on('uncaughtException',e=>console.error('error',e));
srv.listen(PORT,()=>console.log('Front Line Online on port '+PORT+' (protocol v'+VER+')'));
