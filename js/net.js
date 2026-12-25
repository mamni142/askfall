/* ---------- Askfall online: two players over the internet ("remote play") ----------
   One player hosts. The host's browser runs the whole game in its ordinary two-player mode; the guest's browser
   does not simulate anything: it sends its key presses over a WebRTC data channel and receives the host's picture
   and sound as a media stream. Text overlays that live in the DOM (dialogue, cards, character screen) are mirrored
   over the reliable channel and shown with the guest's own copies of those elements.
   Signalling goes through the public PeerJS broker (js/vendor/peerjs.min.js, loaded only when the panel is used).
   Only the room code is given to the broker; names and game data go directly between the two players.
   Nothing here touches the game until the online panel is opened: the load-time hooks are pass-throughs. */
const NET = {
  v: 3, on: false, open: false, view: '', role: null, phase: 'off', /* off | connecting | lobby | game */
  code: '', peer: null, conn: null, pc: null, inp: null, broker: true, up: false, bye: false,
  names: ['SPELARE 1', 'SPELARE 2'], ready: [false, false], emo: ['', ''], emoT: [0, 0],
  ping: -1, rx: 0, beat: 0, retry: 0, tm: 0, msg: '', hid: false, peerHid: false,
  el: null, btn: null, ind: null, vid: null, aud: null, outs: [], conn0: null,
  cap: null, capx: null, vst: null, ast: null, adst: null, vsend: null, q: 0, mir: {}, mirT: 0, snap: null, wk: null, indT: 0,
  R: { have: false, seq: 0, held: 0, cnt: null, t: 0 },
  G: { keys: new Set(), cnt: new Uint8Array(13), seq: 0, held: 0 },
  inj: false, pre: '', store: 'askfall.net.', cfg: (typeof window !== 'undefined' && window.ASKFALL_NET) || {}
};
/*<codec>*/
/* the guest's input as compact state: which actions are held, and how many times each has been pressed (mod 256),
   so a lost packet never loses a press: the next packet that arrives carries the same counters */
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
/* sharper video and steadier sound: ask the sender for a high starting bitrate (Chromium reads these from the answer) */
function netMunge(sdp) {
  const L = sdp.split('\r\n'), pt = {}; for (const l of L) { const m = /^a=rtpmap:(\d+) ([A-Za-z0-9]+)\//.exec(l); if (m) pt[m[1]] = m[2].toUpperCase(); }
  const vid = ['VP8', 'VP9', 'H264', 'AV1'], add = 'x-google-start-bitrate=4000;x-google-min-bitrate=1500', seen = {}, out = [];
  for (const l of L) { const m = /^a=fmtp:(\d+) (.*)$/.exec(l); if (m) { seen[m[1]] = 1; if (vid.includes(pt[m[1]]) && !/x-google-start/.test(l)) { out.push(l + ';' + add); continue; } if (pt[m[1]] === 'OPUS' && !/maxaveragebitrate/.test(l)) { out.push(l + ';maxaveragebitrate=128000'); continue; } } out.push(l); }
  for (let i = out.length - 1; i >= 0; i--) { const m = /^a=rtpmap:(\d+) /.exec(out[i]); if (m && vid.includes(pt[m[1]]) && !seen[m[1]]) out.splice(i + 1, 0, 'a=fmtp:' + m[1] + ' ' + add); }
  return out.join('\r\n');
}
/*</codec>*/
const NETQ = [{ n: 'SKARP · 960×540', s: 2, br: 8e6 }, { n: 'MAX · 1920×1080', s: 4, br: 20e6 }];
const NEMO = ['HEJ!', 'REDO?', 'VÄNTA LITE', 'BRA SPELAT'];
const NERR = {
  lib: 'Kunde inte ladda nätverksdelen av spelet. Ladda om sidan och försök igen.',
  nortc: 'Den här webbläsaren stöder inte direktanslutning (WebRTC). Prova Chrome, Edge eller Firefox.',
  broker: 'Förmedlingstjänsten svarar inte just nu. Den är en gratis, allmän tjänst (PeerJS) och kan vara nere eller överbelastad. Försök igen om en stund.',
  nocode: 'Hittar inget spel med den koden. Kontrollera koden, och att värden har lobbyn öppen.',
  p2p: 'Kunde inte koppla ihop era datorer. Vissa nätverk (mobilnät, skol- och företagsnät, stränga brandväggar) släpper inte igenom direktanslutningar. Prova ett annat nätverk, eller låt den andre vara värd.',
  full: 'Rummet är fullt – två spelare är redan inne.',
  ver: 'Ni har olika versioner av spelet. Ladda om sidan båda två (Ctrl + F5) och försök igen.',
  hostleft: 'Värden lämnade spelet.',
  lost: 'Anslutningen till värden bröts och gick inte att återupprätta.'
};
function netLs(k, v) { try { if (v === undefined) return localStorage.getItem(NET.store + k); localStorage.setItem(NET.store + k, v); } catch (e) { } return null; }
function netEsc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function netBeep(ok) { try { if (AC && AC.state === 'running') ok ? sfx.ok() : sfx.ui(); } catch (e) { } }
function netNow() { return performance.now(); }
function netNewCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ', r = new Uint32Array(5); crypto.getRandomValues(r); let s = ''; for (let i = 0; i < 5; i++) s += A[r[i] % A.length]; return s; }
function netLink() { return location.origin + location.pathname + '?rum=' + NET.code; }
function netMe() { return NET.role === 'guest' ? 1 : 0; }
function netSetOpen() { return typeof SET !== 'undefined' && SET.open; }
function netKeyName(c) { try { return setName(c); } catch (e) { return String(c || '').replace(/^Key|^Digit/, '').toUpperCase(); } }

/* ---------- messages ---------- */
function netSend(o) { try { const c = NET.conn; if (c && c.open) { const s = JSON.stringify(o); if (s.length < 200000) c.send(s); } } catch (e) { } }
function netRaw(u8) { try { const d = NET.inp; if (d && d.readyState === 'open') d.send(u8); else if (u8[0] === 1) netSend({ t: 'i', b: Array.from(u8) }); } catch (e) { } }
function netInpOpen(pc) {
  try { const d = pc.createDataChannel('askfall-inp', { negotiated: true, id: 77, ordered: false, maxRetransmits: 0 }); d.binaryType = 'arraybuffer'; d.onmessage = e => { if (NET.inp === d && e.data instanceof ArrayBuffer) netBin(new Uint8Array(e.data)); }; NET.inp = d; } catch (e) { NET.inp = null; }
}
function netBin(b) {
  NET.rx = netNow();
  if (b[0] === 1) { if (NET.role === 'host') netHostInput(b); }
  else if (b[0] === 2 && b.length >= 9) { const r = b.slice(); r[0] = 3; netRaw(r); }
  else if (b[0] === 3 && b.length >= 9) { const t = new DataView(b.buffer, b.byteOffset + 1, 8).getFloat64(0), rtt = netNow() - t; if (rtt >= 0 && rtt < 10000) NET.ping = NET.ping < 0 ? rtt : NET.ping * 0.7 + rtt * 0.3; }
}
function netBeat() {
  if (!NET.on || !NET.up) return; const now = netNow();
  const b = new Uint8Array(9); b[0] = 2; new DataView(b.buffer, 1, 8).setFloat64(0, now); netRaw(b); netSend({ t: 'hb', p: Math.round(NET.ping) });
  if (NET.role === 'guest' && NET.phase === 'game') netGuestSend();
  if (now - NET.rx > 7000) { if (NET.role === 'host') netGuestGone(); else netGuestLost(); }
  if (NET.open && NET.view === 'lobby') netLobbyUpd();
}

/* ---------- signalling (PeerJS broker); everything after the first open channel is peer to peer ---------- */
function netLib(cb) {
  if (!window.RTCPeerConnection) return cb('nortc'); if (window.Peer) return cb('');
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
        if (NET.phase === 'connecting') { clearTimeout(NET.tm); NET.code = code; try { sessionStorage.setItem(NET.store + 'code', code); } catch (e) { } NET.phase = 'lobby'; netView('lobby'); netBeep(true); } else netLobbyUpd();
      });
      peer.on('connection', c => { if (NET.peer === peer) netHostConn(c); });
      peer.on('disconnected', () => { if (NET.peer !== peer || peer.destroyed) return; NET.broker = false; netLobbyUpd(); setTimeout(() => { try { if (NET.peer === peer && !peer.destroyed && peer.disconnected) peer.reconnect(); } catch (e) { } }, 3000); });
      peer.on('error', e => {
        if (NET.peer !== peer) return; const t = e && e.type;
        if (NET.phase === 'connecting') { if (t === 'unavailable-id' && n < 4) { try { peer.destroy(); } catch (er) { } return go(n + 1); } return netFail(t === 'browser-incompatible' ? 'nortc' : 'broker'); }
        if (netBrokerErr(t)) { NET.broker = false; netLobbyUpd(); }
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
      if (NET.conn && NET.conn !== c && NET.up) return rej('full');
      if (m.v !== NET.v) return rej('ver');
      ok = true; if (NET.conn && NET.conn !== c) try { NET.conn.close(); } catch (e) { }
      NET.conn = c; NET.pc = c.peerConnection; NET.up = true; NET.rx = netNow(); NET.ping = -1; NET.R = { have: false, seq: 0, held: 0, cnt: null, t: 0 }; NET.names[1] = netName(m.name, 'SPELARE 2'); NET.ready[1] = false; NET.mir = {}; NET.peerHid = false;
      netInpOpen(NET.pc);
      netSend({ t: 'welcome', v: NET.v, name: NET.names[0], phase: NET.phase, ready: NET.ready[0], hid: document.hidden });
      netHostMedia(); netLobbyUpd(); netInd(true); netBeep(true); return;
    }
    if (NET.conn === c) netMsg(m);
  });
  c.on('close', () => { clearTimeout(tm); if (NET.conn === c) netGuestGone(); });
  c.on('error', () => { });
}
/* the guest is gone (left, dropped or timed out): free the slot, keep the room and the game */
function netGuestGone() {
  if (NET.role !== 'host') return; const c = NET.conn; NET.conn = null; NET.pc = null; NET.inp = null; NET.up = false; NET.vsend = null; NET.ready[1] = false; NET.names[1] = 'SPELARE 2'; NET.R.held = 0; NET.ping = -1;
  if (c) try { c.close(); } catch (e) { }
  try { if (charUI && charUI.p === 1) charUI = null; } catch (e) { }
  netLobbyUpd(); netInd(true);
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
      c.on('open', () => { if (NET.peer !== peer) return; NET.conn = c; NET.pc = c.peerConnection; netInpOpen(NET.pc); NET.pc.addEventListener('track', netTrack); netBusy('Ansluten – hälsar på värden …'); netSend({ t: 'hello', v: NET.v, name: NET.names[1] }); });
      c.on('data', d => { let m; try { m = JSON.parse(d); } catch (e) { return; } if (NET.conn === c && m && typeof m === 'object') netMsg(m); });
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
  if (NET.retry < 3) { NET.retry++; netGuestGame(false); setTimeout(() => { if (NET.role === 'guest' && NET.code === code) netJoin(code); }, 1200); NET.conn = null; netView('busy', 'Anslutningen bröts – återansluter …'); return; }
  netFail('lost');
}
function netFail(why) { const m = NERR[why] || NERR.broker, code = NET.role === 'guest' ? NET.code : ''; netReset(); NET.pre = code; netView('msg', m); }
/* tear everything down and give the page back to the ordinary offline game */
function netReset(keepRetry) {
  clearTimeout(NET.tm); const r = keepRetry ? NET.retry : 0;
  try { if (NET.role === 'guest') netGuestGame(false); } catch (e) { }
  NET.bye = true; try { if (NET.conn) NET.conn.close(); } catch (e) { } try { if (NET.peer) NET.peer.destroy(); } catch (e) { }
  try { if (NET.vst) NET.vst.getTracks().forEach(t => t.stop()); } catch (e) { }
  try { if (NET.adst) { for (const n of NET.outs) try { n.disconnect(NET.adst); } catch (e) { } } } catch (e) { }
  netBg(false);
  Object.assign(NET, { on: false, role: null, phase: 'off', peer: null, conn: null, pc: null, inp: null, up: false, bye: false, broker: true, ping: -1, cap: null, capx: null, vst: null, ast: null, adst: null, vsend: null, mir: {}, retry: r, peerHid: false, code: '' });
  NET.R = { have: false, seq: 0, held: 0, cnt: null, t: 0 }; NET.ready = [false, false]; NET.emo = ['', ''];
  netInd(true);
}
function netLeave() { if (NET.on) { netSend({ t: 'bye' }); const c = NET.conn; NET.bye = true; setTimeout(() => { try { if (c) c.close(); } catch (e) { } }, 150); NET.conn = null; } netReset(); }

/* ---------- control messages (reliable channel, JSON) ---------- */
function netMsg(m) {
  NET.rx = netNow(); const host = NET.role === 'host', o = host ? 1 : 0;
  switch (m.t) {
    case 'hb': if (!host && NET.ping < 0 && m.p >= 0) NET.ping = +m.p || -1; break;
    case 'i': if (host && Array.isArray(m.b)) netHostInput(Uint8Array.from(m.b)); break;
    case 'welcome': if (host) break; if (m.v !== NET.v) return netFail('ver'); clearTimeout(NET.tm); NET.up = true; NET.retry = 0; NET.names[0] = netName(m.name, 'SPELARE 1'); NET.ready = [!!m.ready, false]; NET.peerHid = !!m.hid; NET.phase = 'lobby'; if (m.phase === 'game') netGuestGame(true); else netView('lobby'); netBeep(true); break;
    case 'full': if (!host) netFail('full'); break;
    case 'ver': if (!host) netFail('ver'); break;
    case 'name': NET.names[o] = netName(m.name, o ? 'SPELARE 2' : 'SPELARE 1'); netLobbyUpd(); netInd(true); break;
    case 'ready': NET.ready[o] = !!m.r; netLobbyUpd(); netBeep(false); break;
    case 'emo': if (NEMO[m.i | 0]) { NET.emo[o] = NEMO[m.i | 0]; NET.emoT[o] = netNow(); netLobbyUpd(); netBeep(false); } break;
    case 'hid': NET.peerHid = !!m.v; netInd(true); break;
    case 'bye': if (host) netGuestGone(); else { netReset(); netView('msg', NERR.hostleft); } break;
    case 'start': if (!host) netGuestGame(true); break;
    case 'lobby': if (!host) { netGuestGame(false); NET.phase = 'lobby'; NET.ready = [false, false]; netView('lobby'); } break;
    case 'sdp': netSdp(m.d); break;
    case 'dom': if (!host) netDom(m); break;
  }
}

/* ---------- host: picture and sound ---------- */
function netHostMedia() {
  const pc = NET.pc; if (!pc) return;
  try {
    if (!NET.cap) { NET.q = +netLs('q') === 1 ? 1 : 0; NET.cap = document.createElement('canvas'); netCapSize(); NET.vst = NET.cap.captureStream(60); const t = NET.vst.getVideoTracks()[0]; if (t) try { t.contentHint = 'detail'; } catch (e) { } }
    if (!NET.adst) { try { audio(); } catch (e) { } if (AC) { NET.adst = AC.createMediaStreamDestination(); for (const n of NET.outs) try { NET.conn0.call(n, NET.adst); } catch (e) { } NET.ast = NET.adst.stream; } }
    const vt = NET.vst.getVideoTracks()[0]; NET.vsend = pc.addTrack(vt, NET.vst);
    if (NET.ast && NET.ast.getAudioTracks()[0]) pc.addTrack(NET.ast.getAudioTracks()[0], NET.ast);
    try { const want = (NET.cfg.codec || 'VP9').toUpperCase(), tr = pc.getTransceivers().find(x => x.sender === NET.vsend), caps = RTCRtpReceiver.getCapabilities('video').codecs; if (tr && tr.setCodecPreferences) { const a = caps.filter(c => c.mimeType.toUpperCase() === 'VIDEO/' + want), b = caps.filter(c => c.mimeType.toUpperCase() !== 'VIDEO/' + want); if (a.length) tr.setCodecPreferences(a.concat(b)); } } catch (e) { }
    netComposite();
    pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => { if (NET.pc === pc) netSend({ t: 'sdp', d: { type: 'offer', sdp: pc.localDescription.sdp } }); }).catch(() => { });
  } catch (e) { }
}
function netCapSize() { const q = NETQ[NET.q] || NETQ[0]; if (!NET.cap) return; NET.cap.width = W * q.s; NET.cap.height = H * q.s; NET.capx = NET.cap.getContext('2d', { alpha: false }); }
function netTune() {
  const s = NET.vsend; if (!s) return; const q = NETQ[NET.q] || NETQ[0];
  try { const p = s.getParameters(); p.degradationPreference = 'maintain-resolution'; if (!p.encodings || !p.encodings.length) p.encodings = [{}]; const e = p.encodings[0]; e.maxBitrate = NET.cfg.maxBitrate || q.br; e.maxFramerate = 60; e.scaleResolutionDownBy = 1; e.priority = 'high'; e.networkPriority = 'high'; s.setParameters(p).catch(() => { }); } catch (e) { }
}
function netSdp(d) {
  const pc = NET.pc; if (!pc || !d || typeof d.sdp !== 'string') return;
  if (NET.role === 'guest' && d.type === 'offer') {
    pc.setRemoteDescription({ type: 'offer', sdp: d.sdp }).then(() => pc.createAnswer()).then(a => { const s = netMunge(a.sdp); return pc.setLocalDescription(a).then(() => { if (NET.pc === pc) netSend({ t: 'sdp', d: { type: 'answer', sdp: s } }); }); }).catch(() => { });
  } else if (NET.role === 'host' && d.type === 'answer') {
    pc.setRemoteDescription({ type: 'answer', sdp: d.sdp }).catch(() => pc.setRemoteDescription({ type: 'answer', sdp: d.sdp.replace(/;x-google-[a-z-]+=\d+/g, '').replace(/a=fmtp:\d+ x-google[^\r\n]*\r\n/g, '') })).then(netTune).catch(() => { });
  }
}
/* the finished picture: the pixel canvas at an exact integer scale (so 4:2:0 chroma loses nothing), then every overlay canvas on top */
function netComposite() {
  const x = NET.capx, c = NET.cap; if (!x) return;
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.imageSmoothingEnabled = false; x.drawImage(cv, 0, 0, c.width, c.height);
  const all = cv.parentNode ? cv.parentNode.querySelectorAll('canvas') : [];
  for (const o of all) { if (o === cv || !o.width || !o.height || o.classList.contains('hide')) continue; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(o, 0, 0, c.width, c.height); }
}
/* DOM overlays: send class, inline style and content of every overlay element when it changes */
function netMirEls() { const st = $('stage'); return st ? [...st.children].filter(e => e.id && e.tagName !== 'CANVAS' && e.tagName !== 'VIDEO' && !/^(set|net)/.test(e.id)) : []; }
function netMirror() {
  for (const e of netMirEls()) {
    const h = e.innerHTML, k = e.className + '\u0001' + e.style.cssText, p = NET.mir[e.id] || (NET.mir[e.id] = { k: null, h: null });
    if (p.k === k && p.h === h) continue; const m = { t: 'dom', id: e.id, c: e.className, s: e.style.cssText }; if (p.h !== h) m.h = h; p.k = k; p.h = h; netSend(m);
  }
}

/* ---------- host: the guest's input becomes player two's keyboard ---------- */
function netP2(a) { let v; try { v = KM[2][a]; } catch (e) { } return Array.isArray(v) ? v : v ? [v] : []; }
function netKey(code) {
  if (!code) return; NET.inj = true;
  try { window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true, cancelable: true })); } catch (e) { } NET.inj = false;
}
function netHostInput(b) {
  const R = NET.R, acts = netStep(R, netDec(b)); R.t = netNow();
  if (NET.phase !== 'game' || NET.open || netSetOpen()) return;
  for (const i of acts) try { netPress(NACT[i]); } catch (e) { }
}
/* one press by the guest. It may only ever reach player two, the guest's own menus and the shared prompts. */
function netPress(a) {
  const st = state; if (st === 'title') return;
  if (st === 'select') { const c = a === 'l' ? 'ArrowLeft' : a === 'r' ? 'ArrowRight' : (a === 'atk' || a === 'ok' || a === 'jump') ? 'Comma' : ''; if (typeof SEL !== 'undefined' && SEL.just) SEL.just = false; return netKey(c); }
  if (charUI) { if (charUI.p !== 1) return; if (a === 'char') return netKey('Backspace'); if (a === 'ok' || a === 'atk') return netKey(netP2('atk')[0]); if (a === 'drop') return netKey('ArrowDown'); if (a === 'l' || a === 'r' || a === 'jump') return netKey(netP2(a)[0]); return; }
  const prompt = st !== 'play' || dlgQ.length || !alive().length;
  if (prompt) { if (a === 'ok' || a === 'atk') netKey('Enter'); return; }
  if (a === 'ok') return; if (a === 'char') return netKey('Backspace');
  netKey(netP2(a)[0]);
}
function netHold() {
  const on = NET.up && !NET.open && !netSetOpen(), held = on ? NET.R.held : 0;
  for (let i = 0; i < 11; i++) { const v = !!(held >> i & 1); for (const c of netP2(NACT[i])) keys[c] = v; }
}
function netStart() {
  if (NET.role !== 'host' || NET.phase !== 'lobby' || !NET.up || !NET.ready[0] || !NET.ready[1]) return;
  NET.phase = 'game'; NET.mir = {}; netShow(false); netSend({ t: 'start' });
  try { audio(); twoP = true; if (state === 'title') advance(); setTimeout(() => { try { if (typeof SEL !== 'undefined') SEL.just = false; } catch (e) { } }, 200); } catch (e) { }
  netInd(true); netVis();
}
/* back to the lobby (the game reached the title again, or the host chose to) */
function netToLobby(force) {
  if (NET.role !== 'host' || NET.phase !== 'game') return;
  if (force) try { dlgQ = []; dlgDone = null; charUI = null; for (const id of ['dlg', 'card', 'boss', 'sel']) $(id).classList.add('hide'); $('ban').style.opacity = 0; state = 'title'; for (const id of ['title', 'sub', 'start', 'keys']) $(id).classList.remove('hide'); } catch (e) { }
  NET.phase = 'lobby'; NET.ready = [false, false]; twoP = false; netBg(false); netSend({ t: 'lobby' }); netView('lobby'); netInd(true);
}
/* a hidden tab gets no animation frames: keep the game running for the guest from a worker timer */
function netBg(on) {
  if (on && !NET.wk) { try { const u = URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},16)'], { type: 'text/javascript' })); NET.wk = new Worker(u); NET.wk.onmessage = () => { if (!document.hidden || NET.role !== 'host' || NET.phase !== 'game') return; const r = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; try { frame(netNow()); } catch (e) { } window.requestAnimationFrame = r; }; } catch (e) { NET.wk = null; } }
  else if (!on && NET.wk) { try { NET.wk.terminate(); } catch (e) { } NET.wk = null; }
}
function netVis() { if (!NET.on) return; netSend({ t: 'hid', v: document.hidden }); netBg(NET.role === 'host' && NET.phase === 'game' && document.hidden); if (NET.role === 'guest') { NET.G.keys.clear(); netGuestSend(); } }

/* ---------- guest: show the host's picture, send keys ---------- */
function netTrack(e) {
  const t = e.track; try { e.receiver.playoutDelayHint = 0; e.receiver.jitterBufferTarget = 0; } catch (er) { }
  if (t.kind === 'video') { netVidEl(); NET.vid.srcObject = new MediaStream([t]); const p = NET.vid.play(); if (p && p.catch) p.catch(() => { }); }
  else { if (!NET.aud) { NET.aud = document.createElement('audio'); NET.aud.autoplay = true; } NET.aud.srcObject = new MediaStream([t]); const p = NET.aud.play(); if (p && p.catch) p.catch(() => { }); }
}
function netVidEl() {
  if (NET.vid) return; const v = NET.vid = document.createElement('video'); v.id = 'netvid'; v.muted = true; v.autoplay = true; v.playsInline = true; v.disablePictureInPicture = true; v.className = 'hide';
  const st = $('stage'), first = [...st.children].find(e => e.tagName !== 'CANVAS'); st.insertBefore(v, first || null);
}
function netGuestGame(on) {
  if (NET.role !== 'guest') return;
  if (on) {
    if (NET.phase === 'game') return; NET.phase = 'game'; netVidEl(); NET.vid.classList.remove('hide'); const p = NET.vid.play(); if (p && p.catch) p.catch(() => { }); if (NET.aud) { const q = NET.aud.play(); if (q && q.catch) q.catch(() => { }); }
    if (!NET.snap) NET.snap = netMirEls().map(e => ({ e, c: e.className, s: e.style.cssText, kids: null }));
    try { if (AC && AC.state === 'running') { AC.suspend(); NET.acOff = true; } } catch (e) { }
    NET.G.keys.clear(); netShow(false); netInd(true); netToast(netLegend(), 9000);
  } else {
    if (NET.vid) NET.vid.classList.add('hide');
    if (NET.snap) { for (const s of NET.snap) { s.e.className = s.c; s.e.style.cssText = s.s; if (s.kids) s.e.replaceChildren(...s.kids); } NET.snap = null; }
    try { if (NET.acOff && AC) AC.resume(); } catch (e) { } NET.acOff = false;
    if (NET.phase === 'game') NET.phase = 'lobby'; NET.G.keys.clear(); netInd(true);
  }
}
/* content from the other player is never trusted as HTML: keep a short list of plain tags, class, style and data attributes */
const NTAG = new Set(['DIV', 'SPAN', 'B', 'I', 'U', 'S', 'EM', 'SMALL', 'STRONG', 'P', 'Q', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'TABLE', 'TBODY', 'THEAD', 'TR', 'TD', 'TH', 'HEADER', 'SECTION', 'FOOTER', 'LABEL', 'DL', 'DT', 'DD', 'BR', 'UL', 'OL', 'LI']);
function netCss(s) { s = String(s || ''); return s.length > 4000 || /url\s*\(|expression|@import|javascript:|\\/i.test(s) ? '' : s; }
function netClean(html) {
  const t = document.createElement('template'); t.innerHTML = String(html);
  const walk = n => { for (const c of [...n.children]) { if (!NTAG.has(c.tagName)) { c.remove(); continue; } for (const a of [...c.attributes]) { const k = a.name.toLowerCase(); if (k === 'class' || /^data-[a-z0-9-]+$/.test(k)) continue; if (k === 'style') { const v = netCss(a.value); if (v) c.setAttribute('style', v); else c.removeAttribute(a.name); continue; } if (k === 'id' && /^[a-z][a-z0-9]{0,15}$/i.test(a.value) && !/^(net|set|c$|hi$|wrap|stage)/i.test(a.value)) continue; c.removeAttribute(a.name); } walk(c); } };
  walk(t.content); return t.content;
}
function netDom(m) {
  if (NET.phase !== 'game' || !NET.snap || typeof m.id !== 'string') return; const s = NET.snap.find(x => x.e.id === m.id); if (!s) return; const e = s.e;
  e.className = String(m.c || '').replace(/[^\w \-]/g, '').slice(0, 200); e.style.cssText = netCss(m.s);
  if (typeof m.h === 'string') { if (!s.kids) s.kids = [...e.childNodes]; e.replaceChildren(netClean(m.h)); }
}
function netActs(code) {
  const out = []; if (code === 'Enter' || code === 'NumpadEnter') out.push(11); if (code === 'Tab') out.push(12);
  let km; try { km = KM[0]; } catch (e) { return out; }
  for (let i = 0; i < 11; i++) { const v = km[NACT[i]] || (NACT[i] === 'drop' ? ['KeyS', 'ArrowDown'] : null); if (Array.isArray(v) ? v.includes(code) : v === code) out.push(i); }
  return out;
}
function netGuestSend() { const G = NET.G; let h = 0; for (const c of G.keys) for (const i of netActs(c)) h |= 1 << i; G.held = h; G.seq = (G.seq + 1) & 65535; netRaw(netEnc(G.seq, h, G.cnt)); }
function netGuestKey(e, down) {
  const c = e.code;
  if (down && (c === 'Escape' || c === 'F2')) { e.preventDefault(); if (!e.repeat) netView('pause'); return; }
  const a = netActs(c); if (!a.length) return; e.preventDefault(); if (e.repeat) return;
  if (down) { NET.G.keys.add(c); for (const i of a) NET.G.cnt[i] = (NET.G.cnt[i] + 1) & 255; } else NET.G.keys.delete(c);
  netGuestSend();
}
function netLegend() {
  let km; try { km = KM[0]; } catch (e) { return ''; } const k = a => { const v = km[a]; return (Array.isArray(v) ? v : [v]).filter(Boolean).slice(0, 2).map(netKeyName).join(' / '); };
  return `<b>DINA TANGENTER</b> GÅ ${k('l')} · ${k('r')} &nbsp; HOPPA ${k('jump')} &nbsp; HOPPA NER ${k('drop') || 'S'} &nbsp; HUGG ${k('atk')} &nbsp; TUNGT ${k('heavy')} &nbsp; RULLA ${k('roll')} &nbsp; RUNBULT ${k('cast')} &nbsp; RUNSTÖT ${k('burst')} &nbsp; FÖRMÅGOR ${k('sk1')} · ${k('sk2')}<br>ENTER fortsätt och välj &nbsp;·&nbsp; TAB egenskaper &nbsp;·&nbsp; ESC meny`;
}

/* ---------- interface ---------- */
function netCssInit() {
  const s = document.createElement('style'); s.textContent = `
#net{inset:0;z-index:13;pointer-events:auto;text-shadow:none;background:radial-gradient(ellipse at 50% 40%,#12060aee,#040205f6);display:flex;align-items:center;justify-content:center;font-family:Georgia,'Times New Roman',serif;cursor:default;user-select:none}
#net.hide{display:none}
#net .bx{position:relative;width:112rem;padding:3rem 4rem 2.4rem;border:.25rem solid #5a1418;outline:.15rem solid #c8963c55;outline-offset:.5rem;background:linear-gradient(#1a090c,#0a0406);box-shadow:0 0 6rem #000,inset 0 0 5rem #000;text-align:left}
#net .bx.sm{width:78rem}
#net h3{margin:0;font:400 3.6rem 'Old English Text MT','UnifrakturCook',Georgia,serif;letter-spacing:.5rem;color:#e8c070;text-shadow:0 .25rem 0 #3a0608,0 0 1.6rem #a01818}
#net .sb{margin:.6rem 0 1.8rem;font-size:1.55rem;letter-spacing:.2rem;color:#8a6a52;font-style:italic;line-height:1.5}
#net .bt{display:inline-block;padding:.6rem 1.8rem;border:.15rem solid #5a1418;background:#12060a;color:#c8963c;font-size:1.5rem;letter-spacing:.3rem;cursor:pointer;white-space:nowrap}
#net .bt:hover{background:#3a0c10;color:#ffe6a0;border-color:#c8963c}
#net .bt.big{display:block;font-size:2.2rem;padding:1.4rem 2rem;margin:1rem 0;text-align:center}
#net .bt.big small{display:block;font-size:1.3rem;letter-spacing:.15rem;color:#8a6a52;margin-top:.5rem;font-style:italic}
#net .bt.go{border-color:#c8963c;color:#ffe6a0;background:#3a0c10;box-shadow:0 0 1.4rem #a01818}
#net .bt.off{opacity:.35;cursor:default;pointer-events:none;box-shadow:none}
#net .bt.on{border-color:#7ac860;color:#c8f0a0;background:#0c1a0a}
#net input{font:400 1.7rem Georgia,serif;letter-spacing:.2rem;color:#ffe6a0;background:#0c0507;border:.15rem solid #3a1a1e;padding:.5rem 1rem;outline:none;user-select:text}
#net input:focus{border-color:#c8963c;box-shadow:0 0 1.2rem #a01818}
#net .code{font:400 6rem 'Old English Text MT',Georgia,serif;letter-spacing:1.2rem;color:#ffe6a0;text-shadow:0 .3rem 0 #3a0608,0 0 2rem #c02020;user-select:text}
#net .rc{display:flex;align-items:center;gap:2rem;margin-bottom:.8rem}
#net .rc span.lb{font-size:1.4rem;letter-spacing:.35rem;color:#c0303a}
#net .rc input{flex:1;font-size:1.35rem;letter-spacing:.05rem;color:#b8a48a}
#net .sl{display:grid;grid-template-columns:22rem 1fr 17rem 10rem 15rem;align-items:center;gap:1.2rem;padding:1rem 1.4rem;margin-top:.8rem;border:.15rem solid #3a1a1e;border-left:.5rem solid #a01420;background:linear-gradient(90deg,#1a0a0e,#0a0406)}
#net .sl.emp{border-left-color:#3a1a1e;opacity:.6}
#net .sl em{font-style:normal;font-size:1.35rem;letter-spacing:.3rem;color:#c0303a}
#net .sl b{font-weight:normal;font-size:2.3rem;letter-spacing:.25rem;color:#f0d890;white-space:nowrap;overflow:hidden}
#net .sl b q{quotes:none;margin-left:1.4rem;font-size:1.5rem;letter-spacing:.15rem;color:#fff;background:#5a0c10;border:.12rem solid #c8963c;padding:.2rem .9rem}
#net .sl i{font-style:normal;font-size:1.35rem;letter-spacing:.2rem;color:#8a7a70}
#net .sl i.ok{color:#9ad080}#net .sl i.wt{color:#e8a830;animation:bl 1.2s infinite}
#net .sl u{text-decoration:none;font-size:1.4rem;letter-spacing:.1rem;color:#b8a48a;text-align:right}
#net .sl s{text-decoration:none;font-size:1.4rem;letter-spacing:.3rem;color:#6a5a50;text-align:center;border:.12rem solid #2a1014;padding:.4rem 0}
#net .sl s.rd{color:#c8f0a0;border-color:#7ac860;background:#0c1a0a;box-shadow:0 0 1rem #3a8a2a88}
#net .rw{display:flex;align-items:center;gap:1.2rem;margin-top:1.6rem;font-size:1.35rem;letter-spacing:.25rem;color:#8a6a52;flex-wrap:wrap}
#net .rw .bt{font-size:1.25rem;padding:.45rem 1.1rem;letter-spacing:.2rem}
#net .ft{display:flex;justify-content:space-between;align-items:center;gap:1.4rem;margin-top:2rem}
#net .ms{font-size:1.45rem;letter-spacing:.1rem;color:#8a6a52;font-style:italic;flex:1;text-align:center;line-height:1.45}
#net .ms.w{color:#ff7a5a;font-style:normal}
#net .lg{margin-top:1.6rem;padding-top:1.2rem;border-top:.1rem solid #2a1014;font-size:1.3rem;letter-spacing:.08rem;line-height:1.6;color:#8a7a70}
#net .lg b{font-weight:normal;color:#c0303a;letter-spacing:.3rem;margin-right:1rem}
#net .big2{font-size:1.9rem;line-height:1.6;color:#d8c8b8;margin:1.6rem 0 .6rem}
#netbtn{right:2.2%;bottom:3.5%;left:auto;pointer-events:auto;cursor:pointer;padding:.7rem 1.6rem;border:.15rem solid #5a1418;outline:.1rem solid #000;background:#12060ae6;color:#c8963c;font:400 1.6rem Georgia,serif;letter-spacing:.35rem;text-shadow:none;box-shadow:0 0 1.4rem #000}
#netbtn:hover{background:#3a0c10;color:#ffe6a0;border-color:#c8963c}
#netbtn small{color:#8a6a52;letter-spacing:.2rem;margin-left:1rem;font-size:1.2rem}
#netbtn.hide{display:none}
#netind{top:.5rem;left:50%;right:auto;transform:translateX(-50%);z-index:8;pointer-events:auto;cursor:pointer;padding:.25rem 1.2rem;background:#050308cc;border:.1rem solid #3a1a1e;font:400 1.25rem Georgia,serif;letter-spacing:.2rem;color:#b8a48a;text-shadow:none;white-space:nowrap}
#netind.hide{display:none}
#netind i{font-style:normal;color:#7ac860;margin-right:.6rem}#netind i.m{color:#e8a830}#netind i.b{color:#ff5a4a}
#netind b{font-weight:normal;color:#ff9a6a}
#nettoast{left:8%;right:8%;bottom:2.5%;z-index:8;padding:1rem 1.6rem;background:#050308e6;border:.12rem solid #5a1418;font:400 1.35rem Georgia,serif;letter-spacing:.08rem;line-height:1.6;color:#b8a48a;text-shadow:none;transition:opacity .8s}
#nettoast b{font-weight:normal;color:#c0303a;letter-spacing:.3rem;margin-right:1rem}
#nettoast.hide{display:none}
#netvid{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:fill;background:#000;image-rendering:pixelated;pointer-events:none}
#netvid.hide{display:none}`;
  document.head.appendChild(s);
}
function netShow(v) { NET.open = v; NET.el.classList.toggle('hide', !v); if (v) try { for (const k in keys) keys[k] = false; } catch (e) { } if (!v) NET.view = ''; netTitleBtn(); }
function netBusy(t) { const e = NET.el.querySelector('.busy'); if (e) e.textContent = t; }
function netView(v, msg, err) {
  NET.view = v; const B = (b, t, c) => `<span class="bt ${c || ''}" data-b="${b}">${t}</span>`; let h = '';
  const note = 'Anslutningen går direkt mellan era två datorer. En gratis, allmän förmedlingstjänst (PeerJS) hjälper er bara att hitta varandra och får bara se rumskoden. På vissa nätverk – mobilnät, skolor, företag – går det inte att ansluta.';
  if (v === 'menu') h = `<div class="bx sm"><h3>Spela online</h3><div class="sb">Två spelare, var och en vid sin egen dator</div>${B('host', 'SKAPA SPEL<small>Du blir värd och får en rumskod att ge till din medspelare</small>', 'big')}${B('join', 'GÅ MED<small>Skriv in koden du har fått av värden</small>', 'big')}<div class="lg">${note}</div><div class="ft"><span class="ms"></span>${B('x', 'STÄNG')}</div></div>`;
  else if (v === 'join') h = `<div class="bx sm"><h3>Gå med</h3><div class="sb">Skriv rumskoden som värden ser i sin lobby</div><div class="rc"><span class="lb">RUMSKOD</span><input id="netcodein" maxlength="5" size="7" autocomplete="off" spellcheck="false" style="font-size:3.4rem;letter-spacing:1rem;text-align:center;text-transform:uppercase" value="${netEsc(netCodeOk(NET.pre))}">${B('dojoin', 'GÅ MED', 'go')}</div><div class="ft">${B('back', 'TILLBAKA')}<span class="ms${err ? ' w' : ''}">${netEsc(err || msg || '')}</span></div></div>`;
  else if (v === 'busy') h = `<div class="bx sm"><h3>Ansluter</h3><div class="big2 busy">${netEsc(msg || '')}</div><div class="sb">Det brukar ta några sekunder</div><div class="ft"><span class="ms"></span>${B('leave', 'AVBRYT')}</div></div>`;
  else if (v === 'msg') h = `<div class="bx sm"><h3>Online</h3><div class="big2">${netEsc(msg || '')}</div><div class="ft"><span class="ms"></span>${NET.pre ? B('retry', 'FÖRSÖK IGEN') : ''}${B('menu', 'OK', 'go')}</div></div>`;
  else if (v === 'pause') { const host = NET.role === 'host'; h = `<div class="bx sm"><h3>Online</h3><div class="sb">${host ? 'Spelet fortsätter medan menyn är öppen' : 'Du spelar hos ' + netEsc(NET.names[0])}</div>${B('resume', 'FORTSÄTT SPELA', 'big go')}${host ? B('tolobby', 'TILLBAKA TILL LOBBYN<small>Avbryter spelet för er båda</small>', 'big') + B('qual', 'BILD TILL MEDSPELAREN: ' + NETQ[NET.q].n, 'big') : ''}${B('leave', host ? 'AVSLUTA ONLINE<small>Medspelaren kopplas bort, spelet fortsätter på din dator</small>' : 'LÄMNA SPELET', 'big')}${host ? '' : '<div class="lg">' + netLegend() + '</div>'}</div>`; }
  else if (v === 'lobby') {
    const host = NET.role === 'host', me = netMe();
    h = `<div class="bx"><h3>Lobby</h3><div class="rc"><span class="lb">RUMSKOD</span><span class="code">${netEsc(NET.code)}</span>${B('cpc', 'KOPIERA KOD')}<input id="netlink" readonly value="${netEsc(netLink())}">${B('cpl', 'KOPIERA LÄNK')}</div>`;
    for (const i of [0, 1]) h += `<div class="sl" id="nets${i}"><em>SPELARE ${i + 1}${i ? '' : ' · VÄRD'}${i === me ? ' · DU' : ''}</em><b></b><i></i><u></u><s></s></div>`;
    h += `<div class="rw"><span>DITT NAMN</span><input id="netname" maxlength="12" size="14" autocomplete="off" spellcheck="false" value="${netEsc(NET.names[me])}"><span style="flex:1"></span>${NEMO.map((t, i) => B('emo' + i, t)).join('')}</div>`;
    h += `<div class="ft">${B('leave', 'LÄMNA')}<span class="ms" id="netms"></span>${B('ready', 'REDO', '')}${host ? B('start', 'STARTA SPELET', 'go off') : ''}</div>`;
    h += `<div class="lg">${host ? '<b>VÄRD</b>Spelet körs på din dator och bilden skickas till medspelaren. Håll spelfliken synlig medan ni spelar. ' + note : netLegend()}</div></div>`;
  }
  NET.el.innerHTML = h; if (!NET.open) netShow(true); NET.view = v;
  if (v === 'lobby') netLobbyUpd(); if (v === 'join') setTimeout(() => { const i = $('netcodein'); if (i && NET.view === 'join') i.focus(); }, 30);
}
function netLobbyUpd() {
  if (!NET.open || NET.view !== 'lobby') return; const host = NET.role === 'host', me = netMe(), now = netNow();
  for (const i of [0, 1]) {
    const e = $('nets' + i); if (!e) return; const here = i === me || NET.up, [, b, st, pg, rd] = e.children;
    e.classList.toggle('emp', !here); b.textContent = here ? NET.names[i] : '– TOM PLATS –';
    if (here && NET.emo[i] && now - NET.emoT[i] < 4500) { const q = document.createElement('q'); q.textContent = NET.emo[i]; b.appendChild(q); }
    st.className = here ? 'ok' : 'wt'; st.textContent = here ? 'ANSLUTEN' : 'VÄNTAR PÅ MEDSPELARE';
    pg.textContent = here && i !== me && NET.ping >= 0 ? Math.round(NET.ping) + ' ms' : here && i === me ? '' : '–';
    rd.className = here && NET.ready[i] ? 'rd' : ''; rd.textContent = !here ? '' : NET.ready[i] ? 'REDO' : 'INTE REDO';
  }
  const rb = NET.el.querySelector('[data-b=ready]'); if (rb) { rb.classList.toggle('on', NET.ready[me]); rb.textContent = NET.ready[me] ? 'REDO ✓' : 'REDO'; }
  const sb = NET.el.querySelector('[data-b=start]'); if (sb) sb.classList.toggle('off', !(NET.up && NET.ready[0] && NET.ready[1]));
  const ms = $('netms'); if (ms) { let t = '', w = false;
    if (host && !NET.broker) { t = 'Förmedlingstjänsten tappades – ingen ny kan gå med förrän den svarar igen'; w = true; }
    else if (!NET.up) t = host ? 'Ge koden eller länken till din medspelare' : '';
    else if (!NET.ready[me]) t = 'Tryck REDO när du är klar';
    else if (!NET.ready[1 - me]) t = 'Väntar på att ' + NET.names[1 - me] + ' ska bli redo';
    else t = host ? 'Båda är redo – starta spelet' : 'Väntar på att värden startar spelet';
    ms.textContent = t; ms.classList.toggle('w', w); }
}
function netCopy(text, t) { const done = () => { const o = t.textContent; t.textContent = 'KOPIERAD ✓'; setTimeout(() => { if (t.isConnected) t.textContent = o; }, 1400); }; try { navigator.clipboard.writeText(text).then(done, () => netCopy2(text, done)); } catch (e) { netCopy2(text, done); } }
function netCopy2(text, done) { try { const i = $('netlink') || document.createElement('input'); i.value = text; if (!i.isConnected) document.body.appendChild(i); i.select(); document.execCommand('copy'); done(); } catch (e) { } }
function netClick(b, t) {
  const me = netMe();
  if (b === 'x') return netShow(false);
  if (b === 'host') return netHost();
  if (b === 'join') return netView('join');
  if (b === 'dojoin') { const i = $('netcodein'); NET.retry = 0; return netJoin(i ? i.value : ''); }
  if (b === 'retry') { const c = NET.pre; NET.retry = 0; return c ? netJoin(c) : netView('menu'); }
  if (b === 'back' || b === 'menu') { NET.pre = ''; return netView('menu'); }
  if (b === 'leave') { const g = NET.phase === 'game' && NET.role === 'host'; netLeave(); return g ? netShow(false) : netView('menu'); }
  if (b === 'resume') return netShow(false);
  if (b === 'tolobby') return netToLobby(true);
  if (b === 'qual') { NET.q = (NET.q + 1) % NETQ.length; netLs('q', String(NET.q)); netCapSize(); netTune(); return netView('pause'); }
  if (b === 'cpc') return netCopy(NET.code, t);
  if (b === 'cpl') return netCopy(netLink(), t);
  if (b === 'ready') { NET.ready[me] = !NET.ready[me]; netSend({ t: 'ready', r: NET.ready[me] }); netBeep(NET.ready[me]); return netLobbyUpd(); }
  if (b === 'start') return netStart();
  if (/^emo\d$/.test(b)) { const i = +b[3]; NET.emo[me] = NEMO[i]; NET.emoT[me] = netNow(); netSend({ t: 'emo', i }); return netLobbyUpd(); }
}
function netPanelKey(e) {
  const c = e.code, inp = e.target && e.target.tagName === 'INPUT';
  if (inp) { if (c === 'Enter' || c === 'NumpadEnter') { if (e.target.id === 'netcodein') netClick('dojoin'); else e.target.blur(); } else if (c === 'Escape') e.target.blur(); return; }
  if (!['F5', 'F11', 'F12'].includes(c) && !e.ctrlKey && !e.metaKey) e.preventDefault(); if (e.repeat) return;
  const v = NET.view;
  if (c === 'Escape') { if (v === 'menu') netShow(false); else if (v === 'join') netView('menu'); else if (v === 'pause') netShow(false); else if (v === 'msg') netClick('menu'); return; }
  if (v === 'menu') { if (c === 'KeyS' || c === 'Digit1') netHost(); else if (c === 'KeyG' || c === 'Digit2') netView('join'); }
  else if (v === 'msg' && (c === 'Enter' || c === 'NumpadEnter')) netClick('menu');
  else if (v === 'lobby') { if (c === 'KeyR') netClick('ready'); else if (c === 'Enter' || c === 'NumpadEnter') netStart(); }
}
function netTitleBtn() { const b = NET.btn; if (!b) return; const show = state === 'title' && !NET.on && !NET.open && !netSetOpen(); if (show !== NET.btnOn) { NET.btnOn = show; b.classList.toggle('hide', !show); } }
function netToast(html, ms) { let t = $('nettoast'); if (!t) { t = document.createElement('div'); t.id = 'nettoast'; t.className = 'ov hide'; $('stage').appendChild(t); } t.innerHTML = html; t.classList.remove('hide'); t.style.opacity = 1; clearTimeout(NET.toT); NET.toT = setTimeout(() => { t.style.opacity = 0; NET.toT = setTimeout(() => t.classList.add('hide'), 900); }, ms); }
/* small indicator at the top during play: connection, ping, the other player's name */
function netInd(force) {
  const e = NET.ind; if (!e) return; const now = netNow(); if (!force && now - NET.indT < 500) return; NET.indT = now;
  const show = NET.on && NET.phase === 'game' && !NET.open; e.classList.toggle('hide', !show); if (!show) return;
  const p = Math.round(NET.ping), host = NET.role === 'host', other = netEsc(NET.names[host ? 1 : 0]); let h;
  if (host && !NET.up) h = `<i class="b">●</i><b>MEDSPELAREN ÄR BORTA</b> · KOD ${netEsc(NET.code)} GÄLLER FORTFARANDE`;
  else h = `<i class="${p < 0 || p > 150 ? 'b' : p > 70 ? 'm' : ''}">●</i>${other} · ${p < 0 ? '–' : p} ms${NET.peerHid ? (host ? ' · <b>MEDSPELARENS FLIK ÄR DOLD</b>' : ' · <b>VÄRDENS FLIK ÄR DOLD</b>') : ''} · ${host ? 'F2' : 'ESC'} MENY`;
  if (h !== NET.indH) { NET.indH = h; e.innerHTML = h; }
}

/* ---------- wiring: everything below is a pass-through until the panel is used ---------- */
{
  netCssInit(); const st = $('stage') || document.body;
  const el = NET.el = document.createElement('div'); el.id = 'net'; el.className = 'ov hide'; st.appendChild(el);
  const bt = NET.btn = document.createElement('div'); bt.id = 'netbtn'; bt.className = 'ov hide'; bt.innerHTML = 'ONLINE<small>O</small>'; st.appendChild(bt);
  const ind = NET.ind = document.createElement('div'); ind.id = 'netind'; ind.className = 'ov hide'; st.appendChild(ind);
  /* remember which audio nodes feed the speakers, so the same sound can be sent to the guest later */
  try { const AN = window.AudioNode && AudioNode.prototype; if (AN) { NET.conn0 = AN.connect; AN.connect = function (d) { try { if (window.AudioDestinationNode && d instanceof AudioDestinationNode) { if (!NET.outs.includes(this)) NET.outs.push(this); if (NET.adst) NET.conn0.call(this, NET.adst); } } catch (e) { } return NET.conn0.apply(this, arguments); }; } } catch (e) { }
  /* the title menu must not react while the panel is open, or while this page is only a screen for the host's game */
  if (typeof tmBusy === 'function') { const tb0 = tmBusy; tmBusy = function () { return NET.open || NET.role === 'guest' || tb0(); }; }
  const stop = e => { e.stopImmediatePropagation(); };
  addEventListener('keydown', e => {
    if (NET.inj) return;
    if (NET.open) { stop(e); netPanelKey(e); return; }
    if (!NET.on) { if (e.code === 'KeyO' && !e.repeat && state === 'title' && !netSetOpen() && !e.ctrlKey && !e.metaKey && !e.altKey) { stop(e); e.preventDefault(); netView('menu'); netBeep(false); } return; }
    if (NET.role === 'guest') { stop(e); if (NET.phase === 'game') netGuestKey(e, true); return; }
    if (NET.phase !== 'game') return;
    /* host, in the game */
    if (e.code === 'F2') { stop(e); e.preventDefault(); if (!e.repeat) netView('pause'); return; }
    if (!e.isTrusted || netSetOpen()) return; const c = e.code;
    if (state === 'select' && NET.up) { if (c === 'ArrowLeft' || c === 'ArrowRight' || c === 'Comma') { stop(e); e.preventDefault(); } else if ((c === 'Enter' || c === 'NumpadEnter') && typeof SEL !== 'undefined' && !(SEL.out >= 0)) { stop(e); e.preventDefault(); if (!e.repeat) netKey('KeyJ'); } return; }
    if (state === 'play') {
      if (charUI && charUI.p === 1 && NET.up) { if (c !== 'Escape') { stop(e); e.preventDefault(); } return; }
      if (c === 'Backspace' && !charUI) { stop(e); e.preventDefault(); return; }
      if (!charUI) for (let i = 0; i < 11; i++) if (netP2(NACT[i]).includes(c)) { stop(e); e.preventDefault(); return; }
    }
  }, true);
  addEventListener('keyup', e => { if (NET.inj) return; if (NET.open) return stop(e); if (NET.role === 'guest') { stop(e); if (NET.phase === 'game') netGuestKey(e, false); } }, true);
  addEventListener('blur', () => { if (NET.role === 'guest') { NET.G.keys.clear(); if (NET.phase === 'game') netGuestSend(); } });
  document.addEventListener('visibilitychange', netVis);
  addEventListener('pagehide', () => { if (NET.on) netSend({ t: 'bye' }); });
  el.addEventListener('pointerdown', e => { e.stopPropagation(); const t = e.target.closest('[data-b]'); if (e.target.tagName !== 'INPUT') { if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur(); e.preventDefault(); } else if (e.target.readOnly) setTimeout(() => e.target.select(), 0); if (t && !t.classList.contains('off')) netClick(t.dataset.b, t); });
  el.addEventListener('input', e => { const t = e.target; if (t.id === 'netcodein') { const p = t.selectionStart; t.value = t.value.toUpperCase().replace(/[^A-Z]/g, ''); try { t.setSelectionRange(p, p); } catch (er) { } } if (t.id === 'netname') { const me = netMe(), n = netName(t.value, me ? 'SPELARE 2' : 'SPELARE 1'); NET.names[me] = n; netLs('name', n); netSend({ t: 'name', name: n }); netLobbyUpd(); } });
  el.addEventListener('focusout', e => { if (e.target.id === 'netname') e.target.value = NET.names[netMe()]; });
  for (const ev of ['mousedown', 'click']) el.addEventListener(ev, e => e.stopPropagation());
  bt.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); if (state === 'title' && !NET.open) { netView('menu'); netBeep(false); } });
  ind.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); netView('pause'); });
  setInterval(netBeat, 250);
  /* the frame hook: offline it only keeps the title button in step with the game state */
  const frame0 = frame;
  frame = function (now) {
    if (!NET.on) { netTitleBtn(); return frame0(now); }
    if (NET.role === 'guest' && NET.phase === 'game') { const ch = cv.clientHeight; if (ch) document.documentElement.style.fontSize = ch / 100 + 'px'; netGuestSend(); netInd(); requestAnimationFrame(frame); return; }
    const game = NET.role === 'host' && NET.phase === 'game';
    if (game) try { netHold(); } catch (e) { }
    frame0(now);
    if (game) { try { if (NET.up) { netComposite(); if (++NET.mirT % 3 === 0) netMirror(); } netInd(); if (state === 'title') netToLobby(false); } catch (e) { } }
    netTitleBtn();
  };
  /* a share link (?rum=XXXXX) opens the join view with the code filled in; nothing connects until the player asks */
  try { const c = netCodeOk(new URLSearchParams(location.search).get('rum')); if (c) { NET.pre = c; netView('join'); } } catch (e) { }
}
