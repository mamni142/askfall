/* ---------- Askfall online: two players over the internet, both computers run the game ----------
   Both browsers load the same game and each draws its own picture at full quality; no video is sent.
   The host is the authority: twenty times a second it sends what has changed in the game state (heroes, enemies,
   bosses, shots, hazards, waves, zone locks, experience, talents ...) and the guest's game is pulled toward it.
   In between, the guest runs the real update() itself, so effects, sounds and the camera arise locally and the
   guest's own hero answers the keys at once.
   The state is read generically: every plain object reachable from the listed globals is walked field by field,
   so fields and monsters added to the game later are carried without changes here.
   Signalling goes through the public PeerJS broker (js/vendor/peerjs.min.js, loaded only when the panel is used).
   Only the room code is given to the broker; names, keys and game state go directly between the two players.
   Nothing here touches the game until the online panel is used: the load-time hooks are pass-throughs. */
const NET = {
  v: 9, on: false, open: false, view: '', role: null, phase: 'off', /* off | connecting | lobby | game */
  code: '', peer: null, conn: null, pc: null, inp: null, broker: true, up: false, bye: false,
  names: ['SPELARE 1', 'SPELARE 2'], ready: [false, false], emo: ['', ''], emoT: [0, 0],
  ping: -1, app: -1, st: {}, rx: 0, beat: 0, retry: 0, tm: 0, peerHid: false, hash: '', hashP: null,
  el: null, btn: null, ind: null, wk: null, indT: 0, allow: 0, replay: 0, hooked: false, fc: 0, errN: 0,
  R: { have: false, seq: 0, held: 0, cnt: null, t: 0 }, /* the other player's input as received */
  G: { keys: new Set(), cnt: new Uint8Array(13), seq: 0, held: 0 }, /* this player's input as sent */
  pre: '', store: 'askfall.net.', get cfg() { return (typeof window !== 'undefined' && window.ASKFALL_NET) || NCFG0; } /* read late: a script loaded after this one may add roots */
};
/*<codec>*/
/* a player's input as compact state: which actions are held, and how many times each has been pressed (mod 256),
   so a lost packet never loses a press or a release: the next packet that arrives carries the same state */
const NCFG0 = {};
const NACT = ['l', 'r', 'jump', 'drop', 'atk', 'heavy', 'roll', 'cast', 'burst', 'sk1', 'sk2', 'ok', 'char'];
function netEnc(seq, held, cnt) { const b = new Uint8Array(5 + NACT.length); b[0] = 1; b[1] = seq & 255; b[2] = (seq >> 8) & 255; b[3] = held & 255; b[4] = (held >> 8) & 255; for (let i = 0; i < NACT.length; i++) b[5 + i] = cnt[i] & 255; return b; }
function netDec(b) { if (!b || b.length < 5 + NACT.length || b[0] !== 1) return null; return { seq: b[1] | (b[2] << 8), held: b[3] | (b[4] << 8), cnt: b.slice(5, 5 + NACT.length) }; }
/* feed a decoded packet into the receiver state; returns the list of action indices pressed since the last accepted packet */
function netStep(R, d) {
  const out = []; if (!d) return out;
  if (!R.have) { R.have = true; R.seq = d.seq; R.held = d.held; R.cnt = d.cnt.slice(); return out; }
  const ds = ((d.seq - R.seq) << 16) >> 16; if (ds <= 0) return out; /* old or duplicated packet */
  R.seq = d.seq; R.held = d.held;
  for (let i = 0; i < NACT.length; i++) { const n = (d.cnt[i] - R.cnt[i]) & 255; if (n > 0 && n < 64) for (let k = 0; k < Math.min(n, 3); k++) out.push(i); R.cnt[i] = d.cnt[i]; }
  return out;
}
function netName(s, def) { s = String(s == null ? '' : s).toUpperCase().replace(/[^A-ZÅÄÖ0-9 _\-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12); return s || def; }
function netCodeOk(s) { s = String(s || '').toUpperCase().replace(/[^A-Z]/g, ''); return /^[A-HJ-NP-Z]{5}$/.test(s) ? s : ''; }
function netHashStr(s, h) { h = h === undefined ? 2166136261 : h; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/* ----- generic state replication -----
   Host: netWalk() turns everything reachable from the root into a table id -> encoded fields (primitives,
   "\u0001<id>" for a reference to another object, "\u0003<path>" for one of the game's fixed definition objects);
   netDelta() remembers what was last sent and returns only the changes, with field names replaced by numbers.
   Guest: netShadow() folds a delta into its copy of the host's table and estimates how fast each number changes. */
const NSKIP = { km: 1, cape: 1 };
/* entities that each machine rebuilds itself from other state (the giant bosses' helper parts, tower ledges, flood landings) are not sent */
function netLoc(o) { return o.part === true || !!o.led || !!o.fl || (typeof o.id === 'string' && /^(fl|ld)\d+$/.test(o.id)); }
function netWalk(root, ids, stat, vf) {
  const pass = new Map(), code = ids.code || (ids.code = new WeakMap());
  const enc = (v, depth, top, key) => {
    const t = typeof v;
    if (t === 'number') return Number.isFinite(v) ? Math.round(v * 100) / 100 : 0;
    if (t === 'string') return v.charCodeAt(0) < 4 ? '' : v;
    if (t === 'boolean') return v;
    if (v === null) return null;
    if (t !== 'object') return undefined;
    const arr = Array.isArray(v); if (!arr && Object.getPrototypeOf(v) !== Object.prototype) return undefined;
    if (stat) { const p = stat.get(v); if (p !== undefined) return '\u0003' + p; }
    if (depth > 7) return undefined;
    if (arr) { if (v.length > 96) return undefined; if (depth >= 3 && v.length && (top === 'heroes' || top === 'ens') && key !== 'bag' && key !== 'eq' && key !== 'br' /* Askbrand marks on a creature are state too */ /* what a hero owns is state, whether or not the item was seen on the ground first */ && typeof v[0] === 'object' && v[0] !== null && !ids.map.has(v[0])) return undefined; } /* chains of points, trails: picture only */
    else { let c = code.get(v); if (c === undefined) { c = false; for (const k in v) if (typeof v[k] === 'function') { c = true; break; } code.set(v, c); } if (c) return undefined; } /* an object with behaviour that is not a known definition */
    let id = ids.map.get(v); if (!id) { id = ids.next++; ids.map.set(v, id); }
    if (!pass.has(id)) {
      pass.set(id, null); let e;
      if (arr) { e = []; for (let i = 0; i < v.length; i++) { const x = v[i]; if (depth === 1 && x && typeof x === 'object' && netLoc(x)) continue; const q = enc(x, depth + 1, top); if (q === undefined && v[i] !== undefined) { pass.delete(id); return undefined; } e.push(q === undefined ? '\u0002' : q); } } /* a list holding canvases or behaviour stays local */
      else { const sk = depth === 2 && vf ? vf[top] : null; e = {}; for (const k in v) { if (NSKIP[k] === 1 || k.charCodeAt(0) === 95 || (sk && sk[k] === 1)) continue; const q = enc(v[k], depth + 1, depth === 0 ? k : top, k); if (q !== undefined) e[k] = q; } }
      pass.set(id, e);
    }
    return '\u0001' + id;
  };
  const rid = enc(root, 0, ''); return { pass, root: rid };
}
function netDelta(pass, sent, dict) {
  const o = {}, a = {}, nk = []; let n = 0;
  const ki = k => { let i = dict.get(k); if (i === undefined) { i = dict.size; dict.set(k, i); nk.push(k); } return i; };
  for (const [id, e] of pass) {
    const p = sent.get(id);
    if (Array.isArray(e)) { let same = p && p.length === e.length; if (same) for (let i = 0; i < e.length; i++) if (p[i] !== e[i]) { same = false; break; } if (!same) { a[id] = e; n++; } }
    else { let d = null; for (const k in e) if (!p || p[k] !== e[k]) (d || (d = [])).push(ki(k), e[k]); if (p) for (const k in p) if (!(k in e)) (d || (d = [])).push(ki(k), '\u0002'); if (d || !p) { o[id] = d || []; n++; } }
    sent.set(id, e);
  }
  for (const id of sent.keys()) if (!pass.has(id)) sent.delete(id);
  return { o, a, n, k: nk, k0: dict.size - nk.length };
}
function netShadow(sh, m, names) {
  const c = m.c; if (m.k) for (let i = 0; i < m.k.length; i++) names[m.k0 + i] = m.k[i];
  for (const id in m.a) { let s = sh.get(+id); if (!s || !s.arr) { s = { arr: true, f: [] }; sh.set(+id, s); } s.f = m.a[id]; }
  for (const id in m.o) {
    let s = sh.get(+id); if (!s || s.arr) { s = { arr: false, f: {}, rate: {}, at: {}, pr: {}, fl: {} }; sh.set(+id, s); } const d = m.o[id];
    for (let j = 0; j + 1 < d.length; j += 2) { const k = names[d[j]], v = d[j + 1]; if (k === undefined) continue;
      if (v === '\u0002') { delete s.f[k]; delete s.rate[k]; delete s.at[k]; continue; }
      if (typeof v === 'number') { if (!Number.isInteger(v)) s.fl[k] = 1; const old = s.f[k], dt = (c - s.at[k]) / 1000; if (s.fl[k] === 1 && typeof old === 'number' && dt > 0.004 && dt < 0.35) { const r = (v - old) / dt, p = s.pr[k]; s.rate[k] = p !== undefined && Math.abs(r - p) <= Math.max(1.5, Math.abs(r) * 0.4) ? r : 0; s.pr[k] = r; } else { s.rate[k] = 0; s.pr[k] = undefined; } }
      s.f[k] = v; s.at[k] = c; }
  }
}
/*</codec>*/
const NEMO = ['HEJ!', 'REDO?', 'VÄNTA LITE', 'BRA SPELAT'];
const NERR = {
  lib: 'Kunde inte ladda nätverksdelen av spelet. Ladda om sidan och försök igen.',
  nortc: 'Den här webbläsaren stöder inte direktanslutning (WebRTC). Prova Chrome, Edge eller Firefox.',
  broker: 'Förmedlingstjänsten svarar inte just nu. Den är en gratis, allmän tjänst (PeerJS) och kan vara nere eller överbelastad. Försök igen om en stund.',
  nocode: 'Hittar inget spel med den koden. Kontrollera koden, och att värden har lobbyn öppen.',
  p2p: 'Kunde inte koppla ihop era datorer. Vissa nätverk (mobilnät, skol- och företagsnät, stränga brandväggar) släpper inte igenom direktanslutningar. Prova ett annat nätverk, eller låt den andre vara värd.',
  full: 'Rummet är fullt – två spelare är redan inne.',
  ver: 'Olika versioner – ladda om sidan. Ni har inte samma version av spelet: tryck Ctrl + F5 båda två och försök igen.',
  hostleft: 'Värden lämnade spelet.',
  lost: 'Anslutningen till värden bröts och gick inte att återupprätta.'
};
function netLs(k, v) { try { if (v === undefined) return localStorage.getItem(NET.store + k); localStorage.setItem(NET.store + k, v); } catch (e) { } return null; }
function netBeep(ok) { try { if (AC && AC.state === 'running') ok ? sfx.ok() : sfx.ui(); } catch (e) { } }
function netNow() { return performance.now(); }
function netNewCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ', r = new Uint32Array(5); crypto.getRandomValues(r); let s = ''; for (let i = 0; i < 5; i++) s += A[r[i] % A.length]; return s; }
function netLink() { return location.origin + location.pathname + '?rum=' + NET.code; }
function netMe() { return NET.role === 'guest' ? 1 : 0; }
function netSetOpen() { return typeof SET !== 'undefined' && SET.open; }
function netKeyName(c) { try { return setName(c); } catch (e) { return String(c || '').replace(/^Key|^Digit/, '').toUpperCase(); } }
function netGame() { return NET.on && NET.phase === 'game'; }
function netGuest() { return NET.role === 'guest' && NET.phase === 'game'; }
/* a fingerprint of the game scripts this page runs, so two different versions refuse to play together instead of drifting apart.
   The same pass lists the game's top-level names, which is how the fixed definition objects are found. */
function netHashInit() {
  if (NET.hashP) return NET.hashP;
  NET.hashP = (async () => { const names = []; try { if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true })); /* every script tag must be there before they are counted */ let h = 2166136261; for (const s of [...document.scripts]) { const u = s.getAttribute('src'); if (!u || /vendor\//.test(u)) continue; const t = await (await fetch(u, { cache: 'force-cache' })).text(); h = netHashStr(t, h); if (!/net\.js/.test(u)) for (const m of t.matchAll(/^(?:let|const|var)\s+([^;\n]*)/gm)) { const mm = m[1].match(/^([A-Za-z_$][\w$]*)/); if (mm) names.push(mm[1]); for (const q of m[1].matchAll(/,\s*([A-Za-z_$][\w$]*)\s*=/g)) names.push(q[1]); } } NET.hash = (NET.cfg.hash || '') + h.toString(36); } catch (e) { NET.hash = NET.cfg.hash || ''; } NS.names = names; })();
  return NET.hashP;
}

/* ---------- messages ---------- */
function netSend(o) { try { const c = NET.conn; if (c && c.open) { const s = JSON.stringify(o); if (s.length < 250000) { c.send(s); NS.out += s.length; return s.length; } } } catch (e) { } return 0; }
function netRaw(u8) { try { const d = NET.inp; if (d && d.readyState === 'open') { if (d.bufferedAmount < 2048) { d.send(u8); NS.out += u8.length; } } else if (u8[0] === 1) netSend({ t: 'i', b: Array.from(u8) }); } catch (e) { } }
function netInpOpen(pc) {
  try { const d = pc.createDataChannel('askfall-inp', { negotiated: true, id: 77, ordered: false, maxRetransmits: 0 }); d.binaryType = 'arraybuffer'; d.onmessage = e => { if (NET.inp === d && e.data instanceof ArrayBuffer) netBin(new Uint8Array(e.data)); }; NET.inp = d; } catch (e) { NET.inp = null; }
}
/* test hook: artificial delay, jitter and loss on everything received (window.ASKFALL_NET.lag = { ms, jit, loss }) */
function netLag(fn, lossy) { const L = NET.cfg.lag; if (!L) return fn(); if (lossy && Math.random() < (L.loss || 0)) return; const d = (L.ms || 0) + Math.random() * (L.jit || 0); if (lossy) setTimeout(fn, d); else { NET.lagQ = Math.max(netNow() + d, (NET.lagQ || 0) + 0.01); setTimeout(fn, NET.lagQ - netNow()); } }
function netBin(b) { netLag(() => netBin2(b), true); }
function netBin2(b) {
  NET.rx = netNow(); NS.inn += b.length;
  if (b[0] === 1) netRemoteInput(b);
  else if (b[0] === 2 && b.length >= 9) { const r = b.slice(); r[0] = 3; netRaw(r); }
  /* round trip measured with this side's own clock only: the other side echoes our timestamp back unchanged */
  else if (b[0] === 3 && b.length >= 9) { const t = new DataView(b.buffer, b.byteOffset + 1, 8).getFloat64(0), rtt = netNow() - t; if (rtt >= 0 && rtt < 5000) { NET.app = NET.app < 0 ? rtt : NET.app * 0.7 + rtt * 0.3; NET.ping = NET.app; } }
}
function netBeat() {
  if (!NET.on || !NET.up) return; const now = netNow();
  const b = new Uint8Array(9); b[0] = 2; new DataView(b.buffer, 1, 8).setFloat64(0, now); netRaw(b);
  if (++NET.beat % 4 === 0) { netSend({ t: 'hb' }); netStats(); }
  if (NET.phase === 'game') netInputSend();
  if (now - NET.rx > 12000) { if (NET.role === 'host') netGuestGone(); else netGuestLost(); }
}
/* once a second: is the link direct or relayed, and how much data flows */
function netStats() {
  const S = NET.st, now = netNow(), dt = (now - (S.t || now)) / 1000; if (dt > 0.5) { S.kout = NS.out * 8 / dt / 1000; S.kin = NS.inn * 8 / dt / 1000; S.corr = NS.corr / dt; S.hz = NS.snaps / dt; S.fps = NET.fc / dt; NS.tout += NS.out; NS.tin += NS.inn; NS.out = NS.inn = NS.corr = NS.snaps = NET.fc = 0; S.t = now; } else if (!S.t) S.t = now;
  const pc = NET.pc; if (!pc || NET.stBusy) return; NET.stBusy = true;
  pc.getStats().then(rep => { NET.stBusy = false; if (NET.pc !== pc) return; const byId = {}; let pair = null, pid = null; rep.forEach(r => { byId[r.id] = r; if (r.type === 'transport' && r.selectedCandidatePairId) pid = r.selectedCandidatePairId; }); pair = byId[pid]; if (!pair) rep.forEach(r => { if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') pair = r; });
    if (pair) { const lc = byId[pair.localCandidateId], rc = byId[pair.remoteCandidateId]; S.path = (lc && lc.candidateType === 'relay') || (rc && rc.candidateType === 'relay') ? 'VIA RELÄ' : 'DIREKT'; const rt = pair.currentRoundTripTime * 1000; if (rt > 0 && rt < 5000) { S.rtt = rt; if (NET.app < 0) NET.ping = rt; } } }).catch(() => { NET.stBusy = false; });
}
function netStatLines() {
  const S = NET.st, n = (v, d) => v == null || isNaN(v) ? '–' : (+v).toFixed(d || 0);
  return ['PING ' + n(NET.ping >= 0 ? NET.ping : NaN) + ' MS · ' + (S.path || '–') + ' · ' + n(S.fps) + ' BILDER/S HÄR', 'SKICKAR ' + n(S.kout) + ' · TAR EMOT ' + n(S.kin) + ' KBIT/S · ' + n(S.hz) + ' LÄGESBILDER/S' + (NET.role === 'guest' ? ' · ' + n(S.corr) + ' RÄTTNINGAR/S' : '')];
}

/* ---------- signalling (PeerJS broker); everything after the first open channel is peer to peer ---------- */
function netLib(cb) {
  if (!window.RTCPeerConnection) return cb('nortc'); netHashInit(); if (window.Peer) return cb('');
  const s = document.createElement('script'); s.src = 'js/vendor/peerjs.min.js?v=155'; s.onload = () => cb(window.Peer ? '' : 'lib'); s.onerror = () => cb('lib'); document.head.appendChild(s);
}
function netPeer(id) {
  const o = { debug: 0, config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }], sdpSemantics: 'unified-plan' } };
  for (const k of ['host', 'port', 'path', 'secure', 'key', 'config']) if (NET.cfg[k] !== undefined) o[k] = NET.cfg[k];
  return new window.Peer(id, o);
}
function netBrokerErr(t) { return ['network', 'server-error', 'socket-error', 'socket-closed', 'disconnected', 'ssl-unavailable'].includes(t); }
function netHost() {
  netReset(); NET.on = true; NET.role = 'host'; NET.phase = 'connecting'; NET.ready = [false, false]; NET.names[0] = netName(netLs('name'), 'SPELARE 1'); NET.names[1] = 'SPELARE 2';
  try { audio(); } catch (e) { }
  netView('busy', 'Kontaktar förmedlingstjänsten …');
  netLib(err => {
    if (NET.role !== 'host' || NET.phase !== 'connecting') return; if (err) return netFail(err);
    const go = n => {
      let saved = ''; try { saved = netCodeOk(sessionStorage.getItem(NET.store + 'code')); } catch (e) { }
      const code = n === 0 && saved ? saved : netNewCode(); let peer;
      try { peer = NET.peer = netPeer('askfall-' + code); } catch (e) { return netFail('broker'); }
      clearTimeout(NET.tm); NET.tm = setTimeout(() => { if (NET.peer === peer && NET.phase === 'connecting') netFail('broker'); }, 15000);
      peer.on('open', () => {
        if (NET.peer !== peer) return; NET.broker = true;
        if (NET.phase === 'connecting') { clearTimeout(NET.tm); NET.code = code; try { sessionStorage.setItem(NET.store + 'code', code); } catch (e) { } NET.phase = 'lobby'; netView('lobby'); netBeep(true); }
      });
      peer.on('connection', c => { if (NET.peer === peer) netHostConn(c); });
      peer.on('disconnected', () => { if (NET.peer !== peer || peer.destroyed) return; NET.broker = false; setTimeout(() => { try { if (NET.peer === peer && !peer.destroyed && peer.disconnected) peer.reconnect(); } catch (e) { } }, 3000); });
      peer.on('error', e => {
        if (NET.peer !== peer) return; const t = e && e.type;
        if (NET.phase === 'connecting') { if (t === 'unavailable-id' && n < 4) { try { peer.destroy(); } catch (er) { } return go(n + 1); } return netFail(t === 'browser-incompatible' ? 'nortc' : 'broker'); }
        if (netBrokerErr(t)) NET.broker = false;
      });
    };
    go(0);
  });
}
function netHostConn(c) {
  let ok = false; const tm = setTimeout(() => { if (!ok) try { c.close(); } catch (e) { } }, 20000);
  c.on('data', d => {
    let m; try { m = JSON.parse(d); } catch (e) { return; } if (!m || typeof m !== 'object') return;
    if (!ok) {
      if (m.t !== 'hello') return; clearTimeout(tm);
      const rej = w => { try { c.send(JSON.stringify({ t: w })); } catch (e) { } setTimeout(() => { try { c.close(); } catch (e) { } }, 1200); };
      if (NET.conn && NET.conn !== c && NET.up && netNow() - NET.rx < 2500) return rej('full'); /* a guest that has been silent for 2.5 s (page reloaded, link dropped) gives its seat to whoever comes with the code */
      if (m.v !== NET.v || !m.h || !NET.hash || m.h !== NET.hash) return rej('ver');
      ok = true; if (NET.conn && NET.conn !== c) try { NET.conn.close(); } catch (e) { }
      NET.conn = c; NET.pc = c.peerConnection; NET.up = true; NET.rx = netNow(); NET.ping = NET.app = -1; NET.st = {}; NET.R = { have: false, seq: 0, held: 0, cnt: null, t: 0 }; NET.names[1] = netName(m.name, 'SPELARE 2'); NET.ready[1] = false; NET.peerHid = false;
      netInpOpen(NET.pc);
      netSend({ t: 'welcome', v: NET.v, h: NET.hash, name: NET.names[0], phase: NET.phase, ready: NET.ready[0], hid: document.hidden });
      if (NET.phase === 'game') netHostResync();
      netInd(true); netBeep(true); return;
    }
    if (NET.conn === c) netLag(() => { if (NET.conn === c) netMsg(m); });
  });
  c.on('close', () => { clearTimeout(tm); if (NET.conn === c) netGuestGone(); });
  c.on('error', () => { });
}
/* the guest is gone (left, dropped or timed out): free the slot, release every key it held, keep the room and the game */
function netGuestGone() {
  if (NET.role !== 'host') return; const c = NET.conn; NET.conn = null; NET.pc = null; NET.inp = null; NET.up = false; NET.ready[1] = false; NET.names[1] = 'SPELARE 2'; NET.R.held = 0; NET.ping = NET.app = -1; NET.st = {};
  if (c) try { c.close(); } catch (e) { }
  try { netHold(); } catch (e) { }
  netInd(true);
}
function netJoin(code) {
  code = netCodeOk(code); if (!code) return netView('join', '', 'Koden består av fem bokstäver.');
  const again = NET.retry > 0; netReset(true); NET.on = true; NET.role = 'guest'; NET.phase = 'connecting'; NET.code = code; NET.ready = [false, false]; NET.names[1] = netName(netLs('name'), 'SPELARE 2');
  netView('busy', again ? 'Anslutningen bröts – återansluter …' : 'Kontaktar förmedlingstjänsten …');
  netLib(err => {
    if (NET.role !== 'guest' || NET.phase !== 'connecting' || NET.code !== code) return; if (err) return netFail(err);
    let peer, stage = 0; const r = new Uint32Array(2); crypto.getRandomValues(r);
    try { peer = NET.peer = netPeer('askfall-g-' + r[0].toString(36) + r[1].toString(36)); } catch (e) { return netFail('broker'); }
    clearTimeout(NET.tm); NET.tm = setTimeout(() => { if (NET.peer === peer && NET.phase === 'connecting') netFail(stage ? 'p2p' : 'broker'); }, 14000);
    peer.on('open', () => {
      if (NET.peer !== peer || stage) return; stage = 1; netBusy('Söker efter spelet ' + code + ' …');
      clearTimeout(NET.tm); NET.tm = setTimeout(() => { if (NET.peer === peer && NET.phase === 'connecting') netFail('p2p'); }, 25000);
      const c = peer.connect('askfall-' + code, { reliable: true, serialization: 'raw' });
      c.on('open', () => { if (NET.peer !== peer) return; NET.conn = c; NET.pc = c.peerConnection; netInpOpen(NET.pc); netBusy('Ansluten – hälsar på värden …'); netHashInit().then(() => { if (NET.conn === c) netSend({ t: 'hello', v: NET.v, h: NET.hash, name: NET.names[1] }); }); });
      c.on('data', d => { let m; try { m = JSON.parse(d); } catch (e) { return; } NS.inn += d.length || 0; if (NET.conn === c && m && typeof m === 'object') netLag(() => { if (NET.conn === c) netMsg(m); }); });
      c.on('close', () => { if (NET.conn === c) netGuestLost(); });
      c.on('error', () => { });
    });
    peer.on('error', e => { if (NET.peer !== peer) return; const t = e && e.type; if (NET.phase !== 'connecting') return; if (t === 'peer-unavailable') return netFail('nocode'); if (t === 'browser-incompatible') return netFail('nortc'); if (netBrokerErr(t) || t === 'unavailable-id') return netFail(stage ? 'p2p' : 'broker'); });
  });
}
/* the guest lost the host without a goodbye: try the same code again a few times before giving up */
function netGuestLost() {
  if (NET.role !== 'guest' || NET.bye) return; const code = NET.code, was = NET.phase;
  if (was === 'connecting') return netFail('p2p');
  if (NET.retry < 3) { NET.retry++; const game = was === 'game'; NET.conn = null; NET.up = false; if (game) { NET.R.held = 0; NS.frozen = true; } setTimeout(() => { if (NET.role === 'guest' && NET.code === code) netJoin(code); }, 1200); netView('busy', 'Anslutningen bröts – återansluter …'); return; }
  netFail('lost');
}
function netFail(why) { const m = NERR[why] || NERR.broker, code = NET.role === 'guest' ? NET.code : ''; netReset(); NET.pre = code; netView('msg', m); }
/* tear everything down and give the page back to the ordinary offline game */
function netReset(keepRetry) {
  clearTimeout(NET.tm); const r = keepRetry ? NET.retry : 0, keep = keepRetry && NS.frozen;
  try { if (NET.role === 'guest' && !keep) netGuestExit(); } catch (e) { }
  NET.bye = true; try { if (NET.conn) NET.conn.close(); } catch (e) { } try { if (NET.peer) NET.peer.destroy(); } catch (e) { }
  netBg(false);
  Object.assign(NET, { on: false, role: null, phase: 'off', peer: null, conn: null, pc: null, inp: null, up: false, bye: false, broker: true, ping: -1, app: -1, st: {}, retry: r, peerHid: false, code: '' });
  NET.R = { have: false, seq: 0, held: 0, cnt: null, t: 0 }; NET.G.keys.clear(); NET.ready = [false, false]; NET.emo = ['', '']; netSyncReset(); if (!keep) NS.frozen = false;
  netInd(true);
}
function netLeave() { if (NET.on) { netSend({ t: 'bye' }); const c = NET.conn; NET.bye = true; setTimeout(() => { try { if (c) c.close(); } catch (e) { } }, 150); NET.conn = null; } NS.frozen = false; netReset(); }

/* ---------- control messages (reliable, ordered channel, JSON) ---------- */
function netMsg(m) {
  NET.rx = netNow(); const host = NET.role === 'host', o = host ? 1 : 0;
  switch (m.t) {
    case 'hb': break;
    case 'i': if (Array.isArray(m.b)) netRemoteInput(Uint8Array.from(m.b)); break;
    case 'welcome': if (host) break; if (m.v !== NET.v || !m.h || m.h !== NET.hash) return netFail('ver'); clearTimeout(NET.tm); NET.up = true; NET.retry = 0; NET.fullN = 0; NET.names[0] = netName(m.name, 'SPELARE 1'); NET.ready = [!!m.ready, false]; NET.peerHid = !!m.hid;
      if (m.phase === 'game') { NET.phase = 'lobby'; } else { if (NS.frozen) { NS.frozen = false; NET.phase = 'game'; netGuestExit(); } NET.phase = 'lobby'; netView('lobby'); } netBeep(true); break;
    case 'full': if (!host) { /* the host may not have noticed yet that our old connection is dead (a reload, a dropped link): ask again a few times before giving up */
      if ((NET.fullN = (NET.fullN | 0) + 1) <= 5) { const code = NET.code; NET.conn = null; NET.up = false; clearTimeout(NET.tm); netView('busy', 'Värden håller platsen – försöker igen …'); NET.tm = setTimeout(() => { if (NET.role === 'guest' && NET.code === code && !NET.up) netJoin(code); }, 2000); }
      else { NET.fullN = 0; netFail('full'); } } break;
    case 'ver': if (!host) netFail('ver'); break;
    case 'name': NET.names[o] = netName(m.name, o ? 'SPELARE 2' : 'SPELARE 1'); netInd(true); break;
    case 'ready': NET.ready[o] = !!m.r; netBeep(false); break;
    case 'emo': if (NEMO[m.i | 0]) { NET.emo[o] = NEMO[m.i | 0]; NET.emoT[o] = netNow(); netBeep(false); } break;
    case 'hid': NET.peerHid = !!m.v; netInd(true); break;
    case 'bye': if (host) netGuestGone(); else { NS.frozen = false; netReset(); netView('msg', NERR.hostleft); } break;
    case 'lobby': if (!host) { netGuestExit(); NET.phase = 'lobby'; NET.ready = [false, false]; netView('lobby'); } break;
    /* guest side of the game */
    case 'start': if (!host) netGuestStart(); break;
    case 'act': if (!host) netGuestAct(m); break;
    case 's': if (!host && NET.phase === 'game') { const t0 = netNow(); netSnap(m); NS.cpu += netNow() - t0; } break;
    case 'selk': if (!host && NET.phase === 'game') try { if (state === 'select' && typeof m.code === 'string') { SEL.just = false; NHK.selKey(m.code); } } catch (e) { } break;
    case 'sels': if (!host && NET.phase === 'game') netSelState(m); break;
    case 'card': if (!host && NET.phase === 'game') try { $('sel').classList.add('hide'); for (const id of ['title', 'sub', 'start', 'keys']) $(id).classList.add('hide'); NHK.card(String(m.a || ''), String(m.b || ''), null); } catch (e) { } break;
    case 'fx': if (!host && NET.phase === 'game' && typeof m.n === 'string' && NFX.concat(NET.cfg.fx || []).includes(m.n)) netFxPlay(m); break;
    case 'rpc': if (host && NET.phase === 'game' && typeof m.n === 'string') netHostRpc(m); break;
    case 'loot': if (host && NET.phase === 'game' && typeof ltNetMsg === 'function') { try { ltNetMsg(m); } catch (e) { if (NET.errN++ < 10) console.error('net loot', e); } } break;
    case 'ev': if (!host && NET.phase === 'game' && typeof m.n === 'string' && NEV.concat(NET.cfg.events || []).includes(m.n) && NHK[m.n] && T && state === 'play') { const h0 = H0; NET.allow++; try { if (Array.isArray(m.z)) { zoneI = m.z[0] | 0; waveI = m.z[1] | 0; lock = Array.isArray(m.z[2]) ? [+m.z[2][0], +m.z[2][1]] : null; } if (heroes[0]) H0 = heroes[0]; NHK[m.n].apply(null, Array.isArray(m.a) ? m.a : []); } catch (e) { if (NET.errN++ < 10) console.error('net ev', e); } NET.allow--; H0 = h0; } break;
    case 'ban': if (!host && NET.phase === 'game') try { NHK.banner(String(m.a || ''), m.b ? String(m.b) : ''); } catch (e) { } break;
    /* host side: requests from the guest */
    case 'adv': if (host && NET.phase === 'game') try { if (state === 'card' || (state === 'play' && (dlgQ.length || !alive().length))) advance(); } catch (e) { } break;
    case 'sel': if (host && NET.phase === 'game') try { if (state === 'select') { const c = m.a === 'l' ? 'ArrowLeft' : m.a === 'r' ? 'ArrowRight' : (m.a === 'atk' || m.a === 'ok' || m.a === 'jump') ? 'Comma' : ''; if (c) { SEL.just = false; selKey(c); } } } catch (e) { } break;
    case 'pick': if (host && NET.phase === 'game') netHostPick(m); break;
  }
}

/* ---------- the game on both machines ---------- */
const NS = { ids: { map: new WeakMap(), next: 1 }, sent: new Map(), dict: new Map(), root: null, lastT: 0, stat: null, statP: null, names: [], /* host */
  sh: new Map(), kn: [], bind: new Map(), rev: new WeakMap(), seen: new WeakMap(), meta: new WeakMap(), rootId: 0, off: Infinity, age: 0, cur: 0, hard: 0, vis: null, dq: '[]', st: '', stT: 0, now: 0, cu: null, frozen: false, /* guest */
  vf: { heroes: {}, ens: {} }, vfH: { heroes: {}, ens: {} }, vfNew: false, rf: 0, cpu: 0, cpuF: 0, boss: false, gbKey: '', gbT: 0, wxT: 0, wxK: '', del: {}, out: 0, inn: 0, corr: 0, snaps: 0, tout: 0, tin: 0, big: 0, mid: 0, snapB: 0, snapN: 0, snapMax: 0 };
/* the globals that make up the shared game. Lists first, single references after, so an enemy exists as a list member before anything points at it.
   Names that do not exist in this version of the game are skipped; names of new systems can simply be added. */
const NROOT = ['time', 'heroes', 'PROG', 'ens', 'shots', 'hazards', 'holyZ', 'fires', 'rocks', 'props', 'plats', 'traps', 'souls', 'beams', 'mists', 'GB', 'GBC', 'MON', 'WX', 'WPL', 'zoneI', 'waveI', 'lock', 'gateOpen', 'deadT', 'npc', 'bossRef', 'cineT', 'finT', 'bossDie', 'bossDT', 'bossDX', 'bossLag', 'rockT', 'slow', 'ckZ', 'ST.found', 'ST.log', 'ST.deaths', 'ST.actDeaths']; /* a name that does not exist (yet) is skipped */
/* game functions that only the host decides to call; the guest runs them when the host says so, so their effects and sounds still happen there */
const NEV = ['spawnWave'];
/* feel events: both machines run them for what they simulate themselves; the host's are also replayed on the guest, and the
   guest plays each only once (the same body within 1.5 s, or the same kind of punch within a quarter second plus the ping) */
const NFX = ['camPunch', 'cutBody'], NFXS = {}, NFXT = {};
/* requests: on the guest these become a message and the host runs them for the guest's hero (first argument forced to 1) */
const NRPC = ['lootPick', 'lootEquip', 'lootUse', 'lootDrop'], NHOST = ['lootRoll'];
function netFxSeen(n, o, mine) { const now = performance.now(), w = 250 + Math.max(0, NET.ping || 0);
  if (o) { const m = NFXS[n] || (NFXS[n] = new WeakMap()); if (now - (m.get(o) || -1e9) < 1500) return true; m.set(o, now); return false; }
  if (now - (NFXT[n + (mine ? 'r' : 'l')] || -1e9) < w) return true; NFXT[n + (mine ? 'l' : 'r')] = now; return false; }
function netFxPlay(m) { const f = NHK[m.n]; if (!f || !Array.isArray(m.a) || !T || state !== 'play') return; const a = []; let o = null;
  for (const x of m.a) { if (x && typeof x === 'object') { const b = NS.bind.get(+x.r); if (!b) return; a.push(b); if (!o) o = b; } else a.push(x); }
  if (netFxSeen(m.n, o, false)) return; NET.allow++; try { f.apply(null, a); } catch (e) { if (NET.errN++ < 10) console.error('net fx', e); } NET.allow--; }
function netHostRpc(m) { const f = NHK[m.n]; if (!f || !NRPC.concat(NET.cfg.rpcs || []).includes(m.n) || !Array.isArray(m.a) || m.a.length > 8 || state !== 'play') return; const a = m.a.map(x => x === null || typeof x === 'number' || typeof x === 'string' || typeof x === 'boolean' ? x : null); a[0] = 1;
  try { f.apply(null, a); } catch (e) { if (NET.errN++ < 10) console.error('net rpc', e); } }
const NHK = {}; /* the game's own functions, as they were before the online wrappers */
function netSyncReset() { NS.sent.clear(); NS.dict.clear(); NS.sh.clear(); NS.kn = []; NS.bind.clear(); NS.rev = new WeakMap(); NS.meta = new WeakMap(); NS.seen = new WeakMap(); NS.off = Infinity; NS.hard = 0; NS.dq = '[]'; NS.st = ''; NS.rootId = 0; }
/* the roots as one object with live getters and setters, so the generic walk can treat global variables as fields */
function netRootInit() {
  if (NS.root) return; const o = {};
  const boss = typeof BOSS === 'object' && BOSS && typeof BOSS.snapshot === 'function' && typeof BOSS.restore === 'function'; NS.boss = boss;
  for (const n of NROOT.concat(NET.cfg.roots || [])) { if (boss && (n === 'GB' || n === 'GBC')) continue; /* the giant bosses carry their own snapshot and restore */ try { const g = new Function('return ' + n), s = new Function('v', 'try { ' + n + ' = v } catch (e) { }'); g(); Object.defineProperty(o, n, { get: g, set: s, enumerable: true }); } catch (e) { } }
  NS.root = o;
  /* the game's fixed definition objects (anything holding functions, reachable from a top-level name): sent as a path, never as data */
  const st = NS.stat = new Map(), sp = NS.statP = new Map();
  const walk = (v, path, d) => { if (!v || typeof v !== 'object' || d > 4 || st.has(v)) return; const arr = Array.isArray(v); if (!arr && Object.getPrototypeOf(v) !== Object.prototype) return; if (arr && v.length > 64) return;
    if (!arr) { let c = false; for (const k in v) if (typeof v[k] === 'function') { c = true; break; } if (c && d > 0) { st.set(v, path); sp.set(path, v); } }
    for (const k in v) { const x = v[k]; if (x && typeof x === 'object') walk(x, path + '.' + k, d + 1); } };
  for (const n of NS.names) { if (n in o || n === 'NET' || n === 'NS' || n === 'NUI' || n === 'NHK') continue; let v; try { v = new Function('return typeof ' + n + " === 'object' ? " + n + ' : null')(); } catch (e) { continue; } if (v && (Array.isArray(v) ? v.length <= 64 : Object.getPrototypeOf(v) === Object.prototype)) { let c = false; if (!Array.isArray(v)) for (const k in v) if (typeof v[k] === 'function') { c = true; break; } if (c) { st.set(v, n); sp.set(n, v); } walk(v, n, 0); } }
}
/* wrap the few game functions whose effect must be decided by the host alone. Installed once, when the first online game starts;
   each wrapper falls straight through to the original unless this page is in a running online game. */
function netHook() {
  if (NET.hooked) return; NET.hooked = true; netRootInit();
  const G = n => { try { return new Function('return typeof ' + n + " === 'function' ? " + n + ' : null')(); } catch (e) { return null; } }, S = (n, f) => { try { new Function('f', n + ' = f')(f); } catch (e) { } };
  for (const n of ['startAct', 'say', 'card', 'banner', 'hurtHero', 'kill', 'advance', 'charKey', 'selKey', 'update', 'render', 'ending', 'spawn']) NHK[n] = G(n);
  if (NHK.startAct) S('startAct', function (i, fresh) {
    if (netGuest() && !NET.allow) return;
    const r = NHK.startAct.apply(this, arguments);
    if (NET.role === 'host' && NET.phase === 'game') netHostAct(i, fresh);
    return r; });
  for (const n of NEV.concat(NET.cfg.events || [])) { const f = G(n); if (!f) continue; NHK[n] = f; S(n, function () { if (netGuest() && !NET.allow) return; const r = f.apply(this, arguments); if (NET.role === 'host' && NET.phase === 'game' && !NET.allow) { const a = []; for (const x of arguments) a.push(x === null || typeof x === 'number' || typeof x === 'string' || typeof x === 'boolean' ? x : null); netSend({ t: 'ev', n, a, z: [zoneI, waveI, lock ? [lock[0], lock[1]] : null] }); } return r; }); }
  for (const n of NFX.concat(NET.cfg.fx || [])) { const f = G(n); if (!f) continue; NHK[n] = f; S(n, function () {
    if (NET.phase !== 'game' || !NET.role || NET.allow) return f.apply(this, arguments);
    const o = arguments[0] && typeof arguments[0] === 'object' ? arguments[0] : null;
    if (netGuest()) { if (netFxSeen(n, o, true)) return; return f.apply(this, arguments); }
    const r = f.apply(this, arguments), a = []; for (const x of arguments) a.push(x === null || typeof x === 'number' || typeof x === 'string' || typeof x === 'boolean' ? x : x && typeof x === 'object' && NS.ids.map.has(x) ? { r: NS.ids.map.get(x) } : null);
    netSend({ t: 'fx', n, a }); return r; }); }
  for (const n of NRPC.concat(NET.cfg.rpcs || [])) { const f = G(n); if (!f) continue; NHK[n] = f; S(n, function () {
    if (netGuest() && !NET.allow) { const a = []; for (const x of arguments) a.push(x === null || typeof x === 'number' || typeof x === 'string' || typeof x === 'boolean' ? x : null); netSend({ t: 'rpc', n, a }); return; }
    return f.apply(this, arguments); }); }
  for (const n of NHOST.concat(NET.cfg.hostOnly || [])) { const f = G(n); if (!f) continue; NHK[n] = f; S(n, function () { if (netGuest() && !NET.allow) return; return f.apply(this, arguments); }); }
  /* death is the host's call: on the guest a blow that would kill an enemy the host knows leaves it standing until the host says it is dead */
  if (NHK.kill) S('kill', function (e) { if (netGuest() && NET.phase === 'game' && !NET.replay && !NET.allow && e && typeof e === 'object' && NS.rev.has(e) && !netLoc(e)) return; return NHK.kill.apply(this, arguments); });
  /* experience is counted by the host alone; the guest only shows the little pop and receives the numbers */
  { const f = G('gainXp'); if (f) { NHK.gainXp = f; S('gainXp', function () { if (netGuest() && NET.phase === 'game' && !NET.allow) { try { for (const h of heroes) h.xpPop = 0.6; } catch (e) { } return; } return f.apply(this, arguments); }); } }
  /* leaving for the title from the pause list also leaves the room */
  { const f = G('setToTitle'); if (f) S('setToTitle', function () { if (NET.on) { try { netLeave(); netShow(false); } catch (e) { } } return f.apply(this, arguments); }); }
  if (NHK.say) S('say', function () { if (netGuest() && !NET.allow) return; return NHK.say.apply(this, arguments); });
  if (NHK.ending) S('ending', function () { if (netGuest() && !NET.allow) return; return NHK.ending.apply(this, arguments); });
  if (NHK.card) S('card', function (a, b) { if (netGuest() && !NET.allow) return; const r = NHK.card.apply(this, arguments); if (NET.role === 'host' && NET.phase === 'game') netSend({ t: 'card', a, b }); return r; });
  if (NHK.banner) S('banner', function (a, b) { if (netGuest()) return; const r = NHK.banner.apply(this, arguments); if (NET.role === 'host' && NET.phase === 'game') netSend({ t: 'ban', a, b }); return r; });
  if (NHK.hurtHero) S('hurtHero', function () { if (netGuest() && !NET.replay) return; return NHK.hurtHero.apply(this, arguments); });
  if (NHK.advance) S('advance', function () { if (netGuest() && !NET.allow) { if (state !== 'select') netSend({ t: 'adv' }); return; } return NHK.advance.apply(this, arguments); });
  if (NHK.selKey) S('selKey', function (code) { if (netGuest() && !NET.allow) return; if (NET.role === 'host' && NET.phase === 'game' && code !== 'Escape' && code !== 'Backspace') netSend({ t: 'selk', code }); return NHK.selKey.apply(this, arguments); });
  /* the guest's choices in its own character screen are made by the host; here they are only shown at once */
  if (NHK.charKey) S('charKey', function (code) {
    if (netGuest() && charUI) { if (charUI.p !== 1) charUI.p = 1; const h = heroes[1]; if (h && (code === 'Enter' || code === h.km.atk)) netSend({ t: 'pick', c: charUI.c | 0, r: charUI.r | 0 }); }
    return NHK.charKey.apply(this, arguments); });
  /* online, neither the settings panel nor the character screen stops the world for the other player */
  if (NHK.update) S('update', function (dt) { if (netGame() && netSetOpen()) { SET.open = false; try { return NHK.update.call(this, dt); } finally { SET.open = true; } } return NHK.update.call(this, dt); });
  if (NHK.render) S('render', function () {
    if (NS.cu) { if (!charUI && !dlgQ.length && state === 'play') charUI = NS.cu; NS.cu = null; }
    if (!netGame() || state !== 'play' || !(NS.rf++ < 300 || NS.rf % 8 === 0)) return NHK.render.apply(this, arguments);
    /* which fields does drawing write (trail points, springs, blink timers)? Those belong to each machine's own picture and are never sent or corrected */
    const B = []; try { for (const n of ['heroes', 'ens']) for (const o of NS.root[n]) if (o && typeof o === 'object') B.push(n, o, Object.assign({}, o)); } catch (e) { }
    try { return NHK.render.apply(this, arguments); } finally { for (let i = 0; i < B.length; i += 3) { const V = NS.vf[B[i]], o = B[i + 1], c = B[i + 2]; for (const k in o) { const a = o[k]; if (a !== c[k] && V[k] !== 1 && (a === a || c[k] === c[k])) { V[k] = 1; NS.vfNew = true; } } } }
  });
}
function netHostPick(m) {
  const h = heroes[1]; if (!h || state !== 'play') return; const cu = charUI;
  try { charUI = { p: 1, c: Math.max(0, Math.min(3, m.c | 0)), r: Math.max(0, Math.min(8, m.r | 0)) }; NHK.charKey('Enter'); } catch (e) { } charUI = cu;
}
/* host: a new act (or a restart after death) begins: tell the guest, then send everything afresh */
function netHostAct(i, fresh) { NS.sent.clear(); NS.dict.clear(); NS.bb = null; NS.vfNew = true; let pick = null; try { pick = SEL.pick.slice(0, 2); } catch (e) { } netSend({ t: 'act', i, fresh: !!fresh, pick }); NS.lastT = 0; NS.dq = ''; }
function netHostResync() {
  netSend({ t: 'start' }); NS.sent.clear(); NS.dict.clear(); try { if (state !== 'select' && state !== 'title' && T) { netHostAct(act, false); if (state === 'card') { const c = $('card'); netSend({ t: 'card', a: c.querySelector('h2').textContent, b: c.querySelector('p').textContent }); } } } catch (e) { }
}
function netHostSnap(now) {
  if (!NET.up || now - NS.lastT < 46) return; NS.lastT = now;
  try { const dc = NET.conn && NET.conn.dataChannel; if (dc && dc.bufferedAmount > 80000) return; } catch (e) { }
  const m = { t: 's', c: Math.round(now * 10) / 10, st: state };
  if (state === 'play' || state === 'card') { if (NS.vfNew) { m.vf = NS.vf; NS.vfNew = false; } const w = netWalk(NS.root, NS.ids, NS.stat, NS.vf), d = netDelta(w.pass, NS.sent, NS.dict); m.o = d.o; m.a = d.a; m.r = w.root; if (d.k.length) { m.k = d.k; m.k0 = d.k0; } let dq = '[]'; try { dq = JSON.stringify(dlgQ); } catch (e) { } if (dq !== NS.dq) { NS.dq = dq; m.dq = dq; } if (NS.boss) try { const on = BOSS.active(); if (on) { const o = BOSS.snapshot(), key = o ? o.stage + '/' + o.phase + '/' + o.dead : ''; if (o && (key !== NS.gbKey || now - NS.gbT > 190)) { NS.gbKey = key; NS.gbT = now; m.gb = o; } } else NS.gbKey = ''; } catch (e) { }
    const be = $('boss'), bb = be ? (be.classList.contains('hide') ? '' : '\u0001' + be.textContent) : ''; if (bb !== NS.bb) { NS.bb = bb; m.bb = bb; } NS.snaps++; }
  else if (state === 'select' && ++NS.hard % 5 === 0) try { netSend({ t: 'sels', pick: SEL.pick.slice(0, 2), ready: SEL.ready.slice(0, 2), out: SEL.out >= 0 }); } catch (e) { }
  const n = netSend(m); if (m.o) { NS.snapB += n; NS.snapN++; if (n > NS.snapMax) NS.snapMax = n; }
}
function netStart() {
  if (NET.role !== 'host' || NET.phase !== 'lobby' || !NET.up || !NET.ready[0] || !NET.ready[1]) return;
  netHook(); NET.phase = 'game'; netSyncReset(); netShow(false); netSend({ t: 'start' });
  try { audio(); twoP = true; if (state === 'title') advance(); setTimeout(() => { try { if (typeof SEL !== 'undefined') SEL.just = false; } catch (e) { } }, 200); } catch (e) { }
  netInd(true); netVis();
}
/* back to the title and the lobby (the game ended, or the host chose to) */
function netTitle() { try { dlgQ = []; dlgDone = null; charUI = null; cardNext = null; for (const id of ['dlg', 'card', 'boss', 'sel']) { const e = $(id); if (e) e.classList.add('hide'); } $('ban').style.opacity = 0; state = 'title'; twoP = false; for (const id of ['title', 'sub', 'start', 'keys']) $(id).classList.remove('hide'); for (const k in keys) keys[k] = false; } catch (e) { } }
function netToLobby(force) {
  if (NET.role !== 'host' || NET.phase !== 'game') return;
  if (force) netTitle();
  NET.phase = 'lobby'; NET.ready = [false, false]; twoP = false; netBg(false); netSend({ t: 'lobby' }); netView('lobby'); netInd(true);
}
/* a hidden tab gets no animation frames: keep the host's game running for the guest from a worker timer */
function netBg(on) {
  if (on && !NET.wk) { try { const u = URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},16)'], { type: 'text/javascript' })); NET.wk = new Worker(u); NET.wk.onmessage = () => { if (!document.hidden || NET.role !== 'host' || NET.phase !== 'game') return; const r = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; try { frame(netNow()); } catch (e) { } window.requestAnimationFrame = r; }; } catch (e) { NET.wk = null; } }
  else if (!on && NET.wk) { try { NET.wk.terminate(); } catch (e) { } NET.wk = null; }
}
function netVis() { if (!NET.on) return; netSend({ t: 'hid', v: document.hidden }); netBg(NET.role === 'host' && NET.phase === 'game' && document.hidden); NET.G.keys.clear(); if (NET.phase === 'game') netInputSend(); }

/* ---------- guest: follow the host ---------- */
function netGuestStart() {
  netHook(); if (NET.phase === 'game') return; const cont = NS.frozen; NS.frozen = false; NET.phase = 'game'; netSyncReset(); netShow(false); NET.G.keys.clear();
  try { audio(); for (const k in keys) keys[k] = false; twoP = true; charUI = null; if (state === 'title') { NET.allow++; try { advance(); } finally { NET.allow--; } } SEL.just = false; } catch (e) { }
  netInd(true); if (!cont) netToast(netLegendLines(), 9000);
}
function netGuestExit() {
  if (NET.role !== 'guest' || NET.phase !== 'game') return; NET.phase = 'lobby'; NET.G.keys.clear(); netSyncReset(); netTitle(); netInd(true);
}
function netSelState(m) { try { if (state !== 'select') return; if (Array.isArray(m.pick)) for (const i of [0, 1]) if (m.pick[i] === 0 || m.pick[i] === 1) SEL.pick[i] = m.pick[i]; if (Array.isArray(m.ready) && !(SEL.out >= 0)) for (const i of [0, 1]) SEL.ready[i] = !!m.ready[i]; if (m.out && !(SEL.out >= 0)) selConfirm(); } catch (e) { } }
function netGuestAct(m) {
  if (NET.phase !== 'game') netGuestStart();
  try { if (Array.isArray(m.pick) && typeof SEL !== 'undefined') for (const i of [0, 1]) if (m.pick[i] === 0 || m.pick[i] === 1) SEL.pick[i] = m.pick[i]; twoP = true; $('sel').classList.add('hide'); for (const id of ['sub', 'start', 'keys', 'title']) $(id).classList.add('hide'); const c = $('card'); if (!c.classList.contains('hide')) { c.style.opacity = 0; setTimeout(() => { if (state !== 'card') c.classList.add('hide'); }, 900); }
    const same = T && state === 'play' && act === (m.i | 0) && !m.fresh && heroes.length === 2; /* a reconnect into the same act: keep the local world, only take the host's state */
    if (!same) { NET.allow++; try { NHK.startAct(m.i | 0, !!m.fresh); } finally { NET.allow--; } } } catch (e) { console.error('net act', e); }
  NS.sh.clear(); NS.kn = []; NS.bind.clear(); NS.rev = new WeakMap(); NS.meta = new WeakMap(); NS.seen = new WeakMap(); NS.off = Infinity; NS.hard = 2; NS.dq = '[]'; NS.rootId = 0;
}
function netBindObj(id, o) { NS.bind.set(id, o); NS.rev.set(o, id); }
function netMeta(o) { let m = NS.meta.get(o); if (!m) { m = { ag: {}, t: {}, hold: 0 }; NS.meta.set(o, m); } return m; }
function netYoung(o, now) { let t = NS.seen.get(o); if (t === undefined) { t = now; NS.seen.set(o, t); } return now - t < 700 + netRtt(); }
function netRtt() { return NET.ping > 0 ? Math.min(NET.ping, 500) : 0; }
/* a snapshot from the host: fold it into the shadow copy, then pull the local game toward it */
function netSnap(m) {
  const now = netNow(); NS.snaps++; if (typeof m.c !== 'number') return;
  if (m.vf && typeof m.vf === 'object') for (const n of ['heroes', 'ens']) if (m.vf[n]) for (const k in m.vf[n]) NS.vfH[n][k] = 1;
  if (m.o || m.a) { netShadow(NS.sh, m, NS.kn); NS.cur = m.c; if (m.r) NS.rootId = +String(m.r).slice(1); }
  NS.off = Math.min(NS.off, now - m.c); NS.age = Math.max(0, Math.min(0.25, (now - NS.off - m.c + netRtt() / 2) / 1000));
  /* the scene: which screen the host is on */
  try { if (typeof m.st === 'string' && m.st !== state) {
    NS.st = m.st; { const c = $('card');
      if (state === 'card' && m.st !== 'card') { c.style.opacity = 0; setTimeout(() => { if (state !== 'card') c.classList.add('hide'); }, 900); }
      if (m.st === 'title') netTitle(); else if ((m.st === 'play' && T) || (m.st === 'card' && state === 'play')) { if (state === 'select') $('sel').classList.add('hide'); state = m.st; } }
  } else NS.st = m.st; } catch (e) { }
  if (typeof m.bb === 'string') try { const be = $('boss'); if (m.bb) { be.textContent = m.bb.slice(1); be.classList.remove('hide'); } else be.classList.add('hide'); } catch (e) { }
  if (typeof m.dq === 'string') try { let cur = '[]'; try { cur = JSON.stringify(dlgQ); } catch (e) { } if (cur !== m.dq) { const q = JSON.parse(m.dq); if (Array.isArray(q)) { const head = dlgQ.length && q.length && dlgQ[0][1] === q[0][1]; dlgQ = q; dlgDone = null; if (q.length) { charUI = null; $('dlg').classList.remove('hide'); if (!head) showDlg(); } else $('dlg').classList.add('hide'); } } } catch (e) { }
  if (!(m.o || m.a) || !NS.rootId || !T || (NS.rf < 3 && state === 'play' && !dlgQ.length)) return;
  try { NS.vis = new Set(); NS.now = now; netRec(NS.root, NS.rootId, { root: '', hard: NS.hard > 0, own: false, depth: 0 });
    for (const [id, o] of NS.bind) if (!NS.vis.has(id)) { NS.bind.delete(id); NS.rev.delete(o); }
    if (NS.sh.size > NS.vis.size + 300) for (const id of NS.sh.keys()) if (!NS.vis.has(id)) NS.sh.delete(id);
    if (m.gb && NS.boss) try { BOSS.restore(m.gb); } catch (e) { }
    /* the tower climb and the flood keep their state in plain numbers (already carried above); their ledges and landings are rebuilt here */
    try { if (typeof WX !== 'undefined' && WX) { const k = WX.k + '/' + WX.st + '/' + WX.zi; if (k !== NS.wxK || NS.hard > 0 || now - NS.wxT > 500) { NS.wxK = k; NS.wxT = now; if (WX.k === 'tower' && typeof wClimbSync === 'function') wClimbSync(); if (WX.k === 'flood' && typeof wFloodSync === 'function') wFloodSync(); } } } catch (e) { }
    if (NS.hard > 0) NS.hard--; if (heroes.length && !heroes.includes(H0)) H0 = heroes[0];
  } catch (e) { if (NET.errN++ < 10) console.error('net sync', e); }
}
/* pull one local object toward its shadow */
function netRec(L, id, cx) {
  const S = NS.sh.get(id); if (!S || NS.vis.has(id)) return; NS.vis.add(id);
  if (S.arr) return netRecArr(L, S, cx);
  const own = cx.own || (cx.root === 'heroes' && cx.depth === 2 && L === heroes[1]), f = S.f, ent = cx.depth === 2, M = netMeta(L);
  /* something happened to this object here that the host has not told us about yet (a blow we struck ourselves): leave it be for a moment */
  if (ent && !own && !cx.hard) { const ah = M.ag.hp; if (typeof L.hp === 'number' && typeof ah === 'number' && typeof f.hp === 'number' && L.hp < ah - 0.01 && f.hp >= ah - 0.01) { if (!M.hold) M.hold = NS.now + 140 + netRtt(); } else if (M.hold && typeof f.hp === 'number' && f.hp < ah - 0.01) M.hold = 0; if (M.hold && NS.now > M.hold) M.hold = 0; }
  const held = M.hold > 0 && !cx.hard, v1 = ent ? NS.vf[cx.root] : null, v2 = ent ? NS.vfH[cx.root] : null;
  /* an entity is taken over whole when its state really differs: mixing half of the host's state into half of ours would give poses that exist on neither machine */
  let snap = false; const win = netWin(own, cx);
  if (ent && !cx.hard && !held) for (const k in f) { const sv = f[k], t = typeof sv; if ((v1 && v1[k] === 1) || k === 'hp' || k === 'dead') continue; if (t === 'string' ? sv.charCodeAt(0) < 4 : t === 'number' ? !Number.isInteger(sv) || S.rate[k] : false) continue;
    const lv = L[k]; if (lv === sv) { M.ag[k] = sv; if (M.t[k]) delete M.t[k]; continue; } if (lv !== null && typeof lv === 'object') continue;
    if (own ? (k in M.ag && M.ag[k] === lv) : (!(k in M.ag) || M.ag[k] === lv)) { snap = true; break; } const t0 = M.t[k] || (M.t[k] = NS.now); if (NS.now - t0 >= win) { snap = true; break; } }
  if (snap) { NS.corr++; M.t = {}; cx = { root: cx.root, hard: true, soft: true, own: cx.own, depth: cx.depth }; }
  for (const k in f) {
    const sv = f[k]; if (v1 && v1[k] === 1) continue;
    if (typeof sv === 'string' && sv.charCodeAt(0) === 1) {
      const cid = +sv.slice(1), CS = NS.sh.get(cid); if (!CS) continue; let lv = L[k]; const sub = { root: cx.depth === 0 ? k : cx.root, hard: cx.hard && !cx.soft, own, depth: cx.depth + 1 };
      if (CS.arr) { if (!Array.isArray(lv)) { lv = []; L[k] = lv; } netRec(lv, cid, sub); }
      else { let b = NS.bind.get(cid); if (!b && cx.depth === 0 && !(lv && typeof lv === 'object')) { /* a single reference to something we do not have yet: a machine-local entity is looked up among our own, anything else waits until it appears in its list */ let hit = null; if (CS.f.part === true) try { for (const o of ens) if (o && o.part === true && o.gname === CS.f.gname && o.type === CS.f.type && !NS.rev.has(o)) { hit = o; break; } } catch (e) { } if (!hit) continue; lv = hit; } /* a single reference to something we do not have: wait for it to appear in its list */ if (!b) { b = lv && typeof lv === 'object' && !Array.isArray(lv) && !NS.rev.has(lv) ? lv : {}; netBindObj(cid, b); sub.hard = true; } if (L[k] !== b) L[k] = b; netRec(b, cid, sub); }
    } else if (typeof sv === 'string' && sv.charCodeAt(0) === 3) { const o = NS.statP.get(sv.slice(1)); if (o && L[k] !== o) L[k] = o; }
    else if (!held || (ent && (k === 'x' || k === 'y'))) { if (ent && !cx.hard && L[k] !== sv && (typeof sv !== 'number' || (Number.isInteger(sv) && !S.rate[k])) && k !== 'dead' && k !== 'hp' && !(L[k] !== null && typeof L[k] === 'object')) continue; netPrim(L, k, sv, S, own, cx, ent, M); }
  }
  /* fields the host does not have: a local guess that did not come true is taken back after a moment */
  if (ent && !held && !cx.soft && !own) for (const k in L) { if (k in f || NSKIP[k] === 1 || k.charCodeAt(0) === 95 || (v1 && (v1[k] === 1 || v2[k] === 1))) continue; const v = L[k], t = typeof v; if (t !== 'number' && t !== 'string' && t !== 'boolean') continue; if (cx.hard) { delete L[k]; continue; } const key = '-' + k, t0 = M.t[key] || (M.t[key] = NS.now); if (NS.now - t0 > (own ? 900 : 500)) { delete L[k]; delete M.t[key]; NS.corr++; if (NET.cfg.dbg) NS.del[cx.root + '.' + k] = (NS.del[cx.root + '.' + k] || 0) + 1; } }
}
function netRecArr(arr, S, cx) {
  const E = S.f, now = NS.now, isRef = v => typeof v === 'string' && v.charCodeAt(0) === 1;
  if (!E.length || !E.some(isRef)) { if (arr.length && typeof arr[0] === 'object' && arr[0] !== null && !cx.hard && E.length === 0) { for (let i = arr.length - 1; i >= 0; i--) { const o = arr[i]; if (!(o && typeof o === 'object' && (netLoc(o) || (!NS.rev.has(o) && netYoung(o, now))))) arr.splice(i, 1); } return; }
    let same = arr.length === E.length; if (same) for (let i = 0; i < E.length; i++) { const a = arr[i], b = E[i] === '\u0002' ? undefined : E[i]; if (a !== b && !(typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 0.006)) { same = false; break; } } if (!same) { arr.length = 0; for (const v of E) arr.push(v === '\u0002' ? undefined : v); NS.corr++; } return; }
  const out = [], sub = { root: cx.root, hard: cx.hard, own: cx.own, depth: cx.depth + 1 }; let idx = -1; /* (machine-local members are put back in front below) */
  for (const s of E) {
    idx++; if (!isRef(s)) { out.push(typeof s === 'string' && s.charCodeAt(0) === 3 ? NS.statP.get(s.slice(1)) || null : s); continue; } const cid = +s.slice(1), CS = NS.sh.get(cid); if (!CS) continue;
    if (CS.arr) { const b = Array.isArray(arr[idx]) ? arr[idx] : []; netRec(b, cid, sub); out.push(b); continue; }
    let b = NS.bind.get(cid), fresh = false;
    if (!b) { /* a host object we have not met: take over a local one of the same kind that nobody owns yet (the nearest), or make one */
      if (cx.root === 'heroes' && cx.depth === 1) b = arr[idx] && !NS.rev.has(arr[idx]) ? arr[idx] : null;
      else { let best = null, bd = 1e9; for (const o of arr) { if (!o || typeof o !== 'object' || NS.rev.has(o) || netLoc(o) /* a flood landing, a tower ledge or a giant's part is this machine's own and is never handed to a host object */ || o.type !== CS.f.type || !!o.dead !== !!CS.f.dead) continue; const d = typeof o.x === 'number' && typeof CS.f.x === 'number' ? Math.abs(o.x - CS.f.x) : 0; if (d < bd) { bd = d; best = o; } } b = best && (bd < 500 || cx.hard) ? best : null; }
      if (!b) b = netMake(cx.root, CS.f); netBindObj(cid, b); fresh = true; }
    out.push(b); netRec(b, cid, fresh ? { root: cx.root, hard: true, own: cx.own, depth: cx.depth + 1 } : sub);
  }
  { const loc = []; for (const o of arr) if (o && typeof o === 'object') { if (netLoc(o)) loc.push(o); else if (Array.isArray(o)) { if (cx.root === 'ens' && cx.depth === 3 && !cx.hard && !out.includes(o) && netYoung(o, now)) out.push(o); /* a brand this machine has just laid itself stays until the host confirms it (it is then taken over in place) or a moment has passed */ } else if (!Array.isArray(o) && !NS.rev.has(o) && !cx.hard && netYoung(o, now) && !out.includes(o)) out.push(o); } /* lists inside a list were placed above and are never bound: not again */ if (loc.length) out.unshift(...loc); }
  let same = out.length === arr.length; if (same) for (let i = 0; i < out.length; i++) if (out[i] !== arr[i]) { same = false; break; }
  if (!same) { arr.length = 0; for (const o of out) arr.push(o); }
}
/* a host object with no local counterpart: enemies are born through the game's own spawn so they get everything a real one has */
function netMake(root, f) {
  if (root === 'ens' && NHK.spawn && typeof f.type === 'string') { try { const n = ens.length, e = NHK.spawn(f.type, typeof f.x === 'number' ? f.x : 0); const i = ens.indexOf(e); if (i >= 0) ens.splice(i, 1); if (ens.length > n) ens.length = n; if (e && typeof e === 'object') return e; } catch (e) { } }
  return {};
}
function netPrim(L, k, sv, S, own, cx, ent, M) {
  const lv = L[k], now = NS.now;
  if (typeof sv === 'number') {
    const r = S.at[k] === NS.cur ? S.rate[k] || 0 : 0, lat = own ? NS.age + netRtt() / 2000 : NS.age; let tg = sv; if (r) tg = sv + Math.max(-900, Math.min(900, r)) * lat;
    if (lv !== null && typeof lv === 'object' && !Array.isArray(lv) && Object.getPrototypeOf(lv) !== Object.prototype) return;
    if ((cx.hard && !cx.soft) || typeof lv !== 'number') { L[k] = tg; M.ag[k] = sv; return; }
    const d = tg - lv, ad = Math.abs(d);
    if (ent && (k === 'x' || k === 'y') && typeof L.x === 'number' && typeof L.y === 'number') { /* positions glide; only a large error snaps */
      if (own) { if (ad > 220) { L[k] = tg; NS.corr++; NS.big++; if (NET.cfg.dbg) { const q = NS.bigBy || (NS.bigBy = {}), w = (cx && cx.root) + '.' + (L && L.type || (own ? 'own' : '')) + '.' + k; q[w] = (q[w] || 0) + 1; const lg = NS.bigLog || (NS.bigLog = []); if (lg.length < 14) lg.push([w, Math.round(lv), Math.round(tg), L && L.id, L && L.s, L && L.t !== undefined ? +(+L.t).toFixed(1) : '', Math.round(NS.now)]); } } else if (ad > 90) { L[k] = lv + d * 0.3; NS.corr++; NS.mid++; } /* far off: glide home in a few frames, no jump on screen */ else if (ad > 24 || (ad > 1 && !r && k === 'x' && Math.abs(L.vx || 0) < 5)) L[k] = lv + d * 0.12; }
      else if (ad > 160) { L[k] = tg; NS.corr++; NS.big++; if (NET.cfg.dbg) { const q = NS.bigBy || (NS.bigBy = {}), w = (cx && cx.root) + '.' + (L && L.type || (own ? 'own' : '')) + '.' + k; q[w] = (q[w] || 0) + 1; const lg = NS.bigLog || (NS.bigLog = []); if (lg.length < 14) lg.push([w, Math.round(lv), Math.round(tg), L && L.id, L && L.s, L && L.t !== undefined ? +(+L.t).toFixed(1) : '', Math.round(NS.now)]); } } else if (ad > 64) { L[k] = lv + d * 0.5; NS.corr++; } else if (ad > 0.6) L[k] = lv + d * (M.hold ? 0.08 : 0.3);
      return; }
    if (k === 'hp' && cx.root === 'heroes' && ent && ad > 0.006) return netHp(L, sv, lv, S, M);
    if (cx.hard) { L[k] = tg; M.ag[k] = sv; return; }
    if (ent && (k === 'vx' || k === 'vy')) { if (ad > (own ? 320 : 60)) L[k] = tg; return; }
    if (ad <= (r ? 0.1 + Math.abs(r) * (own ? 0.12 + netRtt() / 1000 : 0.05) : 0.006)) { M.ag[k] = sv; if (M.t[k]) delete M.t[k]; return; }
    if (!own && r) { L[k] = tg; return; } /* a running clock of something the host owns: follow it */
    const ag = M.ag[k];
    if (!own && (ag === undefined || (typeof ag === 'number' && Math.abs(lv - ag) <= 0.006))) { L[k] = tg; M.ag[k] = sv; if (M.t[k]) delete M.t[k]; NS.corr++; return; } /* the host changed it, we had not */
    if (own && ag !== undefined && typeof ag === 'number' && Math.abs(lv - ag) <= 0.006 && Math.abs(sv - ag) > 0.006) { L[k] = tg; M.ag[k] = sv; if (M.t[k]) delete M.t[k]; NS.corr++; return; }
    const t0 = M.t[k] || (M.t[k] = now); if (now - t0 >= netWin(own, cx)) { L[k] = tg; M.ag[k] = sv; delete M.t[k]; NS.corr++; } /* our own guess did not come true */
    return;
  }
  if (lv === sv) { M.ag[k] = sv; if (M.t[k]) delete M.t[k]; return; }
  if (lv !== null && typeof lv === 'object' && !Array.isArray(lv) && Object.getPrototypeOf(lv) !== Object.prototype) return; /* a canvas or the like that only exists here */
  if (k === 'dead' && cx.root === 'ens' && !(cx.hard && !cx.soft)) return netDead(L, sv, lv, S, M);
  if (cx.hard) { L[k] = sv; M.ag[k] = sv; return; }
  if (lv !== null && typeof lv === 'object') { const t0 = M.t[k] || (M.t[k] = now); if (now - t0 >= netWin(own, cx)) { L[k] = sv; M.ag[k] = sv; delete M.t[k]; } return; } /* a reference made here that the host has not (yet): give it a moment */
  const ag = M.ag[k];
  if (own ? (k in M.ag && ag === lv && sv !== ag) : (!(k in M.ag) || ag === lv)) { L[k] = sv; M.ag[k] = sv; if (M.t[k]) delete M.t[k]; NS.corr++; return; }
  const t0 = M.t[k] || (M.t[k] = now); if (now - t0 >= netWin(own, cx)) { L[k] = sv; M.ag[k] = sv; delete M.t[k]; NS.corr++; }
}
/* how long a local guess may stand before the host's word replaces it */
function netWin(own, cx) { return own ? 260 + netRtt() : cx.depth <= 1 ? 500 + netRtt() : 120; }
/* the host says a hero lost health: play the hit here (the guest never decides hits itself), then take the host's number */
function netHp(h, sv, lv, S, M) {
  if (sv < lv - 0.01 && NHK.hurtHero && h.st !== 'dead' && S.f.st !== 'dead') { const h0 = H0, vx = S.f.vx, dir = vx > 0 ? 1 : vx < 0 ? -1 : -(h.face || 1); NET.replay++; try { H0 = h; h.inv = 0; NHK.hurtHero(0.001, dir); } catch (e) { } NET.replay--; H0 = h0; }
  h.hp = sv; M.ag.hp = sv; NS.corr++;
}
/* an enemy died on the host: let it die here with all its effects. One that died only here is brought back after a moment. */
function netDead(e, sv, lv, S, M) {
  const now = NS.now;
  if (sv === true && !lv) { const h0 = H0; NET.replay++; try { if (heroes[0]) H0 = heroes[0]; NHK.kill(e, (S.f.vx > 0 ? 1 : S.f.vx < 0 ? -1 : -(e.face || 1)), false); } catch (er) { } NET.replay--; H0 = h0; e.dead = true; M.ag.dead = true; delete M.t.dead; return; }
  const t0 = M.t.dead || (M.t.dead = now); if (now - t0 > 500 + netRtt()) { e.dead = sv; M.ag.dead = sv; delete M.t.dead; NS.corr++; }
}

/* ---------- input: each player's keys become actions, sent to the other machine and played on its copy of that hero ---------- */
function netKm(i) { let v; try { v = KM[i]; } catch (e) { } return v || {}; }
function netCodes(i, a) { const v = netKm(i)[a] || (a === 'drop' ? (i === 2 ? ['ArrowDown'] : ['KeyS']) : null); return Array.isArray(v) ? v : v ? [v] : []; }
function netActs(code, i) {
  const out = []; if (code === 'Enter' || code === 'NumpadEnter') out.push(11); if (code === 'Tab') out.push(12);
  for (let k = 0; k < 11; k++) if (netCodes(i, NACT[k]).includes(code)) out.push(k);
  return out;
}
/* this player's own layout: the guest plays with the one-player keys, the host with player one's */
function netInputSend() { const G = NET.G, lay = NET.role === 'guest' ? 0 : 1; let h = 0, cu = null; try { cu = charUI || NS.cu; } catch (e) { } if (!NET.open && !netSetOpen() && !cu) for (const c of G.keys) for (const i of netActs(c, lay)) if (i < 11) h |= 1 << i; G.held = h; G.seq = (G.seq + 1) & 65535; netRaw(netEnc(G.seq, h, G.cnt)); }
/* the other player's packet: presses are played at once on their hero, held keys are kept for netHold */
function netRemoteInput(b) {
  const R = NET.R, acts = netStep(R, netDec(b)); R.t = netNow(); NET.rx = R.t;
  if (NET.phase !== 'game') return; const slot = NET.role === 'host' ? 2 : 1;
  try { netHold(); } catch (e) { }
  for (const i of acts) if (i < 11) try { netPressHero(slot, NACT[i]); } catch (e) { }
}
/* play one press on a hero through the game's own press(), whatever menu happens to be open on this machine */
function netPressHero(slot, a) {
  if (state !== 'play' || dlgQ.length) return; const c = netCodes(slot, a)[0]; if (!c) return; const cu = charUI; charUI = null; try { press(c); } finally { charUI = cu; }
}
/* held keys, written into the game's key table every frame. If the other player goes quiet, everything they held is released. */
function netHold() {
  const R = NET.R, live = NET.up && netNow() - R.t < 1200, rh = live ? R.held : 0, rs = NET.role === 'host' ? 2 : 1;
  for (let i = 0; i < 11; i++) { const v = !!(rh >> i & 1); for (const c of netCodes(rs, NACT[i])) keys[c] = v; }
  if (NET.role === 'guest') { const mh = NET.open || netSetOpen() || charUI || NS.cu ? 0 : NET.G.held; for (let i = 0; i < 11; i++) { const v = !!(mh >> i & 1); for (const c of netCodes(2, NACT[i])) keys[c] = v; } }
}
/* the guest's keyboard: its one-player layout drives player two, here at once and on the host a moment later */
function netGuestKey(e, down) {
  const c = e.code; if (['F5', 'F11', 'F12'].includes(c) || e.ctrlKey || e.metaKey) return;
  e.preventDefault(); if (c === 'F2' || c === 'Escape') { if (down && !e.repeat) { if (c === 'Escape' && charUI) try { NHK.charKey('Tab'); } catch (er) { } else if (c === 'Escape' && typeof setShow === 'function') { try { setShow(true, 'pause'); } catch (er) { netView('pause'); } } /* the game's own pause list: egenskaper, kontroller, ljud, bild; the world runs on */ else netView('pause'); } return; }
  const a = netActs(c, 0); if (!a.length || e.repeat) return;
  if (!down) { NET.G.keys.delete(c); netInputSend(); return; }
  NET.G.keys.add(c); for (const i of a) netGuestDo(NACT[i]); netInputSend();
}
function netGuestDo(a) {
  try {
    if (state === 'select') { if (a === 'l' || a === 'r' || a === 'atk' || a === 'ok' || a === 'jump') netSend({ t: 'sel', a }); return; }
    if (state === 'play' && charUI && !dlgQ.length) { if (a === 'char') charKey('Tab'); else if (a === 'ok' || a === 'atk') charKey('Enter'); else if (a === 'drop') charKey('ArrowDown'); else if (a === 'heavy') charKey(netCodes(0, 'heavy')[0] || 'KeyK'); else if (a === 'l' || a === 'r' || a === 'jump') charKey(netCodes(2, a)[0]); return; }
    if (state !== 'play' || dlgQ.length || !alive().length) { if (a === 'ok' || a === 'atk') netSend({ t: 'adv' }); return; }
    if (a === 'ok') return;
    if (a === 'char') { if (heroes[1]) { charUI = { p: 1, c: 0, r: 0 }; try { sfx.ui(); } catch (e) { } } return; }
    const i = NACT.indexOf(a); NET.G.cnt[i] = (NET.G.cnt[i] + 1) & 255; netPressHero(2, a); /* at once on this machine, and counted for the host */
  } catch (e) { }
}
/* the host's keyboard is read by the game as always; here its player-one actions are only counted for the guest */
function netHostKey(e, down) {
  const c = e.code, a = netActs(c, 1); if (!a.length) return;
  if (!down) { NET.G.keys.delete(c); return netInputSend(); } if (e.repeat) return; NET.G.keys.add(c);
  if (state === 'play' && !dlgQ.length && !charUI && !netSetOpen()) for (const i of a) if (i < 11) NET.G.cnt[i] = (NET.G.cnt[i] + 1) & 255;
  netInputSend();
}
/* once a frame during an online game, around the game's own frame */
function netPre() {
  try { netHold(); } catch (e) { }
  if (netGuest() && charUI && charUI.p !== 1 && heroes[1]) charUI.p = 1; /* however the screen was opened, the guest sees its own hero */
  /* online the character screen does not stop the world: the game runs on underneath, with this player's hero standing still */
  NS.cu = null; try { if (charUI && state === 'play' && !dlgQ.length) { NS.cu = charUI; charUI = null; if (NET.role === 'host') for (let i = 0; i < 11; i++) for (const c of netCodes(1, NACT[i])) keys[c] = false; } } catch (e) { }
}
/* the guest's own game may not move the story on by itself: wave, zone, lock, gate and scene are put back to the host's word every frame */
function netPin() {
  try { for (let i = fires.length - 1; i >= 0; i--) { const f = fires[i]; if (!f || typeof f.x !== 'number' || f.x !== f.x) { if (!NET.badFire) try { NET.badFire = JSON.stringify(f) + ' id ' + NS.rev.get(f) + ' sh ' + JSON.stringify((NS.sh.get(NS.rev.get(f)) || {}).f); } catch (e) { NET.badFire = 'x'; } fires.splice(i, 1); } } } catch (e) { } /* a fire still without a place would break the light pass */
  const S = NS.sh.get(NS.rootId); if (!S || S.arr || !T || NS.hard > 0) return; const R = NS.root, f = S.f;
  for (const k in f) { const sv = f[k], t = typeof sv; if (t === 'string') continue; if (t === 'number' && (!Number.isInteger(sv) || S.rate[k])) continue; const lv = R[k]; if (lv !== sv && (lv === null || typeof lv !== 'object' || sv === null)) R[k] = sv; }
  { const sv = f.npc; if (typeof sv === 'string' && sv.charCodeAt(0) === 1 && !R.npc) { const b = NS.bind.get(+sv.slice(1)); if (b) R.npc = b; } } /* the bell-ringer stays as long as the host has him */
  if (typeof f.lock === 'string' && f.lock.charCodeAt(0) === 1) { const A = NS.sh.get(+f.lock.slice(1)); if (A && A.arr && A.f.length === 2) { const l = R.lock; if (!l || l[0] !== A.f[0] || l[1] !== A.f[1]) R.lock = [A.f[0], A.f[1]]; } }
  if ((NS.st === 'play' || NS.st === 'card') && (state === 'play' || state === 'card') && state !== NS.st) state = NS.st;
}
function netPost(now) {
  try { if (NS.cu) { if (!charUI && !dlgQ.length && state === 'play') charUI = NS.cu; NS.cu = null; } } catch (e) { }
  if (NET.role === 'guest') try { netPin(); } catch (e) { }
  if (NET.role === 'host') { try { netHostSnap(now); if (state === 'title') netToLobby(false); } catch (e) { if (NET.errN++ < 10) console.error('net snap', e); } }
  netInd();
}

/* ---------- interface: drawn as pixels on its own 480x270 canvas, in the same stone-and-iron style as the game ---------- */
const NUI = { cv: null, x: null, stone: null, btns: [], hover: '', down: '', focus: '', edit: '', kb: false, cache: new Map(), msg: '', err: '', raf: 0, code: '' };
const NFNT = { A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17], Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14], 4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
  '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8], ':': [0, 12, 12, 0, 12, 12, 0], '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 2, 4, 0, 4], '-': [0, 0, 0, 14, 0, 0, 0], '–': [0, 0, 0, 31, 0, 0, 0], '·': [0, 0, 0, 4, 0, 0, 0], '/': [1, 1, 2, 4, 8, 16, 16], '(': [2, 4, 8, 8, 8, 4, 2], ')': [8, 4, 2, 2, 2, 4, 8], '+': [0, 4, 4, 31, 4, 4, 0], '=': [0, 0, 31, 0, 31, 0, 0], '_': [0, 0, 0, 0, 0, 0, 31], "'": [4, 4, 8, 0, 0, 0, 0], '%': [24, 25, 2, 4, 8, 19, 3], '✓': [0, 1, 2, 20, 8, 0, 0], '←': [0, 4, 8, 31, 8, 4, 0], '→': [0, 4, 2, 31, 2, 4, 0], '↑': [4, 14, 21, 4, 4, 4, 4], '↓': [4, 4, 4, 4, 21, 14, 4], '×': [0, 17, 10, 4, 10, 17, 0], '…': [0, 0, 0, 0, 0, 21, 0], '<': [2, 4, 8, 16, 8, 4, 2], '>': [8, 4, 2, 1, 2, 4, 8], '►': [16, 24, 28, 30, 28, 24, 16], '§': [14, 16, 14, 17, 14, 1, 14], '¨': [10, 0, 0, 0, 0, 0, 0], '´': [2, 4, 0, 0, 0, 0, 0], ' ': [0, 0, 0, 0, 0, 0, 0] };
const NACC = { 'Å': ['A', 4, 10], 'Ä': ['A', 10, 0], 'Ö': ['O', 10, 0], 'É': ['E', 2, 4] };
function netTW(s, sc) { return String(s).length * 6 * (sc || 1) - (sc || 1); }
/* pixel text: x,y is the top left of the capitals (accents sit two pixels above); al 0 left, 1 centre, 2 right */
function netTx(s, x, y, col, sc, al, sh) {
  s = String(s).toUpperCase(); sc = sc || 1; if (sh === undefined) sh = '#050308'; const key = s + '|' + col + '|' + sc + '|' + sh; let c = NUI.cache.get(key);
  if (!c) { if (NUI.cache.size > 500) NUI.cache.clear(); c = document.createElement('canvas'); c.width = Math.max(1, s.length * 6 * sc + sc); c.height = 10 * sc + sc; const k = c.getContext('2d');
    for (const [o, cl] of [[sc, sh], [0, col]]) { if (!cl) continue; k.fillStyle = cl; [...s].forEach((ch, i) => { const ac = NACC[ch], gl = NFNT[ac ? ac[0] : ch] || NFNT['?']; for (let r = 0; r < 7; r++) for (let b = 0; b < 5; b++) if (gl[r] >> (4 - b) & 1) k.fillRect((i * 6 + b) * sc + o, (r + 2) * sc + o, sc, sc); if (ac) for (let r = 0; r < 2; r++) for (let b = 0; b < 5; b++) if (ac[r + 1] >> (4 - b) & 1) k.fillRect((i * 6 + b) * sc + o, r * sc + o, sc, sc); }); }
    NUI.cache.set(key, c); }
  const w = netTW(s, sc); NUI.x.drawImage(c, Math.round(al === 1 ? x - w / 2 : al === 2 ? x - w : x), Math.round(y - 2 * sc)); return w;
}
function netWrap(s, n) { const out = []; let l = ''; for (const w of String(s).split(/\s+/)) { if (l && (l + ' ' + w).length > n) { out.push(l); l = w; } else l = l ? l + ' ' + w : w; } if (l) out.push(l); return out; }
function netRc(x, y, w, h, c) { NUI.x.fillStyle = c; NUI.x.fillRect(x, y, w, h); }
function netStoneInit() {
  const c = NUI.stone = document.createElement('canvas'); c.width = NUI.W + 260; c.height = NUI.H + 130; const k = c.getContext('2d'), SW = c.width, SH = c.height; let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  k.fillStyle = '#0c0a10'; k.fillRect(0, 0, SW, SH);
  for (let row = 0; row * 14 < SH; row++) for (let x0 = -(row % 2) * 17; x0 < SW; ) { const w = 26 + Math.floor(rn() * 14), v = 20 + Math.floor(rn() * 9), y = row * 14; k.fillStyle = `rgb(${v + 3},${v},${v + 6})`; k.fillRect(x0, y, w - 1, 13); k.fillStyle = `rgb(${v + 12},${v + 8},${v + 14})`; k.fillRect(x0, y, w - 1, 1); k.fillStyle = `rgb(${v - 7},${v - 8},${v - 3})`; k.fillRect(x0, y + 12, w - 1, 1); for (let i = 0; i < 7; i++) { k.fillStyle = rn() < 0.5 ? 'rgba(0,0,0,0.25)' : 'rgba(120,110,130,0.10)'; k.fillRect(x0 + Math.floor(rn() * (w - 2)), y + 1 + Math.floor(rn() * 11), 1 + Math.floor(rn() * 2), 1); } x0 += w; }
}
/* bevelled iron frame over stone; kind: 0 raised panel, 1 sunken well */
function netFrame(x, y, w, h, kind, tint) {
  const k = NUI.x; if (!NUI.stone) netStoneInit(); k.drawImage(NUI.stone, ((x % 240) + 240) % 240, ((y % 120) + 120) % 120, w, h, x, y, w, h); if (kind || tint) netRc(x, y, w, h, tint || 'rgba(2,1,4,0.55)');
  const hi = kind ? '#08060a' : '#7a7480', lo = kind ? '#5a5560' : '#121016', md = '#2e2a34';
  netRc(x - 1, y - 1, w + 2, 1, '#000'); netRc(x - 1, y + h, w + 2, 1, '#000'); netRc(x - 1, y, 1, h, '#000'); netRc(x + w, y, 1, h, '#000');
  netRc(x, y, w, 1, hi); netRc(x, y, 1, h, hi); netRc(x, y + h - 1, w, 1, lo); netRc(x + w - 1, y, 1, h, lo);
  if (!kind) { netRc(x + 1, y + 1, w - 2, 1, md); netRc(x + 1, y + 1, 1, h - 2, md); netRc(x + 1, y + h - 2, w - 2, 1, '#060508'); netRc(x + w - 2, y + 1, 1, h - 2, '#060508'); }
}
function netRivets(x, y, w, h) { for (const [a, b] of [[x + 4, y + 4], [x + w - 7, y + 4], [x + 4, y + h - 7], [x + w - 7, y + h - 7]]) { netRc(a, b, 3, 3, '#08060a'); netRc(a, b, 2, 2, '#9a94a0'); netRc(a, b, 1, 1, '#e8e0e8'); } }
function netPanel(x, y, w, h, title, sub) {
  netRc(x + 3, y + 4, w, h, 'rgba(0,0,0,0.6)'); netFrame(x, y, w, h, 0); netRc(x + 3, y + 3, w - 6, 1, '#7a5a20'); netRc(x + 3, y + h - 4, w - 6, 1, '#3a2a10'); netRc(x + 3, y + 3, 1, h - 6, '#7a5a20'); netRc(x + w - 4, y + 3, 1, h - 6, '#3a2a10'); netRivets(x + 2, y + 2, w - 4, h - 4);
  if (title) { netTx(title, x + 14, y + 11, '#f0c868', 2, 0, '#3a0608'); if (sub) netTx(sub, x + w - 14, y + 15, '#8a7a80', 1, 2); netRc(x + 10, y + 29, w - 20, 1, '#08060a'); netRc(x + 10, y + 30, w - 20, 1, '#4a4450'); }
}
/* a button: registered for the mouse and the keyboard, drawn in its current state. o: pri, off, on, sc, sub */
function netBtn(id, label, x, y, w, h, o) {
  o = o || {}; const off = !!o.off, hov = !off && NUI.hover === id, dn = !off && NUI.down === id && hov, foc = !off && NUI.focus === id && NUI.kb, sc = o.sc || 1, t = netNow() / 1000;
  NUI.btns.push({ id, x, y, w, h, off }); const k = NUI.x;
  let fill, top, bot, tx;
  if (off) { fill = '#15131a'; top = '#24212a'; bot = '#0a090c'; tx = '#4a454e'; }
  else if (o.on) { const p = 0.5 + 0.5 * Math.sin(t * 5); fill = p > 0.5 ? '#1f5a1c' : '#1a4c18'; top = '#7ae060'; bot = '#0a2a0a'; tx = '#e8ffc8'; }
  else if (o.pri) { fill = hov || foc ? '#8a1820' : '#5e1018'; top = '#d04048'; bot = '#28040a'; tx = '#ffe6a0'; }
  else { fill = hov || foc ? '#3c2a30' : '#26202a'; top = '#6a6470'; bot = '#0c0a0e'; tx = hov || foc ? '#ffe6a0' : '#d8c8a8'; }
  netRc(x - 1, y - 1, w + 2, h + 2, '#000'); netRc(x, y, w, h, fill);
  if (dn) { netRc(x, y, w, 1, bot); netRc(x, y, 1, h, bot); netRc(x, y + h - 1, w, 1, top); netRc(x + w - 1, y, 1, h, top); }
  else { netRc(x, y, w, 1, top); netRc(x, y, 1, h, top); netRc(x, y + h - 1, w, 1, bot); netRc(x + w - 1, y, 1, h, bot); if (!off) netRc(x + 1, y + h - 2, w - 2, 1, 'rgba(0,0,0,0.35)'); }
  if ((hov || foc) && !off) { k.strokeStyle = '#e8b848'; k.lineWidth = 1; k.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3); }
  const d = dn ? 1 : 0, ty = o.sub ? y + 5 : y + Math.floor((h - 7 * sc) / 2);
  netTx(label, x + w / 2 + d, ty + d, tx, sc, 1, off ? '' : '#050308'); if (o.sub) netTx(o.sub, x + w / 2 + d, y + h - 12 + d, off ? '#3a363e' : o.pri ? '#e0a8a0' : '#8a7a80', 1, 1, '');
  if (foc && Math.floor(t * 3) % 2) { netTx('►', x - 9, y + Math.floor(h / 2) - 3, '#ffd060', 1); }
}
function netField(id, val, x, y, w, h, sc, ph) {
  const ed = NUI.edit === id, hov = NUI.hover === id, foc = NUI.focus === id && NUI.kb; NUI.btns.push({ id, x, y, w, h, off: false });
  netFrame(x, y, w, h, 1, ed ? 'rgba(40,6,10,0.75)' : 'rgba(2,1,4,0.7)'); if (ed || hov || foc) { NUI.x.strokeStyle = ed ? '#ffd060' : '#b08830'; NUI.x.lineWidth = 1; NUI.x.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3); }
  const ty = y + Math.floor((h - 7 * sc) / 2); const tw = val ? netTx(val, x + 5, ty, '#ffe6a0', sc) : (ph && !ed ? netTx(ph, x + 5, ty, '#5a5058', sc, 0, '') : 0);
  if (ed && Math.floor(netNow() / 350) % 2) netRc(x + 5 + (val ? tw + sc : 0), ty, sc, 7 * sc, '#ffd060');
}
function netLamp(x, y, col) { const C = { g: ['#1a5a18', '#5ae048', '#d8ffc8'], a: ['#6a4208', '#f0a830', '#fff0c0'], r: ['#5a0c10', '#e03030', '#ffc8c0'], o: ['#1a181c', '#3a363e', '#5a5660'] }[col]; netRc(x + 1, y, 3, 5, C[0]); netRc(x, y + 1, 5, 3, C[0]); netRc(x + 1, y + 1, 3, 3, C[1]); netRc(x + 1, y + 1, 1, 1, C[2]); }
function netBars(x, y, ping) { const n = ping < 0 ? 0 : ping < 45 ? 4 : ping < 90 ? 3 : ping < 160 ? 2 : 1, c = n >= 3 ? '#5ae048' : n === 2 ? '#f0a830' : '#e03030'; for (let i = 0; i < 4; i++) { const h = 2 + i * 2; netRc(x + i * 4, y + 8 - h, 3, h, i < n ? c : '#2a262e'); netRc(x + i * 4, y + 8 - h, 3, 1, i < n ? '#ffffff55' : '#3a363e'); } }
/* a small heraldic shield: sword for the host, hammer for the guest, a dim blank for an empty seat */
function netCrest(x, y, i, on) {
  const A = on ? (i ? ['#c8963c', '#6a4a14', '#2a2238', '#f0d890'] : ['#b02028', '#5a0c10', '#2a1216', '#f0d0c0']) : ['#3a363e', '#1c1a20', '#141218', '#4a454e'];
  for (let r = 0; r < 30; r++) { const half = r < 18 ? 13 : Math.max(1, Math.round(13 - (r - 18) * 1.1)); netRc(x + 14 - half, y + r, half * 2, 1, r < 2 ? A[0] : A[2]); netRc(x + 14 - half, y + r, 1, 1, A[0]); netRc(x + 13 + half, y + r, 1, 1, A[1]); }
  netRc(x + 1, y, 26, 1, A[0]); netRc(x + 2, y + 2, 24, 1, A[1]);
  if (!on) { netTx('?', x + 14, y + 10, A[3], 2, 1, ''); return; }
  if (!i) { netRc(x + 13, y + 5, 2, 17, A[3]); netRc(x + 13, y + 4, 1, 1, A[3]); netRc(x + 9, y + 18, 10, 2, A[0]); netRc(x + 13, y + 20, 2, 5, A[1]); netRc(x + 12, y + 25, 4, 2, A[0]); }
  else { netRc(x + 8, y + 6, 12, 7, A[3]); netRc(x + 8, y + 6, 12, 1, '#fff8e0'); netRc(x + 8, y + 12, 12, 1, A[1]); netRc(x + 13, y + 13, 2, 12, A[0]); netRc(x + 12, y + 24, 4, 2, A[1]); }
}
function netBubble(x, y, s) { const w = netTW(s, 1) + 10; x = Math.min(x, 470 - w); netRc(x - 1, y - 1, w + 2, 15, '#000'); netRc(x, y, w, 13, '#e8dcc0'); netRc(x, y, w, 1, '#fff8e8'); netRc(x, y + 12, w, 1, '#a89878'); netRc(x + 8, y + 13, 5, 1, '#000'); netRc(x + 9, y + 13, 3, 1, '#e8dcc0'); netRc(x + 9, y + 14, 3, 1, '#000'); netRc(x + 10, y + 14, 1, 1, '#e8dcc0'); netTx(s, x + 5, y + 3, '#2a1014', 1, 0, ''); }
function netNote() { return ['BÅDA DATORERNA KÖR SPELET – INGEN VIDEO SKICKAS.', 'SYNKAT: HJÄLTAR, MONSTER, BOSSAR, XP, TALANGER.', 'FÖRMEDLINGEN (PEERJS) FÅR BARA SE RUMSKODEN.', 'MOBIL-, SKOL- OCH FÖRETAGSNÄT KAN STOPPA DET.']; }
function netLegendLines() {
  let km; try { km = KM[0]; } catch (e) { return []; } const k = a => { const v = km[a]; return (Array.isArray(v) ? v : [v]).filter(Boolean).slice(0, 2).map(netKeyName).join('/'); };
  return [`GÅ ${k('l')} ${k('r')} · HOPPA ${k('jump')} · NER ${k('drop') || 'S'}`, `HUGG ${k('atk')} · TUNGT ${k('heavy')} · RULLA ${k('roll')} · RUNBULT ${k('cast')} · RUNSTÖT ${k('burst')}`, `FÖRMÅGOR ${k('sk1')} ${k('sk2')} · ENTER FORTSÄTT · TAB EGENSKAPER · F2 MENY`];
}
function netStatus() {
  const host = NET.role === 'host', me = netMe();
  if (host && !NET.broker) return ['FÖRMEDLINGSTJÄNSTEN TAPPADES – INGEN NY KAN GÅ MED JUST NU', 1];
  if (!NET.up) return [host ? 'VÄNTAR PÅ MEDSPELARE – GE DEM KODEN ELLER LÄNKEN' : 'ANSLUTER …', 0];
  if (!NET.ready[me]) return [NET.ready[1 - me] ? NET.names[1 - me] + ' ÄR REDO – TRYCK REDO NÄR DU ÄR KLAR' : 'TRYCK REDO NÄR DU ÄR KLAR', 0];
  if (!NET.ready[1 - me]) return ['VÄNTAR PÅ ATT ' + NET.names[1 - me] + ' SKA TRYCKA REDO', 0];
  return [host ? 'BÅDA ÄR REDO – STARTA SPELET' : 'BÅDA ÄR REDO – VÄNTAR PÅ ATT VÄRDEN STARTAR SPELET', 2];
}
function netDraw() {
  const k = NUI.x, v = NET.view; if (!k) return; NUI.btns = []; const CW = NUI.W, CH = NUI.H, OX = NUI.ox, OY = NUI.oy; k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, CW, CH); netRc(0, 0, CW, CH, 'rgba(3,2,6,0.82)'); k.setTransform(1, 0, 0, 1, OX, OY); /* the layout is 480 x 270, centred on the game's own frame; the lobby panel itself reaches the edges */ const now = netNow();
  if (v === 'lobby') {
    const host = NET.role === 'host', me = netMe();
    netPanel(8 - OX, 5 - OY, CW - 16, CH - 10, 'LOBBY', 'ASKFALL ONLINE · TVÅ SPELARE');
    netFrame(20, 39, 150, 40, 1); netTx('RUMSKOD', 26, 44, '#d03038', 1); netTx(NET.code, 95, 53, '#ffe6a0', 3, 1, '#5a0c10');
    netBtn('cpc', NUI.copied === 'cpc' && now - NUI.copyT < 1500 ? 'KOPIERAD ✓' : 'KOPIERA KOD', 180, 39, 136, 18); netBtn('cpl', NUI.copied === 'cpl' && now - NUI.copyT < 1500 ? 'KOPIERAD ✓' : 'KOPIERA LÄNK', 324, 39, 136, 18);
    netTx(host ? 'GE KODEN ELLER LÄNKEN TILL DIN MEDSPELARE' : 'DU ÄR GÄST HOS ' + NET.names[0], 320, 66, '#9a8a8e', 1, 1);
    for (const i of [0, 1]) {
      const x = i ? 246 : 20, y = 86, w = 214, h = 92, here = i === me || NET.up, rd = here && NET.ready[i];
      netFrame(x, y, w, h, 0, here ? (rd ? 'rgba(20,60,16,0.28)' : 'rgba(60,10,16,0.22)') : 'rgba(0,0,0,0.5)'); netRc(x + 2, y + 2, w - 4, 13, here ? '#1c1218' : '#121014'); netRc(x + 2, y + 15, w - 4, 1, '#08060a');
      netTx('SPELARE ' + (i + 1) + (i ? '' : ' · VÄRD'), x + 8, y + 5, here ? '#e04048' : '#5a5058', 1); if (i === me) netTx('DU', x + w - 8, y + 5, '#ffd060', 1, 2);
      netCrest(x + 9, y + 21, i, here);
      if (here) {
        netTx(NET.names[i], x + 46, y + 22, '#f8e0a0', 2, 0, '#3a0608');
        netLamp(x + 46, y + 43, 'g'); netTx('ANSLUTEN', x + 55, y + 42, '#8ad078', 1);
        if (i === me) netTx('DENNA DATOR', x + 120, y + 42, '#6a6068', 1); else { netBars(x + 120, y + 40, NET.ping); netTx((NET.ping < 0 ? '– MS' : Math.round(NET.ping) + ' MS') + (NET.st.path === 'VIA RELÄ' ? ' RELÄ' : ''), x + 140, y + 42, '#b8a890', 1); }
        if (i !== me && NET.peerHid) netTx('FLIKEN ÄR DOLD', x + 46, y + 54, '#f0a830', 1);
      } else {
        netTx('TOM PLATS', x + 46, y + 22, '#5a5058', 2, 0, ''); netLamp(x + 46, y + 43, Math.floor(now / 500) % 2 ? 'a' : 'o'); netTx('VÄNTAR PÅ MEDSPELARE', x + 55, y + 42, '#c89838', 1);
      }
      const by = y + 66; netRc(x + 5, by - 1, w - 10, 22, '#000');
      if (rd) { const p = 0.5 + 0.5 * Math.sin(now / 160); netRc(x + 6, by, w - 12, 20, p > 0.5 ? '#236a1e' : '#1e5c1a'); netRc(x + 6, by, w - 12, 1, '#8af070'); netRc(x + 6, by + 19, w - 12, 1, '#0a2a0a'); netTx('✓ REDO', x + w / 2, by + 3, '#f0ffd8', 2, 1, '#0a2a0a'); }
      else { netRc(x + 6, by, w - 12, 20, '#141216'); netRc(x + 6, by, w - 12, 1, '#08060a'); netRc(x + 6, by + 19, w - 12, 1, '#2e2a34'); if (here) netTx('INTE REDO', x + w / 2, by + 3, '#5a5560', 2, 1, ''); }
      if (here && NET.emo[i] && now - NET.emoT[i] < 4500) netBubble(x + 110, y - 6, NET.emo[i]);
    }
    netTx('DITT NAMN', 20, 189, '#9a8a8e', 1); netField('f:name', NUI.edit === 'f:name' ? NUI.nameBuf : NET.names[me], 80, 184, 92, 17, 1);
    let ex = 184; NEMO.forEach((t, i) => { const w = netTW(t, 1) + 14; netBtn('emo' + i, t, ex, 184, w, 17); ex += w + 5; });
    const st = netStatus(); netFrame(20, 207, 440, 15, 1); netLamp(26, 212, st[1] === 1 ? 'r' : st[1] === 2 ? 'g' : (Math.floor(now / 500) % 2 ? 'a' : 'o')); netTx(st[0], 240, 211, st[1] === 1 ? '#ff7a5a' : st[1] === 2 ? '#a8f088' : '#f0c868', 1, 1);
    netBtn('leave', 'LÄMNA', 20, 228, 70, 24);
    if (host) { netBtn('ready', NET.ready[me] ? '✓ REDO' : 'REDO', 190, 228, 94, 24, { sc: 2, on: NET.ready[me], pri: !NET.ready[me] }); netBtn('start', 'STARTA SPELET', 292, 228, 168, 24, { sc: 2, pri: true, off: !(NET.up && NET.ready[0] && NET.ready[1]) }); }
    else netBtn('ready', NET.ready[me] ? '✓ REDO' : 'REDO', 292, 228, 168, 24, { sc: 2, on: NET.ready[me], pri: !NET.ready[me] });
    if (!host) { netTx('R REDO · ESC LÄMNA', 190, 232, '#6a6068', 1, 1, ''); netTx('SPELET KÖRS PÅ DIN EGEN DATOR', 190, 243, '#6a6068', 1, 1, ''); }
    return;
  }
  /* the smaller dialogs */
  const big = (id, label, y, o) => netBtn(id, label, 90, y, 300, o && o.sub ? 32 : 24, Object.assign({ sc: 2 }, o));
  if (v === 'menu') {
    netPanel(70, 28, 340, 214, 'SPELA ONLINE', 'TVÅ SPELARE'); netTx('VAR OCH EN VID SIN EGEN DATOR', 240, 66, '#9a8a8e', 1, 1);
    big('host', 'SKAPA SPEL', 82, { pri: true, sub: 'DU BLIR VÄRD OCH FÅR EN RUMSKOD ATT DELA' }); big('join', 'GÅ MED', 122, { sub: 'SKRIV KODEN DU HAR FÅTT AV VÄRDEN' });
    netNote().forEach((l, i) => netTx(l, 240, 161 + i * 11, '#6a6068', 1, 1, '')); netBtn('x', 'STÄNG', 300, 208, 90, 22);
  } else if (v === 'join') {
    netPanel(70, 50, 340, 170, 'GÅ MED', 'RUMSKOD'); netTx('SKRIV DE FEM BOKSTÄVERNA SOM VÄRDEN SER I SIN LOBBY', 240, 88, '#9a8a8e', 1, 1);
    NUI.btns.push({ id: 'f:code', x: 150, y: 102, w: 180, h: 40, off: false });
    for (let i = 0; i < 5; i++) { const x = 153 + i * 36, ch = NUI.code[i]; netFrame(x, 102, 30, 40, 1, 'rgba(30,5,8,0.75)'); if (ch) netTx(ch, x + 15, 108, '#ffe6a0', 4, 1, '#5a0c10'); else if (i === NUI.code.length && Math.floor(now / 350) % 2) netRc(x + 6, 136, 18, 2, '#ffd060'); }
    netWrap(NUI.err || '', 52).slice(0, 2).forEach((l, i) => netTx(l, 240, 152 + i * 11, '#ff7a5a', 1, 1));
    netBtn('back', 'TILLBAKA', 90, 184, 100, 24); netBtn('dojoin', 'GÅ MED', 230, 184, 160, 24, { sc: 2, pri: true, off: NUI.code.length !== 5 });
  } else if (v === 'busy') {
    netPanel(70, 70, 340, 130, 'ANSLUTER', NET.code ? 'RUM ' + NET.code : ''); const d = '.'.repeat(1 + Math.floor(now / 400) % 3);
    netWrap(NUI.msg, 50).forEach((l, i) => netTx(l, 240, 116 + i * 12, '#f0e0c0', 1, 1)); netTx('DET BRUKAR TA NÅGRA SEKUNDER ' + d.padEnd(3, ' '), 240, 144, '#8a7a80', 1, 1); netLamp(96, 115, Math.floor(now / 300) % 2 ? 'a' : 'o');
    netBtn('leave', 'AVBRYT', 300, 166, 90, 22);
  } else if (v === 'msg') {
    const L = netWrap(NUI.msg, 50), h = 96 + L.length * 12, y = Math.round(135 - h / 2); netPanel(70, y, 340, h, 'ONLINE', '');
    L.forEach((l, i) => netTx(l, 240, y + 44 + i * 12, '#f0e0c0', 1, 1));
    if (NET.pre) netBtn('retry', 'FÖRSÖK IGEN', 170, y + h - 36, 120, 22); netBtn('menu', 'OK', 300, y + h - 36, 90, 22, { pri: true });
  } else if (v === 'pause') {
    const host = NET.role === 'host';
    const SL = netStatLines(); if (host) { netPanel(-50, 24, 580, 222, 'ONLINE', 'SPELET FORTSÄTTER'); big('resume', 'FORTSÄTT SPELA', 60, { pri: true }); big('tolobby', 'TILL LOBBYN', 90, { sub: 'AVBRYTER SPELET FÖR ER BÅDA' }); big('leave', 'AVSLUTA ONLINE', 128, { sub: 'MEDSPELAREN KOPPLAS BORT · SPELET FORTSÄTTER HÄR' }); netTx('MÄTVÄRDEN', 240, 172, '#d03038', 1, 1); SL.forEach((l, i) => netTx(l, 240, 185 + i * 12, '#b8a890', 1, 1)); netTx('BÅDA DATORERNA KÖR SPELET · VÄRDEN AVGÖR', 240, 213, '#8a7a80', 1, 1); netBtn('set', 'TANGENTER', 296, 224, 100, 16); }
    else { netPanel(-50, 14, 580, 246, 'ONLINE', 'GÄST HOS ' + NET.names[0]); big('resume', 'FORTSÄTT SPELA', 50, { pri: true }); big('leave', 'LÄMNA SPELET', 80); netTx('DINA TANGENTER', 240, 116, '#d03038', 1, 1); netLegendLines().forEach((l, i) => netTx(l, 240, 129 + i * 12, '#b8a890', 1, 1)); netTx('TAB: DINA EGNA EGENSKAPER OCH TALANGER (MUS ELLER TANGENTER)', 240, 167, '#8a7a80', 1, 1); netTx('MÄTVÄRDEN', 240, 190, '#d03038', 1, 1); SL.forEach((l, i) => netTx(l, 240, 203 + i * 12, '#b8a890', 1, 1)); netBtn('set', 'TANGENTER', 296, 234, 100, 16); }
  }
}
function netLoop() { NUI.raf = 0; if (!NET.open) return; try { netDraw(); } catch (e) { } NUI.raf = requestAnimationFrame(netLoop); }
function netShow(v) {
  NET.open = v; NET.el.classList.toggle('hide', !v); if (v) try { for (const k in keys) keys[k] = false; } catch (e) { }
  if (!v) { NET.view = ''; NUI.edit = ''; } else if (!NUI.raf) NUI.raf = requestAnimationFrame(netLoop); netTitleBtn(); netInd(true);
}
function netBusy(t) { NUI.msg = t; }
function netView(v, msg, err) {
  NET.view = v; NUI.msg = msg || ''; NUI.err = err || ''; NUI.edit = ''; NUI.hover = ''; NUI.down = '';
  NUI.focus = { menu: 'host', join: 'dojoin', busy: 'leave', msg: 'menu', pause: 'resume', lobby: 'ready' }[v] || '';
  if (v === 'join') { NUI.code = netCodeOk(NET.pre) || NUI.code || ''; NUI.edit = 'f:code'; }
  if (!NET.open) netShow(true); NET.view = v; try { netDraw(); } catch (e) { }
}
function netLobbyUpd() { }
function netCopy(text, id) { const done = () => { NUI.copied = id; NUI.copyT = netNow(); }; try { navigator.clipboard.writeText(text).then(done, () => netCopy2(text, done)); } catch (e) { netCopy2(text, done); } }
function netCopy2(text, done) { try { const i = document.createElement('textarea'); i.value = text; i.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0'; document.body.appendChild(i); i.select(); const ok = document.execCommand('copy'); i.remove(); if (ok) done(); } catch (e) { } }
function netNameEnd(save) { if (NUI.edit !== 'f:name') return; NUI.edit = ''; if (!save) return; const me = netMe(), n = netName(NUI.nameBuf, me ? 'SPELARE 2' : 'SPELARE 1'); NET.names[me] = n; netLs('name', n); netSend({ t: 'name', name: n }); }
function netClick(b) {
  const me = netMe(); if (b !== 'f:name') netNameEnd(true); netBeep(false);
  if (b === 'f:name') { if (NUI.edit !== b) { NUI.edit = b; NUI.nameBuf = NET.names[me]; } return; }
  if (b === 'f:code') { NUI.edit = b; return; }
  if (b === 'x') return netShow(false);
  if (b === 'host') return netHost();
  if (b === 'join') { NUI.code = ''; NET.pre = ''; return netView('join'); }
  if (b === 'dojoin') { NET.retry = 0; NET.pre = NUI.code; return netJoin(NUI.code); }
  if (b === 'retry') { const c = NET.pre; NET.retry = 0; return c ? netJoin(c) : netView('menu'); }
  if (b === 'back' || b === 'menu') { NET.pre = ''; NUI.code = ''; return netView('menu'); }
  if (b === 'leave') { const g = NET.phase === 'game' && NET.role === 'host'; netLeave(); return g ? netShow(false) : netView('menu'); }
  if (b === 'resume') return netShow(false);
  if (b === 'set') { netShow(false); try { setShow(true); } catch (e) { } return; } /* this player's own key bindings; the game runs on meanwhile */
  if (b === 'tolobby') return netToLobby(true);

  if (b === 'cpc') return netCopy(NET.code, b);
  if (b === 'cpl') return netCopy(netLink(), b);
  if (b === 'ready') { NET.ready[me] = !NET.ready[me]; netSend({ t: 'ready', r: NET.ready[me] }); netBeep(NET.ready[me]); if (NET.ready[me] && NET.role === 'host') NUI.focus = 'start'; return; }
  if (b === 'start') return netStart();
  if (/^emo\d$/.test(b)) { const i = +b[3]; NET.emo[me] = NEMO[i]; NET.emoT[me] = netNow(); netSend({ t: 'emo', i }); return; }
}
function netNav(d) { const L = NUI.btns.filter(b => !b.off); if (!L.length) return; let i = L.findIndex(b => b.id === NUI.focus); i = i < 0 ? 0 : (i + d + L.length) % L.length; NUI.focus = L[i].id; NUI.kb = true; netBeep(false); }
function netPanelKey(e) {
  const c = e.code, v = NET.view; if (!['F5', 'F11', 'F12'].includes(c) && !e.ctrlKey && !e.metaKey) e.preventDefault(); else return;
  const ent = c === 'Enter' || c === 'NumpadEnter';
  if (NUI.edit === 'f:name') { if (ent || c === 'Tab') netNameEnd(true); else if (c === 'Escape') netNameEnd(false); else if (c === 'Backspace') NUI.nameBuf = NUI.nameBuf.slice(0, -1); else if (e.key && e.key.length === 1 && NUI.nameBuf.length < 12) { const ch = e.key.toUpperCase(); if (/[A-ZÅÄÖ0-9 _\-]/.test(ch)) NUI.nameBuf += ch; } return; }
  if (v === 'join' && !e.repeat) { if (c === 'Backspace') { NUI.code = NUI.code.slice(0, -1); NUI.err = ''; return; } if (e.key && e.key.length === 1 && /[a-zA-Z]/.test(e.key)) { if (NUI.code.length < 5) NUI.code += e.key.toUpperCase(); NUI.err = ''; NUI.focus = 'dojoin'; return; } if (ent && NUI.code.length === 5 && (!NUI.kb || NUI.focus === 'dojoin' || NUI.focus === 'f:code')) return netClick('dojoin'); }
  if (c === 'ArrowDown' || c === 'ArrowRight' || (c === 'Tab' && !e.shiftKey)) return netNav(1); if (c === 'ArrowUp' || c === 'ArrowLeft' || c === 'Tab') return netNav(-1);
  if (e.repeat) return;
  if (c === 'Escape') { if (v === 'menu') netShow(false); else if (v === 'join' || v === 'msg') netClick('menu'); else if (v === 'pause') netShow(false); else if (v === 'lobby') { if (NUI.focus === 'leave' && NUI.kb) netClick('leave'); else { NUI.focus = 'leave'; NUI.kb = true; } } return; }
  if (ent || c === 'Space') { const b = NUI.btns.find(x => x.id === NUI.focus && !x.off); if (b) netClick(b.id); else if (v === 'lobby' && ent && NET.role === 'host') netStart(); return; }
  if (v === 'menu') { if (c === 'KeyS' || c === 'Digit1') netClick('host'); else if (c === 'KeyG' || c === 'Digit2') netClick('join'); }
  else if (v === 'lobby' && c === 'KeyR') netClick('ready');
}
function netHit(e) { const r = NUI.cv.getBoundingClientRect(); if (!r.width) return null; const x = (e.clientX - r.left) / r.width * NUI.W - NUI.ox, y = (e.clientY - r.top) / r.height * NUI.H - NUI.oy; for (let i = NUI.btns.length - 1; i >= 0; i--) { const b = NUI.btns[i]; if (!b.off && x >= b.x - 1 && x < b.x + b.w + 1 && y >= b.y - 1 && y < b.y + b.h + 1) return b; } return null; }
/* small pixel plates outside the panel: the title button, the in-game indicator and the key legend */
function netMini(id, w, h, css) { const c = document.createElement('canvas'); c.id = id; c.width = w; c.height = h; c.className = 'ov hide'; c.style.cssText = css + `;width:${w / NUI.W * 100}%;height:${h / NUI.H * 100}%`; ($('stage') || document.body).appendChild(c); return c; }
function netOn(c, fn) { const cv0 = NUI.cv, x0 = NUI.x; NUI.x = c.getContext('2d'); NUI.x.clearRect(0, 0, c.width, c.height); try { fn(); } finally { NUI.x = x0; } }
function netTitleBtn() { }
function netToast(lines, ms) { let t = NET.toast; if (!t) t = NET.toast = netMini('nettoast', 400, 50, 'left:' + ((NUI.W - 400) / 2 / NUI.W * 100) + '%;bottom:2%;pointer-events:none;z-index:8;transition:opacity .8s'); netOn(t, () => { netFrame(1, 1, 398, 48, 0, 'rgba(2,1,4,0.6)'); netTx('DINA TANGENTER', 200, 5, '#d03038', 1, 1); lines.forEach((l, i) => netTx(l, 200, 16 + i * 11, '#d8c8a8', 1, 1)); }); t.classList.remove('hide'); t.style.opacity = 1; clearTimeout(NET.toT); NET.toT = setTimeout(() => { t.style.opacity = 0; NET.toT = setTimeout(() => t.classList.add('hide'), 900); }, ms); }
/* small indicator at the top during play: connection lamp, the other player's name, ping, how to open the menu */
function netInd(force) {
  const e = NET.ind; if (!e) return; const now = netNow(); if (!force && now - NET.indT < 500) return; NET.indT = now;
  let show = NET.on && NET.phase === 'game' && !NET.open; try { if (ST.rd.id && state === 'play') show = false; } catch (er) { } /* a found-text plate uses the top centre */ e.classList.toggle('hide', !show); if (!show) return;
  const p = Math.round(NET.ping), host = NET.role === 'host', gone = host && !NET.up, blink = Math.floor(now / 500) % 2;
  const s = gone ? `MEDSPELAREN ÄR BORTA · KOD ${NET.code} GÄLLER` : `${NET.names[host ? 1 : 0]} · ${p < 0 ? '–' : p} MS${NET.st.path === 'VIA RELÄ' ? ' · VIA RELÄ' : ''}${NET.peerHid ? (host ? ' · HENS FLIK ÄR DOLD' : ' · VÄRDENS FLIK ÄR DOLD') : ''}${host && document.hidden ? ' · DIN FLIK ÄR DOLD' : ''} · F2 MENY`, sig = s + (gone || NET.peerHid ? blink : '');
  if (sig === NET.indH) return; NET.indH = sig; NET.indS = s; const w = netTW(s, 1) + 20; if (e.width !== w) { e.width = w; e.style.width = w / NUI.W * 100 + '%'; }
  netOn(e, () => { netRc(0, 0, w, 13, 'rgba(3,2,6,0.78)'); netRc(0, 12, w, 1, '#3a2a30'); netLamp(4, 4, gone ? (blink ? 'r' : 'o') : p < 0 || p > 160 ? 'r' : p > 90 || NET.peerHid ? 'a' : 'g'); netTx(s, 13, 3, gone || NET.peerHid ? '#ffb080' : '#c8b8a0', 1); });
}


/* ---------- wiring: everything below is a pass-through until the panel is used ---------- */
{
  const css = document.createElement('style'); css.textContent = '#net{inset:0;z-index:13;pointer-events:auto;cursor:default}#net.hide,#netbtn.hide,#netind.hide,#nettoast.hide{display:none}' +
    '#netcv,#netbtn,#netind,#nettoast{image-rendering:pixelated;image-rendering:crisp-edges;background:none}#netcv{position:absolute;left:0;top:0;width:100%;height:100%}' +
    '#netbtn,#netind{pointer-events:auto;cursor:pointer}';
  document.head.appendChild(css); const st = $('stage') || document.body;
  const el = NET.el = document.createElement('div'); el.id = 'net'; el.className = 'ov hide'; st.appendChild(el);
  const uc = NUI.cv = document.createElement('canvas'); uc.id = 'netcv'; NUI.W = typeof W === 'number' && W >= 480 ? W : 480; NUI.H = typeof H === 'number' && H >= 270 ? H : 270; NUI.ox = Math.floor((NUI.W - 480) / 2); NUI.oy = Math.floor((NUI.H - 270) / 2); uc.width = NUI.W; uc.height = NUI.H; el.appendChild(uc); NUI.x = uc.getContext('2d');
  /* the title menu has its own ONLINE row now (title.js opens netView('menu')); the O key below still works */
  const ind = NET.ind = netMini('netind', 100, 13, 'left:50%;right:auto;top:0;transform:translateX(-50%);z-index:8');
  /* the title menu must not react while the panel is open or while this page is a guest */
  if (typeof tmBusy === 'function') { const tb0 = tmBusy; tmBusy = function () { return NET.open || NET.role === 'guest' || tb0(); }; }
  const stop = e => { e.stopImmediatePropagation(); };
  addEventListener('keydown', e => {
    if (NET.open) { stop(e); NUI.kb = true; netPanelKey(e); return; }
    if (!NET.on) { if (e.code === 'KeyO' && !e.repeat && state === 'title' && !netSetOpen() && !e.ctrlKey && !e.metaKey && !e.altKey) { stop(e); e.preventDefault(); netView('menu'); NUI.kb = true; netBeep(false); } return; }
    if (netSetOpen()) return;
    if (NET.role === 'guest') { stop(e); if (NET.phase === 'game') netGuestKey(e, true); return; }
    if (NET.phase !== 'game') return;
    /* host, in the game: its own keys go to the game as always; player two's keys on this keyboard do nothing */
    const c = e.code; if (c === 'F2') { stop(e); e.preventDefault(); if (!e.repeat) netView('pause'); return; }
    if (state === 'select') { if (c === 'ArrowLeft' || c === 'ArrowRight' || c === 'Comma' || c === 'Escape' || c === 'Backspace') { stop(e); e.preventDefault(); } else if (c === 'Enter' || c === 'NumpadEnter') { stop(e); e.preventDefault(); try { if (!e.repeat) { SEL.just = false; selKey(SEL.out >= 0 ? 'Enter' : 'KeyJ'); } } catch (er) { } } return; }
    if (state === 'play') {
      if (c === 'Backspace' && !charUI) { stop(e); e.preventDefault(); return; }
      if (!charUI) for (let i = 0; i < 11; i++) if (netCodes(2, NACT[i]).includes(c) && !netActs(c, 1).length) { stop(e); e.preventDefault(); return; }
    }
    netHostKey(e, true);
  }, true);
  addEventListener('keyup', e => { if (NET.open) return stop(e); if (!NET.on || netSetOpen()) return; if (NET.role === 'guest') { stop(e); if (NET.phase === 'game') netGuestKey(e, false); } else if (NET.phase === 'game') netHostKey(e, false); }, true);
  addEventListener('blur', () => { if (NET.on) { NET.G.keys.clear(); if (NET.phase === 'game') netInputSend(); } });
  addEventListener('paste', e => { if (!NET.open || NET.view !== 'join') return; const c = netCodeOk((e.clipboardData && e.clipboardData.getData('text') || '').trim().slice(-5)); if (c) { NUI.code = c; NUI.err = ''; e.preventDefault(); } });
  document.addEventListener('visibilitychange', netVis);
  addEventListener('pagehide', () => { if (NET.on) netSend({ t: 'bye' }); });
  el.addEventListener('pointermove', e => { const b = netHit(e); NUI.hover = b ? b.id : ''; if (b) NUI.kb = false; el.style.cursor = b ? 'pointer' : 'default'; });
  el.addEventListener('pointerleave', () => { NUI.hover = ''; NUI.down = ''; });
  el.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); const b = netHit(e); NUI.hover = b ? b.id : ''; NUI.down = b ? b.id : ''; NUI.kb = false; if (b) NUI.focus = b.id; else netNameEnd(true); });
  el.addEventListener('pointerup', e => { const b = netHit(e), d = NUI.down; NUI.down = ''; if (b && b.id === d) netClick(b.id); });
  for (const ev of ['mousedown', 'click']) el.addEventListener(ev, e => e.stopPropagation());
  ind.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); netView('pause'); });
  NET.btnHov = false; NET.btnDrawn = null;
  setInterval(netBeat, 250);
  /* the frame hook: offline it only keeps the title button in step with the game state */
  const frame0 = frame;
  frame = function (now) {
    if (!NET.on) { netTitleBtn(); return frame0(now); }
    const game = NET.phase === 'game'; NET.fc++;
    if (!game) { frame0(now); netTitleBtn(); return; }
    let t0 = netNow(); netPre(); NS.cpu += netNow() - t0;
    frame0(now);
    t0 = netNow(); netPost(now); NS.cpu += netNow() - t0; NS.cpuF++; /* time spent on the network per frame, for the measurements in the menu */
    netTitleBtn();
  };
  /* a share link (?rum=XXXXX) joins that room at once */
  try { const c = netCodeOk(new URLSearchParams(location.search).get('rum')); if (c) { NET.pre = NUI.code = c; setTimeout(() => { if (!NET.on) netJoin(c); }, 0); } } catch (e) { }
}
