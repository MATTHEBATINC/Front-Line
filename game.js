'use strict';
const crypto = require('crypto');
const SH = require('./shared.js');
const { ZN, GN, W, AR, NMS, MP, makeWorld, hY, col, rayBoxes, spt, PLAIN, VEH, VW, MODS, GGL, VDROP } = SH;

// ---- Developer access: dev weapons + vehicles. Only a player named DEV_NAME who knows DEV_PASSCODE gets them, and that player can hand dev powers to others until the match ends. ----
// This is checked here on the server for every dev action; the browser UI is just a convenience.
// Change both on Render (Environment: DEV_NAME, DEV_PASSCODE) so the passcode does not have to live in the code.
const DEV_NAME = String(process.env.DEV_NAME || 'Mathias').trim().toLowerCase();
const DEV_PASS = String(process.env.DEV_PASSCODE || '0128');
const sameStr = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const TRIES = new Map(); // ip -> { n: wrong attempts, until: lockout end }. 6 wrong passcodes = 10 minute lockout for that address.
const ALL = { n: 0, t0: 0, until: 0 }; // second layer: 40 wrong guesses from anywhere within 10 minutes locks every attempt for 10 minutes (a spoofed X-Forwarded-For cannot dodge this)
function devCheck(name, pass, ip) {
  const key = ip || 'unknown', now = Date.now(); let r = TRIES.get(key);
  if (ALL.until > now || (r && r.until > now)) return 'locked';
  const okName = String(name || '').trim().toLowerCase() === DEV_NAME, okPass = sameStr(pass == null ? '' : pass, DEV_PASS);
  if (okName && okPass) { TRIES.delete(key); return 'ok'; }
  r = r || { n: 0, until: 0 }; r.n++; if (r.n >= 6) { r.until = now + 10 * 60 * 1000; r.n = 0; } TRIES.set(key, r);
  if (now - ALL.t0 > 10 * 60 * 1000) { ALL.t0 = now; ALL.n = 0; } if (++ALL.n >= 40) { ALL.until = now + 10 * 60 * 1000; ALL.n = 0; }
  if (TRIES.size > 500) for (const [k, v] of TRIES) if (v.until < now && v.n === 0) TRIES.delete(k);
  return 'bad';
}

const MAXH = 20, TEAM = 10, LOBBY_T = +process.env.LOBBY_SECONDS || 60, MATCH_T = +process.env.MATCH_SECONDS || 600, END_T = 14;
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
const r2 = v => Math.round(v * 100) / 100, r1 = v => Math.round(v * 10) / 10;
const cl = v => Math.max(0, Math.min(GN - 1, v));
const ci = (v, a, b) => Math.max(a, Math.min(b, v | 0));
const PISTOL = Math.max(0, W.findIndex(w => w.n === 'Pistol'));
const ZR = [75, 50, 32, 19, 9, 3], ZH = [40, 30, 25, 20, 15, 10], ZS = [0, 22, 18, 15, 12, 10], ZD = [2, 3, 5, 8, 12, 20]; // Battle Royale zone: radius, hold s, shrink s, storm dmg/s
const TIERS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 35, 40];
const GGI = GGL.map(n => W.findIndex(w => w.n === n)).filter(i => i >= 0); // gun game ladder as weapon indexes
// grenade types by equipment slot: fuse seconds, smoke, special effect, explode-on-impact
const EQT = [{ t: 1.7 }, { t: 1.2, sm: 1 }, { t: 0 }, { t: 1.2, fx: 'flash' }, { t: 4, imp: 1 }, { t: 1.5, fx: 'cryo' }, { t: 1.5, fx: 'cluster' }, { t: 1.5, fx: 'toxic' }];
let NID = 1;

class Room {
  constructor(id) {
    this.id = id; this.humans = []; this.ents = []; this.by = new Map();
    this.phase = 'lobby'; this.lobbyT = LOBBY_T; this.endT = 0; this.lobbyAcc = 0;
    this.mapIdx = 0; this.lastMap = -1; this.world = null; this.TS = [0, 0]; this.tl = MATCH_T; this.time = 0; this.tn = 0;
    this.ev = []; this.gr = []; this.mines = []; this.smk = []; this.pus = []; this.sched = []; this.sen = []; this.drn = []; this.veh = []; this.bombs = []; this.br = null; this.heli = [null, null]; this.nuke = null; this.inCh = 0;
    this.pwT = 15; this.fT = 0; this.fb = 0; this.md = {}; this.mods = []; this.bd = 0; this.gas = []; this.ggWin = -1;
    this.ND = [new Int16Array(GN * GN), new Int16Array(GN * GN), new Int16Array(GN * GN)]; this.NQ = new Int16Array(GN * GN);
  }

  // ---------- membership ----------
  addHuman(send, name, opts) {
    if (this.humans.length >= MAXH) return null; opts = opts || {};
    const h = {
      id: NID++, human: true, send, name: String(name || 'Player').replace(/[^\w \-.]/g, '').slice(0, 14) || 'Player', tm: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, wp: 0, fl: 0,
      hp: 100, mh: 100, alive: false, k: 0, d: 0, ks: 0, arm: 0, fired: {}, pr: 0, eq: 0, gc: 0, inv: 0, uav: 0, jug: 0, dd: 0, spd: 0, shd: 0, hrt: 9, vote: -1, skip: 0,
      emp: 0, spawned: 0, elim: 0, wpSrv: 0, dev: 0, veh: null, ip: opts.ip || '', lf: {}, lkn: 0, lgr: 0, laf: 0, diedAt: 0, lastKiller: 0, mc: 0, lk: -9, lin: 0, sq: 0, ltp: 0, ping: 0, mv: 0, devOwner: 0, granted: 0, gg: 0
    };
    if (opts.pass != null && String(opts.pass) !== '') this.tryDev(h, opts.pass);
    this.humans.push(h);
    if (this.phase === 'match') this.joinMatch(h); else this.sendLobby();
    return h;
  }

  tryDev(h, pass) {
    const r = devCheck(h.name, pass, h.ip);
    if (r === 'ok') { h.dev = 1; h.devOwner = 1; console.log('[dev] unlocked for', h.name, 'from', h.ip || '?'); h.send({ t: 'dev', ok: 1, owner: 1 }); }
    else { console.log('[dev] refused (' + r + ') from', h.ip || '?'); h.send({ t: 'dev', ok: 0, why: r === 'locked' ? 'locked' : 'bad' }); }
  }
  removeHuman(h) {
    if (h.veh) { h.veh.drv = null; h.veh = null; }
    const i = this.humans.indexOf(h); if (i < 0) return; this.humans.splice(i, 1); const wasAlive = h.alive; h.alive = false;
    if (this.phase === 'match') {
      const j = this.ents.indexOf(h); if (j >= 0) this.ents.splice(j, 1); this.by.delete(h.id);
      if (this.humans.length) {
        if (!this.br || wasAlive) { const b = this.makeBot(h.tm, this.br ? [h.x, h.z] : null); this.sendAll({ t: 'ros', rm: [h.id], add: [[b.id, b.tm, b.name, 1, b.wp, b.hv ? 1 : 0]] }); }
        else this.sendAll({ t: 'ros', rm: [h.id], add: [] });
      }
    } else this.sendLobby();
    if (!this.humans.length) this.toLobby();
  }

  joinMatch(h) {
    const hc = [0, 0]; for (const o of this.humans) if (o !== h && o.assigned) hc[o.tm]++;
    let tm = hc[0] < hc[1] ? 0 : hc[1] < hc[0] ? 1 : (this.TS[0] <= this.TS[1] ? 0 : 1);
    const pb = t => this.br ? this.ents.find(e => e.bot && e.alive && e.tm === t) : this.pickBot(t);
    let bot = pb(tm); if (!bot) { tm ^= 1; bot = pb(tm); }
    h.tm = tm; h.assigned = 1; h.alive = false; h.gg = 0;
    if (this.br && (this.br.ph > 0 || !bot)) { h.elim = 1; h.spawned = 1; } // storm already started: watch this one, play the next
    const rm = [];
    if (bot && !h.elim) { bot.alive = false; this.ents.splice(this.ents.indexOf(bot), 1); this.by.delete(bot.id); rm.push(bot.id); }
    this.ents.push(h); this.by.set(h.id, h);
    this.sendAll({ t: 'ros', rm, add: [[h.id, h.tm, h.name, 0, 0]] }, h);
    this.sendStart(h);
  }
  pickBot(tm) { let b = null; for (const e of this.ents) if (e.bot && e.tm === tm && (!b || (!e.alive && b.alive))) b = e; return b; }

  sendStart(h) { h.send({ t: 'start', map: this.mapIdx, tl: Math.ceil(this.tl), you: { id: h.id, tm: h.tm }, roster: this.roster(), TS: this.TS, dev: h.dev ? 1 : 0, own: h.devOwner ? 1 : 0, br: this.br ? 1 : 0, spec: h.elim ? 1 : 0, mods: this.mods, ev: this.syncEvents() }); }
  // Things that already exist in the world, replayed to a client that joins mid-match.
  syncEvents() {
    const v = [];
    for (const p of this.pus) v.push(['pu', p.id, p.k, r1(p.x), r1(p.z)]);
    for (const n of this.mines) v.push(['mn', n.id, r1(n.x), r1(n.z)]);
    for (const q of this.sen) v.push(['sn', q.id, q.tm, r1(q.x), r1(q.z), Math.ceil(q.t)]);
    for (const d of this.drn) v.push(['dn', d.id, d.owner.id, Math.ceil(d.t)]);
    this.world.barrels.forEach((b, i) => { if (!b.al) v.push(['xb', i]); });
    for (const q of this.veh) v.push(['vs', q.id, q.k, r1(q.x), r1(q.y), r1(q.z), r2(q.hd), Math.ceil(q.hp), q.drv ? q.drv.id : 0, q.tm]);
    return v;
  }
  roster() { return this.ents.map(e => [e.id, e.tm, e.name, e.bot ? 1 : 0, e.wp, e.hv ? 1 : 0]); }
  sendAll(o, except) { for (const h of this.humans) if (h !== except) h.send(o); }

  // ---------- phases ----------
  startMatch() {
    const cnt = new Array(MP.length).fill(0); this.humans.forEach(h => { if (h.vote >= 0) cnt[h.vote]++; });
    const best = Math.max(...cnt); let c = []; cnt.forEach((v, i) => { if (v === best) c.push(i); });
    if (best === 0) c = c.filter(i => i !== this.lastMap);
    this.mapIdx = c[Math.random() * c.length | 0]; this.lastMap = this.mapIdx; this.world = makeWorld(this.mapIdx);
    this.mods = this.pickMods(!!MP[this.mapIdx].br); this.md = {}; this.mods.forEach(id => this.md[id] = 1); this.gas = []; this.ggWin = -1; this.bd = 0;
    this.ents = []; this.by.clear(); this.TS = [0, 0]; this.tl = MATCH_T; this.gr = []; this.mines = []; this.smk = []; this.pus = []; this.sched = []; this.sen = []; this.drn = []; this.veh = []; this.bombs = []; this.inCh = 0; this.heli = [null, null]; this.nuke = null; this.ev = []; this.pwT = 15; this.fT = 0; this.fb = 0;
    this.br = MP[this.mapIdx].br ? { ph: 0, st: 0, t: ZH[0], r: 75, cx: 0, cz: 0, fr: 75, fx: 0, fz: 0, tr: 75, tx: 0, tz: 0, dT: 0 } : null;
    if (this.br) this.br.cc = this.brSquads();
    const hs = this.humans.slice().sort(() => Math.random() - .5), f = Math.random() < .5 ? 0 : 1;
    hs.forEach((h, i) => { Object.assign(h, { tm: (i + f) & 1, assigned: 1, alive: false, k: 0, d: 0, ks: 0, vote: -1, mv: 0, gg: 0, dev: h.devOwner ? 1 : 0, granted: 0, skip: 0, uav: 0, jug: 0, dd: 0, spd: 0, shd: 0, inv: 0, arm: 0, emp: 0, spawned: 0, elim: 0, veh: null, fired: {}, lastKiller: 0, diedAt: 0 }); this.ents.push(h); this.by.set(h.id, h); });
    for (const tm of [0, 1]) { const n = TEAM - hs.filter(h => h.tm === tm).length; for (let i = 0; i < n; i++) this.makeBot(tm); }
    if (this.br) { this.brLoot(); this.brCount(); this.ev = []; } // the loot travels inside the start message
    this.phase = 'match'; this.humans.forEach(h => this.sendStart(h));
  }

  endMatch() {
    this.phase = 'end'; this.endT = END_T; this.humans.forEach(h => { h.skip = 0; h.alive = false; }); this.revokeGrants();
    this.sendAll({ t: 'end', TS: this.TS, board: this.board(), cd: END_T, win: this.ggWin >= 0 ? this.ggWin : undefined, mods: this.mods }); this.sendLobby();
  }

  toLobby() {
    this.phase = 'lobby'; this.lobbyT = LOBBY_T; this.ents = []; this.by.clear(); this.world = null; this.gr = []; this.mines = []; this.smk = []; this.pus = []; this.sched = []; this.sen = []; this.drn = []; this.veh = []; this.bombs = []; this.br = null; this.heli = [null, null]; this.nuke = null; this.ev = []; this.md = {}; this.mods = []; this.gas = []; this.ggWin = -1; this.revokeGrants();
    for (const h of this.humans) { h.alive = false; h.assigned = 0; h.skip = 0; }
    this.sendAll({ t: 'tolobby' }); this.sendLobby();
  }

  board() { return this.ents.map(e => [e.id, e.tm, e.name, e.k, e.d, e.bot ? 1 : 0]).sort((a, b) => b[3] - a[3] || a[4] - b[4]); }

  sendLobby() {
    const cnt = new Array(MP.length).fill(0); this.humans.forEach(h => { if (h.vote >= 0) cnt[h.vote]++; });
    const have = this.humans.filter(h => h.skip).length, names = this.humans.map(h => h.name), cd = Math.max(0, Math.ceil(this.phase === 'end' ? this.endT : this.lobbyT));
    const mc = this.modCounts(), am = this.pickMods(false);
    for (const h of this.humans) h.send({ t: 'lobby', ph: this.phase, n: this.humans.length, max: MAXH, cd, v: cnt, my: h.vote, sk: [have, this.humans.length, h.skip], names, mc, mm: h.mv, am });
  }

  // ---------- main tick ----------
  tick(dt) {
    this.time += dt * 1000;
    if (this.phase === 'lobby') {
      if (!this.humans.length) { this.lobbyT = LOBBY_T; return; }
      this.lobbyT -= dt;
      if (this.humans.length >= MAXH || this.lobbyT <= 0 || this.humans.every(h => h.skip)) { this.startMatch(); return; }
      this.lobbyAcc += dt; if (this.lobbyAcc >= 1) { this.lobbyAcc = 0; this.sendLobby(); }
      return;
    }
    if (this.phase === 'end') {
      this.endT -= dt; this.lobbyAcc += dt; if (this.lobbyAcc >= 1) { this.lobbyAcc = 0; this.sendLobby(); }
      if (this.endT <= 0) this.toLobby(); return;
    }
    if (!this.humans.length) { this.toLobby(); return; }
    this.sim(dt); if (this.br) this.brCount(); this.snap();
    this.tl -= dt;
    if (this.tl <= 0 || this.ggWin >= 0 || this.humans.every(h => h.skip) || (this.br && (this.TS[0] === 0 || this.TS[1] === 0))) this.endMatch();
  }

  sim(dt) {
    const w = this.world;
    if ((this.fT -= dt) <= 0) { this.fT = .5; this.flow(0); this.flow(1); if (this.br) this.flowC(); }
    if (this.br) this.brTick(dt);
    for (const e of this.ents) if (e.bot) this.botAI(e, dt);
    for (const h of this.humans) {
      h.inv = Math.max(0, h.inv - dt); h.uav = Math.max(0, h.uav - dt); h.jug = Math.max(0, h.jug - dt); h.dd = Math.max(0, h.dd - dt); h.spd = Math.max(0, h.spd - dt); h.shd = Math.max(0, h.shd - dt); h.emp = Math.max(0, h.emp - dt);
      h.hrt += dt; if (h.alive && h.hrt > 4 && h.hp < 100) h.hp = Math.min(100, h.hp + 25 * dt);
    }
    // grenades
    for (let i = this.gr.length - 1; i >= 0; i--) {
      const o = this.gr[i]; o.vy -= 18 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      const g = hY(w, o.x, o.z) + .2; if (o.y < g) { o.y = g; o.vy *= -.4; o.vx *= .7; o.vz *= .7; if (o.imp) o.t = 0; }
      if ((o.t -= dt) <= 0) { this.gr.splice(i, 1); if (o.sm) this.smoke(o.x, o.z); else if (o.fx) this.fxGr(o); else this.boom(o.x, o.y, o.z, o.r || 6, o.q || 140, o.tm, o.owner, o.by || 'Frag'); }
    }
    // mines
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const n = this.mines[i]; n.a -= dt;
      if (n.a <= 0 && this.ents.some(e => e.alive && e.tm !== n.tm && Math.hypot(e.x - n.x, e.z - n.z) < 2.8)) { this.mines.splice(i, 1); this.ev.push(['mx', n.id]); this.boom(n.x, .4, n.z, 5.5, 170, n.tm, n.owner, 'Mine'); }
    }
    // smoke expiry
    for (let i = this.smk.length - 1; i >= 0; i--) if ((this.smk[i].t -= dt) <= 0) this.smk.splice(i, 1);
    // pickups
    for (const h of this.humans) {
      if (!h.alive) continue;
      for (let i = this.pus.length - 1; i >= 0; i--) {
        const o = this.pus[i]; if (Math.hypot(o.x - h.x, o.z - h.z) > 1.4) continue;
        if (o.k === 1) h.send({ t: 'ammo' }); else if (o.k === 0) h.hp = Math.min(100, h.hp + 40);
        else if (o.k === 2) { h.dd = 15; h.send({ t: 'm', s: 'Double damage', d: 2 }); } else if (o.k === 3) { h.spd = 15; h.send({ t: 'm', s: 'Speed boost', d: 2 }); } else if (o.k === 5) { h.arm = Math.min(100, h.arm + 50); h.send({ t: 'm', s: 'Armor +50', d: 2 }); } else if (o.k === 6) { let j; do { j = PLAIN[Math.random() * PLAIN.length | 0]; } while (j === h.wpSrv); h.wpSrv = h.wp = j; h.send({ t: 'loot', w: j }); } else { h.shd = 15; h.send({ t: 'm', s: 'Shield', d: 2 }); }
        this.pus.splice(i, 1); this.ev.push(['px', o.id]);
      }
    }
    if ((this.pwT -= dt) <= 0) { this.pwT = this.md.loot ? 4 + Math.random() * 3 : 22 + Math.random() * 10; this.spawnPW(); }
    // scheduled things
    for (let i = this.sched.length - 1; i >= 0; i--) { const s = this.sched[i]; if ((s.t -= dt) <= 0) { this.sched.splice(i, 1); s.f(); } }
    // vehicle bombs + roadkill
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i]; b.vy -= 26 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.y <= hY(w, b.x, b.z) + .3) { this.bombs.splice(i, 1); this.boom(b.x, b.y, b.z, b.r, b.q, b.tm, b.owner, b.by); }
    }
    for (const v of this.veh) {
      if (!v.drv || VEH[v.k].fly || Math.abs(v.s) <= 6) continue;
      for (const e of this.ents.slice()) if (e.alive && e.tm !== v.drv.tm && Math.hypot(e.x - v.x, e.z - v.z) < 2.8) this.damage(e, 250, v.drv, 'Roadkill');
    }
    // streak vehicles: they disappear when their time or kill limit is used up
    for (let i = this.veh.length - 1; i >= 0; i--) {
      const v = this.veh[i]; if (v.ttl == null) continue; v.ttl -= dt;
      if (v.drv && v.ttl < 10 && !v.w) { v.w = 1; this.msgTo(v.drv, v.k + ': 10 seconds left', 2); }
      if (v.ttl <= 0) this.vexpire(v, 'time is up'); else if (v.kc >= v.km) this.vexpire(v, 'kill limit reached');
    }
    // toxic gas clouds
    for (let i = this.gas.length - 1; i >= 0; i--) {
      const g = this.gas[i]; g.t -= dt; g.a -= dt;
      if (g.a <= 0) { g.a = .5; for (const e of this.ents.slice()) if (e.alive && e.tm !== g.tm && Math.hypot(e.x - g.x, e.z - g.z) < 5.5) this.damage(e, e.human ? 7 : 12, g.owner, 'Toxic'); }
      if (g.t <= 0) this.gas.splice(i, 1);
    }
    // sentry turrets
    for (let i = this.sen.length - 1; i >= 0; i--) {
      const q = this.sen[i]; q.t -= dt; q.cd -= dt;
      if (q.t <= 0) { this.sen.splice(i, 1); this.ev.push(['sx', q.id]); continue; }
      if (q.cd > 0) continue;
      let bt = null, bd = 30; for (const e of this.ents) { if (!e.alive || e.tm === q.tm) continue; const d = Math.hypot(e.x - q.x, e.z - q.z); if (d < bd && this.los(q.x, q.y + .6, q.z, e.x, e.y + 1.2, e.z)) { bd = d; bt = e; } }
      if (bt) { q.cd = 1.2; this.ev.push(['sf', q.id, r1(bt.x), r1(bt.y + 1.2), r1(bt.z)]); if (Math.random() < .35) { if (bt.human) this.damage(bt, 45, q.owner, 'Sentry'); else this.kill(bt, q.owner, 'Sentry'); } }
    }
    // combat drones
    for (let i = this.drn.length - 1; i >= 0; i--) {
      const d = this.drn[i], o = d.owner; d.t -= dt; d.cd -= dt;
      if (d.t <= 0 || !o.alive || !this.by.has(o.id)) { this.drn.splice(i, 1); this.ev.push(['dx', d.id]); continue; }
      if (d.cd > 0) continue;
      let bt = null, bd = 36; for (const e of this.ents) { if (!e.alive || e.tm === d.tm) continue; const dd = Math.hypot(e.x - o.x, e.z - o.z); if (dd < bd && this.los(o.x, o.y + 2.6, o.z, e.x, e.y + 1.2, e.z)) { bd = dd; bt = e; } }
      if (bt) { d.cd = 1.6; this.ev.push(['df', d.id, r1(bt.x), r1(bt.y + 1.2), r1(bt.z)]); if (Math.random() < .45) { if (bt.human) this.damage(bt, 40, o, 'Drone'); else this.kill(bt, o, 'Drone'); } }
    }
    // helicopters
    for (let tm = 0; tm < 2; tm++) {
      const H = this.heli[tm]; if (!H) continue; H.t -= dt; H.a += dt * .35;
      const t = H.t, R0 = t > 20 ? 30 + (t - 20) * 20 : t < 2 ? 30 + (2 - t) * 30 : 30, y = 24 + (t < 2 ? (2 - t) * 20 : 0), hx = Math.cos(H.a) * R0, hz = Math.sin(H.a) * R0;
      if ((H.f -= dt) <= 0) {
        H.f = .3; const es = this.ents.filter(e => e.alive && e.tm !== tm && Math.hypot(e.x - hx, e.z - hz) < 48);
        if (es.length) { const e = es[Math.random() * es.length | 0]; this.ev.push(['hf', r1(hx), r1(y), r1(hz), r1(e.x), r1(e.y + 1.2), r1(e.z)]); this.damage(e, 24, H.owner, 'Heli'); }
      }
      if (H.t <= 0) this.heli[tm] = null;
    }
    if (this.nuke && (this.nuke.t -= dt) <= 0) {
      const o = this.nuke.owner, tm = this.nuke.tm; this.nuke = null; this.ev.push(['nukeHit']);
      const w0 = this.inCh; this.inCh = 1; for (const e of this.ents.slice()) if (e.alive && e.tm !== tm) this.kill(e, o, 'Nuke'); this.inCh = w0; if (!w0) this.chain(o);
    }
  }

  // ---------- bots ----------
  makeBot(tm, pos) {
    const e = { id: NID++, bot: true, tm, name: NMS[Math.random() * NMS.length | 0], x: 0, y: 0, z: 0, yaw: 0, pitch: 0, wp: PLAIN[Math.random() * PLAIN.length | 0], fl: 0, hp: 100, mh: 100, lh: 100, alive: true, k: 0, d: 0, v: 3.6 * (.85 + Math.random() * .3), rl: Math.random() * 3 | 0, cd: 1 + Math.random() * 2, gc: 5 + Math.random() * 8, sd: Math.random() < .5 ? 1 : -1, ac: .2, lt: Math.random() * .2, see: 0, sa: 0, flee: 0, dx: 0, dz: 0, tg: null, rt: 0, frz: 0 };
    if (Math.random() < .14) { e.hv = 1; e.mh = 170; }
    this.placeBot(e, pos); this.ents.push(e); this.by.set(e.id, e); return e;
  }
  // Battle Royale: every team drops together (a squad) in its own part of the map, far from the other squad
  brSquads() { // two drop points on opposite sides of the map (about 50 to 100 m apart)
    const t = Math.random() * 6.283, ux = Math.cos(t), uz = Math.sin(t), r0 = 32 + Math.random() * 12, r1 = 32 + Math.random() * 12;
    const pick = (sx, sz) => { let x, z, k = 0; do { x = sx + (Math.random() - .5) * 14; z = sz + (Math.random() - .5) * 14; } while (this.world.NG[Math.floor(z + ZN) * GN + Math.floor(x + ZN)] && k++ < 40); return [x, z]; };
    return [pick(ux * r0, uz * r0), pick(-ux * r1, -uz * r1)];
  }
  sptBR(tm) {
    const C = this.br && this.br.cc && this.br.cc[tm]; let x, z, k = 0;
    do {
      if (C && k < 70) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 16; x = C[0] + Math.cos(a) * r; z = C[1] + Math.sin(a) * r; } else { x = (Math.random() - .5) * ZN * 1.6; z = (Math.random() - .5) * ZN * 1.6; }
      x = Math.max(-ZN + 3, Math.min(ZN - 3, x)); z = Math.max(-ZN + 3, Math.min(ZN - 3, z));
    } while ((this.world.NG[Math.floor(z + ZN) * GN + Math.floor(x + ZN)] || this.ents.some(o => o.alive && o.tm !== tm && Math.hypot(o.x - x, o.z - z) < 22)) && k++ < 120);
    return [x, z];
  }
  placeBot(e, pos) { const [x, z] = pos || (this.br ? this.sptBR(e.tm) : spt(this.world, e.tm)); e.x = x; e.z = z; e.y = hY(this.world, x, z); e.hp = e.lh = e.mh; e.alive = true; e.dx = e.dz = 0; e.yaw = e.tm ? Math.PI : 0; e.see = 0; e.sa = 0; e.tg = null; e.flee = 0; e.frz = 0; e.cd = 1 + Math.random() * 2; }

  flow(t) {
    const D = this.ND[t], NG = this.world.NG, Q = this.NQ; D.fill(-1); let h = 0, q = 0;
    for (const o of this.ents) { if (!o.alive || o.tm === t) continue; const s = cl(Math.floor(o.z + ZN)) * GN + cl(Math.floor(o.x + ZN)); if (D[s] < 0) { D[s] = 0; Q[q++] = s; } }
    this.bfs(D, q);
  }
  flowC() { const D = this.ND[2], B = this.br; D.fill(-1); const s = cl(Math.floor(B.cz + ZN)) * GN + cl(Math.floor(B.cx + ZN)); D[s] = 0; this.NQ[0] = s; this.bfs(D, 1); }
  bfs(D, q) {
    const NG = this.world.NG, Q = this.NQ; let h = 0;
    while (h < q) {
      const c = Q[h++], cx = c % GN, cy = (c / GN) | 0, d = D[c] + 1;
      for (let k = 0; k < 8; k++) {
        const nx = cx + DX[k], ny = cy + DY[k]; if (nx < 0 || ny < 0 || nx >= GN || ny >= GN) continue;
        const n = ny * GN + nx; if (NG[n] || D[n] >= 0) continue; if (k > 3 && (NG[cy * GN + nx] || NG[ny * GN + cx])) continue; D[n] = d; Q[q++] = n;
      }
    }
  }
  stp(e, inv, fi) {
    const NG = this.world.NG, D = this.ND[fi == null ? e.tm : fi], i = cl(Math.floor(e.x + ZN)), j = cl(Math.floor(e.z + ZN)); let b = -1, bd = inv ? -1 : 1e9;
    for (let k = 0; k < 8; k++) {
      const nx = i + DX[k], ny = j + DY[k]; if (nx < 0 || ny < 0 || nx >= GN || ny >= GN) continue;
      const n = ny * GN + nx, v = D[n]; if (v < 0 || NG[n]) continue; if (k > 3 && (NG[j * GN + nx] || NG[ny * GN + i])) continue;
      if (inv ? v > bd : v < bd) { bd = v; b = k; }
    }
    if (b < 0) return [0, 0];
    const tx = i + DX[b] - ZN + .5 - e.x, tz = j + DY[b] - ZN + .5 - e.z, l = Math.hypot(tx, tz) || 1; return [tx / l, tz / l];
  }
  los(x, y, z, tx, ty, tz) {
    const dx = tx - x, dy = ty - y, dz = tz - z, d = Math.hypot(dx, dy, dz) || 1, ux = dx / d, uy = dy / d, uz = dz / d;
    const r = rayBoxes(this.world, x, y, z, ux, uy, uz, d); if (r && r.t < d - .6) return false;
    for (const s of this.smk) { // ray vs sphere
      const px = s.x - x, py = s.y - y, pz = s.z - z, t = px * ux + py * uy + pz * uz; if (t < 0 || t > d) continue;
      const qx = px - ux * t, qy = py - uy * t, qz = pz - uz * t; if (qx * qx + qy * qy + qz * qz < s.r * s.r) return false;
    }
    return true;
  }
  retarget(e) {
    const os = this.ents.filter(o => o.alive && o.tm !== e.tm).sort((a, b) => (a.x - e.x) ** 2 + (a.z - e.z) ** 2 - (b.x - e.x) ** 2 - (b.z - e.z) ** 2);
    e.tg = os[0] || null; e.see = 0;
    for (const o of os.slice(0, 3)) { const n = Math.hypot(o.x - e.x, o.z - e.z); if (n > (AR[e.wp] * 2.6 + 10) * (this.md.fog ? .55 : 1)) break; if (this.los(e.x, e.y + 1.5, e.z, o.x, o.y + 1.2, o.z)) { e.tg = o; e.see = 1; break; } }
  }
  botAI(e, dt) {
    const w = this.world;
    if (!e.alive) { if (!this.br && (e.rt -= dt) <= 0) this.placeBot(e); return; }
    if (e.frz > 0) { e.frz -= dt; return; } // EMP
    if ((e.lt -= dt) <= 0) { e.lt = .15 + Math.random() * .1; this.retarget(e); }
    const tg = e.tg && e.tg.alive ? e.tg : null, T0 = tg || { x: e.x + 1, z: e.z }, dx = T0.x - e.x, dz = T0.z - e.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    if (e.hp < e.lh && e.hp < e.mh * .3 && e.flee <= 0 && Math.random() < .5) e.flee = 3; e.lh = e.hp;
    e.sa = e.see ? e.sa + dt : 0; e.ac = e.see ? Math.min(.8, .2 + e.sa * .18) : .2;
    const rg = AR[e.wp]; let mx, mz, out = false; const B = this.br;
    if (B) { const bx = B.cx - e.x, bz = B.cz - e.z, bl = Math.hypot(bx, bz) || 1; if (bl > B.r - 2) { out = true; mx = bx / bl; mz = bz / bl; } } // run back into the zone
    if (out) { }
    else if (this.md.melee && e.flee <= 0) { if (e.see || d < 25) { mx = ux; mz = uz; } else { [mx, mz] = this.stp(e, 0); if (!mx && !mz) { mx = ux; mz = uz; } } }
    else if (e.flee > 0) { e.flee -= dt;[mx, mz] = this.stp(e, 1); }
    else if (e.see && d < rg * .6) { mx = -ux * .7; mz = -uz * .7; }
    else if (e.see && d < rg * 1.2) { mx = -uz * e.sd * .7; mz = ux * e.sd * .7; }
    else if (B && !e.see && d > 40) { [mx, mz] = this.stp(e, 0, 2); if (!mx && !mz) { mx = B.cx - e.x; mz = B.cz - e.z; const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l; } }
    else { [mx, mz] = this.stp(e, 0); if (!mx && !mz) { mx = ux; mz = uz; } }
    if (Math.random() < dt * .35) e.sd = -e.sd;
    const sp = e.v * (e.flee > 0 ? 1.2 : 1) * (this.md.fast ? 1.3 : 1), k = Math.min(1, dt * 6); e.dx += (mx - e.dx) * k; e.dz += (mz - e.dz) * k; e.x += e.dx * sp * dt; e.z += e.dz * sp * dt;
    for (const o of this.ents) if (o !== e && o.alive && o.bot) { const ox = e.x - o.x, oz = e.z - o.z, od = Math.hypot(ox, oz); if (od < 1 && od > 0) { e.x += ox / od * dt * 2; e.z += oz / od * dt * 2; } }
    col(w, e, .45, true); e.y = hY(w, e.x, e.z);
    const fa = e.see || d < 6 ? Math.atan2(-dx, -dz) : Math.atan2(-e.dx, -e.dz); e.yaw += Math.atan2(Math.sin(fa - e.yaw), Math.cos(fa - e.yaw)) * Math.min(1, dt * 9);
    e.cd -= dt;
    if (this.md.melee) { if (tg && d < 2.3 && e.cd <= 0) { e.cd = .8; this.damage(tg, 55, e, 'Knife'); } }
    else if (e.see && tg && e.sa > .5 && e.cd <= 0) {
      const wp = W[e.wp]; e.cd = Math.max(.2, wp.cd * (1.5 + Math.random()));
      const ht = Math.random() < e.ac * Math.max(.25, 1 - d / (AR[e.wp] * 2 + 20)) * (tg.human && (tg.fl & 2) ? .75 : 1); // crouching players are harder to hit
      this.ev.push(['sh', e.id, r1(T0.x + (ht ? 0 : (Math.random() - .5) * 3)), r1(tg.y + 1.2), r1(T0.z + (ht ? 0 : (Math.random() - .5) * 3))]);
      if (ht) this.damage(tg, Math.min(wp.d, 100) * .2 * (wp.p ? 2.5 : 1) * (this.br ? .65 : 1), e, wp.n); // Battle Royale bots hit softer: longer fights, more storm
    }
    e.gc -= dt;
    if (!this.md.melee && e.rl === 1 && !e.see && tg && e.gc <= 0 && d > 8 && d < 30) { e.gc = 10 + Math.random() * 8; this.throwGr(e.tm, e, e.x, 1.4, e.z, dx / 1.25, 10.4, dz / 1.25, 1.7, 0); }
  }

  // ---------- combat ----------
  throwGr(tm, owner, x, y, z, vx, vy, vz, t, sm, extra) {
    const o = Object.assign({ id: NID++, tm, owner, x, y, z, vx, vy, vz, t, sm }, extra || {}); this.gr.push(o);
    this.ev.push(['gr', o.id, r1(x), r1(y), r1(z), r1(vx), r1(vy), r1(vz), t, sm ? 1 : 0, o.imp ? 1 : 0, o.fx || '']);
  }
  smoke(x, z) {
    this.ev.push(['sm', r1(x), r1(z)]);
    for (let i = 0; i < 6; i++) this.smk.push({ x: x + (Math.random() - .5) * 6, y: 1.5 + Math.random() * 2, z: z + (Math.random() - .5) * 6, r: 4.5, t: 15 });
  }
  damage(o, amt, src, by) {
    if (!o.alive) return;
    if (this.md.dbl && by !== 'Storm') amt *= 2;
    if (o.human && o.veh) { this.vdamage(o, amt); return; } // the vehicle takes the hit, not the driver
    if (o.human) {
      if (o.inv > 0) return;
      amt *= (o.pr === 0 ? .7 : 1) * (o.jug > 0 ? .3 : 1) * (o.shd > 0 ? .4 : 1); const ab = Math.min(o.arm, amt * .55); o.arm -= ab; amt -= ab; o.hp -= amt; o.hrt = 0;
      if (src && src !== o) o.send({ t: 'hu', x: r1(src.x), z: r1(src.z) });
    } else o.hp -= amt;
    if (o.hp <= 0) this.kill(o, src, by);
  }
  boom(x, y, z, r, q, tm, owner, by) {
    this.ev.push(['bm', r1(x), r1(y), r1(z), r]);
    for (const o of this.ents.slice()) {
      if (!o.alive) continue; const self = o === owner; if (!self && tm >= 0 && o.tm === tm) continue;
      const d = Math.hypot(o.x - x, o.y + 1 - y, o.z - z); if (d >= r) continue;
      let dm = q * (1 - d / r) * (self ? .35 : tm < 0 ? .6 : .8); if (o.human && o.pr === 5) dm *= .25;
      if (o.human && self) { const inv = o.inv; if (inv > 0) continue; }
      this.damage(o, dm, owner, by);
    }
    for (let i = 0; i < this.world.barrels.length; i++) { const b = this.world.barrels[i]; if (b.al && Math.hypot(b.x - x, b.z - z) < r) this.xb(i, owner); }
  }
  xb(i, owner) { const b = this.world.barrels[i]; if (!b || !b.al) return; b.al = 0; const k = this.world.BX.indexOf(b.bx); if (k >= 0) this.world.BX.splice(k, 1); this.ev.push(['xb', i]); this.boom(b.x, .6, b.z, 6, 140, -1, owner, 'Barrel'); }
  drop(x, z, k) { const p = { id: NID++, k: k == null ? (Math.random() < .5 ? 0 : 1) : k < 0 ? [0, 1, 5][Math.random() * 3 | 0] : k, x, z }; this.pus.push(p); this.ev.push(['pu', p.id, p.k, r1(x), r1(z)]); if (this.pus.length > (this.br ? 70 : 28)) { const o = this.pus.shift(); this.ev.push(['px', o.id]); } }
  spawnPW() {
    if (this.pus.filter(o => o.k > 1 && o.k < 5).length > (this.md.loot ? 7 : 2)) return; let x, z, n = 0;
    do { x = (Math.random() - .5) * ZN * 1.7; z = (Math.random() - .5) * ZN * 1.7; } while (this.world.NG[Math.floor(z + ZN) * GN + Math.floor(x + ZN)] && n++ < 40);
    this.drop(x, z, 2 + (Math.random() * 3 | 0));
    if (this.md.loot) { let x2, z2, n2 = 0; do { x2 = (Math.random() - .5) * ZN * 1.7; z2 = (Math.random() - .5) * ZN * 1.7; } while (this.world.NG[Math.floor(z2 + ZN) * GN + Math.floor(x2 + ZN)] && n2++ < 40); this.drop(x2, z2, -1); }
    this.ev.push(['msg', 'Power-up spawned', 2]);
  }
  msgTo(h, s, d, c) { if (h && h.human) h.send({ t: 'm', s, d: d || 2, c: c ? 1 : 0 }); }

  kill(v, k, by) {
    if (!v.alive) return; if (v.human && v.veh) this.vfree(v); v.alive = false; v.d++; if (!this.br) this.TS[v.tm ^ 1]++;
    if (v.human) { v.ks = 0; v.arm = 0; v.emp = 0; v.fired = {}; if (this.br) v.elim = 1; v.uav = v.jug = v.dd = v.spd = v.shd = 0; v.diedAt = Date.now(); v.lastKiller = k ? k.id : 0; v.send({ t: 'dead', by: k ? k.name : by || 'World', id: k ? k.id : 0, w: by || '', br: this.br ? 1 : 0, kills: v.k, left: this.ents.filter(e => e.alive && e.tm === v.tm).length }); }
    else v.rt = 3.5;
    this.ev.push(['k', k ? k.name : '', v.name, k ? k.id : 0, v.id, by || '']);
    if (!k || k === v) return;
    k.k++;
    if (this.md.vamp && k.alive) k.hp = Math.min(k.mh || 100, k.hp + 40);
    if (k.veh && k.veh.km != null) k.veh.kc++;
    if (this.md.boom && this.bd < 3) { this.bd++; try { this.boom(v.x, v.y + 1, v.z, 4, 70, k.tm, k, 'Explosive kill'); } finally { this.bd--; } }
    if (!k.human) return;
    if (!this.fb) { this.fb = 1; this.msgTo(k, 'First blood!', 2); }
    if (k.lastKiller === v.id) { this.msgTo(k, 'Revenge!', 1.5); k.lastKiller = 0; }
    if (k.pr === 4) k.hp = Math.min(100, k.hp + 25);
    const now = this.time / 1000; k.mc = now - k.lk < 3 ? k.mc + 1 : 1; k.lk = now;
    if (k.mc === 2) this.msgTo(k, 'Double kill!', 1.5); if (k.mc === 3) this.msgTo(k, 'Triple kill!', 1.5); if (k.mc > 3) this.msgTo(k, 'Multi kill x' + k.mc, 1.5);
    if (v.hv || Math.random() < .22) this.drop(v.x, v.z, v.hv ? 5 : -1);
    k.ks++; this.chain(k);
    if (this.md.gun && by !== 'Nuke') this.ggUp(k);
  }
  // Every streak tier at or below the current streak that has not fired yet fires now (so nuke kills can't skip tiers).
  chain(h) {
    if (this.inCh || !h.human) return; this.inCh = 1;
    try { for (const t of TIERS) if (t <= h.ks && !h.fired[t]) { h.fired[t] = 1; this.streak(h, t); } } finally { this.inCh = 0; }
  }
  streak(h, t) {
    switch (t) {
      case 2: h.spd = Math.max(h.spd, 10); this.msgTo(h, 'Adrenaline rush', 2.5, 1); break;
      case 3: h.uav = 20; this.msgTo(h, 'UAV online', 2.5, 1); break;
      case 4: h.arm = 100; this.msgTo(h, 'Body armor', 2.5, 1); break;
      case 5: this.callAir(h); this.msgTo(h, 'Airstrike inbound', 2.5, 1); break;
      case 6: this.callSentry(h); this.msgTo(h, 'Sentry turret deployed', 2.5, 1); break;
      case 7: this.callCare(h); this.msgTo(h, 'Care package inbound', 2.5, 1); break;
      case 8: h.arm = Math.max(h.arm, 60); h.hp = 100; h.send({ t: 'ammo', full: 1 }); this.msgTo(h, 'Resupply: ammo, health, armor', 2.5, 1); break;
      case 9: h.jug = 15; this.msgTo(h, 'Juggernaut armor', 2.5, 1); break;
      case 10: this.callHeli(h); this.msgTo(h, 'Attack helicopter on station', 2.5, 1); break;
      case 11: this.callMortar(h); this.msgTo(h, 'Mortar barrage', 2.5, 1); break;
      case 12: this.callNuke(h); break;
      case 13: this.callAir(h); this.sched.push({ t: 2.5, f: () => { if (this.phase === 'match') this.callAir(h); } }); this.msgTo(h, 'Carpet bombing', 2.5, 1); break;
      case 15: this.callEMP(h); this.msgTo(h, 'EMP: enemies disrupted', 2.5, 1); break;
      case 16: this.callDrone(h); this.msgTo(h, 'Combat drone online', 2.5, 1); break;
      case 17: h.shd = 20; h.arm = 100; this.msgTo(h, 'Overshield', 2.5, 1); break;
      case 18: h.dd = 25; h.spd = 25; this.msgTo(h, 'Berserk: double damage and speed', 2.5, 1); break;
      case 20: this.callOrbital(h); this.msgTo(h, 'Orbital barrage', 2.5, 1); break;
      case 25: this.callNuke(h); this.msgTo(h, 'Second nuke', 2.5, 1); break;
      case 14: this.callSentry(h); h.jug = 20; h.arm = 100; this.msgTo(h, 'Last stand: sentry, juggernaut, armor', 3, 1); break;
      case 29: this.callMeteors(h); this.msgTo(h, 'Meteor shower', 2.5, 1); break;
      case 35: this.callAir(h); this.sched.push({ t: .9, f: () => { if (this.phase === 'match') this.callAir(h); } }); this.callMortar(h); this.callHeli(h); this.msgTo(h, 'Strike package: air strikes, mortars and a helicopter', 3, 1); break;
      case 40: h.hp = 100; h.arm = 100; h.jug = 25; h.shd = 25; h.dd = 25; h.spd = Math.max(h.spd, 12); h.send({ t: 'ammo', full: 1 }); this.msgTo(h, 'Hero kit: full health, armor, ammo and power-ups', 3, 1); break;
      default: if (VDROP[t]) this.callVeh(h, t);
    }
  }
  callNuke(h) { if (this.nuke) return; this.nuke = { t: 4.2, owner: h, tm: h.tm }; this.ev.push(['nuke']); this.ev.push(['msg', 'TACTICAL NUKE INBOUND', 3]); }
  callEMP(o) { for (const e of this.ents) { if (!e.alive || e.tm === o.tm) continue; if (e.bot) e.frz = 6; else { e.emp = 5; this.msgTo(e, 'EMP hit: radar jammed, movement slowed', 2.5); } } this.ev.push(['emp', o.tm]); }
  callDrone(o) {
    this.drn = this.drn.filter(d => { if (d.owner === o) { this.ev.push(['dx', d.id]); return false; } return true; });
    const d = { id: NID++, owner: o, tm: o.tm, t: 25, cd: 1.5 }; this.drn.push(d); this.ev.push(['dn', d.id, o.id, 25]);
  }
  callOrbital(o) {
    const es = this.ents.filter(e => e.alive && e.tm !== o.tm && Math.hypot(e.x - o.x, e.z - o.z) > 8).sort(() => Math.random() - .5).slice(0, 6);
    es.forEach((e, i) => { const x = e.x, z = e.z; this.ev.push(['mw', r1(x), r1(z)]); this.sched.push({ t: .9 + i * .3, f: () => { if (this.phase === 'match') this.boom(x, .3 + hY(this.world, x, z), z, 5, 170, o.tm, o, 'Orbital'); } }); });
  }
  callSentry(o) {
    this.sen = this.sen.filter(q => { if (q.owner === o) { this.ev.push(['sx', q.id]); return false; } return true; });
    const x = Math.max(-ZN + 2, Math.min(ZN - 2, o.x - Math.sin(o.yaw) * 2)), z = Math.max(-ZN + 2, Math.min(ZN - 2, o.z - Math.cos(o.yaw) * 2)), q = { id: NID++, owner: o, tm: o.tm, x, z, y: hY(this.world, x, z), t: 20, cd: 1 };
    this.sen.push(q); this.ev.push(['sn', q.id, q.tm, r1(x), r1(z), 20]);
  }
  callMortar(o) {
    const es = this.ents.filter(e => e.alive && e.tm !== o.tm && Math.hypot(e.x - o.x, e.z - o.z) > 8).sort(() => Math.random() - .5).slice(0, 3);
    es.forEach((e, i) => { const x = e.x, z = e.z; this.ev.push(['mw', r1(x), r1(z)]); this.sched.push({ t: .9 + i * .45, f: () => { if (this.phase === 'match') this.boom(x, .3 + hY(this.world, x, z), z, 4, 140, o.tm, o, 'Mortar'); } }); });
  }
  callAir(o) {
    const es = this.ents.filter(e => e.alive && e.tm !== o.tm); let cx = 0, cz = 0; es.forEach(e => { cx += e.x; cz += e.z; }); if (es.length) { cx /= es.length; cz /= es.length; }
    const a = Math.random() * Math.PI, dx = Math.sin(a), dz = Math.cos(a), L0 = ZN * 1.4, V = 75;
    this.ev.push(['air', r1(cx), r1(cz), r2(a)]);
    for (let s = -42; s <= 42; s += 6) {
      const px = cx + dx * s + (Math.random() - .5) * 10, pz = cz + dz * s + (Math.random() - .5) * 10;
      this.sched.push({ t: (L0 + s) / V, f: () => { if (this.phase === 'match') this.boom(px, .3, pz, 5.5, 130, o.tm, o, 'Airstrike'); } });
    }
  }
  callCare(o) { this.callCareAt(o.x + (Math.random() - .5) * 12, o.z + (Math.random() - .5) * 12, null); }
  callCareAt(x, z, kinds) {
    this.ev.push(['care', r1(x), r1(z), 6.4]);
    this.sched.push({ t: 6.4, f: () => { if (this.phase === 'match') for (let i = 0; i < 4; i++) this.drop(x + (Math.random() - .5) * 4, z + (Math.random() - .5) * 4, kinds ? kinds[i] : null); } });
  }
  // ---------- Battle Royale ----------
  brLoot() { for (let j = 0; j < 36; j++) { let x, z, t = 0; do { x = (Math.random() - .5) * ZN * 1.7; z = (Math.random() - .5) * ZN * 1.7; } while (t++ < 40 && this.world.NG[Math.floor(z + ZN) * GN + Math.floor(x + ZN)]); this.drop(x, z, j % 3 === 0 ? 6 : [0, 1, 5, 1][j % 4]); } }
  brCount() { const al = [0, 0]; for (const e of this.ents) if (e.alive || (e.human && !e.spawned && !e.elim)) al[e.tm]++; this.TS = al; }
  brLock() { for (const h of this.humans) if (!h.spawned && !h.elim) { h.elim = 1; h.send({ t: 'elim', m: 'The storm has started. You will play the next match.' }); } }
  brTick(dt) {
    const B = this.br; B.t -= dt;
    if (B.st === 0) {
      if (B.t <= 0 && B.ph < 5) {
        B.ph++; B.st = 1; B.t = ZS[B.ph]; B.fr = B.r; B.fx = B.cx; B.fz = B.cz; B.tr = ZR[B.ph];
        const a = Math.random() * 6.28, d = Math.max(0, (B.r - B.tr) * .6) * Math.random(); B.tx = B.cx + Math.cos(a) * d; B.tz = B.cz + Math.sin(a) * d;
        this.ev.push(['msg', 'Storm closing in! Airdrop inbound', 3]);
        let x, z, n = 0; do { const q = Math.random() * 6.28, rr = Math.random() * B.tr * .6; x = B.tx + Math.cos(q) * rr; z = B.tz + Math.sin(q) * rr; } while (this.world.NG[Math.floor(z + ZN) * GN + Math.floor(x + ZN)] && n++ < 40);
        this.callCareAt(Math.max(-ZN + 4, Math.min(ZN - 4, x)), Math.max(-ZN + 4, Math.min(ZN - 4, z)), [6, 5, 0, 1]);
        if (B.ph === 1) this.brLock();
      }
    } else {
      const u = 1 - Math.max(0, B.t) / ZS[B.ph]; B.r = B.fr + (B.tr - B.fr) * u; B.cx = B.fx + (B.tx - B.fx) * u; B.cz = B.fz + (B.tz - B.fz) * u;
      if (B.t <= 0) { B.st = 0; B.t = ZH[B.ph]; B.r = B.tr; B.cx = B.tx; B.cz = B.tz; this.ev.push(['msg', 'Zone holds', 2.5]); }
    }
    B.dT -= dt;
    if (B.dT <= 0) {
      B.dT = .5; const d = ZD[B.ph] * .5;
      for (const e of this.ents.slice()) {
        if (!e.alive || Math.hypot(e.x - B.cx, e.z - B.cz) <= B.r) continue;
        if (e.human) { this.damage(e, d, null, 'Storm'); if (e.alive) e.send({ t: 'm', s: 'You are in the storm!', d: .6 }); } else { e.hp -= d * 3; if (e.hp <= 0) this.kill(e, null, 'Storm'); }
      }
    }
  }
  callHeli(o) { if (this.heli[o.tm]) { this.heli[o.tm].t = 22; this.heli[o.tm].owner = o; } else this.heli[o.tm] = { t: 22, a: 0, f: 0, owner: o }; this.ev.push(['heli', o.tm]); }

  // ---------- client messages ----------
  onMsg(h, m) {
    switch (m.t) {
      case 'in': {
        if (this.phase !== 'match' || !h.alive || h.veh || m.q !== h.sq) break; const p = m.p; if (!Array.isArray(p) || p.length < 6) break;
        const now = Date.now(), dt = Math.min(.5, Math.max(.02, (now - h.lin) / 1000)); h.lin = now;
        let nx = +p[0], ny = +p[1], nz = +p[2]; if (!isFinite(nx + ny + nz + +p[3] + +p[4])) break;
        const lim = 24 * dt * 1.6 + 1, dd = Math.hypot(nx - h.x, nz - h.z);
        if (dd > lim) { const k = lim / dd; nx = h.x + (nx - h.x) * k; nz = h.z + (nz - h.z) * k; if (dd > lim + 6 && now - h.ltp > 700) { h.ltp = now; h.sq++; h.send({ t: 'tp', x: nx, z: nz, sq: h.sq }); } }
        h.x = Math.max(-ZN - .4, Math.min(ZN + .4, nx)); h.z = Math.max(-ZN - .4, Math.min(ZN + .4, nz)); h.y = Math.max(-1, Math.min(60, ny));
        h.yaw = +p[3]; h.pitch = Math.max(-1.5, Math.min(1.5, +p[4])); h.fl = p[6] | 0; break;
      }
      case 'f': this.onFire(h, m); break;
      case 'kn': {
        if (this.phase !== 'match' || !h.alive) break; const now = Date.now(); if (now - h.lkn < 450) break; h.lkn = now;
        for (const id of (Array.isArray(m.i) ? m.i : []).slice(0, 4)) { const t = this.by.get(id | 0); if (t && t.alive && t.tm !== h.tm && Math.hypot(t.x - h.x, t.z - h.z) < 3.6) this.kill(t, h, 'Knife'); } break;
      }
      case 'g': {
        if (this.phase !== 'match' || !h.alive) break; const now = Date.now(); if (now - h.lgr < 350 || h.gc < 1) break;
        if (h.eq === 2) { h.gc--; h.lgr = now; const n = { id: NID++, x: h.x, z: h.z, tm: h.tm, a: .9, owner: h }; this.mines.push(n); this.ev.push(['mn', n.id, r1(n.x), r1(n.z)]); if (this.mines.length > 16) { const o = this.mines.shift(); this.ev.push(['mx', o.id]); } this.msgTo(h, 'Mine armed', 1); break; }
        const o = m.o, v = m.v; if (!Array.isArray(o) || !Array.isArray(v) || !isFinite(+o[0] + +o[1] + +o[2] + +v[0] + +v[1] + +v[2])) break;
        if (Math.hypot(+v[0], +v[1], +v[2]) > 22 || Math.hypot(+o[0] - h.x, +o[2] - h.z) > 3) break;
        { const T = EQT[h.eq] || EQT[0], ex = {}; if (T.fx) ex.fx = T.fx; if (T.imp) ex.imp = 1; h.gc--; h.lgr = now; this.throwGr(h.tm, h, +o[0], +o[1], +o[2], +v[0], +v[1], +v[2], T.t, T.sm ? 1 : 0, ex); } break;
      }
      case 'spawn': {
        if (this.phase !== 'match' || h.alive || Date.now() - h.diedAt < 1500) break;
        if (this.br && (h.spawned || h.elim)) break; // one life in Battle Royale
        h.pr = ci(m.pr, 0, 5); h.eq = ci(m.eq, 0, 7); let lo = ci(m.lo, 0, W.length - 1); if (W[lo].dev && !h.dev) { lo = 0; h.send({ t: 'm', s: 'Dev weapons are locked', d: 2.5 }); }
        if (this.md.gun && GGI.length) lo = GGI[Math.min(h.gg, GGI.length - 1)];
        h.wpSrv = h.wp = this.br ? PISTOL : lo;
        const [x, z] = this.br ? this.sptBR(h.tm) : spt(this.world, h.tm); h.spawned = 1; h.emp = 0; h.x = x; h.z = z; h.y = hY(this.world, x, z); h.hp = 100; h.alive = true; h.inv = 2.5; h.ks = 0; h.arm = 0; h.fired = {}; h.uav = h.jug = h.dd = h.spd = h.shd = 0; h.gc = (h.eq === 2 ? 2 : 3) + (h.pr === 2 ? 2 : 0); h.hrt = 9; h.sq++; h.lin = Date.now();
        h.send({ t: 'sp', x, z, y: h.y, sq: h.sq, w: h.wpSrv }); break;
      }
      case 'devauth': this.tryDev(h, m.pass); break;
      case 'mvote': if (this.phase !== 'match' && this.voteOk(h)) { const i = m.i | 0; if (i >= 0 && i < MODS.length) { h.mv ^= (1 << i); this.sendLobby(); } } break;
      // The person who unlocked dev tools with the passcode can hand dev powers to other players until the match ends.
      case 'grant': { if (!h.devOwner || this.phase !== 'match') break; const t = this.humans.find(o => o.id === (m.id | 0)); if (!t || t === h) break; this.setGrant(t, m.on ? 1 : 0, h.name); this.sendDevList(h); break; }
      case 'dl': if (h.devOwner) this.sendDevList(h); break;
      case 'devwp': { if (!h.dev || this.phase !== 'match' || !h.alive || h.veh) break; const j = m.w | 0; if (!W[j] || !W[j].dev) break; h.wpSrv = h.wp = j; h.send({ t: 'loot', w: j }); break; }
      // ----- vehicles: every one of these needs h.dev (set only by a correct name + passcode) -----
      case 'vspawn': {
        if (!h.dev || this.phase !== 'match' || !h.alive || h.veh) break; const k = String(m.k); if (!VEH[k]) break;
        const now = Date.now(); if (now - (h.lvs || 0) < 400) break; h.lvs = now;
        this.spawnVeh(h, k); h.send({ t: 'm', s: k + ' ready: walk up and press H or the Veh button', d: 2.5 }); break;
      }
      case 'venter': {
        if (this.phase !== 'match' || !h.alive || h.veh) break; const v = this.veh.find(o => o.id === (m.id | 0));
        if (!v || v.drv || (v.tm != null && v.tm !== h.tm) || Math.hypot(v.x - h.x, v.z - h.z) > 13) break; v.drv = h; h.veh = v; v.lt = 0; this.ev.push(['vd', v.id, h.id]); h.send({ t: 'venter', id: v.id }); break;
      }
      case 'vleave': { const v = h.veh; if (!v) break; this.vfree(h); this.ev.push(['vd', v.id, 0]); h.send({ t: 'vout', x: r1(h.x), y: r1(h.y), z: r1(h.z) }); break; }
      case 'vs': {
        const v = h.veh; if (!v || this.phase !== 'match') break; const a = Array.isArray(m.p) ? m.p.map(Number) : []; if (a.length < 8 || a.some(n => !isFinite(n))) break;
        const now = Date.now(), dt = v.lt ? Math.min(.5, Math.max(.02, (now - v.lt) / 1000)) : .05; v.lt = now;
        const S = VEH[v.k], lim = ((S.max || S.spd || S.fs || 22) * 1.6 + 12) * dt + 2, dist = Math.hypot(a[0] - v.x, a[2] - v.z); let nx = a[0], nz = a[2];
        if (dist > lim) { const k = lim / dist; nx = v.x + (nx - v.x) * k; nz = v.z + (nz - v.z) * k; }
        v.x = Math.max(-230, Math.min(230, nx)); v.z = Math.max(-230, Math.min(230, nz)); v.y = Math.max(-1, Math.min(175, a[1])); v.hd = a[3]; v.rx = a[4]; v.rz = a[5]; v.s = Math.max(-200, Math.min(200, a[6])); v.tu = a[7];
        h.x = v.x; h.y = v.y; h.z = v.z; h.yaw = v.hd; break;
      }
      case 'vf': this.vfire(h, m); break;
      case 'vote': if (this.phase !== 'match' && this.voteOk(h)) { const i = m.m | 0; if (i >= 0 && i < MP.length) { h.vote = h.vote === i ? -1 : i; this.sendLobby(); } } break;
      case 'skip': if (!this.voteOk(h)) break; h.skip = h.skip ? 0 : 1; if (this.phase === 'lobby') this.sendLobby(); break;
      case 'bd': h.send({ t: 'board', rows: this.board(), TS: this.TS }); break;
      case 'p': h.send({ t: 'q', c: m.c }); break;
    }
  }

  clear(x, y, z, tx, ty, tz) { const dx = tx - x, dy = ty - y, dz = tz - z, d = Math.hypot(dx, dy, dz) || 1, r = rayBoxes(this.world, x, y, z, dx / d, dy / d, dz / d, d); return !r || r.t > d - 1.3; }

  onFire(h, m) {
    if (this.phase !== 'match' || !h.alive || h.veh || this.md.melee) return; const wi = m.w | 0, w = W[wi]; if (!w || wi !== h.wpSrv || (w.dev && !h.dev)) return;
    const now = Date.now(); if (now - (h.lf[wi] || 0) < w.cd * 800 * (this.md.rapid ? .6 : 1)) return; h.lf[wi] = now; h.laf = now;
    const ex = h.x, ey = h.y + 1.6, ez = h.z, dd = h.dd > 0 ? 2 : 1;
    if (Array.isArray(m.tp) && m.tp.length === 3 && isFinite(+m.tp[0] + +m.tp[1] + +m.tp[2])) this.ev.push(['sh', h.id, r1(+m.tp[0]), r1(+m.tp[1]), r1(+m.tp[2])]); else this.ev.push(['sh', h.id]);
    const hits = (Array.isArray(m.h) ? m.h : []).slice(0, w.rail ? 16 : w.arc ? 4 : 8);
    if (w.fire) { // flamethrower: everything in a short cone in front of you
      const cp = Math.cos(h.pitch), fx = -Math.sin(h.yaw) * cp, fz = -Math.cos(h.yaw) * cp;
      for (const e of this.ents.slice()) { if (!e.alive || e.tm === h.tm) continue; const dx = e.x - h.x, dz = e.z - h.z, d = Math.hypot(dx, dz); if (d < 11 && d > .5 && (dx * fx + dz * fz) / d > .8 && this.clear(ex, ey, ez, e.x, e.y + 1.2, e.z)) this.damage(e, w.d * dd, h, 'Flames'); }
    } else if (w.gl) { // grenade launcher: a shell that explodes where it lands
      const o = m.gl; if (Array.isArray(o) && o.length === 6 && o.every(n => isFinite(+n))) { const v = [+o[3], +o[4], +o[5]]; if (Math.hypot(v[0], v[1], v[2]) <= 32 && Math.hypot(+o[0] - h.x, +o[2] - h.z) <= 3) this.throwGr(h.tm, h, +o[0], +o[1], +o[2], v[0], v[1], v[2], 1.8, 0, { imp: 1, r: 5, q: w.d, by: w.n }); }
    } else if (w.arc) { // arc gun: hits the first target, then jumps to up to 3 more within 9 m, each 30% weaker
      let prev = null, dmg = w.d * dd;
      for (const q of hits) {
        const t = this.by.get(q[0] | 0); if (!t || !t.alive || t.tm === h.tm) continue;
        if (!prev) { if (Math.hypot(t.x - h.x, t.z - h.z) > 150 || !this.clear(ex, ey, ez, t.x, t.y + 1.2, t.z)) break; } else { dmg *= .7; if (Math.hypot(t.x - prev.x, t.z - prev.z) > 9.5) break; }
        this.damage(t, dmg, h, w.n); prev = t;
      }
    } else {
      for (const q of hits) {
        const t = this.by.get(q[0] | 0); if (!t || !t.alive || t.tm === h.tm) continue;
        if (Math.hypot(t.x - h.x, t.z - h.z) > 150 || !this.clear(ex, ey, ez, t.x, t.y + 1.2, t.z)) continue;
        const n = w.rail ? 1 : Math.max(1, Math.min(w.p || 1, q[2] | 0 || 1)); this.damage(t, n * (q[1] ? w.h : w.d * (this.md.hs ? .25 : 1)) * dd, h, w.n);
      }
    }
    if (w.x && Array.isArray(m.x)) {
      const x = +m.x[0], y = +m.x[1], z = +m.x[2];
      if (isFinite(x + y + z) && Math.hypot(x - ex, y - ey, z - ez) < 160 && this.clear(ex, ey, ez, x, y, z)) this.boom(x, y, z, w.x, w.d, h.tm, h, w.n);
    }
    for (const i of (Array.isArray(m.br) ? m.br : []).slice(0, 3)) { const b = this.world.barrels[i | 0]; if (b && b.al && Math.hypot(b.x - h.x, b.z - h.z) < 160) this.xb(i | 0, h); }
  }

  // ---------- vehicles (dev only; every entry point above checks h.dev) ----------
  vremove(v) { const i = this.veh.indexOf(v); if (i >= 0) this.veh.splice(i, 1); this.ev.push(['vx', v.id]); if (v.drv) { v.drv.veh = null; v.drv = null; } }
  // driver leaves (or dies): they stand 4 m to the side; an aircraft left in mid-air crashes
  vfree(h) {
    const v = h.veh; if (!v) return; h.veh = null; v.drv = null; const gr = hY(this.world, v.x, v.z);
    h.x = v.x + 4 * Math.cos(v.hd); h.z = v.z - 4 * Math.sin(v.hd); h.y = Math.max(gr, v.y - 1);
    if (VEH[v.k].fly && v.y > gr + 3) { this.ev.push(['bm', r1(v.x), r1(v.y), r1(v.z), 7]); this.vremove(v); }
  }
  vdamage(h, amt) {
    const v = h.veh, al = VEH[v.k].fly ? Math.max(0, v.y - hY(this.world, v.x, v.z)) : 0; v.hp -= amt * (al > 25 ? .1 : al > 8 ? .25 : 1) * .6;
    if (v.hp > 0) return;
    this.ev.push(['bm', r1(v.x), r1(v.y + 1), r1(v.z), 9]); h.veh = null; v.drv = null; this.vremove(v);
    h.x = v.x + 4; h.z = v.z; h.y = hY(this.world, h.x, h.z); h.send({ t: 'veject', x: r1(h.x), y: r1(h.y), z: r1(h.z) });
  }
  vfire(h, m) {
    const v = h.veh; if (!v || this.phase !== 'match') return; const T = VW[v.k]; let slot = String(m.s), def = T[slot]; if (typeof def === 'string') { slot = def; def = T[slot]; } if (!def) return;
    const [kind, dmg, rad, cd, nm] = def, now = Date.now();
    if (kind === 'v') { // rocket volley: first shell starts the cooldown, three more may follow within a second
      if (now >= v.cd[slot]) { v.cd[slot] = now + cd * 900; v.vol = { n: 3, until: now + 1000 }; } else if (v.vol && v.vol.n > 0 && now < v.vol.until) v.vol.n--; else return;
    } else { if (now < v.cd[slot]) return; v.cd[slot] = now + cd * 800; }
    const mx = v.x, my = v.y + (VEH[v.k].cam || 2) * .7, mz = v.z;
    if (kind === 'm') { // bomb: dropped from the vehicle and falls
      const k = VEH[v.k].fly === 2 ? v.s * .8 : 0; const b = { x: v.x, y: v.y - 1.5, z: v.z, vx: -Math.sin(v.hd) * k, vy: -2, vz: -Math.cos(v.hd) * k, q: dmg, r: rad, tm: h.tm, owner: h, by: nm };
      this.bombs.push(b); this.ev.push(['vb', r1(b.x), r1(b.y), r1(b.z), r1(b.vx), r1(b.vy), r1(b.vz)]); return;
    }
    if (Array.isArray(m.tp) && m.tp.length === 3 && m.tp.every(n => isFinite(+n))) this.ev.push(['sh', h.id, r1(+m.tp[0]), r1(+m.tp[1]), r1(+m.tp[2])]); else this.ev.push(['sh', h.id]);
    if (kind === 'b') {
      for (const q of (Array.isArray(m.h) ? m.h : []).slice(0, 3)) { const t = this.by.get(q[0] | 0); if (!t || !t.alive || t.tm === h.tm) continue; if (Math.hypot(t.x - mx, t.z - mz) > 220 || !this.clear(mx, my, mz, t.x, t.y + 1.2, t.z)) continue; this.damage(t, dmg, h, nm); }
    } else if (Array.isArray(m.x)) { // shell / volley rocket: explodes where the driver aimed
      const x = +m.x[0], y = +m.x[1], z = +m.x[2];
      if (isFinite(x + y + z) && Math.hypot(x - mx, y - my, z - mz) < 260 && this.clear(mx, my, mz, x, y, z)) this.boom(x, y, z, rad, dmg, h.tm, h, nm);
    }
  }

  // ---------- modifiers ----------
  voteOk(h) { const n = Date.now(); if (n - (h.lvt || 0) < 150) return false; h.lvt = n; return true; }
  modCounts() { const c = new Array(MODS.length).fill(0); for (const h of this.humans) for (let i = 0; i < MODS.length; i++) if (h.mv & (1 << i)) c[i]++; return c; }
  // A modifier runs when more than half of the players present voted for it: at most 3, most votes first, no conflicting pairs.
  pickMods(br) {
    const c = this.modCounts(), n = this.humans.length, out = [];
    MODS.map((m, i) => i).filter(i => c[i] * 2 > n && !(br && MODS[i].br)).sort((a, b) => c[b] - c[a] || a - b).forEach(i => {
      const m = MODS[i]; if (out.length >= 3) return;
      if (out.some(j => (MODS[j].x || []).includes(m.id) || (m.x || []).includes(MODS[j].id))) return; out.push(i);
    });
    return out.map(i => MODS[i].id);
  }
  ggUp(h) {
    if (!h.human || !GGI.length) return; h.gg++;
    if (h.gg >= GGI.length) { this.ggWin = h.tm; this.msgTo(h, 'Gun game complete! Your team wins.', 3); this.ev.push(['msg', h.name + ' finished the gun game ladder!', 3]); return; }
    const j = GGI[h.gg]; h.wpSrv = h.wp = j; h.send({ t: 'loot', w: j }); this.msgTo(h, 'Gun game ' + (h.gg + 1) + '/' + GGI.length + ': ' + W[j].n, 2);
  }

  // ---------- developer powers ----------
  setGrant(t, on, by) {
    if (!t || !t.human || t.devOwner) return;
    t.granted = on ? 1 : 0; t.dev = on ? 1 : 0;
    if (!on && this.phase === 'match' && W[t.wpSrv] && W[t.wpSrv].dev) { t.wpSrv = t.wp = PISTOL; t.send({ t: 'loot', w: PISTOL }); }
    t.send({ t: 'dev', ok: t.dev, granted: t.granted, by: by || '' });
  }
  revokeGrants() { for (const h of this.humans) if (h.granted) this.setGrant(h, 0); }
  sendDevList(h) { h.send({ t: 'dlist', rows: this.humans.map(o => [o.id, o.name, o.tm, o.dev ? 1 : 0, o.granted ? 1 : 0, o === h ? 1 : 0]) }); }

  // ---------- grenade effects, meteors, streak vehicles ----------
  fxGr(o) {
    const f = o.fx, x = o.x, y = o.y, z = o.z;
    if (f === 'flash') {
      this.ev.push(['fb', r1(x), r1(y), r1(z)]);
      for (const e of this.ents) { if (!e.alive || e.tm === o.tm) continue; if (Math.hypot(e.x - x, e.z - z) < 16 && this.los(x, y + .5, z, e.x, e.y + 1.4, e.z)) { if (e.bot) e.frz = 4; else { e.emp = Math.max(e.emp, 3); e.send({ t: 'flash' }); } } }
    } else if (f === 'cryo') {
      this.ev.push(['cr', r1(x), r1(y), r1(z)]);
      for (const e of this.ents.slice()) { if (!e.alive || e.tm === o.tm || Math.hypot(e.x - x, e.z - z) > 10) continue; if (e.bot) e.frz = 5; else { e.emp = Math.max(e.emp, 5); this.msgTo(e, 'Frozen: slowed and radar jammed', 2); } this.damage(e, 25, o.owner, 'Cryo'); }
    } else if (f === 'cluster') {
      this.boom(x, y, z, 3.5, 70, o.tm, o.owner, 'Cluster');
      for (let i = 0; i < 4; i++) { const a = i * 1.571 + Math.random() * .6; this.throwGr(o.tm, o.owner, x, y + .4, z, Math.cos(a) * 6, 7, Math.sin(a) * 6, .7 + Math.random() * .5, 0, { r: 4, q: 90, by: 'Cluster' }); }
    } else if (f === 'toxic') {
      this.gas.push({ x, z, t: 7, a: 0, tm: o.tm, owner: o.owner }); this.ev.push(['gs', r1(x), r1(z), 7]);
    }
  }
  callMeteors(o) {
    const es = this.ents.filter(e => e.alive && e.tm !== o.tm).sort(() => Math.random() - .5).slice(0, 10);
    es.forEach((e, i) => { const x = e.x + (Math.random() - .5) * 6, z = e.z + (Math.random() - .5) * 6, t = 1.6 + i * .25; this.ev.push(['mt', r1(x), r1(z), r1(t)]); this.sched.push({ t, f: () => { if (this.phase === 'match') this.boom(x, .3 + hY(this.world, x, z), z, 5, 160, o.tm, o, 'Meteor'); } }); });
  }
  spawnVeh(h, k, ttl, km) {
    const x = Math.max(-ZN + 3, Math.min(ZN - 3, h.x - Math.sin(h.yaw) * 7)), z = Math.max(-ZN + 3, Math.min(ZN - 3, h.z - Math.cos(h.yaw) * 7));
    const v = { id: NID++, k, tm: h.tm, x, z, y: hY(this.world, x, z), hd: h.yaw, rx: 0, rz: 0, s: 0, tu: 0, hp: VEH[k].hp, mh: VEH[k].hp, drv: null, cd: { f: 0, g: 0, u: 0 }, vol: null, lt: 0, ttl: ttl == null ? null : ttl, km: km == null ? null : km, kc: 0, w: 0 };
    this.veh.push(v); if (this.veh.length > 8) { const q = this.veh.find(o => !o.drv && o !== v); if (q) this.vremove(q); }
    this.ev.push(['vs', v.id, k, r1(v.x), r1(v.y), r1(v.z), r2(v.hd), v.hp, 0, v.tm]); return v;
  }
  callVeh(h, t) {
    const [k, ttl, km, name] = VDROP[t]; this.msgTo(h, name + ' inbound: ' + ttl + ' s, ' + km + ' kills', 3, 1);
    this.sched.push({ t: 1.2, f: () => { if (this.phase !== 'match' || !h.alive || !this.by.has(h.id) || h.veh) return; this.spawnVeh(h, k, ttl, km); this.msgTo(h, k + ' ready: walk up and press H or the Veh button', 3); } });
  }
  vexpire(v, why) {
    const d = v.drv; if (d) { this.vfree(d); this.ev.push(['vd', v.id, 0]); this.msgTo(d, v.k + ': ' + why, 3); d.send({ t: 'vout', x: r1(d.x), y: r1(d.y), z: r1(d.z) }); }
    if (this.veh.indexOf(v) >= 0) this.vremove(v);
  }

  // ---------- snapshots ----------
  snap() {
    const E = []; for (const e of this.ents) {
      let fl = e.alive ? 0 : 1; if (e.alive) { if (e.bot ? e.see : ((e.fl & 1) || Date.now() - e.laf < 600)) fl |= 2; if (e.veh) fl |= 4; if (!e.bot && (e.fl & 2)) fl |= 8; }
      E.push([e.id, r1(e.x), r1(e.z), r1(e.y), r2(e.yaw), fl, Math.max(0, Math.ceil(e.hp)), e.wp, r2(e.pitch)]);
    }
    const Es = JSON.stringify(E), Vs = JSON.stringify(this.ev); this.ev = [];
    const have = this.humans.filter(h => h.skip).length, head = '{"t":"s","n":' + (++this.tn) + ',"ts":' + Math.round(this.time) + ',"s":[' + this.TS + '],"tl":' + r1(this.tl) + ',"sk":[' + have + ',' + this.humans.length + ']' + (this.br ? ',"z":[' + [r1(this.br.cx), r1(this.br.cz), r1(this.br.r), this.br.st, Math.ceil(Math.max(0, this.br.t)), this.br.ph].join(',') + ']' : '') + (this.veh.length ? ',"vh":' + JSON.stringify(this.veh.map(q => [q.id, r2(q.x), r2(q.y), r2(q.z), r2(q.hd), r2(q.rx), r2(q.rz), r1(q.s), r2(q.tu), q.drv ? q.drv.id : 0])) : '') + ',"e":' + Es + ',"v":' + Vs + ',"me":';
    for (const h of this.humans) h.send(head + '[' + [Math.max(0, Math.ceil(h.hp)), h.ks, Math.ceil(h.uav), Math.ceil(h.jug), Math.ceil(h.dd), Math.ceil(h.spd), Math.ceil(h.shd), Math.ceil(h.inv), h.gc, h.skip, Math.ceil(h.arm), Math.ceil(h.emp), h.veh ? Math.max(0, Math.ceil(h.veh.hp)) : -1].join(',') + ']}', true);
  }
}

module.exports = { Room, MAXH, devCheck };
