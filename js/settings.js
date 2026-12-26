/* ---------- settings: pause, controls and rebinding, sound and picture, all drawn on the canvas ----------
   Escape during play opens the pause list (and stops the world, except online). The title's Kontroller entry (K) and the online
   menu's TANGENTER button open the key screen directly with setShow(true). Choices are stored in localStorage; the keys are written
   straight into the KM key maps that the game reads. The drawing uses the kit in js/charui.js and the fonts in js/hud.js. */
const SET = { open: false, view: 'keys', from: '', i: 0, p: 0, r: 0, listen: false, el: null, store: 'askfall.keys.v1', ostore: 'askfall.opts.v1', who: 0, msg: '', warn: false, msgT: -9, t0: -9,
  opt: { b: 0, s: 0, f: 0, e: 3 }, bus: null, out: null, mg: null, applyQ: true, first: true, err: 0 };
const SACT = [['l', 'GÅ VÄNSTER'], ['r', 'GÅ HÖGER'], ['jump', 'HOPPA'], ['drop', 'HOPPA NER'], ['atk', 'HUGG'], ['heavy', 'TUNGT HUGG'], ['roll', 'RULLA'], ['cast', 'RUNBULT'], ['burst', 'RUNSTÖT · VREDE'], ['sk1', 'FÖRMÅGA 1'], ['sk2', 'FÖRMÅGA 2']];
const SDEF = [{ l: 'KeyA', r: 'KeyD', jump: 'KeyW', drop: 'KeyS', atk: 'KeyJ', heavy: 'KeyK', roll: 'KeyL', cast: 'KeyU', burst: 'KeyI', sk1: 'KeyO', sk2: 'KeyP' },
  { l: 'ArrowLeft', r: 'ArrowRight', jump: 'ArrowUp', drop: 'ArrowDown', atk: 'Comma', heavy: 'Period', roll: 'Slash', cast: 'KeyM', burst: 'KeyN', sk1: 'KeyB', sk2: 'KeyV' }];
const SBAN = ['Enter', 'NumpadEnter', 'Escape', 'Tab', 'Backspace', 'MetaLeft', 'MetaRight', 'ContextMenu', 'F5', 'F11', 'F12'];
const SLIST = ['l', 'r', 'jump', 'drop'];
let SKEY = [{ ...SDEF[0] }, { ...SDEF[1] }];
const SNAME = { Space: 'MELLANSLAG', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Comma: ',', Period: '.', Slash: '-', Minus: '+', Equal: '´', Semicolon: 'Ö', Quote: 'Ä', BracketLeft: 'Å', BracketRight: '¨', Backslash: "'", IntlBackslash: '<', Backquote: '§', ShiftLeft: 'V. SKIFT', ShiftRight: 'H. SKIFT', ControlLeft: 'V. CTRL', ControlRight: 'H. CTRL', AltLeft: 'ALT', AltRight: 'ALT GR', CapsLock: 'CAPS LOCK' };
function setName(c) { if (!c) return '–'; if (SNAME[c]) return SNAME[c]; if (c.startsWith('Key')) return c.slice(3); if (c.startsWith('Digit')) return c.slice(5); if (c.startsWith('Numpad')) return 'NUM ' + c.slice(6).toUpperCase(); return c.toUpperCase(); }
function setIsDef() { return [0, 1].every(p => SACT.every(([a]) => SKEY[p][a] === SDEF[p][a])); }

/* write the chosen keys into the maps the game uses: KM[0] one player, KM[1] and KM[2] the two players */
function setApply() {
  for (const [a] of SACT) {
    const k1 = SKEY[0][a], k2 = SKEY[1][a], list = SLIST.includes(a);
    KM[1][a] = list ? [k1] : k1; KM[2][a] = list ? [k2] : k2;
    if (!list) KM[0][a] = k1;
    else { /* alone at the keyboard the second player's movement keys work too, unless player one uses them for something else */
      const used = Object.values(SKEY[0]), ex = a === 'jump' ? [k2, 'Space'] : [k2];
      KM[0][a] = [k1, ...ex.filter(k => k !== k1 && !used.includes(k))]; }
  }
}
function setSave() { try { if (setIsDef()) localStorage.removeItem(SET.store); else localStorage.setItem(SET.store, JSON.stringify(SKEY)); } catch (e) { } }
function setLoad() { try { const v = JSON.parse(localStorage.getItem(SET.store) || 'null'); if (Array.isArray(v) && v.length === 2) for (const p of [0, 1]) for (const [a] of SACT) if (typeof v[p][a] === 'string') SKEY[p][a] = v[p][a]; } catch (e) { } setApply(); }

/* ---------- comfort: blood, shake, flashes, effects volume ----------
   BLOODQ (1, 0.5, 0), SHAKEQ (1, 0.4) and FLASHQ (1, 0.5, 0) are plain globals other files read. This file only sets and stores them;
   FLASHQ is also applied here, around the frame's drawing (SET.applyQ = false hands that to another file). */
const SOPT = { b: [[1, 'FULL'], [0.5, 'MINDRE'], [0, 'AV']], s: [[1, 'FULL'], [0.4, 'MINDRE']], f: [[1, 'FULL'], [0.5, 'MINDRE'], [0, 'AV']], e: [[0, 'AV'], [0.35, 'LÅG'], [0.7, 'MEDEL'], [1, 'HÖG']] };
function setQ(n, v) { try { (0, eval)('typeof ' + n + ' === "undefined" ? (window.' + n + ' = ' + v + ') : (' + n + ' = ' + v + ')'); } catch (e) { try { window[n] = v; } catch (e2) { } } }
function setOptApply() { const o = SET.opt; setQ('BLOODQ', SOPT.b[o.b][0]); setQ('SHAKEQ', SOPT.s[o.s][0]); setQ('FLASHQ', SOPT.f[o.f][0]); try { if (SET.bus) SET.bus.gain.setTargetAtTime(SOPT.e[o.e][0], AC.currentTime, 0.05); } catch (e) { } }
function setOptSave() { try { const o = SET.opt; if (!o.b && !o.s && !o.f && o.e === 3) localStorage.removeItem(SET.ostore); else localStorage.setItem(SET.ostore, JSON.stringify(o)); } catch (e) { } }
function setOptLoad() { try { const v = JSON.parse(localStorage.getItem(SET.ostore) || 'null'); if (v && typeof v === 'object') for (const k in SOPT) if (Number.isInteger(v[k]) && SOPT[k][v[k]]) SET.opt[k] = v[k]; } catch (e) { } setOptApply(); }
/* effects get a volume of their own: a gain is put between everything that plays into the game's master and the master itself,
   and the music is moved past it, so the two levels are independent */
function setBus() {
  try { if (typeof AC === 'undefined' || !AC || !master) return;
    if (!SET.bus) { SET.out = master; SET.bus = AC.createGain(); SET.bus.gain.value = SOPT.e[SET.opt.e][0]; SET.bus.connect(SET.out); master = SET.bus; }
    if (typeof MUS !== 'undefined' && MUS.g && MUS.g !== SET.mg) { SET.mg = MUS.g; try { MUS.g.disconnect(); } catch (e) { } MUS.g.connect(SET.out); }
  } catch (e) { }
}

/* ---------- glyphs the screens need that the status fonts did not carry ---------- */
function setGlyphs() {
  try { const add = (f, data) => { let n = 0; for (const t of data.split(' ')) { if (f.g[t[0]]) continue; const w = +t[1], rows = []; for (let i = 0; i < f.h; i++) rows.push(parseInt(t.substr(2 + i * 2, 2), 16)); f.g[t[0]] = { w, rows, acc: 0, i: f.list.length }; f.list.push(f.g[t[0]]); f.cw = max(f.cw, w + 2); n++; } if (n) f.cache = [new Map(), new Map(), new Map(), new Map()]; };
    add(HF5, '%518190204081303 ←50004081f080400 →50004021f020400 ↑5040e1504040404 ↓504040404150e04 <401020408040201 >408040201020408 [203020202020203 ]203010101010103 =400000f000f0000');
    add(HF3, "%30501020405 ←30204070402 →30201070102 ↑30207020202 ↓30202020702 <30102040201 >30402010204 ?30601020002 (20102020201 )20201010102 '10101000000 =30007000700 \"30505000000 [20302020203 ]20301010103 ;20001000102");
  } catch (e) { }
}

/* ---------- opening, closing, moving about ---------- */
function setBeep(ok) { try { ok ? sfx.ok() : sfx.ui(); } catch (e) { } }
function setSay(msg, warn) { SET.msg = msg ? uiS(msg) : ''; SET.warn = !!warn; SET.msgT = UI.t = performance.now() / 1000; }
function setOnline() { try { return typeof netGame === 'function' && netGame(); } catch (e) { return false; } }
/* v true opens: 'pause' is the pause list; with no view named it is the key screen (the title and the online menu call it so) */
function setShow(v, view) {
  v = !!v; if (v === SET.open && (!v || !view || view === SET.view)) return;
  if (v && !SET.open) { SET.from = view === 'pause' ? 'pause' : state === 'title' ? 'title' : 'direct'; SET.i = 0; SET.t0 = performance.now() / 1000; try { for (const k in keys) keys[k] = false; } catch (e) { } }
  if (!v && SET.open && SET.from === 'title') { try { if (state === 'title' && typeof TM !== 'undefined') TM.sel = 0; } catch (e) { } } /* the title's cursor goes back to its first entry */
  SET.open = v; SET.listen = false; SET.msg = ''; if (v) { SET.view = view || 'keys'; SET.p = 0; SET.r = 0; if (SET.view !== 'pause') SET.i = 0; } setBeep(false);
}
function setView(view, i) { SET.view = view; SET.i = i | 0; SET.listen = false; SET.msg = ''; SET.t0 = performance.now() / 1000 - 1; setBeep(false); }
function setBack() { if (SET.view === 'pause' || SET.from !== 'pause') return setShow(false); setView('pause', { keys: 2, snd: 3, pic: 4, quit: 5 }[SET.view] || 0); }
/* leave the fight for the title */
function setToTitle() {
  setShow(false);
  try { dlgQ = []; dlgDone = null; charUI = null; cardNext = null; for (const id of ['dlg', 'card', 'boss', 'sel']) { const e = $(id); if (e) e.classList.add('hide'); } $('ban').style.opacity = 0; hs = slow = shake = flash = 0;
    try { clearTimeout(walkTm); clearTimeout(endTm); } catch (e) { }
    state = 'title'; twoP = false; for (const id of ['title', 'sub', 'start', 'keys']) { const e = $(id); if (e) e.classList.remove('hide'); } for (const k in keys) keys[k] = false; if (typeof TM !== 'undefined') TM.sel = 0; } catch (e) { if (SET.err++ < 5) console.error('to title:', e); }
}
function setCanChar() { try { return state === 'play' && !dlgQ.length && alive().length > 0 && !!heroes[SET.who && twoP && !setOnline() ? 1 : 0]; } catch (e) { return false; } }
const SPAUSE = ['FORTSÄTT', 'EGENSKAPER', 'KONTROLLER', 'LJUD', 'BILD', 'TILL TITELN'];
const SROWS = { snd: [['m', 'MUSIK', 'STRÅKAR, KÖR OCH KLOCKOR'], ['e', 'EFFEKTER', 'HUGG, STEG, RÖSTER OCH VÄDER']], pic: [['b', 'BLOD', 'HUR MYCKET BLOD ETT HUGG KASTAR'], ['s', 'SKAKNING', 'HUR HÅRT BILDEN SKAKAR VID TUNGA SLAG'], ['f', 'BLIXTAR', 'HUR STARKT BILDEN LYSER UPP VID SLAG OCH ÅSKA']] };
function setOptN(k) { return k === 'm' ? MUS.lv.length : SOPT[k].length; }
function setOptV(k) { return k === 'm' ? MUS.vol : SET.opt[k]; }
function setOptNm(k, i) { return k === 'm' ? uiS(MUS.nm[i]) : SOPT[k][i][1]; }
/* sound runs low to high, the picture settings from full down: "more" is always to the right on the bar */
function setOptStep(k, d) {
  const n = setOptN(k), up = k === 'm' || k === 'e'; let v = setOptV(k); if (d === 0) v = (v + (up ? 1 : n - 1)) % n; else v = clamp(v + (up ? d : -d), 0, n - 1); if (v === setOptV(k)) return setBeep(false);
  if (k === 'm') { try { mVol(v); } catch (e) { } } else { SET.opt[k] = v; setOptApply(); setOptSave(); } setBeep(true);
}
function setDo() {
  const v = SET.view, i = SET.i;
  if (v === 'pause') { if (i === 0) return setShow(false); if (i === 1) { if (!setCanChar()) return setSay('INTE JUST NU', true); const p = SET.who && twoP && !setOnline() ? 1 : 0; setShow(false); charUI = { p, c: 0, r: 0 }; return; }
    return setView(['', '', 'keys', 'snd', 'pic', 'quit'][i], i === 5 ? 0 : 0); }
  if (v === 'snd' || v === 'pic') { const R = SROWS[v]; if (i >= R.length) return setBack(); return setOptStep(R[i][0], 0); }
  if (v === 'quit') { if (i === 1) return setToTitle(); return setBack(); }
}
function setBind(code) {
  const a = SACT[SET.r][0], p = SET.p, me = SKEY[p];
  if (SBAN.includes(code)) return setSay('Den tangenten är upptagen av spelet - välj en annan', true);
  let msg = '';
  for (const q of [0, 1]) for (const [b, nm] of SACT) if (SKEY[q][b] === code && !(q === p && b === a)) { SKEY[q][b] = me[a]; msg = `${setName(code)} användes för ${nm} (spelare ${q + 1}) - de bytte plats`; }
  me[a] = code; SET.listen = false; setApply(); setSave(); setBeep(true); setSay(msg);
}
function setReset() { SKEY = [{ ...SDEF[0] }, { ...SDEF[1] }]; SET.listen = false; setApply(); setSave(); setBeep(true); setSay('Alla tangenter är återställda'); }
function setKey(e) {
  const c = e.code, N = SACT.length;
  if (SET.listen) { if (c === 'Escape') { SET.listen = false; setBeep(false); } else setBind(c); return; }
  if (c === 'Escape' || c === 'Backspace') return setBack();
  const K = [SKEY[0], SKEY[1]], has = (a, fix) => fix.includes(c) || K[0][a] === c || K[1][a] === c;
  if (twoP && !setOnline()) { if (Object.values(K[1]).includes(c)) SET.who = 1; else if (Object.values(K[0]).includes(c)) SET.who = 0; }
  const up = has('jump', ['ArrowUp', 'KeyW']) && c !== 'Space', dn = !up && has('drop', ['ArrowDown', 'KeyS']), lf = !up && !dn && has('l', ['ArrowLeft', 'KeyA']), rt = !up && !dn && !lf && has('r', ['ArrowRight', 'KeyD']), ok = !up && !dn && !lf && !rt && has('atk', ['Enter', 'NumpadEnter', 'Space']);
  if (SET.view === 'keys') {
    if (ok) { if (SET.r < N) { SET.listen = true; SET.msg = ''; setBeep(false); } else if (SET.p === 0) setReset(); else setBack(); return; }
    if (up) SET.r = (SET.r + N) % (N + 1); else if (dn) SET.r = (SET.r + 1) % (N + 1); else if (lf || rt) SET.p = 1 - SET.p; else return; return setBeep(false);
  }
  const n = SET.view === 'pause' ? SPAUSE.length : SET.view === 'quit' ? 2 : SROWS[SET.view].length + 1;
  if (ok) return setDo();
  if (SET.view === 'quit') { if (up || dn || lf || rt) { SET.i = 1 - SET.i; setBeep(false); } return; }
  if (up) { SET.i = (SET.i + n - 1) % n; return setBeep(false); } if (dn) { SET.i = (SET.i + 1) % n; return setBeep(false); }
  if ((lf || rt) && SET.view !== 'pause' && SET.i < SROWS[SET.view].length) setOptStep(SROWS[SET.view][SET.i][0], rt ? 1 : -1);
}

/* ---------- drawing ---------- */
function setHead(x, y, w, title, sub, subCol) { hfText(HF5, title, x + (w >> 1), y + 13, '#ffe6a0', 1, 2, 0, 2); if (sub) hfText(HF5, sub, x + (w >> 1), y + 32, subCol || '#8a8474', 1, 3); const ry = y + 44, hw = (w >> 1) - 16; uiR(x + 15, ry - 1, w - 30, 3, UIK); uiR(x + 16, ry, w - 32, 1, '#b01420'); uiR(x + (w >> 1) - 3, ry - 2, 7, 5, UIK); uiR(x + (w >> 1) - 2, ry - 1, 5, 3, '#c8963c'); uiR(x + (w >> 1) - 1, ry - 1, 2, 1, '#ffe6a0'); return hw; }
function setRowKeys() { const two = twoP && !setOnline(); return two ? [[[uiKeyName(SKEY[0].jump), uiKeyName(SKEY[0].drop), uiKeyName(SKEY[1].jump), uiKeyName(SKEY[1].drop)], 'VÄLJ'], [[uiKeyName(SKEY[0].atk), uiKeyName(SKEY[1].atk)], 'OK'], [['ESC'], 'TILLBAKA']] : [[[uiKeyName(SKEY[0].jump), uiKeyName(SKEY[0].drop)], 'VÄLJ'], [[uiKeyName(SKEY[0].atk), 'ENTER'], 'OK'], [['ESC'], 'TILLBAKA']]; }
function setDrawList() {
  const v = SET.view, cut = uiCut(), age = UI.t - SET.t0, oy = age < 0.05 ? 4 : age < 0.1 ? 2 : 0, online = setOnline();
  if (v === 'pause') {
    const PW = 300, n = SPAUSE.length, PH = 58 + n * 20 + 38, x = (W - PW) >> 1, y = ((H - cut - PH) >> 1) + oy; uiPanel(x, y, PW, PH, 0);
    setHead(x, y, PW, 'PAUS', online ? 'ONLINE · SPELET FORTSÄTTER FÖR DEN ANDRE' : twoP ? '' : 'SPELET VÄNTAR PÅ DIG', online ? '#e02a2a' : null);
    if (twoP && !online) { /* who holds the list: the one who last touched it */
      let tx = x + (PW >> 1) - 70; for (const q of [0, 1]) { const on = SET.who === q, tg = 'SPELARE ' + (q + 1), w = hfW(HF5, tg) + 10; uiR(tx - 1, y + 29, w + 2, 13, UIK); uiR(tx, y + 30, w, 11, on ? (q ? '#7a5a20' : '#8a0e16') : '#14121c'); uiR(tx, y + 30, w, 1, on ? (q ? '#ffe6a0' : '#e02a2a') : '#2e2c3c'); hfText(HF5, tg, tx + 5, y + 32, on ? '#ffffff' : '#5e5c78', 0, 3); tx += w + 8; } }
    SPAUSE.forEach((nm, i) => { const sel = SET.i === i, ry = y + 54 + i * 20, rx = x + 40, rw = PW - 80, off = i === 1 && !setCanChar(), danger = i === 5;
      if (sel) { uiPanel(rx, ry, rw, 16, 4); uiBrackets(rx - 3, ry - 3, rw + 6, 22); }
      hfText(HF5, nm, x + (PW >> 1), ry + 5, off ? '#5e5c78' : sel ? '#ffe6a0' : danger ? '#e02a2a' : '#d8d0b8', 1, sel ? 2 : 3);
      if (i === 1 && twoP && !online && sel) hfText(HF5, 'S' + (SET.who + 1), rx + rw - 8, ry + 5, '#d8d0b8', 2, 3);
      uiHit(rx, ry - 2, rw, 20, k => { if (SET.i !== i) { SET.i = i; setBeep(false); } if (k === 'down') setDo(); }); });
    if (SET.msg && UI.t - SET.msgT < 2.5) hfText(HF5, SET.msg, x + (PW >> 1), y + PH - 34, '#e02a2a', 1, 3);
    uiHints(setRowKeys().map(q => q[1] === 'TILLBAKA' ? [q[0], 'FORTSÄTT'] : q), x + (PW >> 1), y + PH - 21);
  } else if (v === 'quit') {
    const PW = 340, PH = 138, x = (W - PW) >> 1, y = ((H - cut - PH) >> 1) + oy; uiPanel(x, y, PW, PH, 0); setHead(x, y, PW, 'TILL TITELN', 'STRIDEN LÄMNAS. AKTEN BÖRJAR OM NÄSTA GÅNG.', '#e02a2a');
    hfText(HF5, 'ÄR DU SÄKER?', x + (PW >> 1), y + 56, '#e8dcd0', 1, 3);
    ['NEJ, STANNA', 'JA, LÄMNA'].forEach((nm, i) => { const sel = SET.i === i, bw = 116, bx = x + (PW >> 1) + (i ? 8 : -bw - 8), by = y + 76; uiPanel(bx, by, bw, 18, sel ? 4 : 3); if (sel) uiBrackets(bx - 3, by - 3, bw + 6, 24, i ? '#e02a2a' : '#ffe6a0', i ? '#ff8a7a' : '#ffffff'); hfText(HF5, nm, bx + (bw >> 1), by + 6, sel ? '#ffe6a0' : i ? '#e02a2a' : '#d8d0b8', 1, sel ? 2 : 3);
      uiHit(bx, by - 2, bw, 22, k => { if (SET.i !== i) { SET.i = i; setBeep(false); } if (k === 'down') setDo(); }); });
    uiHints([[[uiKeyName(SKEY[0].l), uiKeyName(SKEY[0].r)], 'VÄLJ'], [[uiKeyName(SKEY[0].atk), 'ENTER'], 'OK'], [['ESC'], 'TILLBAKA']], x + (PW >> 1), y + PH - 21);
  } else {
    const R = SROWS[v], PW = 360, n = R.length, PH = 58 + n * 28 + 24 + 62, x = (W - PW) >> 1, y = ((H - cut - PH) >> 1) + oy; uiPanel(x, y, PW, PH, 0); setHead(x, y, PW, v === 'snd' ? 'LJUD' : 'BILD', v === 'snd' ? 'MUSIK OCH EFFEKTER VAR FÖR SIG' : 'FÖR ÖGON SOM VILL HA DET LUGNARE');
    R.forEach(([k, nm, ds], i) => { const sel = SET.i === i, ry = y + 54 + i * 28, rx = x + 16, rw = PW - 32, N = setOptN(k), cur = setOptV(k), up = k === 'm' || k === 'e', val = up ? 0 : SOPT[k][cur][0], NB = up ? N - 1 : 2, lit = up ? cur : val >= 1 ? 2 : val > 0 ? 1 : 0;
      uiPanel(rx, ry, rw, 24, sel ? 4 : 1); if (sel) uiBrackets(rx - 3, ry - 3, rw + 6, 30);
      hfText(HF5, nm, rx + 10, ry + 9, sel ? '#ffe6a0' : '#e8dcd0', 0, sel ? 2 : 3); if (sel) hfText(HF5, ds, x + (PW >> 1), y + 58 + n * 28 + 26, '#8a8474', 1, 3);
      /* a bar of blocks: one block per step above "off" */
      const bx = rx + rw - 128, bw = 12; if (sel) { for (let j = 0; j < 4; j++) { uiR(bx - 9 + j, ry + 11 - j, 1, j * 2 + 1, '#c8963c'); uiR(bx + NB * (bw + 2) + 6 - j, ry + 11 - j, 1, j * 2 + 1, '#c8963c'); } }
      for (let j = 0; j < NB; j++) { const on = j < lit, px = bx + j * (bw + 2); uiR(px - 1, ry + 6, bw + 2, 12, UIK); if (on) { const red = k === 'b'; uiR(px, ry + 7, bw, 10, red ? '#b01420' : '#c8963c'); uiR(px, ry + 7, bw, 2, red ? '#e02a2a' : '#ffe6a0'); uiR(px, ry + 15, bw, 2, red ? '#5a0810' : '#7a5a20'); uiR(px, ry + 7, 1, 1, '#ffffff'); } else { uiR(px, ry + 7, bw, 10, '#14121c'); uiR(px, ry + 16, bw, 1, '#2e2c3c'); } }
      hfText(HF5, setOptNm(k, cur), rx + rw - 10, ry + 9, lit ? '#e8dcd0' : '#8a8474', 2, 3);
      uiHit(rx, ry - 2, rw, 28, (kk, mx) => { if (SET.i !== i) { SET.i = i; setBeep(false); } if (kk === 'down') { const mid = bx + NB * (bw + 2) / 2; if (mx >= bx - 14 && mx < bx + NB * (bw + 2) + 12) setOptStep(k, mx < mid ? -1 : 1); else setOptStep(k, 0); } }); });
    { const sel = SET.i === n, bw = 110, bx = x + ((PW - bw) >> 1), by = y + 58 + n * 28; uiPanel(bx, by, bw, 16, sel ? 4 : 3); if (sel) uiBrackets(bx - 3, by - 3, bw + 6, 22); hfText(HF5, 'TILLBAKA', bx + (bw >> 1), by + 5, sel ? '#ffe6a0' : '#d8d0b8', 1, sel ? 2 : 3); uiHit(bx, by - 2, bw, 20, k => { if (SET.i !== n) { SET.i = n; setBeep(false); } if (k === 'down') setBack(); }); }
    if (v === 'pic' && online) hfText(HF5, 'GÄLLER BARA DIN EGEN BILD', x + (PW >> 1), y + PH - 36, '#5e5c78', 1, 3);
    uiHints([[[uiKeyName(SKEY[0].jump), uiKeyName(SKEY[0].drop)], 'VÄLJ'], [[uiKeyName(SKEY[0].l), uiKeyName(SKEY[0].r)], 'ÄNDRA'], [['ESC'], 'TILLBAKA']], x + (PW >> 1), y + PH - 21);
  }
}
/* the small sign in front of each action: the status display's own icons where it has them */
function setActIcon(a, x, y, col) {
  const R7 = typeof HUDIC !== 'undefined' ? HUDIC[a] : null;
  if (R7) { for (let py = 0; py < 7; py++) for (let px = 0; px < 7; px++) if (R7[py] >> (6 - px) & 1) uiR(x + px, y + py, 1, 1, col); return; }
  const s = { l: '←', r: '→', jump: '↑', drop: '↓', sk1: '1', sk2: '2' }[a]; if (s) return hfText(HF5, s, x + 3, y, col, 1, 3);
  for (let i = 0; i < 4; i++) { uiR(x + 3 - i, y + i, i * 2 + 1, 1, col); uiR(x + 3 - i, y + 6 - i, i * 2 + 1, 1, col); }
}
function setDrawKeys() {
  const cut = uiCut(), age = UI.t - SET.t0, oy = age < 0.05 ? 4 : age < 0.1 ? 2 : 0, N = SACT.length, X0 = 40, Y0 = 16 + oy, PW = W - 80, PH = H - 30 - cut, rh = clamp(floor((PH - 114) / N), 14, 20), gy = Y0 + 52, C = [X0 + 262, X0 + 432];
  uiPanel(X0, Y0, PW, PH, 0); hfText(HF5, 'KONTROLLER', X0 + 18, Y0 + 13, '#ffe6a0', 0, 2, 0, 2); hfText(HF5, 'VÄLJ EN RUTA, TRYCK NY TANGENT', X0 + 18, Y0 + 32, '#8a8474', 0, 3);
  for (const q of [0, 1]) { const tg = 'SPELARE ' + (q + 1), w = hfW(HF5, tg) + 16, tx = C[q] - (w >> 1); uiR(tx - 1, Y0 + 27, w + 2, 15, UIK); uiR(tx, Y0 + 28, w, 13, q ? '#7a5a20' : '#8a0e16'); uiR(tx, Y0 + 28, w, 1, q ? '#ffe6a0' : '#e02a2a'); uiR(tx, Y0 + 40, w, 1, q ? '#3a2a0c' : '#5a0810'); hfText(HF5, tg, C[q], Y0 + 31, '#ffffff', 1, 0); }
  uiPanel(X0 + 14, gy - 4, PW - 28, N * rh + 6, 1);
  SACT.forEach(([a, nm], r) => { const y = gy + r * rh, my = y + ((rh - 13) >> 1); if (r & 1) uiR(X0 + 15, y - 1, PW - 30, rh, '#0e0b15'); if (r === 4 || r === 9) uiR(X0 + 15, y - 2, PW - 30, 1, '#2e2c3c');
    const rowOn = SET.r === r; setActIcon(a, X0 + 24, my + 3, rowOn ? '#ffe6a0' : '#8a8474'); hfText(HF5, uiS(nm), X0 + 40, my + 3, rowOn ? '#ffe6a0' : '#e8dcd0', 0, 3);
    for (const p of [0, 1]) { const on = rowOn && SET.p === p, ls = on && SET.listen, lab = ls ? 'TRYCK EN TANGENT' : uiKeyName(SKEY[p][a]), w = max(26, uiCapW(lab)), cx = C[p] - (w >> 1);
      if (SKEY[p][a] !== SDEF[p][a] && !ls) { uiR(cx - 8, my + 4, 4, 4, UIK); uiR(cx - 7, my + 5, 2, 2, '#ffe6a0'); }
      uiCap(cx, my, lab, ls ? (floor(UI.t * 4) & 1 ? 2 : 1) : on ? 1 : 0, false, 26); if (on && !ls) uiBrackets(cx - 4, my - 4, w + 8, 21);
      /* the other keys that do the same when one player has the keyboard alone */
      if (p === 0 && SLIST.includes(a) && !ls) { let ex = cx + w + 6; for (const k of (KM[0][a] || []).slice(1)) { const s2 = uiKeyName(k); uiCap(ex, my, s2, 3); ex += uiCapW(s2) + 3; } }
      uiHit(cx - 6, y, w + 12, rh, k => { if (SET.listen) return; if (SET.r !== r || SET.p !== p) { SET.r = r; SET.p = p; if (k !== 'down') setBeep(false); } if (k === 'down') { SET.listen = true; SET.msg = ''; setBeep(false); } }); } });
  const fy = gy + N * rh + 8; uiCap(X0 + 18, fy - 1, '+', 3); hfText(HF5, 'ÄVEN NÄR EN SPELAR ENSAM', X0 + 36, fy + 2, '#5e5c78', 0, 3); uiR(X0 + 200, fy + 3, 4, 4, UIK); uiR(X0 + 201, fy + 4, 2, 2, '#ffe6a0'); hfText(HF5, 'ÄNDRAD', X0 + 208, fy + 2, '#5e5c78', 0, 3);
  [['ÅTERSTÄLL ALLA', 0], [SET.from === 'pause' ? 'TILLBAKA' : 'STÄNG', 1]].forEach(([nm, p]) => { const sel = SET.r === N && SET.p === p, bw = 118, bx = p ? X0 + PW - 18 - bw : X0 + PW - 18 - bw * 2 - 10, by = fy - 2; uiPanel(bx, by, bw, 15, sel ? 4 : 3); if (sel) uiBrackets(bx - 3, by - 3, bw + 6, 21); hfText(HF5, nm, bx + (bw >> 1), by + 4, sel ? '#ffe6a0' : '#d8d0b8', 1, sel ? 2 : 3);
    uiHit(bx, by - 2, bw, 19, k => { if (SET.listen) return; if (SET.r !== N || SET.p !== p) { SET.r = N; SET.p = p; if (k !== 'down') setBeep(false); } if (k === 'down') { if (p) setBack(); else setReset(); } }); });
  const hy = Y0 + PH - 21;
  if (SET.msg && UI.t - SET.msgT < 5) hfText(HF5, SET.msg, X0 + (PW >> 1), hy + 3, SET.warn ? '#e02a2a' : '#ffe6a0', 1, 3);
  else if (SET.listen) uiHints([[['ESC'], 'AVBRYTER']], X0 + (PW >> 1), hy);
  else uiHints([[['↑', '↓', '←', '→'], 'VÄLJ'], [['ENTER'], 'BYT TANGENT'], [['ESC'], SET.from === 'pause' ? 'TILLBAKA' : 'STÄNG']], X0 + (PW >> 1), hy);
}
/* everything of the kit that is open, drawn over the finished frame */
function uiOverlay() {
  const wantC = !!charUI && state === 'play' && !SET.open && !(typeof dlgQ !== 'undefined' && dlgQ.length), online = typeof NET !== 'undefined' && NET.open;
  if (!wantC && !SET.open) { if (UI.hits.length) UI.hits = []; if (!charUI) CH.cur = null; return; }
  const og = g; g = main; main.save(); main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = 1; main.globalCompositeOperation = 'source-over'; main.imageSmoothingEnabled = false; UI.t = performance.now() / 1000; UI.hits = [];
  try { if (wantC) charDraw(); if (SET.open && !online) { uiDim((UI.t - SET.t0) < 0.05 ? 1 : (UI.t - SET.t0) < 0.1 ? 2 : 3); if (SET.view === 'keys') setDrawKeys(); else setDrawList(); } }
  catch (e) { if (SET.err++ < 5) console.error('ui:', e); }
  finally { main.restore(); g = og; }
}
{
  setGlyphs(); setLoad(); setOptLoad();
  /* the old page element is gone; the name stays so nothing that looks for it breaks */
  const stop = e => { e.stopImmediatePropagation(); e.preventDefault(); };
  /* capture phase on the document, so the game never sees keys pressed while a screen is open */
  document.addEventListener('keydown', e => {
    if (SET.open) { if (/^F\d+$/.test(e.code) || e.ctrlKey || e.metaKey) return; stop(e); try { audio(); } catch (er) { } if (!e.repeat) setKey(e); return; }
    if (e.code === 'Escape' && !e.repeat && state === 'play' && !(typeof charUI !== 'undefined' && charUI)) { stop(e); setShow(true, 'pause'); }
  }, true);
  document.addEventListener('keyup', e => { if (SET.open) stop(e); }, true);
  /* the title menu's Kontroller entry (and K) opens the key screen */
  if (typeof tmHelp === 'function') tmHelp = function (v) { if (v) setShow(true); };
  /* pause the game while a screen is open (online, js/net.js lets the world run on) */
  const upd0 = update; update = function (dt) { if (SET.open) return; upd0(dt); };
  /* the screens are drawn after everything else in the frame; the flash setting is applied round the frame's own drawing */
  const ren0 = render; render = function () {
    if (SET.first) { SET.first = false; setOptApply(); } setBus();
    const q = SET.applyQ && state === 'play' ? SOPT.f[SET.opt.f][0] : 1, f0 = flash, l0 = lightning;
    if (q < 1) { flash *= q; lightning *= q; }
    try { ren0.apply(this, arguments); } finally { if (q < 1) { flash = q > 0 && flash > 0 ? flash / q : f0; lightning = q > 0 && lightning > 0 ? lightning / q : l0; } }
    uiOverlay(); };
}
