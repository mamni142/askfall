/* Askfall: status display and damage numbers. Everything here is pixel art drawn in code on the 480x270 canvas:
   an action bar of bone, iron and gold in the top corner of the screen (blood in a lancet vial on the left, the abilities and the
   rune gem in the middle, mana on the right), the hit chain in the top corner, and bitmap fonts for every figure and word. */

/* ---------- bitmap pixel fonts: 3x5 for labels, 5x7 for words and hits, 7x9 numerals for heavy hits and the chain ---------- */
const HF3 = hfMake(5, 'A30205070505 B30605060506 C30304040403 D30605050506 E30704060407 F30704060404 G30304050503 H30505070505 I30702020207 J30101010502 K30505060505 L30404040407 M30507070505 N30605050505 O30205050502 P30605060404 Q30205050703 R30605060505 S30304020106 T30702020202 U30505050507 V30505050502 W30505070705 X30505020505 Y30505020202 Z30701020407 030705050507 130206020207 230601020407 330601020106 430505070101 530704060106 630304070507 730701020202 830705070507 930705070106 +30002070200 -30000070000 :10001000100 .10000000001 ,20000000102 !10101010001 /30101020404 ·10000010000');
const HF5 = hfMake(7, 'A5040a11111f1111 B51e11111e11111e C50f10101010100f D51e11111111111e E51f10101e10101f F51f10101e101010 G50f10101311110f H51111111f111111 I307020202020207 J50702020202120c K511121418141211 L51010101010101f M5111b1515111111 N511191515131111 O50e11111111110e P51e11111e101010 Q50e11111115120d R51e11111e141211 S50f10100e01011e T51f040404040404 U51111111111110e V51111110a0a0404 W511111115151b11 X511110a040a1111 Y511110a04040404 Z51f01020408101f 050e11131519110e 15040c040404040e 250e11010204081f 351e01010e01011e 4502060a121f0202 551f101e0101110e 650e10101e11110e 751f010204040808 850e11110e11110e 950e11110f01010e +50004041f040400 -40000000f000000 !101010101010001 .100000000000001 :100000100000100 /501010204081010 ,200000000010102 ?50e110102040004 \'101010000000000 "305050000000000 (201020202020201 )202010101010102 ;200001000010102 ·100000001000000');
const HF7 = hfMake(9, '073e636363636363633e 160c1c3c0c0c0c0c0c3f 273e6303060c1830607f 373e6303031e0303633e 47060e1e36667f060606 577f60607e030303633e 671e30607e636363633e 777f0306060c0c181818 873e6363633e6363633e 973e6363633f0303063c +600000c0c3f3f0c0c00 -5000000001f1f000000 !2030303030303000303');
function hfMake(h, data) {
  const f = { h, g: {}, list: [], cw: 0, ch: h + 5, sp: h > 5 ? 3 : 2, cache: [new Map(), new Map(), new Map(), new Map()] };
  for (const t of data.split(' ')) { const w = +t[1], rows = []; for (let i = 0; i < h; i++) rows.push(parseInt(t.substr(2 + i * 2, 2), 16)); f.g[t[0]] = { w, rows, acc: 0, i: f.list.length }; f.list.push(f.g[t[0]]); f.cw = max(f.cw, w + 2); }
  for (const [c, b, a] of [['Å', 'A', 2], ['Ä', 'A', 1], ['Ö', 'O', 1]]) if (f.g[b]) { f.g[c] = { w: f.g[b].w, rows: f.g[b].rows, acc: a, i: f.list.length }; f.list.push(f.g[c]); }
  return f;
}
/* one glyph sheet per font, colour, style (0 ink outline, 1 dipped in blood, 2 dipped in gold, 3 no outline) and dither step (0 solid .. 3 nearly gone); built once, on first use */
function hfAtlas(f, col, st, d) {
  const M = f.cache[st]; let A = M.get(col); if (!A) M.set(col, A = [null, null, null, null]); if (A[d]) return A[d];
  const c = mk(f.cw * f.list.length, f.ch), x = c.getContext('2d'), rgb = /^#[0-9a-f]{6}$/i.test(col) ? hex(col) : [232, 216, 200],
    mix = (t, k) => 'rgb(' + rgb.map((v, i) => round(v + (t[i] - v) * k)).join(',') + ')',
    base = mix(rgb, 0), lite = mix([255, 255, 255], 0.55), dark = st === 1 ? '#b01420' : st === 2 ? '#c8741a' : mix([10, 4, 12], 0.42), ink = st === 1 ? '#2a0408' : st === 2 ? '#2a1204' : '#050308', nd = f.h > 7 ? 3 : f.h > 5 ? 2 : 1;
  for (let pass = st === 3 ? 1 : 0; pass < 2; pass++) f.list.forEach((G, gi) => { const x0 = gi * f.cw + 1, y0 = 3,
      px = (X, Y) => { if (!pass) { x.fillStyle = ink; x.fillRect(x0 + X - 1, y0 + Y - 1, 3, 4); } else { x.fillStyle = Y <= 0 ? lite : Y >= f.h - nd || (f.h > 5 && Y === f.h - nd - 1 && (X & 1)) ? dark : base; x.fillRect(x0 + X, y0 + Y, 1, 1); } };
    for (let Y = 0; Y < f.h; Y++) for (let X = 0; X < G.w; X++) if (G.rows[Y] >> (G.w - 1 - X) & 1) px(X, Y);
    if (G.acc === 1) { px(G.w > 3 ? 1 : 0, -2); px(G.w > 3 ? 3 : 2, -2); } else if (G.acc === 2) px(G.w >> 1, -2); });
  if (d) for (let Y = 0; Y < c.height; Y++) for (let X = 0; X < c.width; X++) if (BAYER[(X & 3) + (Y & 3) * 4] < d * 4) x.clearRect(X, Y, 1, 1);
  return A[d] = c;
}
function hfW(f, s) { let w = 0; for (let i = 0; i < s.length; i++) { const G = f.g[s[i]]; w += (G ? G.w : f.sp) + 1; } return w - 1; }
/* y is the top of the capital height; al 0 left, 1 centred, 2 right; sc is a whole-number scale */
function hfText(f, s, x, y, col, al, st, d, sc) {
  st = st || 0; d = d || 0; sc = sc || 1; const A = hfAtlas(f, col, st, d); if (al) x -= al === 1 ? (hfW(f, s) * sc) >> 1 : hfW(f, s) * sc;
  for (let i = 0; i < s.length; i++) { const G = f.g[s[i]]; if (!G) { x += (f.sp + 1) * sc; continue; } g.drawImage(A, G.i * f.cw, 0, G.w + 2, f.ch, x - sc, y - 3 * sc, (G.w + 2) * sc, f.ch * sc); x += (G.w + 1) * sc; }
}

/* ---------- the action bar: static parts painted once per class ---------- */
const HUDW = 161, HUDH = 42;
const HUD = { t: 0, ox: 0, oy: 0, nums: [], none: [], numsDone: false, sets: {}, dg: [], bub: [], vh: [], vt: [], s: [0, 1].map(() => ({ h: null, hp: 1, mn: 1, sl: 0, sv: 0, ml: 0, mv: 0, hit: 0, wr: false, wrT: 0, ok: [-1, -1, -1, -1, -1, -1], bl: [0, 0, 0, 0, 0, 0], rk: -1, rkT: 0, kl: ['J', 'K', 'L', 'U', 'O', 'P'], kc: ['', '', '', '', '', ''], kb: 'I' })) };
const hudArch = t => t >= 20 ? 15 : max(1, round(sqrt(453.7 - (20 - t) * (20 - t)) - 6.3));
for (let i = 0; i < 100; i++) HUD.dg.push(String(i)); for (let i = 0; i < 5; i++) HUD.bub.push([floor(hash(i, 5) * 18) - 9, 2.2 + hash(i, 6) * 3, hash(i, 7) * 30]);
for (let y = 0; y < HUDH; y++) HUD.vh.push(y >= 7 && y <= 36 ? max(0, hudArch(y - 7) - 4) : 0);
for (let dx = -11; dx < 11; dx++) { let y = 7; while (y < 36 && HUD.vh[y] < (dx < 0 ? -dx : dx + 1)) y++; HUD.vt.push(y); }
/* icons, 7x7: light attack, heavy attack, roll, bolt, the four talent skills, and a fallback */
const HUDIC = { atk: [0x01, 0x03, 0x06, 0x4c, 0x38, 0x30, 0x48], heavy: [0x41, 0x63, 0x36, 0x1c, 0x08, 0x00, 0x7f], roll: [0x3c, 0x42, 0x02, 0x0a, 0x1e, 0x08, 0x00], cast: [0x40, 0x24, 0x1c, 0x3e, 0x1c, 0x08, 0x00], virvel: [0x38, 0x45, 0x41, 0x49, 0x41, 0x51, 0x0e], fall: [0x08, 0x08, 0x08, 0x2a, 0x1c, 0x08, 0x7f], kast: [0x30, 0x78, 0x78, 0x38, 0x04, 0x02, 0x01], vigd: [0x08, 0x2a, 0x1c, 0x7f, 0x1c, 0x2a, 0x08], _: [0x08, 0x1c, 0x3e, 0x7f, 0x3e, 0x1c, 0x08] };
const HUDSKULL = ['..aaaaa..', '.aabbbbb.', 'aabbbbbbc', 'abbbbbbbc', 'akkbbbkkc', 'akkbcbkkc', 'abbbkbbcc', '.cbbkbbc.', '.bkbkbkc.', '.b.b.b.c.'];
const HUDPAL = { k: '#0a0408', a: '#f0e8d0', b: '#d8d0b8', c: '#8a8474' }, HUDSX = [41, 51, 61, 89, 99, 109];
function hudBuild(cls) {
  if (HUD.sets[cls]) return HUD.sets[cls];
  const base = mk(HUDW, HUDH), ink = '#050308'; let X = base.getContext('2d');
  const P = (px, py, w, h, c) => { X.fillStyle = c; X.fillRect(px, py, w, h); },
    art = (ox, oy, rows) => { for (let pass = 0; pass < 2; pass++) rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') { if (!pass) P(ox + i - 1, oy + j - 1, 3, 3, ink); else P(ox + i, oy + j, 1, 1, HUDPAL[r[i]]); } }); };
  /* the iron slab between the vials, with thorns along its upper edge */
  P(27, 6, 107, 35, ink); P(28, 7, 105, 1, '#5e5c78'); P(28, 8, 105, 1, '#383646'); P(28, 9, 105, 29, '#14121c'); P(28, 38, 105, 1, '#2e2c3c'); P(28, 39, 105, 1, '#1c1a26');
  for (let py = 9; py < 38; py++) for (let px = 28 + (py & 1) * 2; px < 133; px += 4) if (hash(px, py) > 0.55) P(px, py, 1, 1, '#1c1a26');
  for (const tx of [46, 56, 66, 94, 104, 114]) { P(tx - 1, 4, 3, 3, ink); P(tx, 3, 1, 1, ink); P(tx, 4, 1, 3, '#d8d0b8'); P(tx, 7, 1, 1, '#f0e8d0'); } for (const tx of [51, 61, 99, 109]) P(tx, 7, 1, 1, '#a8a6c2');
  /* experience in two channels that run round the level shield; stamina in one long channel below */
  P(41, 9, 33, 4, ink); P(87, 9, 33, 4, ink); P(42, 10, 31, 2, '#1c1408'); P(88, 10, 31, 2, '#1c1408'); P(33, 33, 94, 4, ink); P(34, 34, 92, 2, '#1a160a'); P(33, 37, 94, 1, '#383646');
  /* six sockets for the abilities */
  for (const sx of HUDSX) { P(sx, 14, 11, 11, ink); P(sx + 1, 15, 9, 1, '#8a8474'); P(sx + 1, 15, 1, 9, '#8a8474'); P(sx + 1, 23, 9, 1, '#4a3c44'); P(sx + 9, 15, 1, 9, '#4a3c44'); P(sx + 1, 15, 1, 1, '#d8d0b8'); P(sx + 2, 16, 7, 7, '#0c0a12'); P(sx + 5, 18, 1, 1, '#2e2c3c'); P(sx + 5, 19, 1, 2, '#1c1a26'); }
  /* the rune gem in the middle */
  for (let dy = -6; dy <= 6; dy++) { const w = 6 - abs(dy); P(80 - w, 19 + dy, w * 2 + 1, 1, ink); }
  for (let dy = -5; dy <= 5; dy++) { const w = 5 - abs(dy); P(80 - w, 19 + dy, w * 2 + 1, 1, dy < -2 ? '#ffe6a0' : dy < 2 ? '#c8963c' : '#7a5a20'); }
  for (let dy = -4; dy <= 4; dy++) { const w = 4 - abs(dy); P(80 - w, 19 + dy, w * 2 + 1, 1, cls ? '#1a1408' : '#0a1418'); }
  P(80, 14, 1, 1, '#ffffff'); P(73, 19, 1, 1, ink); P(87, 19, 1, 1, ink);
  /* the level on a gold shield that crowns the bar */
  P(73, 1, 15, 8, ink); P(74, 9, 13, 1, ink); P(76, 10, 9, 1, ink); P(78, 11, 5, 1, ink); P(80, 12, 1, 1, ink);
  P(74, 2, 13, 1, '#ffe6a0'); P(74, 3, 1, 6, '#c8963c'); P(86, 3, 1, 6, '#7a5a20'); P(75, 3, 11, 6, cls ? '#1c1a3a' : '#2a060c'); P(75, 9, 11, 1, '#7a5a20'); P(77, 10, 7, 1, '#7a5a20'); P(79, 11, 3, 1, '#7a5a20'); P(74, 2, 1, 1, '#ffffff');
  /* two skulls keep watch where the vials meet the slab */
  art(31, 0, HUDSKULL); art(121, 0, HUDSKULL);
  /* the lancet vials: bone outside, glass inside; blood on the left, mana on the right */
  for (const [vx, bg] of [[0, ['#1e0a10', '#14060a', '#0c0408']], [131, ['#10143a', '#0a0c20', '#060814']]]) {
    P(vx + 13, 0, 4, 2, ink); P(vx + 14, 0, 2, 1, '#ffe6a0');
    for (let y = 1; y <= 38; y++) for (let k = 0; k < 5; k++) { const tt = y - 1 - round(k * 1.5), hw = tt < 0 ? 0 : hudArch(tt) - k; if (hw < 1 || y > 38 - (k > 2 ? k - 2 : 0)) continue; if (k === 4 && y > 36) continue;
      if (k === 0 || k === 3) P(vx + 15 - hw, y, hw * 2, 1, ink); else if (k < 3) { P(vx + 15 - hw, y, hw, 1, k === 1 ? '#d8d0b8' : '#b8b09a'); P(vx + 15, y, hw, 1, k === 1 ? '#8a8474' : '#5a5048'); if (k === 1 && tt < 8) P(vx + 15 - hw, y, 1, 1, '#f0e8d0'); }
      else P(vx + 15 - hw, y, hw * 2, 1, bg[y < 14 ? 0 : y < 30 ? 1 : 2]); }
    P(vx, 37, 30, 5, ink); P(vx + 1, 38, 28, 1, '#d8d0b8'); P(vx + 1, 39, 28, 1, '#8a8474'); P(vx + 1, 40, 28, 1, '#5a5048'); P(vx + 1, 38, 1, 1, '#f0e8d0'); for (let i = 0; i < 3; i++) P(vx + 7 + i * 7, 39, 2, 1, '#c8963c'); }
  /* glass laid over the liquids: a lit flank, a shadowed flank, measure marks, a glint */
  const glass = mk(HUDW, HUDH); X = glass.getContext('2d');
  for (const vx of [0, 131]) { for (let y = 12; y <= 34; y++) { const hw = HUD.vh[y]; if (hw > 4) { P(vx + 15 - hw + 1, y, 1, 1, 'rgba(255,255,255,0.22)'); P(vx + 15 + hw - 2, y, 2, 1, 'rgba(0,0,0,0.28)'); } } P(vx + 8, 11, 1, 5, 'rgba(255,255,255,0.4)'); P(vx + 9, 10, 1, 2, 'rgba(255,255,255,0.4)'); P(vx + 4, 36, 22, 1, 'rgba(0,0,0,0.3)');
    for (const q of [0.25, 0.5, 0.75]) { const y = 36 - round(30 * q); P(vx + 15 - HUD.vh[y], y, 2, 1, 'rgba(0,0,0,0.55)'); P(vx + 13 + HUD.vh[y], y, 2, 1, 'rgba(0,0,0,0.55)'); } }
  P(78, 17, 1, 1, 'rgba(255,255,255,0.5)'); P(79, 16, 1, 1, 'rgba(255,255,255,0.5)');
  /* silhouettes for flashes and for the heat of wrath, a dithered veil with cracked glass for the fallen */
  const sil = c => { const s = mk(HUDW, HUDH), sx = s.getContext('2d'); sx.drawImage(base, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = c; sx.fillRect(0, 0, HUDW, HUDH); return s; };
  const veil = mk(HUDW, HUDH); X = veil.getContext('2d'); X.fillStyle = 'rgba(5,3,8,0.5)'; X.fillRect(0, 0, HUDW, HUDH); X.fillStyle = ink; for (let py = 0; py < HUDH; py++) for (let px = py & 1; px < HUDW; px += 2) X.fillRect(px, py, 1, 1);
  X.globalCompositeOperation = 'destination-in'; X.drawImage(base, 0, 0); X.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 16; i++) P(8 + (i >> 1) + (i * 7 % 3), 12 + i, 1, 1, i % 3 ? '#5a5048' : '#8a8474'); for (let i = 0; i < 7; i++) P(17 + i, 20 + (i * 5 % 4), 1, 1, '#5a5048');
  /* ability icons: lit, spent and white, for each of the six slots */
  const ic = mk(42, 21); X = ic.getContext('2d'); const SK = SKILLS[cls] || [], NM = ['atk', 'heavy', 'roll', 'cast', SK[0], SK[1]], IC = cls ? ['#fff8dc', '#ffd060', '#c8963c'] : ['#bff8ee', '#3fd0c0', '#1a8a8a'], IB = ['#ffffff', '#d8d0b8', '#8a8474'];
  for (let i = 0; i < 6; i++) { const R7 = HUDIC[NM[i]] || HUDIC._, C3 = i < 3 ? IB : IC; for (let py = 0; py < 7; py++) for (let px = 0; px < 7; px++) if (R7[py] >> (6 - px) & 1) { P(i * 7 + px, py, 1, 1, C3[py < 2 ? 0 : py < 5 ? 1 : 2]); P(i * 7 + px, 7 + py, 1, 1, py < 4 ? '#4a4858' : '#34323f'); P(i * 7 + px, 14 + py, 1, 1, '#ffffff'); } }
  /* a ragged halo of rays, two phases, for wrath */
  const rays = [0, 1].map(ph => { const c = mk(64, 64), cx2 = c.getContext('2d'), C2 = cls ? ['#fff8dc', '#ffd060'] : ['#ff7a3a', '#a01018'];
    for (let py = 0; py < 64; py++) for (let px = 0; px < 64; px++) { const dx = px - 31.5, dy = py - 31.5, r = hypot(dx, dy), v = (1 - r / 32) * (0.45 + 0.55 * cos(Math.atan2(dy, dx) * 10 + ph * PI)); if (v > 0.12 + BAYER[(px & 3) + (py & 3) * 4] / 20) { cx2.fillStyle = C2[v > 0.5 ? 0 : 1]; cx2.fillRect(px, py, 1, 1); } } return c; });
  return HUD.sets[cls] = { base, glass, white: sil('#ffffff'), red: sil('#e02a2a'), heat: sil(cls ? '#ffe6a0' : '#ff4a1a'), veil, ic, rays };
}

/* ---------- drawing in the bar's own coordinates ---------- */
function hb(x, y, w, h, c) { if (w <= 0 || h <= 0) return; g.fillStyle = c; g.fillRect(HUD.ox + x, HUD.oy + y, w, h); }
const HUDBL = ['#ff8a7a', '#e02a2a', '#c8141e', '#b01420', '#8a0e16', '#5a0810'], HUDBP = ['#ffffff', '#ff8a7a', '#e02a2a', '#c8141e', '#b01420', '#8a0e16'], HUDBW = ['#fff0b0', '#ffb04a', '#ff7a3a', '#e8401c', '#c8280e', '#8a1408'], HUDMN = ['#e8eeff', '#9ab0ff', '#5a72f0', '#3a52e0', '#2636b0', '#1c2a90'];
const HUDGEM = [[['#bff8ee', '#3fd0c0', '#1a7a8a'], ['#ffd27a', '#ff5a2a', '#a01018']], [['#fff8dc', '#ffd060', '#c8963c'], ['#ffffff', '#fff0b0', '#ffd060']]];
const hudDg = n => HUD.dg[n] || String(n);
/* the label of a bound key as it is printed on a Swedish keyboard, in at most two glyphs the 3x5 font has */
const HUDKN = { Comma: ',', Period: '.', Slash: '-', Minus: '+', Space: 'SP', Enter: 'EN', Tab: 'TB', Backspace: 'BS', ArrowLeft: 'VÄ', ArrowRight: 'HÖ', ArrowUp: 'UP', ArrowDown: 'NE', ShiftLeft: 'SK', ShiftRight: 'SK', ControlLeft: 'CT', ControlRight: 'CT', AltLeft: 'AL', AltRight: 'AG', Semicolon: 'Ö', Quote: 'Ä', BracketLeft: 'Å', CapsLock: 'CL', NumpadEnter: 'NE', NumpadAdd: 'N+', NumpadSubtract: 'N-', NumpadDecimal: 'N.' };
const hudKey = k => { if (Array.isArray(k)) k = k[0]; k = String(k || ''); if (HUDKN[k]) return HUDKN[k]; if (/^Numpad\d$/.test(k)) return 'N' + k[6]; if (/^F\d+$/.test(k)) return k.slice(0, 2); const t = k.replace(/^Key|^Digit/, '').toUpperCase(); return /^[A-Z0-9]$/.test(t) ? t : t.replace(/[^A-Z0-9]/g, '').slice(0, 2) || '!'; };
/* a lancet of liquid: lv and lag in rows (0..30); the surface tilts with sl, ripples, and carries a bright meniscus */
function hudVial(cx, lv, lag, sl, C, ph) {
  const n = round(lv), ln = round(lag);
  for (let r = n; r < ln; r++) { const y = 36 - r, hw = HUD.vh[y]; hb(cx - hw, y, hw * 2, 1, r === ln - 1 ? '#ffffff' : r & 1 ? '#f0d8c8' : '#c8a898'); }
  if (n <= 0) return;
  for (let r = 0; r < n - 2; r++) { const y = 36 - r, hw = HUD.vh[y]; hb(cx - hw, y, hw * 2, 1, C[r < n * 0.3 ? 5 : r < n * 0.62 ? 4 : 3]); }
  const y2 = min(36, 38 - n);
  for (let dx = -11; dx < 11; dx++) { const top = clamp(n + round(sl * (dx + 0.5) / 11 + (n < 30 ? sin(time * 4 + dx * 0.7 + ph) * 0.7 : 0)), 1, 30), y1 = max(37 - top, HUD.vt[dx + 11]); if (y2 < y1) continue; hb(cx + dx, y1, 1, y2 - y1 + 1, C[2]); hb(cx + dx, y1, 1, 1, C[0]); if (y2 > y1) hb(cx + dx, y1 + 1, 1, 1, C[1]); }
}

function hudHero(h, sl, dt) {
  const S = HUD.s[sl], p = h.pg || PROG[0], cls = h.id ? 1 : 0, A = hudBuild(cls), dead = h.st === 'dead', mhp = h.mhp || 100, hp = dead ? 0 : clamp(h.hp / mhp, 0, 1), mn = clamp(h.mana / (h.mmana || 100), 0, 1), SK = SKILLS[h.id] || [], guest = sl === 1 && typeof netGuest === 'function' && netGuest() && typeof KM !== 'undefined' && !!KM[0], km = (guest ? KM[0] : h.km) || {}, remote = typeof NET !== 'undefined' && !!NET && !!NET.up && sl !== (typeof netGuest === 'function' && netGuest() ? 1 : 0);   // online, the guest plays the second hero with the one-player keys
  /* state kept between frames: the slosh of the liquids, the jolt of a hit, the start of wrath, abilities coming back, the rank climbing */
  if (S.h !== h) { S.h = h; S.hp = hp; S.mn = mn; S.sl = S.sv = S.ml = S.mv = S.hit = S.wrT = S.rkT = 0; S.wr = h.wrath > 0; S.rk = -1; const KC = [km.atk, km.heavy, km.roll, km.cast, km.sk1, km.sk2]; for (let i = 0; i < 6; i++) { S.ok[i] = -1; S.bl[i] = 0; S.kc[i] = KC[i] || ''; S.kl[i] = hudKey(KC[i]) || 'JKLUOP'[i]; } S.kb = hudKey(km.burst) || 'I'; }
  /* the labels follow the player's own bindings, also when they are changed in the middle of a game */
  { const KC = [km.atk, km.heavy, km.roll, km.cast, km.sk1, km.sk2]; for (let i = 0; i < 6; i++) { const c = String(Array.isArray(KC[i]) ? KC[i][0] : KC[i] || ''); if (S.kc[i] !== c) { S.kc[i] = c; S.kl[i] = hudKey(c) || 'JKLUOP'[i]; } } const kb = String(km.burst || ''); if (S.kbc !== kb) { S.kbc = kb; S.kb = hudKey(kb) || 'I'; } }
  if (hp !== S.hp) { const d = hp - S.hp; S.sv += d * 260; if (d < -0.004) S.hit = min(0.5, 0.26 - d * 1.2); S.hp = hp; } if (mn !== S.mn) { S.mv += clamp((mn - S.mn) * 200, -40, 40); S.mn = mn; }
  S.sv += (-260 * S.sl - 7 * S.sv) * dt; S.sl = clamp(S.sl + S.sv * dt, -4, 4); S.mv += (-260 * S.ml - 7 * S.mv) * dt; S.ml = clamp(S.ml + S.mv * dt, -3, 3); S.hit = max(0, S.hit - dt);
  const wr = h.wrath > 0 && !dead, wmax = h.wrathMax || 8; if (wr && !S.wr) S.wrT = 0.7; S.wr = wr; S.wrT = max(0, S.wrT - dt); S.rkT = max(0, S.rkT - dt);
  const low = hp < 0.35 && !dead, beat = (time * 1.25) % 1, pulse = low && (beat < 0.12 || (beat > 0.24 && beat < 0.36)), warn = wr && h.wrath < 2, won = wr && !(warn && floor(time * 8) % 2), wfr = wr ? clamp(h.wrath / wmax, 0, 1) : 0, tick = floor(time * 8);
  const jx = S.hit > 0.14 ? round((hash(floor(time * 40), sl + 3) - 0.5) * (S.hit > 0.3 ? 5 : 3)) : 0, jy = S.hit > 0.14 ? round((hash(floor(time * 40), sl + 9) - 0.5) * 3) : 0;
  const right = heroes.length > 1 && sl === 1; HUD.ox = (right ? W - HUDW - 3 : 3) + jx; HUD.oy = 5 + jy; const ox = HUD.ox, oy = HUD.oy;
  /* behind the bar: in wrath, a halo of rays and a fire along the upper edge that burns inward like a fuse as the time runs out */
  if (won) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6; g.drawImage(A.rays[floor(time * 7) & 1], ox + 80 - 32, oy + 8 - 32); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const n = round(50 * wfr); for (let fx2 = -n; fx2 < n; fx2 += 2) { const fh = 2 + floor((sin(time * 11 + fx2 * 0.9) + sin(time * 7.3 - fx2 * 0.37) + 2) * (cls ? 1.2 : 1.8)); hb(80 + fx2, 7 - fh, 2, fh, cls ? '#c8963c' : '#c8280e'); if (fh > 2) hb(80 + fx2, 9 - fh, 2, fh - 2, cls ? '#ffe6a0' : '#ff7a3a'); if (fh > 4) hb(80 + fx2, 11 - fh, 2, fh - 4, cls ? '#ffffff' : '#ffd27a'); } }
  g.drawImage(A.base, ox, oy);
  if (won) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.1 + 0.06 * (floor(time * 6) & 1); g.drawImage(A.heat, ox, oy); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  /* health: blood behind glass, with a pale lag of the blow just taken, bubbles and a passing glint; mana with rising motes */
  const lv = hp > 0 ? max(1, hp * 30) : 0, BC = won && !cls ? HUDBW : pulse ? HUDBP : HUDBL;
  hudVial(15, lv, dead ? 0 : clamp(h.hpLag / mhp, 0, 1) * 30, S.sl, BC, 0);
  for (let i = 0; i < 5; i++) { const b = HUD.bub[i], r = (time * b[1] * (won ? 2.5 : 1) + b[2]) % 30, y = 36 - floor(r), bx = b[0] + round(sin(time * 0.9 + i * 2.3)); if (r < lv - 3 && abs(bx) < HUD.vh[y] - 1) hb(15 + bx, y, 1, 1, BC[r > lv - 8 ? 0 : 1]); }
  { const gy = 36 - floor((time * 26) % 120); if (gy > 37 - lv && gy >= 8 && HUD.vh[gy] > 6) { hb(15 - HUD.vh[gy] + 3, gy, 3, 1, '#ffd0c8'); hb(15 - HUD.vh[gy] + 4, gy - 1, 1, 1, '#ffd0c8'); } }
  const ml = mn > 0 ? max(1, mn * 30) : 0; hudVial(146, ml, 0, S.ml, HUDMN, 2);
  for (let i = 0; i < 4; i++) { const r = (time * (5 + i * 2.3) + i * 9) % 30, y = 36 - floor(r), mx = round(sin(time * 1.7 + i * 2.1) * 6); if (r < ml - 2 && abs(mx) < HUD.vh[y] - 1) hb(146 + mx, y, 1, 1, i & 1 ? '#ffffff' : '#c8d4ff'); }
  /* stamina, which flashes when it is spent; experience, with a gold sweep when it grows */
  const sw = round(92 * clamp(h.stam / 100, 0, 1)), xw = round(62 * clamp(p.xp / xpNeed(p.lvl), 0, 1));
  if (!dead && h.stam < 12 && tick % 2) hb(34, 34, 92, 2, '#8e1420');
  if (sw > 0) { hb(34, 34, sw, 1, '#dce6a0'); hb(34, 35, sw, 1, '#7e9048'); if (sw < 92) hb(33 + sw, 34, 1, 2, '#ffffff'); }
  if (xw > 0) { const pop = h.xpPop > 0 && !dead, a = min(31, xw), b = xw - 31, c1 = pop && h.xpPop > 0.45 ? '#ffffff' : '#ffe6a0'; hb(42, 10, a, 1, c1); hb(42, 11, a, 1, '#c8963c'); if (b > 0) { hb(88, 10, b, 1, c1); hb(88, 11, b, 1, '#c8963c'); }
    hb(b > 0 ? 87 + b : 41 + a, 10, 1, 2, tick % 2 ? '#ffffff' : '#ffe6a0');
    if (pop) { const s0 = floor((1 - h.xpPop / 0.6) * (xw + 8)) - 4; for (let k = max(0, s0); k < min(xw, s0 + 4); k++) hb(k < 31 ? 42 + k : 57 + k, 10, 1, 2, '#ffffff'); } }
  g.drawImage(A.glass, ox, oy);
  /* rune gem: fills from the bottom, flares with turning rays when full, and in wrath burns down with the seconds left written on it */
  const full = h.rage >= 100 && !wr && !dead, GC = HUDGEM[cls][wr ? 1 : 0], lit = dead ? 0 : wr ? (won ? max(1, round(wfr * 9)) : 0) : round(clamp(h.rage / 100, 0, 1) * 9);
  for (let dy = 4; dy >= -4; dy--) { const k = 4 - dy; if (k >= lit) break; const w = 4 - abs(dy), top = k === lit - 1 && lit < 9; hb(80 - w, 19 + dy, w * 2 + 1, 1, full && tick % 2 ? '#ffffff' : top ? GC[0] : GC[1]); if (w > 0 && !top) { hb(80 - w, 19 + dy, 1, 1, GC[0]); hb(80 + w, 19 + dy, 1, 1, GC[2]); } }
  if (full || S.wrT > 0) { const L = S.wrT > 0 ? 7 + round((0.7 - S.wrT) * 70) : 7 + tick % 3, c = S.wrT > 0 ? '#ffffff' : GC[0];
    if (S.wrT > 0 || tick % 2 === 0) { hb(80 - L, 19, L * 2 + 1, 1, c); hb(80, 19 - L, 1, L * 2 + 1, c); } if (S.wrT > 0 || tick % 2) for (let k = 4; k < L - 1; k++) { hb(80 - k, 19 - k, 1, 1, c); hb(80 + k, 19 - k, 1, 1, c); hb(80 - k, 19 + k, 1, 1, c); hb(80 + k, 19 + k, 1, 1, c); } }
  if (wr) hfText(HF3, hudDg(Math.ceil(h.wrath)), ox + 81, oy + 17, warn ? (tick % 2 ? '#ffffff' : '#ff3a2a') : '#ffffff', 1);
  if (!remote) hfText(S.kb.length > 1 ? HF3 : HF5, S.kb, ox + 81, oy + (S.kb.length > 1 ? 27 : 26), full ? (tick % 2 ? '#ffffff' : GC[0]) : wr ? GC[1] : '#6a6880', 1);
  /* abilities: the icon is lit when it can be used, dim when it cannot be paid for, absent while locked; it blinks as it comes back and answers the key */
  for (let i = 0; i < 6; i++) { const sx = HUDSX[i] + 2, own = !dead && (i < 4 || has(h, SK[i - 4])), ok = !own ? 0 : i === 1 ? h.stam >= 25 : i === 2 ? h.stam >= 22 : i === 3 ? h.mana >= 34 : i < 4 ? 1 : SK[i - 4] === 'virvel' ? h.stam >= 30 : h.mana >= (SK[i - 4] === 'vigd' ? 40 : 25);
    const o = ok ? 1 : 0; if (own && o && S.ok[i] === 0) S.bl[i] = 0.45; S.ok[i] = own ? o : -1; S.bl[i] = max(0, S.bl[i] - dt); const bl = (S.bl[i] > 0 && floor(S.bl[i] * 14) % 2 === 0) || (own && o && keys[S.kc[i]]);
    if (own) { hb(sx, 16, 7, 7, !o ? '#0c0a12' : i < 3 ? '#2a1418' : cls ? '#3a2a10' : '#0a2a30'); g.drawImage(A.ic, i * 7, bl ? 14 : o ? 0 : 7, 7, 7, ox + sx, oy + 16, 7, 7); if (bl) { hb(sx - 1, 15, 9, 1, '#ffffff'); hb(sx - 1, 23, 9, 1, '#ffffff'); hb(sx - 1, 15, 1, 9, '#ffffff'); hb(sx + 7, 15, 1, 9, '#ffffff'); } }
    if (!remote) hfText(S.kl[i].length > 1 ? HF3 : HF5, S.kl[i], ox + sx + 4, oy + (S.kl[i].length > 1 ? 27 : 26), bl ? '#ffffff' : o ? '#ffe6a0' : own ? '#8a8474' : '#4a4858', 1); }
  /* level on the shield */
  hfText(HF3, hudDg(p.lvl), ox + 81, oy + 3, h.lvlT > 0 && floor(time * 10) % 2 ? '#ffffff' : '#ffe6a0', 1, 3);
  /* the skulls' eyes smoulder: they beat with the heart at low health and burn in wrath; blood runs from them down the slab */
  if (!dead) { const ec = won ? (floor(time * 12) % 2 ? '#ffffff' : cls ? '#ffe6a0' : '#ffd27a') : pulse ? '#ff5a4a' : low ? '#a01018' : null;
    if (ec) for (let k = 0; k < 2; k++) { const ex = k ? 121 : 31; hb(ex + 1, 4, 2, 2, ec); hb(ex + 6, 4, 2, 2, ec); if (won && !cls) { const f = floor(time * 10 + k) % 3; hb(ex + 1, 2 - f, 1, 2 + f, '#ff7a3a'); hb(ex + 7, f, 1, 4 - f, '#ff7a3a'); } }
    if (low || (won && !cls)) for (let i = 0; i < 4; i++) { const dx = i === 0 ? 35 : i === 1 ? 125 : i === 2 ? 5 : 24, y0 = i < 2 ? 10 : 20, len = i < 2 ? 22 : 16, ph = (time * (0.5 + i * 0.11) + i * 0.37) % 1; if (i === 1 && !won) continue;
      const d = floor(min(1, ph * 1.6) * len); hb(dx, y0, 1, d, '#8a0e16'); hb(dx, y0 + d, 1, 2, ph > 0.8 && tick % 2 ? '#8a0e16' : '#e02a2a'); } }
  if (dead) g.drawImage(A.veil, ox, oy);
  /* flashes over the whole bar: white then red on a hit, white as wrath starts and on a new level, with a burst of gold from the shield */
  const la = h.lvlT > 0 && !dead ? 2.4 - h.lvlT : 9, part = (im, a, px, py, w, hh) => { g.globalAlpha = a; g.drawImage(im, px, py, w, hh, ox + px, oy + py, w, hh); g.globalAlpha = 1; };
  /* each flash stays on the part it is about: the blood vial on a hit, the rune gem as wrath starts, the shield and its channels on a new level */
  if (S.hit > 0.4) part(A.white, 0.9, 0, 0, 31, HUDH); else if (S.hit > 0.2) part(A.red, S.hit > 0.3 ? 0.6 : 0.35, 0, 0, 31, HUDH);
  if (S.wrT > 0.62) part(A.white, 0.9, 68, 9, 25, 22); else if (S.wrT > 0.52) part(A.heat, 0.6, 68, 9, 25, 22);
  if (la < 0.07) part(A.white, 0.9, 41, 0, 79, 14); else if (la < 0.16) part(A.white, 0.45, 73, 0, 15, 13);
  if (la < 1.1) { for (let i = 0; i < 14; i++) { const a = -PI * (i + 0.5) / 14, sp = 40 + hash(i, sl + 20) * 50, life = 0.5 + hash(i, sl + 30) * 0.6; if (la > life) continue; const big = la < 0.25 ? 2 : 1; hb(round(80 + cos(a) * sp * la), round(5 + sin(a) * sp * la + 70 * la * la), big, big, i % 3 === 0 || la > life - 0.12 ? '#ffffff' : i % 3 === 1 ? '#ffe6a0' : '#c8963c'); }
    if (la < 0.4) { const L = 6 + round(la * 70); hb(80 - L, 5, L * 2 + 1, 1, '#ffe6a0'); hb(80, 5 - L, 1, L, '#ffe6a0'); } }
  /* the line above the bar: wrath and its seconds, a new level, or points waiting to be spent */
  const lx = right ? ox - jx - 5 : ox - jx + HUDW + 5, lal = right ? 2 : 0;
  if (wr) { if (won || !warn) hfText(HF5, 'VREDE', lx, oy - jy + (S.wrT > 0.58 ? 6 : 10), warn ? '#ffffff' : cls ? '#ffe6a0' : '#ffb04a', lal, S.wrT > 0.5 ? 0 : cls ? 2 : 1, 0, S.wrT > 0.58 ? 2 : 1); }
  else if (la < 2.4) hfText(HF5, 'NY NIVÅ', lx, oy - jy + 10 - (la < 0.12 ? 2 : 0), floor(time * 10) % 2 && la < 1 ? '#ffffff' : '#ffe6a0', lal, 2);
  else if ((p.ap || p.tp) && !dead && !remote) { hfText(HF3, twoP && sl && !guest ? 'BACKSTEG' : 'TAB', lx, oy - jy + 8, floor(time * 2.5) % 2 ? '#ffffff' : '#ffe6a0', lal); hfText(HF3, 'NYA POÄNG', lx, oy - jy + 16, floor(time * 2.5) % 2 ? '#ffe6a0' : '#c8963c', lal); }
  /* hit chain in the top corner: big numerals that punch in, the rank beneath, and a fuse of blood that burns down */
  if (h.chain >= 3 && h.chainT > 0 && !dead) { let ri = -1; for (let i = 0; i < RANKS.length; i++) if (h.chain >= RANKS[i][0]) ri = i; if (ri > S.rk) S.rkT = 0.4; S.rk = ri;
    const rk = ri >= 0 ? RANKS[ri] : null, s = hudDg(h.chain), pop = h.chainPop > 0.55, sc = 1, wn = hfW(HF7, s) * sc, al = right ? 2 : 0, x0 = right ? W - 8 : 8, y0 = HUDH + 21, col = rk ? rk[2] : '#8a8474';
    hfText(HF7, s, x0, y0 - (pop ? 3 : h.chainPop > 0.2 ? 1 : 0), h.chainPop > 0.2 ? '#ffffff' : '#f0e0d0', al, ri >= 2 ? 1 : 0, 0, sc);
    hfText(HF3, 'TRÄFFAR', right ? x0 - wn - 3 : x0 + wn + 3, y0 + 4, '#b8b09a', al);
    if (rk) hfText(HF5, rk[1], x0, y0 + 14 - (S.rkT > 0.3 ? 1 : 0), S.rkT > 0.2 && floor(time * 14) % 2 ? '#ffffff' : rk[2], al);
    const tw = round(58 * clamp(h.chainT / 2.8, 0, 1)), bx = right ? W - 70 : 7, by = y0 + 24; g.fillStyle = '#050308'; g.fillRect(bx, by, 62, 3); g.fillStyle = '#2a0a10'; g.fillRect(bx + 1, by + 1, 60, 1); g.fillStyle = col; g.fillRect(right ? bx + 60 - tw : bx + 2, by + 1, tw, 1); g.fillStyle = '#ffffff'; if (tw > 1) g.fillRect(right ? bx + 60 - tw : bx + 1 + tw, by + 1, 1, 1); g.fillStyle = '#8a8474'; g.fillRect(bx, by, 1, 3); g.fillRect(bx + 61, by, 1, 3); }
  else S.rk = -1;
}

/* ---------- damage numbers: pixel numerals that punch in, drift, and dissolve by dithering ---------- */
function hudNums() {
  HUD.numsDone = true; const N = HUD.nums; if (!N || !N.length) return;
  const cx = round(camX) + round(kickX), zx = round(W / 2 * (1 - zoom)), zy = round(H * 0.7 * (1 - zoom)) + round(kickY) + VY;
  /* hits first, then the experience labels, each label stepping up out of the way of whatever is already written there */
  const rc = HUD.rc || (HUD.rc = []); rc.length = 0;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < N.length; i++) { const n = N[i]; let s = n._s; if (s === undefined) { s = n._s = String(n.v).toUpperCase(); n._k = s.indexOf('XP') >= 0 ? 2 : /^[0-9+\-!]+$/.test(s) ? 1 : 0; }
    if ((n._k === 2) !== (pass === 1)) continue; const age = n.max - n.life, u = age / n.max, xp = n._k === 2, big = !!n.big, f = xp ? HF3 : big && n._k === 1 && u < 0.76 ? HF7 : HF5, st = xp ? 0 : big ? (n.c === '#ffe08a' || n.c === '#ffd060' ? 2 : 1) : 0;
    const sc = 1, d = u > 0.9 ? 3 : u > 0.8 ? 2 : u > 0.7 ? 1 : 0, col = age < (big ? 0.13 : 0.08) ? '#ffffff' : n.c;
    const X = round((n.x - cx) * zoom) + zx; let Y = round(n.y * zoom) + zy - f.h * sc - (sc === 1 && age < 0.14 ? (big ? 2 : 1) : 0); if (X < -40 || X > W + 40 || Y < -20 || Y > H + 10) continue;
    const bw = hfW(f, s) * sc + 2, bh = f.h * sc + 3; if (pass) for (let t = 0; t < 7; t++) { let hit = false; for (let j = 0; j < rc.length; j += 4) if (abs(X - rc[j]) * 2 < bw + rc[j + 2] && abs(Y + bh / 2 - rc[j + 1]) * 2 < bh + rc[j + 3]) { hit = true; break; } if (!hit) break; Y -= 8; }
    rc.push(X, Y + bh / 2, bw, bh);
    hfText(f, s, X, Y, col, 1, st, d, sc);
    if (st === 1 && sc === 1 && u > 0.2 && u < 0.76) { const w = hfW(f, s), dl = 1 + floor((u - 0.2) * 7); g.fillStyle = '#b01420'; g.fillRect(X - (w >> 1) + 2, Y + f.h + 1, 1, dl); g.fillRect(X + (w >> 1) - 2, Y + f.h + 1, 1, max(1, dl - 2)); } }
}

/* ---------- the boss: a long trough of blood under its name, with gold studs at the phase marks that shatter when a phase breaks ---------- */
let HUDBY = H - 18;   // lifted each frame by the rows the window cuts off the bottom (FIN.cut, see finFit in fx.js)
function hudCut() { return typeof FIN !== 'undefined' && FIN && FIN.cut > 0 ? min(80, FIN.cut | 0) : 0; }
function hudBoss(dt) {
  const b = typeof bossRef === 'undefined' ? null : bossRef; if (!b || b.dead) { HUD.bph = 0; HUD.bT = 0; return; } if (typeof cineT === 'number' && cineT >= 1.2) return;
  if (!HUD.bfr) { const c = HUD.bfr = mk(240, 16), x = c.getContext('2d'), P = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
    P(6, 3, 228, 10, '#050308'); P(7, 4, 226, 1, '#d8d0b8'); P(7, 11, 226, 1, '#4a3c44'); P(7, 5, 3, 6, '#8a8474'); P(230, 5, 3, 6, '#5a5048'); P(10, 5, 220, 6, '#14060a'); P(10, 5, 220, 1, '#1e0a10');
    for (let i = 0; i < 11; i++) { const tx = 20 + i * 20; P(tx - 1, 1, 3, 3, '#050308'); P(tx, 1, 1, 3, '#d8d0b8'); }
    for (const sd of [0, 1]) { const ex = sd ? 232 : 0; P(ex, 1, 8, 14, '#050308'); P(ex + 1, 2, 6, 11, '#d8d0b8'); P(ex + 1, 2, 6, 1, '#f0e8d0'); P(ex + 5, 4, 2, 9, '#8a8474'); P(ex + 2, 6, 2, 2, '#0a0408'); P(ex + 5, 6, 2, 2, '#0a0408'); P(ex + 4, 9, 1, 2, '#0a0408'); P(ex + 2, 12, 1, 2, '#0a0408'); P(ex + 4, 12, 1, 2, '#0a0408'); P(ex + 6, 12, 1, 2, '#0a0408'); P(ex + 3, 0, 2, 2, '#c8963c'); } }
  const ph = b.phase || 1; if (HUD.bph && ph > HUD.bph) HUD.bT = 0.9; HUD.bph = ph; HUD.bT = max(0, (HUD.bT || 0) - dt);
  const w = 220, bT = HUD.bT, tk = floor(time * 40), jx = bT > 0.45 ? round((hash(tk, 7) - 0.5) * 7) : b.flash > 0 ? round((hash(tk, 8) - 0.5) * 2) : 0, jy = bT > 0.45 ? round((hash(tk, 11) - 0.5) * 4) : 0, x = W / 2 - w / 2 + jx, y = HUDBY + jy,
    fr = clamp(b.hp / (b.max || 1), 0, 1), fw = round(w * fr), lw = round(w * clamp(typeof bossLag === 'number' ? bossLag : fr, 0, 1)), C = ph > 2 ? ['#ffd27a', '#ff7a3a', '#c8280e', '#7a1408'] : ph > 1 ? ['#ff8a6a', '#e02a2a', '#a01018', '#5a0810'] : ['#ff5a4a', '#b01420', '#8a0e16', '#4a0610'];
  const R2 = (px, py, ww, hh, c) => { if (ww > 0 && hh > 0) { g.fillStyle = c; g.fillRect(px, py, ww, hh); } };
  g.drawImage(HUD.bfr, x - 10, y - 5);
  { const be = $('boss'), nm = be && be.classList && !be.classList.contains('hide') ? hudTxt(be.textContent) : ''; if (nm) { const s2 = hfW(HF5, nm) * 2 <= W - 40 ? 2 : 1; hfText(HF5, nm, W / 2, HUDBY - 9 - 7 * s2, '#f0d8b0', 1, 2, 0, s2); } }
  if (lw > fw) { R2(x + fw, y, lw - fw, 3, '#f0d8c8'); R2(x + fw, y + 3, lw - fw, 3, '#b89888'); R2(x + lw - 1, y, 1, 6, '#ffffff'); }
  if (fw > 0) { R2(x, y, fw, 1, C[0]); R2(x, y + 1, fw, 2, C[1]); R2(x, y + 3, fw, 2, C[2]); R2(x, y + 5, fw, 1, C[3]); if (fw < w) for (let r = 1; r < 6; r++) R2(x + fw - 1 + round(sin(time * 5 + r * 1.3)), y + r, 1, 1, C[0]);
    if (fw > 10) { const gx = floor((time * 60) % (w + 80)); if (gx < fw - 3) { R2(x + gx, y + 1, 3, 1, '#ffd0c8'); R2(x + gx + 1, y + 2, 1, 1, '#ffd0c8'); } } if (ph > 2) for (let i = 0; i < 6; i++) { const bx = floor(hash(i, 40) * w); if (bx < fw - 1) R2(x + bx, y + 5 - floor((time * (4 + i) + i) % 6), 1, 1, '#fff0b0'); } }
  R2(x, y, w, 1, 'rgba(255,255,255,0.14)');
  for (let k = 1; k <= 2; k++) { const mx = x + round(w * (1 - k / 3)), broke = ph > k; R2(mx, y, 1, 6, '#050308'); R2(mx - 1, y - 3, 3, 3, '#050308'); R2(mx - 1, y + 6, 3, 3, '#050308'); if (broke) { R2(mx, y - 2, 1, 1, '#5a5048'); R2(mx, y + 7, 1, 1, '#5a5048'); R2(mx - 1, y + 1, 1, 2, '#050308'); R2(mx + 1, y + 3, 1, 2, '#050308'); } else { R2(mx - 1, y - 2, 3, 2, '#c8963c'); R2(mx, y - 2, 1, 1, '#ffe6a0'); R2(mx - 1, y + 6, 3, 2, '#7a5a20'); } }
  if (ph > 1 || fr < 0.2) { const ec = ph > 2 ? (tk % 4 < 2 ? '#ffffff' : '#ffd27a') : '#ff3a2a'; for (const ex of [x - 8, x + w + 4]) { R2(ex, y + 1, 2, 2, ec); R2(ex + 3, y + 1, 2, 2, ec); } }
  if (bT > 0) { const age = 0.9 - bT, mx = x - jx + round(w * (1 - (ph - 1) / 3)); if (age < 0.1 || (age < 0.3 && tk % 2)) R2(x - 4, y - 1, w + 8, 8, '#ffffff');
    for (let i = 0; i < 16; i++) { const a = i * 0.3927 + 0.2, sp = 50 + hash(i, 50) * 90, life = 0.45 + hash(i, 51) * 0.45; if (age > life) continue; const s2 = age < 0.2 ? 2 : 1; R2(round(mx + cos(a) * sp * age), round(HUDBY + 3 + sin(a) * sp * age * 0.6 + 90 * age * age), s2, s2, i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ffe6a0' : C[1]); }
    if (age < 0.35) { const L = round(age * 160); R2(mx - L, y + 2, L * 2, 1, '#ffffff'); R2(mx, y + 3 - round(L / 3), 1, round(L / 1.5), '#ffffff'); } }
}

/* ---------- words on the picture: the dialogue box, the banners and the boss's name, drawn with the bitmap fonts.
   The page's own #dlg, #ban and #boss elements stay the source of truth (every team's say and banner wrappers keep working);
   they are hidden, and what they hold is read each frame and drawn here. ---------- */
const HUI = { ban: null, banA: '', banB: '', banT: -9, banOff: -9, banOn: false, wk: null, lines: [], dOn: false, dT: -9 };
const hudTxt = s => String(s || '').toUpperCase().replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').replace(/[\u201c\u201d\u201e\u00ab\u00bb]/g, '"').replace(/[\u2018\u2019`\u00b4]/g, "'").replace(/[\u00c9\u00c8]/g, 'E').replace(/\u00dc/g, 'U').replace(/\s+/g, ' ');
function hudWrap(s, f, wmax) { const out = []; let cur = ''; for (const w of s.split(' ')) { const t = cur ? cur + ' ' + w : w; if (cur && hfW(f, t) > wmax) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function hudWords() {
  const R2 = (px, py, w, h, c) => { g.fillStyle = c; g.fillRect(px, py, w, h); };
  /* banner: the title in double-size capitals over a blood rule, the line beneath it in red; it arrives whole (a 2 px settle, the rule drawing out) and closes to its middle row in three quick steps */
  const be = $('ban'), talk = $('dlg') && $('dlg').classList && !$('dlg').classList.contains('hide') && typeof dlgQ !== 'undefined' && dlgQ.length > 0; if (be && be.style) { const html = String(be.innerHTML || ''), on = +be.style.opacity > 0.5; if (html !== HUI.ban) { HUI.ban = html; const m = html.split(/<small>/i); HUI.banA = hudTxt(m[0].replace(/<[^>]*>/g, '')); HUI.banB = hudTxt((m[1] || '').replace(/<[^>]*>/g, '')); if (on) HUI.banT = time; }
    if (on && !HUI.banOn) HUI.banT = time; if (!on && HUI.banOn) HUI.banOff = time; HUI.banOn = on; const tin = time - HUI.banT, tout = time - HUI.banOff;
    if (!talk && String(be.innerHTML || '') && (on || tout < 0.12) && (HUI.banA || HUI.banB)) { const d = 0, wp = on ? 4 : tout < 0.05 ? 3 : tout < 0.1 ? 2 : 1, A2 = HUI.banA, B2 = HUI.banB, two = heroes.length > 1, room = W - (two ? 340 : 0), sc = A2 ? (hfW(HF5, A2) * 3 <= room - 20 ? 3 : hfW(HF5, A2) * 2 <= W - 40 ? 2 : 1) : 1, fits = A2 ? hfW(HF5, A2) * sc <= room - 20 && (two || W / 2 - hfW(HF5, A2) * sc / 2 > 176) : false, y = A2 ? (fits ? 30 : 54) : 58, /* in the sky, clear of faces: between the HUD bars when the title fits there, else just under them */ aw = A2 ? hfW(HF5, A2) * sc : 0;
      const bh2 = A2 ? 7 * sc + 26 : 20, bm = y - 4 + (bh2 >> 1), bq = Math.ceil(bh2 * wp / 8); g.save(); g.beginPath(); g.rect(0, bm - bq, W, bq * 2); g.clip();
      if (A2) { hfText(HF5, A2, W / 2, y - (on && tin < 0.07 ? 2 : 0), '#f0dcc0', 1, 0, d, sc); const rw = min(round(aw / 2) + 14, on ? round(tin * 520) : 999); if (d < 2 && rw > 3) { const ry = y + 7 * sc + 5; R2(W / 2 - rw - 1, ry - 1, rw * 2 + 2, 3, '#050308'); R2(W / 2 - rw, ry, rw * 2, 1, '#b01420'); R2(W / 2 - 3, ry - 2, 7, 5, '#050308'); R2(W / 2 - 2, ry - 1, 5, 3, '#c8963c'); R2(W / 2 - 1, ry - 1, 2, 1, '#ffe6a0'); } }
      if (B2) hfText(HF5, B2, W / 2, A2 ? y + 7 * sc + 12 : y, A2 ? '#e02a2a' : '#f0dcc0', 1, A2 ? 0 : 1, d, !A2 && hfW(HF5, B2) * 2 <= W - 40 ? 2 : 1); g.restore(); } }
  /* dialogue: an iron plate at the foot of the picture, the speaker in gold, the line typed out as the game types it */
  const de = $('dlg'), shown = de && de.classList && !de.classList.contains('hide') && typeof dlgQ !== 'undefined' && dlgQ.length > 0; if (shown && !HUI.dOn) HUI.dT = time; HUI.dOn = !!shown;
  if (shown) { const sp = de.querySelector('span'), name = hudTxt(dlgQ[0][0]), full = hudTxt(dlgQ[0][1]), n = hudTxt(sp ? sp.textContent : '').length, bw = min(W - 40, 480), x0 = (W - bw) >> 1;
    if (HUI.wk !== full) { HUI.wk = full; HUI.f = HF5; HUI.lines = hudWrap(full, HF5, bw - 26); if (HUI.lines.length > 5) { HUI.f = HF3; HUI.lines = hudWrap(full, HF3, bw - 26); } }
    const f = HUI.f, lh = f === HF5 ? 10 : 7, bh = 22 + max(2, HUI.lines.length) * lh, age = time - HUI.dT, top = hudCut() > 20, y0 = top ? 52 - (age < 0.04 ? 4 : age < 0.08 ? 2 : 0) : H - 7 - bh - hudCut() + (age < 0.04 ? 4 : age < 0.08 ? 2 : 0);   // a cropped window has no room under the floor: the plate hangs under the HUD bars instead
    R2(x0 - 1, y0 - 1, bw + 2, bh + 2, '#050308'); R2(x0, y0, bw, bh, '#100c16'); R2(x0, y0, bw, 1, '#5e5c78'); R2(x0, y0 + 1, bw, 1, '#383646'); R2(x0, y0 + bh - 2, bw, 1, '#1c1a26'); R2(x0, y0 + bh - 1, bw, 1, '#2e2c3c'); R2(x0, y0 + 2, 3, bh - 4, '#8a0e16'); R2(x0, y0 + 2, 1, bh - 4, '#e02a2a'); R2(x0 + bw - 3, y0 + 2, 3, bh - 4, '#1c1a26');
    for (let py = y0 + 4; py < y0 + bh - 3; py += 2) for (let px = x0 + 6 + (py & 2); px < x0 + bw - 5; px += 4) if (hash(px, py) > 0.8) R2(px, py, 1, 1, '#1a1622');
    for (const [cx2, cy2] of [[x0 - 2, y0 - 2], [x0 + bw - 3, y0 - 2], [x0 - 2, y0 + bh - 3], [x0 + bw - 3, y0 + bh - 3]]) { R2(cx2, cy2, 5, 5, '#050308'); R2(cx2 + 1, cy2 + 1, 3, 3, '#c8963c'); R2(cx2 + 1, cy2 + 1, 2, 1, '#ffe6a0'); }
    if (name) { hfText(HF5, name, x0 + 10, y0 + 5, '#ffe6a0', 0, 2); R2(x0 + 9, y0 + 14, min(bw - 18, hfW(HF5, name) + 12), 1, '#5a1420'); }
    let left = n; for (let i = 0; i < HUI.lines.length && left > 0; i++) { const ln = HUI.lines[i], t = left >= ln.length ? ln : ln.slice(0, left); hfText(f, t, x0 + 12, y0 + 18 + i * lh, '#e8dcd0', 0, 3); left -= ln.length + 1; }
    if (n >= full.length && floor(time * 2.5) % 2) hfText(HF3, 'ENTER', x0 + bw - 8, y0 + bh - 9, '#c8963c', 2, 3); }
}
/* ---------- hook-up: this file draws the whole status display, the boss bar included ---------- */
{ drawHud = function () { HUDBY = H - 18 - hudCut(); const sm = g.imageSmoothingEnabled, dt = clamp(time - HUD.t, 0, 0.05); HUD.t = time; g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    hudNums();
    for (let i = 0; i < heroes.length; i++) { const h = heroes[i]; if (h) hudHero(h, (h.slot ?? i) ? 1 : 0, dt); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    hudBoss(dt); g.imageSmoothingEnabled = sm; }; }
/* game.js must never draw the numbers in its own system font: take them away while it renders, and draw them here */
{ const r5 = render; render = function () { HUD.nums = fxNums; fxNums = HUD.none; HUD.numsDone = false; try { r5(); } finally { fxNums = HUD.nums; }
    if (!HUD.numsDone && state === 'play' && !charUI) { const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.globalAlpha = 1; hudNums(); g.imageSmoothingEnabled = sm; }
    if (state === 'play') { const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; try { hudWords(); } catch (e) { if (!HUI.err) { HUI.err = 1; console.error('hud words:', e); } } g.globalAlpha = 1; g.imageSmoothingEnabled = sm; } }; }
{ const e = $('hud'); if (e) { e.textContent = ''; e.classList.add('hide'); } }
/* the heroes' bars sit in the top corners, clear of the fight; the boss has the foot of the screen: its name stands just over its bar */
{ const e = $('boss'); if (e && e.style) e.style.top = '85.5%'; }
/* the page's own dialogue box, banner and boss name are kept as data and not shown: the canvas draws them */
try { const st = document.createElement('style'); st.textContent = '#dlg,#ban,#boss{visibility:hidden!important}'; document.head.appendChild(st); } catch (e) { }
