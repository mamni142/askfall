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
    base = mix(rgb, 0), lite = mix([255, 255, 255], 0.55), dark = st === 1 ? '#b01420' : st === 2 ? '#c8741a' : mix([10, 4, 12], 0.42), ink = st === 1 ? '#2a0408' : st === 2 ? '#2a1204' : '#050308', fh = f.bl || f.h, nd = fh > 7 ? 3 : fh > 5 ? 2 : 1;   /* f.bl: rows down to the base line, where a font has descenders under it */
  for (let pass = st === 3 ? 1 : 0; pass < 2; pass++) f.list.forEach((G, gi) => { const x0 = gi * f.cw + 1, y0 = 3,
      px = (X, Y) => { if (!pass) { x.fillStyle = ink; x.fillRect(x0 + X - 1, y0 + Y - 1, 3, 4); } else { x.fillStyle = Y <= 0 ? lite : Y >= fh - nd || (fh > 5 && Y === fh - nd - 1 && (X & 1)) ? dark : base; x.fillRect(x0 + X, y0 + Y, 1, 1); } };
    for (let Y = 0; Y < f.h; Y++) for (let X = 0; X < G.w; X++) if (G.rows[Y] >> (G.w - 1 - X) & 1) px(X, Y);
    if (G.acc === 1) { px(G.w > 3 ? 1 : 0, -2); px(G.w > 3 ? 3 : 2, -2); } else if (G.acc === 2) px(G.w >> 1, -2); });
  if (d) for (let Y = 0; Y < c.height; Y++) for (let X = 0; X < c.width; X++) if (BAYER[(X & 3) + (Y & 3) * 4] < d * 4) x.clearRect(X, Y, 1, 1);
  return A[d] = c;
}
function hfW(f, s) { let w = 0; for (let i = 0; i < s.length; i++) { const G = f.g[s[i]]; w += (G ? G.w : f.sp) + 1; } return w - 1; }
/* y is the top of the capital height; al 0 left, 1 centred, 2 right; sc is a whole-number scale */
function hfText(f, s, x, y, col, al, st, d, sc) {
  if (typeof uihdText === 'function' && uihdText(f, s, x, y, col, al, st, d, sc)) return;
  st = st || 0; d = d || 0; sc = sc || 1; const A = hfAtlas(f, col, st, d); if (al) x -= al === 1 ? (hfW(f, s) * sc) >> 1 : hfW(f, s) * sc;
  for (let i = 0; i < s.length; i++) { const G = f.g[s[i]]; if (!G) { x += (f.sp + 1) * sc; continue; } g.drawImage(A, G.i * f.cw, 0, G.w + 2, f.ch, x - sc, y - 3 * sc, (G.w + 2) * sc, f.ch * sc); x += (G.w + 1) * sc; }
}

/* ---------- the action bar: static parts painted once per class ----------
   From the left: the blood vial with the health figure on its foot, the hero's face over the P1 / P2 tag, three abilities, the rune
   device under the level shield (the warrior's dark flame, the paladin's sun), three more abilities, the mana vial. Under every
   ability sits the key that fires it, drawn as a key cap. The warrior's bar is black iron with bone thorns, the paladin's is
   steel edged in gold. Other teams: the row from y = 5 + HUDH + 3, 19 px high, under each bar is kept free for buff sockets. */
const HUDW = 164, HUDH = 47, HUDCX = 92, HUDMX = 149;
const HUD = { t: 0, ox: 0, oy: 0, nums: [], none: [], numsDone: false, sets: {}, caps: new Map(), dg: [], bub: [], vh: [], vt: [], sw: [], s: [0, 1].map(() => ({ h: null, hp: 1, mn: 1, sl: 0, sv: 0, ml: 0, mv: 0, hit: 0, wr: false, wrT: 0, ok: [-1, -1, -1, -1, -1, -1], bl: [0, 0, 0, 0, 0, 0], rk: -1, rkT: 0, kl: ['J', 'K', 'L', 'U', 'O', 'P'], kc: ['', '', '', '', '', ''], kb: 'I' })) };
const hudArch = t => t >= 20 ? 15 : max(1, round(sqrt(453.7 - (20 - t) * (20 - t)) - 6.3));
for (let i = 0; i < 1000; i++) HUD.dg.push(String(i)); for (let i = 0; i < 5; i++) HUD.bub.push([floor(hash(i, 5) * 18) - 9, 2.2 + hash(i, 6) * 3, hash(i, 7) * 30]);
for (let y = 0; y < HUDH; y++) HUD.vh.push(y >= 7 && y <= 36 ? max(0, hudArch(y - 7) - 4) : 0);
for (let dx = -11; dx < 11; dx++) { let y = 7; while (y < 36 && HUD.vh[y] < (dx < 0 ? -dx : dx + 1)) y++; HUD.vt.push(y); }
/* the order in which an ability's 7x7 picture fills as its cost is gathered: clockwise from twelve */
{ const a = []; for (let py = 0; py < 7; py++) for (let px = 0; px < 7; px++) { let t = Math.atan2(px - 3, 3 - py); if (t < 0) t += PI * 2; a.push([px === 3 && py === 3 ? -1 : t, px, py]); } a.sort((p, q) => p[0] - q[0]); for (const p of a) HUD.sw.push(p[1], p[2]); }
/* icons, 7x7: light attack, heavy attack, roll, bolt, the four talent skills, and a fallback */
const HUDIC = { atk: [0x01, 0x03, 0x06, 0x4c, 0x38, 0x30, 0x48], heavy: [0x41, 0x63, 0x36, 0x1c, 0x08, 0x00, 0x7f], roll: [0x3c, 0x42, 0x02, 0x0a, 0x1e, 0x08, 0x00], cast: [0x40, 0x24, 0x1c, 0x3e, 0x1c, 0x08, 0x00], virvel: [0x38, 0x45, 0x41, 0x49, 0x41, 0x51, 0x0e], fall: [0x08, 0x08, 0x08, 0x2a, 0x1c, 0x08, 0x7f], kast: [0x30, 0x78, 0x78, 0x38, 0x04, 0x02, 0x01], vigd: [0x08, 0x2a, 0x1c, 0x7f, 0x1c, 0x2a, 0x08], _: [0x08, 0x1c, 0x3e, 0x7f, 0x3e, 0x1c, 0x08] };
const HUDSX = [51, 62, 73, 101, 112, 123], HUDKX = 87;
/* the faces, 16x16, at rest and wincing: the warrior's scarred face in an open iron helm under a crimson plume, the paladin's great helm with a gold cross and lit eyes */
const HUDFP = { k: '#050308', s: '#14121c', m: '#383646', l: '#5e5c78', h: '#a8a6c2', w: '#ffffff', r: '#8a0e16', R: '#b01420', Q: '#e02a2a', d: '#6a3a30', f: '#a8705a', F: '#d0a080', e: '#f0e8d0', t: '#d8d0b8', g: '#7a5a20', G: '#c8963c', Y: '#ffe6a0' };
const HUDFACE = [[
  ['......kkkkkk....', '..QQkkhhhlllkk..', '.QRRkhhllllllmk.', 'QRRkhwlllllllmsk', 'RRrkhlllllllmmsk', 'Rr.kllkkkkkkkmsk', 'R..klkdffFFfdksk', 'r..klkkkfFFkkksk', '...kmkekfFekfksk', '...kmkdfFFfrdksk', '...kmkdfFFffrksk', '...kmkkdfkkfdkkk', '...kmmkdffffdkmk', '....kmmkdffdkmk.', '.....kmmkkkkmk..', '......kkkkkkk...'],
  ['......kkkkkk....', '..QQkkhhhlllkk..', '.QRRkhhllllllmk.', 'QRRkhwlllllllmsk', 'RRrkhlllllllmmsk', 'Rr.kllkkkkkkkmsk', 'R..klkdffFFfdksk', 'r..klkkkkffkkksk', '...kmkdkkFkkdksk', '...kmkdfFFfrdksk', '...kmkdffFffrksk', '...kmkkdttttdkkk', '...kmmkdkkkkdkmk', '....kmmkdffdkmk.', '.....kmmkkkkmk..', '......kkkkkkk...']], [
  ['.....kkkkkk.....', '...kkhhhlllkk...', '..khhwlGGlllmk..', '.khhlllGGllllmk.', '.khllllGGllllsk.', '.kYGGGGGGGGGGgk.', '.kkkkkkGGkkkkkk.', '.kskwYkGGkwYksk.', '.kkkkkkGGkkkkkk.', '.khlllkGGklllsk.', '.khlkllGgllklsk.', '.khlllkGgkllmsk.', '.kmlkllGgllkmsk.', '..kmlllGgllmsk..', '...kmmmggmmsk...', '....kkkkkkkk....'],
  ['.....kkkkkk.....', '...kkhhhlllkk...', '..khhwlGGlllmk..', '.khhlllGGllllmk.', '.khllllGGllllsk.', '.kYGGGGGGGGGGgk.', '.kkkkkkGGkkkkkk.', '.kskkkkGGkkkksk.', '.kkkggkGGkggkkk.', '.khlllkGGklllsk.', '.khlkllGgllklsk.', '.khlllkGgkllmsk.', '.kmlkllGgllkmsk.', '..kmlllGgllmsk..', '...kmmmggmmsk...', '....kkkkkkkk....']]];
function hudBuild(cls) {
  if (HUD.sets[cls]) return HUD.sets[cls];
  const base = mk(HUDW, HUDH), ink = '#050308'; let X = base.getContext('2d');
  const P = (px, py, w, h, c) => { X.fillStyle = c; X.fillRect(px, py, w, h); },
    M = cls ? { hi: '#ffe6a0', li: '#c8963c', lo: '#7a5a20', body: '#22202e', bd: '#16141e', sp: '#2e2c3c', dk: '#1c1a3a', ac: '#c8963c', fa: ['#c8963c', '#7a5a20', '#a8a6c2', '#5e5c78', '#ffe6a0'] }
      : { hi: '#5e5c78', li: '#383646', lo: '#2e2c3c', body: '#14121c', bd: '#0c0a12', sp: '#1c1a26', dk: '#2a060c', ac: '#b01420', fa: ['#5e5c78', '#383646', '#383646', '#14121c', '#a8a6c2'] },
    oct = (r, c) => { for (let dy = -r; dy <= r; dy++) { const w = min(r, round(r * 1.45) - abs(dy)); P(HUDCX - w, 19 + dy, w * 2 + 1, 1, c); } };
  /* the slab between the vials */
  P(27, 6, 110, 41, ink); P(28, 7, 108, 1, M.hi); P(28, 8, 108, 1, M.li); P(28, 9, 108, 35, M.body); P(28, 44, 108, 1, M.lo); P(28, 45, 108, 1, M.bd);
  for (let py = 9; py < 44; py++) for (let px = 28 + (py & 1) * 2; px < 136; px += 4) if (hash(px, py) > 0.55) P(px, py, 1, 1, M.sp);
  /* along its upper edge: bone thorns for the warrior, gold studs for the paladin */
  for (const sx of HUDSX) { const tx = sx + 5; if (cls) { P(tx - 2, 4, 5, 3, ink); P(tx - 1, 5, 3, 2, '#c8963c'); P(tx - 1, 5, 2, 1, '#ffe6a0'); } else { P(tx - 1, 4, 3, 3, ink); P(tx, 3, 1, 1, ink); P(tx, 4, 1, 3, '#d8d0b8'); P(tx, 7, 1, 1, '#f0e8d0'); } }
  /* experience in two channels that run round the level shield; stamina in one long channel below */
  P(51, 9, 33, 4, ink); P(101, 9, 33, 4, ink); P(52, 10, 31, 2, '#1c1408'); P(102, 10, 31, 2, '#1c1408'); P(51, 39, 83, 4, ink); P(52, 40, 81, 2, '#1a160a'); P(51, 43, 83, 1, M.li);
  /* six sockets for the abilities, and under each (and under the rune device) the well its key cap sits in */
  for (const sx of HUDSX) { P(sx, 14, 11, 11, ink); P(sx + 1, 15, 9, 1, '#8a8474'); P(sx + 1, 15, 1, 9, '#8a8474'); P(sx + 1, 23, 9, 1, '#4a3c44'); P(sx + 9, 15, 1, 9, '#4a3c44'); P(sx + 1, 15, 1, 1, '#d8d0b8'); P(sx + 2, 16, 7, 7, '#0c0a12'); P(sx + 5, 18, 1, 1, '#2e2c3c'); P(sx + 5, 19, 1, 2, '#1c1a26'); }
  for (const sx of HUDSX.concat([HUDKX])) { P(sx, 26, 11, 12, ink); P(sx + 1, 27, 9, 10, M.bd); P(sx + 4, 31, 3, 2, M.sp); }
  /* the rune device's bowl: an iron (gold) rim round a dark well */
  oct(6, ink); oct(5, cls ? '#c8963c' : '#5e5c78'); for (let dy = 1; dy <= 5; dy++) { const w = min(5, 7 - dy); P(HUDCX - w, 19 + dy, w * 2 + 1, 1, cls ? '#7a5a20' : '#383646'); } P(HUDCX - 3, 14, 2, 1, cls ? '#ffe6a0' : '#a8a6c2'); oct(4, cls ? '#1a1408' : '#16041f');
  /* the level on a shield that crowns the bar */
  { const sx = HUDCX - 7; P(sx, 1, 15, 8, ink); P(sx + 1, 9, 13, 1, ink); P(sx + 3, 10, 9, 1, ink); P(sx + 5, 11, 5, 1, ink); P(sx + 7, 12, 1, 1, ink);
    P(sx + 1, 2, 13, 1, '#ffe6a0'); P(sx + 1, 3, 1, 6, '#c8963c'); P(sx + 13, 3, 1, 6, '#7a5a20'); P(sx + 2, 3, 11, 6, M.dk); P(sx + 2, 9, 11, 1, '#7a5a20'); P(sx + 4, 10, 7, 1, '#7a5a20'); P(sx + 6, 11, 3, 1, '#7a5a20'); P(sx + 1, 2, 1, 1, '#ffffff'); }
  /* the face plate and the player tag hanging under it */
  P(30, 13, 20, 20, ink); P(31, 14, 18, 18, M.fa[cls ? 0 : 0]); P(31, 14, 18, 1, M.fa[4]); P(31, 14, 1, 18, M.fa[4]); P(31, 31, 18, 1, M.fa[1]); P(48, 14, 1, 18, M.fa[1]); P(32, 15, 16, 16, M.dk); P(32, 15, 16, 1, cls ? '#101028' : '#1a0408');
  P(36, 33, 1, 2, ink); P(43, 33, 1, 2, ink); P(33, 34, 14, 9, ink); P(34, 35, 12, 7, M.dk); P(34, 35, 12, 1, M.ac); P(34, 41, 12, 1, cls ? '#101028' : '#1a0408');
  /* the lancet vials: blood on the left, mana on the right; each stands on a foot that carries its figure */
  for (const [vx, bg] of [[0, ['#1e0a10', '#14060a', '#0c0408']], [HUDMX - 15, ['#10143a', '#0a0c20', '#060814']]]) {
    P(vx + 13, 0, 4, 2, ink); P(vx + 14, 0, 2, 1, cls ? '#ffe6a0' : '#e02a2a');
    for (let y = 1; y <= 38; y++) for (let k = 0; k < 5; k++) { const tt = y - 1 - round(k * 1.5), hw = tt < 0 ? 0 : hudArch(tt) - k; if (hw < 1 || y > 38 - (k > 2 ? k - 2 : 0)) continue; if (k === 4 && y > 36) continue;
      if (k === 0 || k === 3) P(vx + 15 - hw, y, hw * 2, 1, ink); else if (k < 3) { P(vx + 15 - hw, y, hw, 1, M.fa[k === 1 ? 0 : 2]); P(vx + 15, y, hw, 1, M.fa[k === 1 ? 1 : 3]); if (k === 1 && tt < 8) P(vx + 15 - hw, y, 1, 1, M.fa[4]); }
      else P(vx + 15 - hw, y, hw * 2, 1, bg[y < 14 ? 0 : y < 30 ? 1 : 2]); }
    P(vx, 37, 30, 10, ink); P(vx + 1, 38, 28, 8, M.fa[1]); P(vx + 1, 38, 28, 1, M.fa[0]); P(vx + 1, 38, 1, 1, M.fa[4]); P(vx + 4, 39, 22, 7, '#0a0810'); P(vx + 4, 39, 22, 1, ink); P(vx + 2, 41, 1, 2, M.fa[4]); P(vx + 27, 41, 1, 2, M.fa[cls ? 0 : 2]); }
  /* glass laid over the liquids: a lit flank, a shadowed flank, measure marks, a glint */
  const glass = mk(HUDW, HUDH); X = glass.getContext('2d');
  for (const vx of [0, HUDMX - 15]) { for (let y = 12; y <= 34; y++) { const hw = HUD.vh[y]; if (hw > 4) { P(vx + 15 - hw + 1, y, 1, 1, 'rgba(255,255,255,0.22)'); P(vx + 15 + hw - 2, y, 2, 1, 'rgba(0,0,0,0.28)'); } } P(vx + 8, 11, 1, 5, 'rgba(255,255,255,0.4)'); P(vx + 9, 10, 1, 2, 'rgba(255,255,255,0.4)'); P(vx + 4, 36, 22, 1, 'rgba(0,0,0,0.3)');
    for (const q of [0.25, 0.5, 0.75]) { const y = 36 - round(30 * q); P(vx + 15 - HUD.vh[y], y, 2, 1, 'rgba(0,0,0,0.55)'); P(vx + 13 + HUD.vh[y], y, 2, 1, 'rgba(0,0,0,0.55)'); } }
  /* silhouettes for the flashes, a dithered veil with cracked glass for the fallen */
  const sil = c => { const s = mk(HUDW, HUDH), sx = s.getContext('2d'); sx.drawImage(base, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = c; sx.fillRect(0, 0, HUDW, HUDH); return s; };
  const veil = mk(HUDW, HUDH); X = veil.getContext('2d'); X.fillStyle = 'rgba(5,3,8,0.5)'; X.fillRect(0, 0, HUDW, HUDH); X.fillStyle = ink; for (let py = 0; py < HUDH; py++) for (let px = py & 1; px < HUDW; px += 2) X.fillRect(px, py, 1, 1);
  X.globalCompositeOperation = 'destination-in'; X.drawImage(base, 0, 0); X.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 16; i++) P(8 + (i >> 1) + (i * 7 % 3), 12 + i, 1, 1, i % 3 ? '#5a5048' : '#8a8474'); for (let i = 0; i < 7; i++) P(17 + i, 20 + (i * 5 % 4), 1, 1, '#5a5048');
  /* ability icons: lit, spent and white, for each of the six slots */
  const ic = mk(42, 21); X = ic.getContext('2d'); const SK = SKILLS[cls] || [], NM = ['atk', 'heavy', 'roll', 'cast', SK[0], SK[1]], IC = cls ? ['#fff8dc', '#ffd060', '#c8963c'] : ['#ffb0d0', '#e02a6a', '#8a1c5a'], IB = ['#ffffff', '#d8d0b8', '#8a8474'], icr = [], icc = [];
  for (let i = 0; i < 6; i++) { const R7 = HUDIC[NM[i]] || HUDIC._, C3 = i < 3 ? IB : IC; icr.push(R7); icc.push(C3); for (let py = 0; py < 7; py++) for (let px = 0; px < 7; px++) if (R7[py] >> (6 - px) & 1) { P(i * 7 + px, py, 1, 1, C3[py < 2 ? 0 : py < 5 ? 1 : 2]); P(i * 7 + px, 7 + py, 1, 1, py < 4 ? '#4a4858' : '#34323f'); P(i * 7 + px, 14 + py, 1, 1, '#ffffff'); } }
  /* the two faces */
  const face = mk(32, 16); X = face.getContext('2d'); HUDFACE[cls].forEach((rows, n) => rows.forEach((r, j) => { for (let i = 0; i < 16; i++) if (r[i] !== '.') P(n * 16 + i, j, 1, 1, HUDFP[r[i]]); }));
  return HUD.sets[cls] = { base, glass, white: sil('#ffffff'), red: sil('#e02a2a'), veil, ic, icr, icc, face, bg: cls ? '#3a2a10' : '#2a0a20' };
}

/* ---------- drawing in the bar's own coordinates ---------- */
function hb(x, y, w, h, c) { if (w <= 0 || h <= 0) return; g.fillStyle = c; g.fillRect(HUD.ox + x, HUD.oy + y, w, h); }
const HUDBL = ['#ff8a7a', '#e02a2a', '#c8141e', '#b01420', '#8a0e16', '#5a0810'], HUDBP = ['#ffffff', '#ff8a7a', '#e02a2a', '#c8141e', '#b01420', '#8a0e16'], HUDMN = ['#e8eeff', '#9ab0ff', '#5a72f0', '#3a52e0', '#2636b0', '#1c2a90'];
const HUDFL = [[['#5a1470', '#e02a6a', '#ffb0d0'], ['#e02a6a', '#ffb0d0', '#ffffff']], [['#c88a1c', '#ffd870', '#fff6d0'], ['#ffd870', '#fff6d0', '#ffffff']]];
const hudDg = n => HUD.dg[n] || String(n);
/* the label of a bound key as it is printed on a Swedish keyboard: one glyph, a drawn sign, or two small letters */
const HUDKN = { Comma: ',', Period: '.', Slash: '-', Minus: '+', Space: 'SP', Enter: 'EN', Tab: 'TB', Backspace: 'BS', ArrowLeft: 'VÄ', ArrowRight: 'HÖ', ArrowUp: 'UP', ArrowDown: 'NE', ShiftLeft: 'SK', ShiftRight: 'SK', ControlLeft: 'CT', ControlRight: 'CT', AltLeft: 'AL', AltRight: 'AG', Semicolon: 'Ö', Quote: 'Ä', BracketLeft: 'Å', CapsLock: 'CL', NumpadEnter: 'EN', NumpadAdd: 'N+', NumpadSubtract: 'N-', NumpadDecimal: 'N.' };
const hudKey = k => { if (Array.isArray(k)) k = k[0]; k = String(k || ''); if (HUDKN[k]) return HUDKN[k]; if (/^Numpad\d$/.test(k)) return 'N' + k[6]; if (/^F\d+$/.test(k)) return k.slice(0, 2); const t = k.replace(/^Key|^Digit/, '').toUpperCase(); return /^[A-Z0-9]$/.test(t) ? t : t.replace(/[^A-Z0-9]/g, '').slice(0, 2) || '!'; };
/* signs for the keys that have no letter, 5x7, large enough to read on a cap: comma, full stop, dash, the arrows, space, enter, shift */
const HUDCG = { ',': [0, 0, 0x0e, 0x0e, 0x0e, 0x06, 0x0c], '.': [0, 0, 0, 0, 0x0e, 0x0e, 0x0e], '-': [0, 0, 0, 0x1f, 0x1f, 0, 0], 'VÄ': [0, 0x04, 0x0c, 0x1f, 0x0c, 0x04, 0], 'HÖ': [0, 0x04, 0x06, 0x1f, 0x06, 0x04, 0], UP: [0, 0x04, 0x0e, 0x1f, 0x04, 0x04, 0], NE: [0, 0x04, 0x04, 0x1f, 0x0e, 0x04, 0], SP: [0, 0, 0, 0x11, 0x11, 0x1f, 0], EN: [0x01, 0x01, 0x05, 0x0d, 0x1f, 0x0c, 0x04], SK: [0x04, 0x0e, 0x1f, 0x0e, 0x0e, 0x0e, 0] };
/* a key cap, 11x12, in four states side by side: ready (bone), pressed (white, sunk one pixel), not payable (dull), locked (iron) */
function hudCap(lab) {
  let c = HUD.caps.get(lab); if (c) return c; if (HUD.caps.size > 200) HUD.caps.clear(); c = mk(44, 12); const x = c.getContext('2d'), P = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
  const F = [['#f0e8d0', '#d8d0b8', '#8a8474', '#5a5048', '#1a0a10'], ['#ffffff', '#ffffff', '#d8d0b8', '#8a8474', '#050308'], ['#a09a8c', '#7e7868', '#5a5048', '#383040', '#14121c'], ['#4a4858', '#383646', '#2a2836', '#1c1a26', '#0c0a12']];
  for (let s = 0; s < 4; s++) { const C = F[s], x0 = s * 11, dn = s === 1 ? 1 : 0; P(x0 + 1, dn, 9, 12 - dn, '#050308'); P(x0, 1 + dn, 11, 10 - dn, '#050308'); P(x0 + 1, 1 + dn, 9, 9, C[1]); P(x0 + 1, 1 + dn, 9, 1, C[0]); P(x0 + 9, 2 + dn, 1, 8, C[2]); if (!dn) P(x0 + 1, 10, 9, 1, C[3]); P(x0 + 1, 1 + dn, 1, 1, C[2]); P(x0 + 9, 1 + dn, 1, 1, C[2]);
    const G5 = HUDCG[lab] || (lab.length === 1 && HF5.g[lab] && !HF5.g[lab].acc ? HF5.g[lab] : null);
    if (G5) { const rows = G5.rows || G5, w = G5.w || 5, gx = x0 + 1 + ((9 - w) >> 1); for (let Y = 0; Y < 7; Y++) for (let Xp = 0; Xp < w; Xp++) if (rows[Y] >> (w - 1 - Xp) & 1) P(gx + Xp, 2 + dn + Y, 1, 1, C[4]); }
    else { let w = -1; for (const ch of lab) w += (HF3.g[ch] ? HF3.g[ch].w : 2) + 1; let gx = x0 + 1 + ((9 - w) >> 1); for (const ch of lab) { const G = HF3.g[ch]; if (!G) { gx += 3; continue; } for (let Y = 0; Y < 5; Y++) for (let Xp = 0; Xp < G.w; Xp++) if (G.rows[Y] >> (G.w - 1 - Xp) & 1) P(gx + Xp, 4 + dn + Y, 1, 1, C[4]); if (G.acc === 1) { P(gx, 2 + dn, 1, 1, C[4]); P(gx + 2, 2 + dn, 1, 1, C[4]); } else if (G.acc === 2) P(gx + 1, 2 + dn, 1, 1, C[4]); gx += G.w + 1; } } }
  HUD.caps.set(lab, c); return c;
}
/* a lancet of liquid: lv and lag in rows (0..30); the surface tilts with sl, ripples, and carries a bright meniscus */
function hudVial(cx, lv, lag, sl, C, ph) {
  const n = round(lv), ln = round(lag);
  for (let r = n; r < ln; r++) { const y = 36 - r, hw = HUD.vh[y]; hb(cx - hw, y, hw * 2, 1, r === ln - 1 ? '#ffffff' : r & 1 ? '#f0d8c8' : '#c8a898'); }
  if (n <= 0) return;
  for (let r = 0; r < n - 2; r++) { const y = 36 - r, hw = HUD.vh[y]; hb(cx - hw, y, hw * 2, 1, C[r < n * 0.3 ? 5 : r < n * 0.62 ? 4 : 3]); }
  const y2 = min(36, 38 - n);
  for (let dx = -11; dx < 11; dx++) { const top = clamp(n + round(sl * (dx + 0.5) / 11 + (n < 30 ? sin(time * 4 + dx * 0.7 + ph) * 0.7 : 0)), 1, 30), y1 = max(37 - top, HUD.vt[dx + 11]); if (y2 < y1) continue; hb(cx + dx, y1, 1, y2 - y1 + 1, C[2]); hb(cx + dx, y1, 1, 1, C[0]); if (y2 > y1) hb(cx + dx, y1 + 1, 1, 1, C[1]); }
}
/* what an ability costs and what it is paid in (1 stamina, 2 mana): the same figures hero.js and game.js ask for */
const HUDCOST = { 1: [25, 1], 2: [22, 1], 3: [34, 2], virvel: [30, 1], fall: [25, 2], kast: [25, 2], vigd: [40, 2] };

function hudHero(h, sl, dt) {
  const S = HUD.s[sl], p = h.pg || PROG[0], cls = h.id ? 1 : 0, A = hudBuild(cls), dead = h.st === 'dead', mhp = h.mhp || 100, hp = dead ? 0 : clamp(h.hp / mhp, 0, 1), mn = clamp(h.mana / (h.mmana || 100), 0, 1), SK = SKILLS[h.id] || [], guest = sl === 1 && typeof netGuest === 'function' && netGuest() && typeof KM !== 'undefined' && !!KM[0], km = (guest ? KM[0] : h.km) || {}, remote = typeof NET !== 'undefined' && !!NET && !!NET.up && sl !== (typeof netGuest === 'function' && netGuest() ? 1 : 0);   // online, the guest plays the second hero with the one-player keys; the other machine's hero shows no keys
  /* state kept between frames: the slosh of the liquids, the jolt of a hit, the start of wrath, abilities coming back, the rank climbing */
  if (S.h !== h) { S.h = h; S.hp = hp; S.mn = mn; S.sl = S.sv = S.ml = S.mv = S.hit = S.wrT = S.rkT = 0; S.wr = h.wrath > 0; S.rk = -1; const KC = [km.atk, km.heavy, km.roll, km.cast, km.sk1, km.sk2]; for (let i = 0; i < 6; i++) { S.ok[i] = -1; S.bl[i] = 0; S.kc[i] = String(Array.isArray(KC[i]) ? KC[i][0] : KC[i] || ''); S.kl[i] = hudKey(KC[i]) || 'JKLUOP'[i]; } S.kbc = String(Array.isArray(km.burst) ? km.burst[0] : km.burst || ''); S.kb = hudKey(km.burst) || 'I'; }
  /* the caps follow the player's own bindings, also when they are changed in the middle of a game */
  { const KC = [km.atk, km.heavy, km.roll, km.cast, km.sk1, km.sk2]; for (let i = 0; i < 6; i++) { const c = String(Array.isArray(KC[i]) ? KC[i][0] : KC[i] || ''); if (S.kc[i] !== c) { S.kc[i] = c; S.kl[i] = hudKey(c) || 'JKLUOP'[i]; } } const kb = String(Array.isArray(km.burst) ? km.burst[0] : km.burst || ''); if (S.kbc !== kb) { S.kbc = kb; S.kb = hudKey(kb) || 'I'; } }
  if (hp !== S.hp) { const d = hp - S.hp; S.sv += d * 260; if (d < -0.004) S.hit = min(0.5, 0.26 - d * 1.2); S.hp = hp; } if (mn !== S.mn) { S.mv += clamp((mn - S.mn) * 200, -40, 40); S.mn = mn; }
  S.sv += (-260 * S.sl - 7 * S.sv) * dt; S.sl = clamp(S.sl + S.sv * dt, -4, 4); S.mv += (-260 * S.ml - 7 * S.mv) * dt; S.ml = clamp(S.ml + S.mv * dt, -3, 3); S.hit = max(0, S.hit - dt);
  const wr = h.wrath > 0 && !dead, wmax = h.wrathMax || 8; if (wr && !S.wr) S.wrT = 0.7; S.wr = wr; S.wrT = max(0, S.wrT - dt); S.rkT = max(0, S.rkT - dt);
  const low = hp < 0.3 && !dead, beat = (time * 1.25) % 1, pulse = low && (beat < 0.12 || (beat > 0.24 && beat < 0.36)), warn = wr && h.wrath < 2, won = wr && !(warn && floor(time * 8) % 2), wfr = wr ? clamp(h.wrath / wmax, 0, 1) : 0, tick = floor(time * 8), tq = floor(time * 13);
  const jx = S.hit > 0.14 ? round((hash(floor(time * 40), sl + 3) - 0.5) * (S.hit > 0.3 ? 5 : 3)) : 0, jy = S.hit > 0.14 ? round((hash(floor(time * 40), sl + 9) - 0.5) * 3) : 0;
  const right = heroes.length > 1 && sl === 1; HUD.ox = (right ? W - HUDW - 3 : 3) + jx; HUD.oy = 5 + jy; const ox = HUD.ox, oy = HUD.oy, FL = HUDFL[cls][wr ? 1 : 0];
  if (typeof uihd === 'function' && uihd() && g === main && hudHeroHD(h, sl, dt, S, { p, cls, dead, hp, mn, mhp, SK, remote, guest, wr, low, pulse, warn, won, wfr, tick, jx, jy, right })) return;
  /* behind the bar, in wrath: flames stand on the slab's two upper corners, in four stepped heights that sink as the time runs out */
  if (won) { const top = 3 + round(wfr * 3) * 2; for (let sd = 0; sd < 2; sd++) for (let i = 0; i < 20; i++) { const fh = min(10, round(top * (1 - i / 20) + sin(tq * 1.9 + i * 0.8 + sd * 2) * 1.6 + hash(tq + i * 5, sd + 3) * 2 - 1)), x = sd ? 135 - i : 28 + i; if (fh < 1) continue;
      hb(x, 6 - fh, 1, fh + 1, cls ? '#7a5a20' : '#16041f'); hb(x, 7 - fh, 1, fh, FL[0]); if (fh > 3) hb(x, 7 - (fh >> 1) - 1, 1, (fh >> 1) + 1, FL[1]); if (fh > 6) hb(x, 7 - (fh >> 2), 1, fh >> 2, FL[2]); } }
  /* under 30 per cent the blood vial throbs with the heart: a red rim one pixel out, twice a beat */
  /* a blow rims the vial and the face plate in white for two frames, then in red */
  { const rim = S.hit > 0.4 ? A.white : S.hit > 0.26 || pulse ? A.red : null; if (rim) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) { g.drawImage(rim, 0, 0, 30, 38, ox + dx, oy + dy, 30, 38); if (S.hit > 0.26) g.drawImage(rim, 30, 13, 20, 20, ox + 30 + dx, oy + 13 + dy, 20, 20); } }
  g.drawImage(A.base, ox, oy);
  /* health: blood behind glass, with a pale lag of the blow just taken, bubbles and a passing glint; mana with rising motes */
  const lv = hp > 0 ? max(1, hp * 30) : 0, BC = pulse ? HUDBP : HUDBL;
  hudVial(15, lv, dead ? 0 : clamp(h.hpLag / mhp, 0, 1) * 30, S.sl, BC, 0);
  for (let i = 0; i < 5; i++) { const b = HUD.bub[i], r = (time * b[1] * (won ? 2.5 : 1) + b[2]) % 30, y = 36 - floor(r), bx = b[0] + round(sin(time * 0.9 + i * 2.3)); if (r < lv - 3 && abs(bx) < HUD.vh[y] - 1) hb(15 + bx, y, 1, 1, BC[r > lv - 8 ? 0 : 1]); }
  { const gy = 36 - floor((time * 26) % 120); if (gy > 37 - lv && gy >= 8 && HUD.vh[gy] > 6) { hb(15 - HUD.vh[gy] + 3, gy, 3, 1, '#ffd0c8'); hb(15 - HUD.vh[gy] + 4, gy - 1, 1, 1, '#ffd0c8'); } }
  const ml = mn > 0 ? max(1, mn * 30) : 0; hudVial(HUDMX, ml, 0, S.ml, HUDMN, 2);
  for (let i = 0; i < 4; i++) { const r = (time * (5 + i * 2.3) + i * 9) % 30, y = 36 - floor(r), mx = round(sin(time * 1.7 + i * 2.1) * 6); if (r < ml - 2 && abs(mx) < HUD.vh[y] - 1) hb(HUDMX + mx, y, 1, 1, i & 1 ? '#ffffff' : '#c8d4ff'); }
  /* stamina, which flashes when it is spent; experience, with a gold sweep when it grows */
  const sw = round(81 * clamp(h.stam / 100, 0, 1)), xw = round(62 * clamp(p.xp / xpNeed(p.lvl), 0, 1));
  if (!dead && h.stam < 12 && tick % 2) hb(52, 40, 81, 2, '#8e1420');
  if (sw > 0) { hb(52, 40, sw, 1, '#dce6a0'); hb(52, 41, sw, 1, '#7e9048'); if (sw < 81) hb(51 + sw, 40, 1, 2, '#ffffff'); }
  if (xw > 0) { const pop = h.xpPop > 0 && !dead, a = min(31, xw), b = xw - 31, c1 = pop && h.xpPop > 0.45 ? '#ffffff' : '#ffe6a0'; hb(52, 10, a, 1, c1); hb(52, 11, a, 1, '#c8963c'); if (b > 0) { hb(102, 10, b, 1, c1); hb(102, 11, b, 1, '#c8963c'); }
    hb(b > 0 ? 101 + b : 51 + a, 10, 1, 2, tick % 2 ? '#ffffff' : '#ffe6a0');
    if (pop) { const s0 = floor((1 - h.xpPop / 0.6) * (xw + 8)) - 4; for (let k = max(0, s0); k < min(xw, s0 + 4); k++) hb(k < 31 ? 52 + k : 71 + k, 10, 1, 2, '#ffffff'); } }
  g.drawImage(A.glass, ox, oy);
  /* the figures on the vials' feet */
  if (!dead) { hfText(HF3, hudDg(Math.ceil(h.hp)), ox + 15, oy + 40, low ? (pulse ? '#ffffff' : '#ff5a4a') : '#ffe6a0', 1, 3); hfText(HF3, hudDg(floor(h.mana)), ox + HUDMX, oy + 40, '#9ab0ff', 1, 3); }
  /* the face: it winces for as long as a blow stings, and its plate reddens with the heart at low health */
  { const wince = S.hit > 0 || dead; if (S.hit > 0.4) hb(32, 15, 16, 16, '#e02a2a'); else if (pulse || S.hit > 0.26) hb(32, 15, 16, 16, '#5a0810'); const jf = S.hit > 0.3 ? 1 : 0; g.drawImage(A.face, wince ? 16 : 0, 0, 16 - jf, 16, ox + 32 + jf, oy + 15, 16 - jf, 16); hfText(HF3, sl ? 'P2' : 'P1', ox + 40, oy + 36, '#ffe6a0', 1, 3); }
  /* the rune device: the warrior's dark flame grows in its bowl with the rage, the paladin's sun puts out ray after ray; full, they flare; in wrath they burn down with the seconds written on them */
  const full = h.rage >= 100 && !wr && !dead, lit = dead ? 0 : wr ? (won ? max(1, round(wfr * 9)) : 0) : round(clamp(h.rage / 100, 0, 1) * 9), cx = HUDCX;
  if (!cls) { if (!lit && !dead) hb(cx, 22, 1, 1, '#5a1470'); const HB2 = [2, 5, 8, 10, 7, 5, 3];
    if (lit) for (let dx = -3; dx <= 3; dx++) { const fh = clamp(round(HB2[dx + 3] * lit / 9 + sin(tq * 2.1 + dx * 1.3) * (lit > 3 ? 1.2 : 0.6)), 1, 11), cw = abs(dx) > 2 ? 0 : fh - 3 - abs(dx) * 2; hb(cx + dx, 24 - fh, 1, fh, full && tick % 2 ? '#ffb0d0' : FL[0]); if (fh > 2) hb(cx + dx, 26 - fh, 1, fh - 2, full && tick % 2 ? '#ffffff' : FL[1]); if (cw > 0) hb(cx + dx, 24 - cw, 1, cw, FL[2]); } }
  else { const r8 = min(8, lit), on = lit >= 5 || wr, D0 = on ? FL[1] : FL[0];
    hb(cx - 1, 17, 3, 5, lit ? D0 : '#7a5a20'); hb(cx - 2, 18, 5, 3, lit ? D0 : '#7a5a20'); if (lit) { hb(cx - 1, 18, 2, 2, full && tick % 2 ? '#ffffff' : FL[2]); hb(cx + 1, 21, 1, 1, FL[0]); hb(cx + 2, 20, 1, 1, FL[0]); }
    for (let i = 0; i < r8; i++) { const a = i * PI / 4, ux = round(sin(a)), uy = -round(cos(a)), dg = i & 1, n0 = dg ? 3 : 4, len = full || wr ? ((tick + i) % 2 ? 2 : 1) + (dg ? 0 : 1) : dg ? 1 : 2; for (let k = 0; k < len; k++) hb(cx + ux * (n0 + k), 19 + uy * (n0 + k), 1, 1, k === len - 1 && len > 1 ? FL[0] : FL[1]); } }
  if (S.wrT > 0.46) { const L = 7 + round((0.7 - S.wrT) * 50), c = S.wrT > 0.58 ? '#ffffff' : FL[1];
    { hb(cx - L, 19, L * 2 + 1, 1, c); hb(cx, 19 - L, 1, L * 2 + 1, c); for (let k = 4; k < L - 1; k++) { hb(cx - k, 19 - k, 1, 1, c); hb(cx + k, 19 - k, 1, 1, c); hb(cx - k, 19 + k, 1, 1, c); hb(cx + k, 19 + k, 1, 1, c); } } }
  if (wr) hfText(HF3, hudDg(Math.ceil(h.wrath)), ox + cx + 1, oy + 17, warn ? (tick % 2 ? '#ffffff' : '#ff3a2a') : '#ffffff', 1);
  if (!remote) g.drawImage(hudCap(S.kb), (full ? (tick % 2 ? 1 : 0) : keys[S.kbc] ? 1 : 2) * 11, 0, 11, 12, ox + HUDKX, oy + 26, 11, 12);
  /* abilities: lit when they can be paid for; when they cannot, the picture fills clockwise as the stamina or mana for it gathers; absent while locked; each blinks as it comes back and answers its key */
  for (let i = 0; i < 6; i++) { const sx = HUDSX[i] + 2, own = !dead && (i < 4 || has(h, SK[i - 4])), CO = HUDCOST[i < 4 ? i : SK[i - 4]], fr = !CO ? 1 : clamp((CO[1] === 1 ? h.stam : h.mana) / CO[0], 0, 1), o = own && fr >= 1 ? 1 : 0;
    if (own && o && S.ok[i] === 0) S.bl[i] = 0.45; S.ok[i] = own ? o : -1; S.bl[i] = max(0, S.bl[i] - dt); const bl = (S.bl[i] > 0 && floor(S.bl[i] * 14) % 2 === 0) || (own && o && !remote && keys[S.kc[i]]);
    if (own) { hb(sx, 16, 7, 7, !o ? '#0c0a12' : i < 3 ? '#2a1418' : A.bg); g.drawImage(A.ic, i * 7, bl ? 14 : o ? 0 : 7, 7, 7, ox + sx, oy + 16, 7, 7);
      if (!o) { const n = floor(fr * 49), R7 = A.icr[i], C3 = A.icc[i], SW = HUD.sw, bgc = i < 3 ? '#2a1418' : A.bg; for (let k = 0; k < n; k++) { const px = SW[k * 2], py = SW[k * 2 + 1]; hb(sx + px, 16 + py, 1, 1, R7[py] >> (6 - px) & 1 ? C3[py < 2 ? 0 : py < 5 ? 1 : 2] : bgc); } }
      if (bl) { hb(sx - 1, 15, 9, 1, '#ffffff'); hb(sx - 1, 23, 9, 1, '#ffffff'); hb(sx - 1, 15, 1, 9, '#ffffff'); hb(sx + 7, 15, 1, 9, '#ffffff'); } }
    if (!remote) g.drawImage(hudCap(S.kl[i]), (bl ? 1 : o ? 0 : own ? 2 : 3) * 11, 0, 11, 12, ox + HUDSX[i], oy + 26, 11, 12); }
  /* level on the shield */
  hfText(HF3, hudDg(p.lvl), ox + cx + 1, oy + 3, h.lvlT > 0 && floor(time * 10) % 2 ? '#ffffff' : '#ffe6a0', 1, 3);
  if (dead) g.drawImage(A.veil, ox, oy);
  /* flashes, each on the part it is about: the blood vial and the face on a hit (white, then red), the rune device as wrath starts, the shield and its channels on a new level, with a burst of gold from the shield */
  const la = h.lvlT > 0 && !dead ? 2.4 - h.lvlT : 9, part = (im, a, px, py, w, hh) => { g.globalAlpha = a; g.drawImage(im, px, py, w, hh, ox + px, oy + py, w, hh); g.globalAlpha = 1; };
  if (S.wrT > 0.62) part(A.white, 1, HUDCX - 6, 13, 13, 13);
  if (la < 0.07) part(A.white, 1, 51, 0, 83, 14);
  if (la < 1.1) { for (let i = 0; i < 14; i++) { const a = -PI * (i + 0.5) / 14, sp = 40 + hash(i, sl + 20) * 50, life = 0.5 + hash(i, sl + 30) * 0.6; if (la > life) continue; const big = la < 0.25 ? 2 : 1; hb(round(cx + cos(a) * sp * la), round(5 + sin(a) * sp * la + 70 * la * la), big, big, i % 3 === 0 || la > life - 0.12 ? '#ffffff' : i % 3 === 1 ? '#ffe6a0' : '#c8963c'); }
    if (la < 0.4) { const L = 6 + round(la * 70); hb(cx - L, 5, L * 2 + 1, 1, '#ffe6a0'); hb(cx, 5 - L, 1, L, '#ffe6a0'); } }
  /* the line beside the bar: wrath, a new level, or points waiting to be spent */
  const lx = right ? ox - jx - 5 : ox - jx + HUDW + 5, lal = right ? 2 : 0;
  if (wr) { if (won || !warn) hfText(HF5, 'VREDE', lx, oy - jy + (S.wrT > 0.58 ? 6 : 10), warn ? '#ffffff' : cls ? '#ffe6a0' : '#ffb0d0', lal, S.wrT > 0.5 ? 0 : cls ? 2 : 1, 0, S.wrT > 0.58 ? 2 : 1); }
  else if (la < 2.4) hfText(HF5, 'NY NIVÅ', lx, oy - jy + 10 - (la < 0.12 ? 2 : 0), floor(time * 10) % 2 && la < 1 ? '#ffffff' : '#ffe6a0', lal, 2);
  else if ((p.ap || p.tp) && !dead && !remote) { hfText(HF3, twoP && sl && !guest ? 'BACKSTEG' : 'TAB', lx, oy - jy + 8, floor(time * 2.5) % 2 ? '#ffffff' : '#ffe6a0', lal); hfText(HF3, 'NYA POÄNG', lx, oy - jy + 16, floor(time * 2.5) % 2 ? '#ffe6a0' : '#c8963c', lal); }
  /* hit chain, under the row kept for the buff sockets: big numerals that punch in, the rank beneath, and a fuse of blood that burns down */
  if (h.chain >= 3 && h.chainT > 0 && !dead) { let ri = -1; for (let i = 0; i < RANKS.length; i++) if (h.chain >= RANKS[i][0]) ri = i; if (ri > S.rk) S.rkT = 0.4; S.rk = ri;
    const rk = ri >= 0 ? RANKS[ri] : null, s = hudDg(h.chain), pop = h.chainPop > 0.55, sc = 1, wn = hfW(HF7, s) * sc, al = right ? 2 : 0, x0 = right ? W - 8 : 8, y0 = HUDH + 33, col = rk ? rk[2] : '#8a8474';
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

/* ---------- the reading font: capitals and figures of HF5 with a lower case beside them (x-height 5, ascenders to the capital
   height, descenders 2 rows under the line; 9 rows in all), å ä ö drawn as letters of their own. For dialogue and found texts:
   hfText(HFL, hudTxtL(s), x, y, col, al, st) with y at the top of the capital height, lines 12 px apart, hudWrap(hudTxtL(s), HFL, width). ---------- */
const HFL = hfMake(9, 'a4000006010709070000 b408080e0909090e0000 c4000007080808070000 d4010107090909070000 e4000006090f08070000 f3030406040404040000 g4000007090909070106 h408080e090909090000 i1010001010101010000 j2010001010101010102 k40808090a0c0a090000 l2020202020202010000 m500001a151515150000 n400000e090909090000 o4000006090909060000 p400000e0909090e0808 q4000007090909070101 r3000005060404040000 s40000070806010e0000 t3020207020202010000 u4000009090909070000 v5000011110a0a040000 w50000111515150a0000 x4000009090609090000 y4000009090909070106 z400000f0204080f0000 å4060006010709070000 ä4090006010709070000 ö4090006090909060000');
{ const f = HFL; f.bl = 7; /* comma and semicolon hang under the line beside lower case */ f.g[','] = { w: 2, rows: [0, 0, 0, 0, 0, 1, 1, 2, 0], acc: 0, i: f.list.length }; f.list.push(f.g[',']); f.g[';'] = { w: 2, rows: [0, 0, 1, 0, 0, 1, 1, 2, 0], acc: 0, i: f.list.length }; f.list.push(f.g[';']); for (const ch in HF5.g) { const G = HF5.g[ch]; if (G.acc || f.g[ch]) continue; f.g[ch] = { w: G.w, rows: G.rows.concat([0, 0]), acc: 0, i: f.list.length }; f.list.push(f.g[ch]); f.cw = max(f.cw, G.w + 2); }
  for (const [c, b, a] of [['Å', 'A', 2], ['Ä', 'A', 1], ['Ö', 'O', 1]]) { f.g[c] = { w: f.g[b].w, rows: f.g[b].rows, acc: a, i: f.list.length }; f.list.push(f.g[c]); } }
/* text as the reading font can set it: the same replacements as hudTxt, the case kept */
const hudTxtL = s => String(s || '').replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').replace(/[\u201c\u201d\u201e\u00ab\u00bb]/g, '"').replace(/[\u2018\u2019`\u00b4]/g, "'").replace(/[\u00c9\u00c8]/g, 'E').replace(/[\u00e9\u00e8]/g, 'e').replace(/\u00dc/g, 'U').replace(/\u00fc/g, 'u').replace(/\s+/g, ' ');

/* ---------- the speakers' portraits, 32x32. Each is drawn as its left half and mirrored; the right half then falls one tone
   into shadow (the light comes from the upper left), and a few strokes that belong to one side only are laid on top. ---------- */
const HUDPT = {
  KLOCKAREN: { bg: '#0c1416', tab: ['#1a2a2c', '#3a5a58'], pal: { k: '#050308', H: '#5a5048', h: '#3a3440', d: '#1e1a26', F: '#c8b8a0', f: '#8a7a6a', s: '#4a3c44', e: '#e8fff8', w: '#d8d0b8', b: '#8a8474', r: '#c8963c', R: '#7a5a20' }, dk: 'Hh hd Ff fs wb rR',
    half: ['................', '...........kkkkk', '.........kkHHHHH', '.......kkHHHHhhh', '......kHHHhhhhhh', '.....kHHhhhhdddd', '....kHHhhhdddddd', '....kHhhhddkkkkk', '...kHHhhddksssss', '...kHhhhdkssffff', '...kHhhddksfffFF', '...kHhhdkssfffFF', '...kHhhdksskkkkf', '...kHhhdkskssksf', '...kHhhdksksekff', '...kHhhdkssskkfF', '...kHhhdksfffsfF', '...kHhhdksffsffF', '...kHhhdkssfsfFF', '...kHhhddksfskkk', '...kHhhhdkswwwww', '....kHhhdkbwkkkk', '....kHhhdkbwwwww', '....kHhhddkbwwww', '.....kHhhdkbbwww', '....kkHhhddkbbww', '...kHHkhhhdkkbbw', '..kHHhhkkhhddkkk', '.kHHhhhhdkkrrrrr', 'kHHhhhhhddkRRRRR', 'kHhhhhhhhddkkkrr', 'kHhhhhhhhhdddkRr'] },
  'HEDENS BÖDEL': { bg: '#0a1210', tab: ['#14261e', '#3a6a52'], pal: { k: '#050308', B: '#a89868', b: '#7a6a48', u: '#4a3e30', e: '#e02a2a', r: '#d8c090', R: '#8a7448' }, dk: 'Bb bu rR',
    half: ['................', '..........kkkkkk', '........kkBBBBBB', '......kkBBBBBbbb', '.....kBBBBbbbbbb', '....kBBBbbbbbbbb', '....kBBbbbbubbbb', '...kBBbbbbbbbbbb', '...kBBbbubbbbbbb', '...kBbbbbbbbbbub', '...kBbbbbkkkkbbb', '...kBbbbkkkkkkbb', '...kBbbbkkkekkbb', '...kBbbbkkkkkkbb', '...kBbbbbkkkkbbu', '...kBbbubbbbbbbb', '...kBbbbbbbbbbbb', '...kBbbbbbbubbbb', '...kBbbbbbbbbbbb', '...kBbbbkbkbkbkb', '...kBbbbkkkkkkkk', '...kBbbbkbkbkbkb', '....kBbbbbbbbbbb', '....kBbbubbbbbbb', '....kkbbbbbbbbbb', '...kRRkkkkkkkkkk', '...krrrrrrrrrrrr', '...kRRRRRRRRRRRR', '..kkkkkkkkkkkrrr', '.kuuuuuuuuuukrRr', 'kuuuuuuuuuuukrRr', 'kuuuuuuuuuuukrRr'] },
  PESTDOKTORN: { bg: '#10100a', tab: ['#26260e', '#8a8a3a'], pal: { k: '#050308', H: '#2e2c3c', h: '#16141e', L: '#8a7a5a', l: '#5a4c3a', d: '#32281e', G: '#c8d25a', g: '#6a7a2a', w: '#ffffff' }, dk: 'Hh Ll ld Gg',
    half: ['..........kkkkkk', '.........kHHHHHH', '.........kHHHHHH', '.........kHHHHhh', '.........kHHHhhh', '.........kHHhhhh', '.........kLLLLLL', '..kkkkkkkkhhhhhh', 'kkHHHHHHHHHHHhhh', 'kHHHhhhhhhhhhhhh', '.kkkkkkkkkkkkkkk', '....kLLLLLlllldd', '....kLLkkkkkllld', '....kLkgGGGgklld', '....kLkGGwGGklll', '....kLkGGGGGkllL', '....kLkgGGGgkllL', '....kLLkkkkklLLL', '....kLlllllkLLLL', '.....kllllkLLLLL', '.....kldddkLLLLl', '......kdddkLLLll', '......kkddkLLlll', '.....kHhkkkLLlll', '....kHHhhhkLLlld', '...kHHhhhhkLllld', '..kHHhhhhhhkllld', '.kHHhhhhhhhklldd', 'kHHhhhhhhhhhkldd', 'kHhhhhhhhhhhkkdd', 'kHhhhhhhhhhhhkkd', 'kHhhhhhhhhhhhhkk'] },
  KOMMENDANTEN: { bg: '#0a0e18', tab: ['#16223a', '#4a6a9a'], pal: { k: '#050308', s: '#1a2234', m: '#3a4a66', l: '#6a84a8', h: '#b8d0e8', w: '#ffffff', c: '#50aaff', C: '#e8fff8', p: '#8a0e16', P: '#b01420' }, dk: 'hl lm ms wh Pp',
    half: ['..............kP', '.............kPP', '.............kPp', '..........kkkkPp', '........kkwwwwkp', '......kkwhhhhhhk', '.....kwhhhlllllk', '....kwhhlllllllk', '....khhllllllllk', '...kwhlllllllmmk', '...khhllllllmmmk', '...khlllllllmmmk', '...kwwwwwwwwwwwk', '...kkkkkkkkkkkmk', '...kssscCCcssskk', '...kkkkkkkkkkkmk', '...khlwlllwllmmk', '...khlwlllwllmmk', '...khlllllwllmkk', '...khllkllllmmkm', '...khllkllllmmkm', '...khlllllkllmkm', '...kmllklllkmmkm', '....kmlklllkmmkm', '....kmllllllmmkk', '.....kmmllllmmmk', '...kkkkmmmmmmmkk', '..kwwhhkkkkkkkll', '.kwhhhlllmmkllll', 'kwhhlllllmmmklll', 'khhllllllmmmmkll', 'khlllllllmmmmmkl'] },
  'ÖVERSTEPRÄSTEN': { bg: '#140a0a', tab: ['#3a1014', '#8a2a2a'], pal: { k: '#050308', R: '#b01420', r: '#5a0810', Y: '#ffe6a0', g: '#c8963c', F: '#d8c0a0', f: '#a08068', s: '#5a3c3c', e: '#ff7a3a', E: '#ffe6ae', w: '#d8d0b8' }, dk: 'Rr Ff fs Yg',
    half: ['..............kk', '.............kRR', '............kRRg', '...........kRRRg', '..........kRRRrg', '.........kRRRrrg', '........kRRRrrrg', '........kRRrrrrg', '.......kRRgggggY', '.......kRRrrrrrg', '.......kRrrrrrrg', '.......kYYYYYYYY', '.......kgggggggg', '.......kkkkkkkkk', '.......ksfffFFFF', '.......ksffkkkkF', '......kksfkeEekf', '.....kwkssfkkkfF', '.....kwksfffffsF', '.....kwksffsffsF', '.....kwkssfsfsFF', '......kkssffskkk', '.......kssfkkkkk', '.......kksffffff', '........kssfffff', '.....kkkkkssffff', '....kRRRgkkkssff', '...kRRRrgYgkkkkk', '..kRRRrrgYYgrrrr', '.kRRRrrrrgYYgrrr', 'kRRRrrrrrrgYYgrr', 'kRRrrrrrrrrgYYgr'] },
  GRAVVAKTEN: { bg: '#080a16', tab: ['#141c3a', '#2a4a9a'], pal: { k: '#050308', s: '#101830', m: '#2a3a5e', l: '#4a6494', h: '#8aa8d8', B: '#d8d0b8', b: '#8a8474', d: '#3a3a4a', c: '#50aaff', C: '#e8fff8' }, dk: 'hl lm ms Bb bd',
    half: ['................', '..........kkkkkk', '........kkhhhhhh', '......kkhhhlllll', '.....khhhlllllll', '....khhlllllllll', '....khlllllllkll', '...khhllllllkllm', '...khllllllllkmm', '...khlllkkkkkkkk', '...khllkdbbbBBBB', '...khlkdbbbBBBBB', '...khlkdbkkkkkBB', '...khlkdkddddkbB', '...khlkdkdcCdkbB', '...khlkdkddddkbB', '...khlkdbkkkkbBB', '...kmlkdbbbbbdkB', '...kmlkddbbbbdkk', '...kmlkkdbbbbbbB', '...kmllkdbkbkbkb', '...kmllkdBkBkBkB', '....kmlkkdbkbkbk', '....kmllkkdbbbbb', '.....kmllkkddbbb', '......kmmlkkkkkk', '...kkkkkmmmmmmmm', '..khhlllkkkkkkkk', '.khhllllllmmkccc', 'khhlllllllmmmkcC', 'khllllllllmmmmkc', 'kllllllllmmmmmmk'] },
  KRIGAREN: { bg: '#140608', tab: ['#2a060c', '#b01420'], pal: { k: '#050308', s: '#14121c', m: '#383646', l: '#5e5c78', h: '#a8a6c2', F: '#d0a080', f: '#a8705a', d: '#6a3a30', e: '#f0e8d0', Q: '#e02a2a', R: '#b01420', r: '#5a0810' }, dk: 'hl lm ms Ff fd Rr Qr',
    half: ['................', '..........kkkkkk', '........kkhhhhhh', '......kkhhhhllll', '.....khhhlllllll', '....khhlllllllll', '....khllllllllll', '...khhllllllllll', '...khlllllllllmm', '...khllkkkkkkkkk', '...khlkdfffFFFFF', '...khlkdffFFFFFF', '...khlkdkkkkkfFF', '...khlkdfeekkfFF', '...khlkdfffffdFF', '...khlkdfffffdfF', '...kmlkddffffdfF', '...kmlkkdffffkkf', '...kmllkdfffffff', '...kmllkdffkkkkk', '...kmllkddffffff', '....kmlkkdddffff', '....kmllkkdddfff', '.....kmllkkkkddd', '......kmmllkkkkk', '...kkkkkmmmmmmmm', '..khhhllkkkkkkkk', '.khhllllllmkRRRR', 'khhllllllmmkRRrr', 'khllllllmmmmkRrr', 'kllllllmmmmmkrrr', 'klllllmmmmmmmkrr'],
    over: [[1, 0, '.kkkk'], [0, 1, 'kQQQRkk'], [0, 2, 'kQQRRRrk'], [0, 3, 'kQRRRrk'], [0, 4, 'kQRRrk'], [0, 5, 'kQRrk'], [0, 6, 'kRRrk'], [0, 7, 'kRrk'], [0, 8, 'kRrk'], [0, 9, 'kRrk'], [0, 10, 'kQrk'], [0, 11, 'krk'], [1, 12, 'k'], [21, 13, 'R'], [22, 14, 'R'], [22, 15, 'r'], [23, 16, 'r'], [16, 13, 'fke']] },
  PALADINEN: { bg: '#0a0a18', tab: ['#1c1a3a', '#c8963c'], pal: { k: '#050308', s: '#14121c', m: '#383646', l: '#5e5c78', h: '#a8a6c2', w: '#ffffff', Y: '#ffe6a0', G: '#c8963c', g: '#7a5a20' }, dk: 'hl lm ms Yg Gg',
    half: ['................', '..........kkkkkk', '........kkhhhhhG', '......kkhhhhlllG', '.....khhhllllllG', '....khhllllllllG', '....khlllllllllG', '...khhlllllllllG', '...khllllllllllG', '...kYYGGGGGGGGGG', '...kgggggggggggG', '...kkkkkkkkkkkkG', '...ksssswYYwsskG', '...kkkkkkkkkkkkG', '...khlllllllllkG', '...khllkllkllmkG', '...khlllllllllkG', '...khllkllkllmkG', '...kmlllllllllkG', '...kmllkllkllmkG', '...kmllllllllmkG', '....kmlllllllmkG', '....kmmllllllmkg', '.....kmmlllmmmkg', '......kkmmmmmmkg', '...kkkkkkkkkkkkk', '..kYGGgkmmmmmmmm', '.kYGhhlgkkkkkkkk', 'kYGhhlllgkYGGGGG', 'kGhhlllllgkYYGgg', 'kGhlllllllgkGGgk', 'kghllllllllgkkkk'] } };
HUDPT._ = { bg: '#0c0a12', tab: ['#1c1a26', '#5e5c78'] }; HUDPT.PRÄSTEN = HUDPT['ÖVERSTEPRÄSTEN']; HUDPT['BÖDELN'] = HUDPT['HEDENS BÖDEL']; HUDPT.DOKTORN = HUDPT.PESTDOKTORN; HUDPT['DEN FRUSNE KOMMENDANTEN'] = HUDPT.KOMMENDANTEN; HUDPT.KRIGARE = HUDPT.KRIGAREN; HUDPT.PALADIN = HUDPT.PALADINEN;
function hudPort(name) {
  const D = HUDPT[name]; if (!D) return null; if (D.cv) return D.cv; const c = D.cv = mk(32, 32), x = c.getContext('2d'), dk = {}; for (const p of D.dk.split(' ')) dk[p[0]] = p[1];
  const put = (px, py, ch, shade) => { if (ch === '.' || px < 0 || px > 31) return; if (shade && dk[ch]) ch = dk[ch]; x.fillStyle = D.pal[ch] || '#ff00ff'; x.fillRect(px, py, 1, 1); };
  D.half.forEach((r, j) => { for (let i = 0; i < 16; i++) { put(i, j, r[i], false); put(31 - i, j, r[i], i < 12); } });
  for (const [ox, oy, s] of D.over || []) for (let i = 0; i < s.length; i++) { if (s[i] === '.') x.clearRect(ox + i, oy, 1, 1); else put(ox + i, oy, s[i], false); }
  return c;
}

/* ---------- words on the picture: the dialogue box, the banners and the boss's name, drawn with the bitmap fonts.
   The page's own #dlg, #ban and #boss elements stay the source of truth (every team's say and banner wrappers keep working);
   they are hidden, and what they hold is read each frame and drawn here. ---------- */
const HUI = { ban: null, banA: '', banB: '', banT: -9, banOff: -9, banOn: false, wk: null, lines: [], dOn: false, dT: -9 };
const hudTxt = s => String(s || '').toUpperCase().replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').replace(/[\u201c\u201d\u201e\u00ab\u00bb]/g, '"').replace(/[\u2018\u2019`\u00b4]/g, "'").replace(/[\u00c9\u00c8]/g, 'E').replace(/\u00dc/g, 'U').replace(/\s+/g, ' ');
function hudWrap(s, f, wmax) { const out = []; let cur = ''; for (const w of s.split(' ')) { const t = cur ? cur + ' ' + w : w; if (cur && hfW(f, t) > wmax) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function hudWords() {
  const R2 = (px, py, w, h, c) => { g.fillStyle = c; g.fillRect(px, py, w, h); };
  /* banner: the title in large capitals over a blood rule, the line beneath it in red. It arrives whole (a 2 px settle, the rule
     drawing out) and leaves by a cut: the letters go at once and only the rule closes to its stud over three frames.
     In a boss fight the whole card, and the phase line that comes alone, stay inside screen rows 30 to 60: above the giant's head. */
  const be = $('ban'), talk = $('dlg') && $('dlg').classList && !$('dlg').classList.contains('hide') && typeof dlgQ !== 'undefined' && dlgQ.length > 0; if (be && be.style) { const html = String(be.innerHTML || ''), on = +be.style.opacity > 0.5; if (html !== HUI.ban) { HUI.ban = html; if (html) { const m = html.split(/<small>/i); HUI.banA = hudTxt(m[0].replace(/<[^>]*>/g, '')); HUI.banB = hudTxt((m[1] || '').replace(/<[^>]*>/g, '')); } if (on) HUI.banT = time; }
    if (on && !HUI.banOn) HUI.banT = time; if (!on && HUI.banOn) HUI.banOff = time; HUI.banOn = on; const tin = time - HUI.banT, tout = time - HUI.banOff;
    /* no banner over the character screen or the bag, and none during the 2x cut-in (game.js CUT), which hides the whole status display */
    const hid = !!charUI || (typeof CUT !== 'undefined' && !!CUT && time - CUT.t0 < CUT.d);
    if (!talk && !hid && (on && html || tout >= 0 && tout < 0.05) && (HUI.banA || HUI.banB)) { const A2 = HUI.banA, B2 = HUI.banB, two = heroes.length > 1, gap = W - 2 * (HUDW + 6), boss = (typeof GB !== 'undefined' && !!GB && !!GB.S) || (typeof bossRef !== 'undefined' && !!bossRef && !bossRef.dead),
        wA = A2 ? hfW(HF5, A2) : 0, wB = B2 ? hfW(HF5, B2) : 0, ry0 = W / 2;
      if (boss) { /* rows 30..60, or lower by the giant's own cardDY (boss.js) where his head fills those rows */ const cdy = (typeof GB !== 'undefined' && GB && GB.on && GB.def && +GB.def.cardDY) || 0, sc = A2 ? (wA * 2 <= gap - 16 ? 2 : 1) : (wB * 2 <= gap - 16 ? 2 : 1), y = (A2 ? (sc === 2 ? 31 : 36) : (sc === 2 ? 38 : 42)) + cdy, ry = A2 ? y + 7 * sc + 3 : y + 7 * sc + 3, rw = min(round((A2 ? wA * sc : wB * sc) / 2) + 12, on ? round(tin * 520) : max(0, round((0.05 - tout) * 900)));
        if (on) { if (A2) hfText(HF5, A2, ry0, y - (tin < 0.07 ? 2 : 0), '#f0dcc0', 1, 0, 0, sc); else hfText(HF5, B2, ry0, y - (tin < 0.07 ? 2 : 0), '#f0dcc0', 1, 1, 0, sc); if (A2 && B2) hfText(HF5, B2, ry0, ry + 5, '#e02a2a', 1, 0); }
        if (rw > 3) { R2(ry0 - rw - 1, ry - 1, rw * 2 + 2, 3, '#050308'); R2(ry0 - rw, ry, rw * 2, 1, '#b01420'); R2(ry0 - 3, ry - 2, 7, 5, '#050308'); R2(ry0 - 2, ry - 1, 5, 3, '#c8963c'); R2(ry0 - 1, ry - 1, 2, 1, '#ffe6a0'); } }
      else { const room = W - (two ? 2 * (HUDW + 6) : 0), sc = A2 ? (wA * 3 <= room - 20 ? 3 : wA * 2 <= W - 40 ? 2 : 1) : 1, fits = A2 ? wA * sc <= room - 20 && (two || W / 2 - wA * sc / 2 > HUDW + 12) : false, y = A2 ? (fits ? 30 : 5 + HUDH + 6) : 5 + HUDH + 10, /* in the sky, clear of faces: between the bars when the title fits there, else just under them */ aw = wA * sc;
        if (on) { if (A2) hfText(HF5, A2, ry0, y - (tin < 0.07 ? 2 : 0), '#f0dcc0', 1, 0, 0, sc); if (B2) hfText(HF5, B2, ry0, A2 ? y + 7 * sc + 12 : y, A2 ? '#e02a2a' : '#f0dcc0', 1, A2 ? 0 : 1, 0, !A2 && wB * 2 <= W - 40 ? 2 : 1); }
        if (A2) { const rw = min(round(aw / 2) + 14, on ? round(tin * 520) : max(0, round((0.05 - tout) * 1200))), ry = y + 7 * sc + 5; if (rw > 3) { R2(ry0 - rw - 1, ry - 1, rw * 2 + 2, 3, '#050308'); R2(ry0 - rw, ry, rw * 2, 1, '#b01420'); R2(ry0 - 3, ry - 2, 7, 5, '#050308'); R2(ry0 - 2, ry - 1, 5, 3, '#c8963c'); R2(ry0 - 1, ry - 1, 2, 1, '#ffe6a0'); } } } } }
  /* dialogue: an iron plate as wide and as tall as the line needs, the speaker's portrait at its left, the name on a tab in the
     speaker's own colour, the line typed out as the game types it in the reading font. It stands at the foot of the picture; in a
     window that cuts rows off the foot (FIN.cut > 20) it hangs at the top instead. */
  const de = $('dlg'), shown = de && de.classList && !de.classList.contains('hide') && typeof dlgQ !== 'undefined' && dlgQ.length > 0; if (shown && !HUI.dOn) HUI.dT = time; HUI.dOn = !!shown;
  if (shown) { const sp = de.querySelector('span'), name = hudTxt(dlgQ[0][0]), full = hudTxtL(dlgQ[0][1]), n = hudTxtL(sp ? sp.textContent : '').length, pt = hudPort(name), tab = (HUDPT[name] || HUDPT._).tab, lh = 12;
    if (HUI.wk !== full) { HUI.wk = full; HUI.lines = hudWrap(full, HFL, min(380, W - 170)); HUI.tw = 0; for (const l of HUI.lines) HUI.tw = max(HUI.tw, hfW(HFL, l)); }
    const L = HUI.lines, pw = pt ? 44 : 0, nw = hfW(HF5, name), bw = 12 + pw + max(HUI.tw, nw + 24, 140) + 14, bh = max(pt ? 48 : 0, 16 + L.length * lh + 10), x0 = (W - bw) >> 1, age = time - HUI.dT, top = hudCut() > 20, st = age < 0.04 ? 4 : age < 0.08 ? 2 : 0, y0 = top ? 18 - st : H - 8 - bh - hudCut() + st, tx = x0 + 12 + pw;
    if (typeof uihd === 'function' && uihd() && g === main && hudDlgHD({ name, full, n, pt, tab, L, lh, bw, bh, x0, y0, tx, nw })) return;
    R2(x0 - 1, y0 - 1, bw + 2, bh + 2, '#050308'); R2(x0, y0, bw, bh, '#100c16'); R2(x0, y0, bw, 1, '#5e5c78'); R2(x0, y0 + 1, bw, 1, '#383646'); R2(x0, y0 + bh - 2, bw, 1, '#1c1a26'); R2(x0, y0 + bh - 1, bw, 1, '#2e2c3c'); R2(x0, y0 + 2, 3, bh - 4, '#8a0e16'); R2(x0, y0 + 2, 1, bh - 4, '#e02a2a'); R2(x0 + bw - 3, y0 + 2, 3, bh - 4, '#1c1a26');
    for (let py = y0 + 4; py < y0 + bh - 3; py += 2) for (let px = x0 + 6 + (py & 2); px < x0 + bw - 5; px += 4) if (hash(px, py) > 0.8) R2(px, py, 1, 1, '#1a1622');
    for (const [cx2, cy2] of [[x0 - 2, y0 - 2], [x0 + bw - 3, y0 - 2], [x0 - 2, y0 + bh - 3], [x0 + bw - 3, y0 + bh - 3]]) { R2(cx2, cy2, 5, 5, '#050308'); R2(cx2 + 1, cy2 + 1, 3, 3, '#c8963c'); R2(cx2 + 1, cy2 + 1, 2, 1, '#ffe6a0'); }
    if (pt) { const fx2 = x0 + 8, fy = y0 + ((bh - 36) >> 1); R2(fx2 - 1, fy - 1, 38, 38, '#050308'); R2(fx2, fy, 36, 36, tab[1]); R2(fx2, fy, 36, 1, '#ffe6a0'); R2(fx2, fy, 1, 36, '#c8963c'); R2(fx2 + 1, fy + 35, 35, 1, '#7a5a20'); R2(fx2 + 35, fy + 1, 1, 35, '#7a5a20'); R2(fx2 + 1, fy + 1, 34, 34, '#050308'); R2(fx2 + 2, fy + 2, 32, 32, (HUDPT[name] || HUDPT._).bg); g.drawImage(pt, fx2 + 2, fy + 2); }
    if (name) { const ty = y0 - 9; R2(tx - 5, ty - 1, nw + 14, 14, '#050308'); R2(tx - 4, ty, nw + 12, 12, tab[0]); R2(tx - 4, ty, nw + 12, 1, tab[1]); R2(tx - 4, ty + 11, nw + 12, 1, '#050308'); R2(tx - 4, ty + 1, 1, 10, tab[1]); hfText(HF5, name, tx + 2, ty + 3, '#ffe6a0', 0, 3); }
    let left = n; for (let i = 0; i < L.length && left > 0; i++) { const ln = L[i], t = left >= ln.length ? ln : ln.slice(0, left); hfText(HFL, t, tx, y0 + 12 + i * lh, '#e8dcd0', 0, 3); left -= ln.length + 1; }
    if (n >= full.length && floor(time * 2.5) % 2) hfText(HF3, 'ENTER', x0 + bw - 8, y0 + bh - 8, '#c8963c', 2, 3); }
}
/* ====================== the status display at display resolution (UIHD, see js/select.js) ======================
   While the canvas is raised and UIHD is on, the action bar and the boss bar are drawn as smooth shapes with real lettering, in the same
   places and sizes as the pixel bar (HUDW x HUDH, the same sockets), so every other team's layout holds.
   Static parts are painted once per class and scale (hhdC); at scale 1 or with the flag off none of this runs. */
const HHD = { c: new Map(), n: 0, face: [null, null], big: null, err: 0 };
function hhdC(key, w, h, fn) { const n = HIRES_NOW; if (HHD.n !== n) { HHD.c.clear(); HHD.n = n; HHD.face = [null, null]; HHD.big = null; } let c = HHD.c.get(key); if (!c) { c = mk(Math.ceil(w * n), Math.ceil(h * n)); const x = c.getContext('2d'); x.scale(n, n); fn(x); HHD.c.set(key, c); } return c; }
function hhdPut(c, x, y) { const n = HIRES_NOW; main.drawImage(c, round(x * n) / n, round(y * n) / n, c.width / n, c.height / n); }
/* per class: metal (light, mid, shadow), slab, edge, trim, the dark field behind face and level, accent, the colour of the class's own abilities */
const HHDM = [{ m: ['#7c7994', '#3a3848', '#15131c'], b: ['#1d1a26', '#0d0b13'], ed: '#5a5868', tr: '#d8d0b8', dk: ['#3a0a12', '#16040a'], ac: '#c0182a', ic: '#ff6a9c', sl: 'rgba(110,24,60,0.5)' },
  { m: ['#d0cde2', '#66647e', '#22202e'], b: ['#2a2838', '#14121c'], ed: '#c8963c', tr: '#ffe6a0', dk: ['#26244e', '#0c0b20'], ac: '#c8963c', ic: '#ffd468', sl: 'rgba(120,86,20,0.5)' }];
/* a lancet: straight flanks that close in a pointed arch */
function hhdArch(c, cx, top, bot, hw) { const sp = top + hw * 1.42; c.beginPath(); c.moveTo(cx - hw, bot); c.lineTo(cx - hw, sp); c.bezierCurveTo(cx - hw, sp - hw * 0.8, cx - hw * 0.5, top + hw * 0.34, cx, top); c.bezierCurveTo(cx + hw * 0.5, top + hw * 0.34, cx + hw, sp - hw * 0.8, cx + hw, sp); c.lineTo(cx + hw, bot); c.closePath(); }
function hhdBase(cls) { return hhdC('base' + cls, HUDW, HUDH + 1, c => { const M = HHDM[cls], ink = '#050308', cx = HUDCX + 0.5, gold = (x0, y0, x1, y1) => uiLG(c, x0, y0, x1, y1, [0, '#ffe6a0', 0.5, '#c8963c', 1, '#7a5a20']), met = (x0, y0, x1, y1) => uiLG(c, x0, y0, x1, y1, [0, M.m[0], 0.5, M.m[1], 1, M.m[2]]);
  /* the slab between the vials */
  uiRR(c, 27, 6, 110, 41, 1.5); c.fillStyle = ink; c.fill(); uiRR(c, 27.7, 6.7, 108.6, 39.6, 1); c.fillStyle = uiLG(c, 0, 7, 0, 46, [0, M.b[0], 1, M.b[1]]); c.fill(); c.strokeStyle = M.ed; c.globalAlpha = 0.5; c.lineWidth = 0.5; c.stroke();
  c.fillStyle = uiLG(c, 30, 0, 134, 0, [0, 'rgba(255,255,255,0)', 0.3, M.tr, 0.7, M.tr, 1, 'rgba(255,255,255,0)']); c.fillRect(30, 7.2, 104, 0.45); c.globalAlpha = 1;
  { c.save(); uiRR(c, 27.7, 6.7, 108.6, 39.6, 1); c.clip(); c.lineWidth = 0.3; for (let k = 0; k < 2; k++) { c.strokeStyle = k ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.045)'; c.beginPath(); for (let x = -20; x < 150; x += 3.2) { c.moveTo(x + k * 0.35, 47); c.lineTo(x + 40 + k * 0.35, 7); c.moveTo(x + 40 + k * 0.35, 47); c.lineTo(x + k * 0.35, 7); } c.stroke(); } c.restore();
    uiRR(c, 29.3, 8.3, 105.4, 36.4, 0.5); c.strokeStyle = cls ? 'rgba(232,180,80,0.42)' : 'rgba(216,208,184,0.2)'; c.lineWidth = 0.35; c.stroke(); }
  for (const sx of HUDSX) { const fx = sx + 5.5, sp = (k, col) => { c.beginPath(); c.moveTo(fx, 2 + k * 1.4); c.lineTo(fx + 1.9 - k, 6.1); c.lineTo(fx, 8 - k); c.lineTo(fx - 1.9 + k, 6.1); c.closePath(); c.fillStyle = col; c.fill(); }; sp(0, ink); sp(0.7, M.tr); }
  /* channels: experience round the shield, stamina below */
  for (const [x, y, w] of [[51.5, 9.5, 32], [101.5, 9.5, 32], [51.5, 39.5, 82]]) { uiRR(c, x, y, w, 3, 1.5); c.fillStyle = ink; c.fill(); uiRR(c, x + 0.5, y + 0.5, w - 1, 2, 1); c.fillStyle = '#19130c'; c.fill(); }
  /* sockets and the wells of their keys */
  for (const sx of HUDSX) { uiRR(c, sx, 14, 11, 11, 1.1); c.fillStyle = ink; c.fill(); uiRR(c, sx + 0.8, 14.8, 9.4, 9.4, 0.6); c.fillStyle = uiLG(c, 0, 15, 0, 24, [0, '#07060b', 1, '#15121c']); c.fill(); c.strokeStyle = uiLG(c, sx, 14, sx + 11, 25, [0, '#a09a8a', 1, '#3a3038']); c.lineWidth = 0.55; c.stroke(); }
  for (const sx of HUDSX.concat([HUDKX])) { uiRR(c, sx + 0.1, 26.2, 10.8, 11.7, 1.3); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fill(); }
  /* the rune device's bowl */
  c.beginPath(); c.arc(cx, 19.5, 6.7, 0, PI * 2); c.fillStyle = ink; c.fill(); c.beginPath(); c.arc(cx, 19.5, 6, 0, PI * 2); c.fillStyle = cls ? gold(cx - 5, 14, cx + 5, 25) : met(cx - 5, 14, cx + 5, 25); c.fill(); c.beginPath(); c.arc(cx, 19.5, 4.5, 0, PI * 2); c.fillStyle = uiRG(c, cx, 20, 0, 4.6, [0, cls ? '#2a2008' : '#22082c', 1, '#07050a']); c.fill();
  /* the level's shield */
  const sh = k => { c.beginPath(); c.moveTo(cx - 7.6 + k, 0.8 + k); c.lineTo(cx + 7.6 - k, 0.8 + k); c.lineTo(cx + 7.6 - k, 7.4); c.quadraticCurveTo(cx + 6.6 - k, 11 - k * 0.3, cx, 13.4 - k * 1.3); c.quadraticCurveTo(cx - 6.6 + k, 11 - k * 0.3, cx - 7.6 + k, 7.4); c.closePath(); };
  sh(0); c.fillStyle = ink; c.fill(); sh(0.9); c.fillStyle = uiLG(c, 0, 1, 0, 13, [0, M.dk[0], 1, M.dk[1]]); c.fill(); c.strokeStyle = gold(cx - 7, 1, cx + 7, 12); c.lineWidth = 0.7; c.stroke();
  /* the face plate and the player's tag */
  uiRR(c, 30, 13, 20, 20, 1.4); c.fillStyle = ink; c.fill(); uiRR(c, 30.7, 13.7, 18.6, 18.6, 0.9); c.fillStyle = cls ? gold(30, 13, 50, 33) : met(30, 13, 50, 33); c.fill(); uiRR(c, 31.8, 14.8, 16.4, 16.4, 0.6); c.fillStyle = ink; c.fill();
  uiRR(c, 33, 34, 14, 9, 1.2); c.fillStyle = ink; c.fill(); uiRR(c, 33.7, 34.7, 12.6, 7.6, 0.7); c.fillStyle = uiLG(c, 0, 35, 0, 42, [0, M.dk[0], 1, M.dk[1]]); c.fill(); c.fillStyle = M.ac; c.fillRect(35.2, 34.9, 9.6, 0.5);
  /* the lancet vials on their feet */
  for (const [vx, bg] of [[15, ['#2c0c14', '#0c0408']], [HUDMX, ['#161c50', '#060814']]]) {
    { const fin = (k, col) => { c.beginPath(); c.moveTo(vx, -1.6 + k * 1.3); c.lineTo(vx + 1 - k * 0.4, 0.3); c.lineTo(vx + 2.3 - k, 0.9); c.lineTo(vx + 1 - k * 0.4, 1.5); c.lineTo(vx, 3.6 - k); c.lineTo(vx - 1 + k * 0.4, 1.5); c.lineTo(vx - 2.3 + k, 0.9); c.lineTo(vx - 1 + k * 0.4, 0.3); c.closePath(); c.fillStyle = col; c.fill(); }; fin(0, ink); fin(0.6, cls ? '#ffe6a0' : '#e02a2a'); }
    hhdArch(c, vx, 1.4, 38.5, 15); c.fillStyle = ink; c.fill(); hhdArch(c, vx, 2.6, 38, 14.2); c.fillStyle = uiLG(c, vx - 14, 4, vx + 14, 30, [0, M.m[0], 0.3, M.m[1], 0.62, M.m[1], 1, M.m[2]]); c.fill();
    hhdArch(c, vx, 3.9, 38, 13.1); c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 0.4; c.stroke();
    hhdArch(c, vx, 6.1, 37.2, 11.5); c.fillStyle = ink; c.fill(); hhdArch(c, vx, 7.2, 36.5, 10.6); c.fillStyle = uiLG(c, 0, 7, 0, 36, [0, bg[0], 1, bg[1]]); c.fill();
    uiRR(c, vx - 15, 37, 30, 10.5, 1.3); c.fillStyle = ink; c.fill(); uiRR(c, vx - 14.3, 37.7, 28.6, 9.1, 0.8); c.fillStyle = uiLG(c, 0, 37.7, 0, 46.8, [0, M.m[0], 0.14, M.m[1], 1, M.m[2]]); c.fill(); uiRR(c, vx - 11, 39.1, 22, 6.7, 0.8); c.fillStyle = '#08060c'; c.fill(); }
}); }
/* glass over the liquids: a lit flank, a shadowed flank, a glint, measure marks */
function hhdGlass() { return hhdC('glass', HUDW, HUDH + 1, c => { for (const vx of [15, HUDMX]) { c.save(); hhdArch(c, vx, 7.2, 36.5, 10.6); c.clip();
    c.fillStyle = uiLG(c, vx - 10.6, 0, vx + 10.6, 0, [0, 'rgba(255,255,255,0.22)', 0.16, 'rgba(255,255,255,0.03)', 0.62, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,0.42)']); c.fillRect(vx - 11, 7, 22, 30);
    c.fillStyle = uiLG(c, 0, 33, 0, 36.5, [0, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,0.35)']); c.fillRect(vx - 11, 33, 22, 4);
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 0.5; for (const q of [0.25, 0.5, 0.75]) { const y = 36.5 - 29.3 * q; c.beginPath(); c.moveTo(vx - 10.6, y); c.lineTo(vx - 8.2, y); c.moveTo(vx + 8.2, y); c.lineTo(vx + 10.6, y); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 0.9; c.lineCap = 'round'; c.beginPath(); c.moveTo(vx - 6.6, 16.5); c.quadraticCurveTo(vx - 6.6, 12.5, vx - 4.6, 10.6); c.stroke(); c.restore(); } }); }
function hhdSil(cls) { const b = hhdBase(cls); return hhdC('sil' + cls, HUDW, HUDH + 1, c => { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(b, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#050308'; c.fillRect(0, 0, b.width, b.height); }); }
/* a lancet of liquid: f and lag as shares of the glass; the surface tilts with sl and ripples, under a bright meniscus */
function hhdVial(c, vx, f, lag, sl, C, ph) { if (f <= 0 && lag <= 0) return; c.save(); hhdArch(c, vx, 7.2, 36.5, 10.6); c.clip(); const Y = q => 36.5 - 29.3 * q;
  if (lag > f) { c.fillStyle = '#e8cfc0'; c.fillRect(vx - 11, Y(lag), 22, Y(f) - Y(lag) + 1.5); c.fillStyle = '#ffffff'; c.fillRect(vx - 11, Y(lag), 22, 0.5); }
  if (f > 0) { const y0 = Y(max(f, 0.03)), top = dx => y0 - sl * dx / 11 + (f < 0.985 ? sin(time * 4 + dx * 0.7 + ph) * 0.45 : 0); c.beginPath(); c.moveTo(vx - 11, 37); for (let dx = -11; dx <= 11; dx++) c.lineTo(vx + dx, top(dx)); c.lineTo(vx + 11, 37); c.closePath(); c.fillStyle = uiLG(c, 0, y0, 0, 36.5, [0, C[1], 0.1, C[2], 0.45, C[3], 0.8, C[4], 1, C[5]]); c.fill(); c.fillStyle = uiLG(c, 0, y0 - 1, 0, y0 + 3.4, [0, 'rgba(255,255,255,0.42)', 1, 'rgba(255,255,255,0)']); c.fill(); { const sx2 = vx + sin(time * 0.6 + ph) * 3; c.fillStyle = uiLG(c, sx2 - 5, 0, sx2 + 5, 0, [0, 'rgba(255,255,255,0)', 0.5, 'rgba(255,255,255,0.1)', 1, 'rgba(255,255,255,0)']); c.fill(); }
    c.beginPath(); for (let dx = -11; dx <= 11; dx++) c.lineTo(vx + dx, top(dx)); c.strokeStyle = C[0]; c.lineWidth = 1; c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 0.35; c.stroke(); }
  c.restore(); }
/* the ability signs, drawn in a 7x7 field */
function hhdIcon(c, k, x, y, col) { c.save(); c.translate(x, y); c.strokeStyle = c.fillStyle = col; c.lineWidth = 1.35; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); const L = (...p) => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); };
  if (k === 'atk') { L(2.5, 4.5, 6.3, 0.7); L(1.4, 3.2, 3.8, 5.6); L(2.4, 4.6, 0.9, 6.1); c.stroke(); }
  else if (k === 'heavy') { c.lineWidth = 1.6; L(0.9, 0.7, 3.5, 3.9, 6.1, 0.7); c.stroke(); c.beginPath(); c.lineWidth = 1.3; L(0.5, 6.3, 6.5, 6.3); c.stroke(); }
  else if (k === 'roll') { c.arc(3.5, 3.6, 2.6, -0.3, PI * 1.45); c.stroke(); c.beginPath(); L(1.9, 0.2, 3.9, 1.1, 2.3, 2.6); c.closePath(); c.fill(); }
  else if (k === 'cast') { L(0.7, 6.3, 2.6, 4.4); c.stroke(); c.beginPath(); L(4.2, 0.2, 5, 2, 6.8, 2.8, 5, 3.6, 4.2, 5.4, 3.4, 3.6, 1.6, 2.8, 3.4, 2); c.closePath(); c.fill(); }
  else if (k === 'virvel') { c.arc(3.5, 3.5, 2.8, -PI * 0.1, PI * 0.9); c.stroke(); c.beginPath(); c.arc(3.5, 3.5, 2.8, PI * 0.9 + 0.3, PI * 1.9); c.stroke(); c.beginPath(); c.arc(3.5, 3.5, 0.9, 0, PI * 2); c.fill(); }
  else if (k === 'fall') { L(3.5, 0.5, 3.5, 4.4); L(1.6, 2.8, 3.5, 4.8, 5.4, 2.8); L(0.5, 6.4, 6.5, 6.4); c.stroke(); }
  else if (k === 'kast') { L(6.3, 6.3, 3.1, 3.1); c.stroke(); c.beginPath(); c.lineWidth = 2.3; c.lineCap = 'butt'; L(1, 4, 4, 1); c.stroke(); }
  else if (k === 'vigd') { c.lineWidth = 1.15; c.arc(3.5, 3.5, 2.1, 0, PI * 2); L(3.5, 0.1, 3.5, 6.9); L(0.1, 3.5, 6.9, 3.5); c.stroke(); }
  else { L(3.5, 0.6, 6.4, 3.5, 3.5, 6.4, 0.6, 3.5); c.closePath(); c.fill(); }
  c.restore(); }
/* a key cap with its sign: 0 ready (bone), 1 pressed (white, sunk), 2 not payable (dull), 3 locked (iron) */
const HHDCAP = [['#f4ecd6', '#d2c9ae', '#7c7566', '#1a0a10'], ['#ffffff', '#f4ecd6', '#a8a08c', '#050308'], ['#a39d8e', '#7b7563', '#48423c', '#1c141c'], ['#484656', '#2e2c3a', '#17151e', '#0a0810']];
function hhdCap(c, x, y, lab, st) { const F = HHDCAP[st], dn = st === 1 ? 0.8 : 0, mx = x + 5.5, my = y + 5.4 + dn, AR = { 'VÄ': PI, 'HÖ': 0, UP: -PI / 2, NE: PI / 2 }[lab];
  uiRR(c, x + 0.3, y + 0.3, 10.4, 11.4, 1.3); c.fillStyle = '#050308'; c.fill(); if (!dn) { uiRR(c, x + 0.9, y + 1, 9.2, 10.1, 0.9); c.fillStyle = F[2]; c.fill(); }
  uiRR(c, x + 0.9, y + 0.9 + dn, 9.2, 9, 0.9); c.fillStyle = uiLG(c, 0, y + 1, 0, y + 10, [0, F[0], 0.22, F[1], 1, F[1]]); c.fill(); c.fillStyle = c.strokeStyle = F[3]; c.lineWidth = 0.9; c.lineJoin = 'round'; c.lineCap = 'round';
  if (AR !== undefined) { c.save(); c.translate(mx, my); c.rotate(AR); c.beginPath(); c.moveTo(3, 0); c.lineTo(0.3, -2.5); c.lineTo(0.3, -0.8); c.lineTo(-3, -0.8); c.lineTo(-3, 0.8); c.lineTo(0.3, 0.8); c.lineTo(0.3, 2.5); c.closePath(); c.fill(); c.restore(); }
  else if (lab === 'SP') { c.beginPath(); c.moveTo(mx - 3, my); c.lineTo(mx - 3, my + 2); c.lineTo(mx + 3, my + 2); c.lineTo(mx + 3, my); c.stroke(); }
  else if (lab === 'EN') { c.beginPath(); c.moveTo(mx + 2.6, my - 2.6); c.lineTo(mx + 2.6, my + 1); c.lineTo(mx - 1.4, my + 1); c.stroke(); c.beginPath(); c.moveTo(mx - 3.2, my + 1); c.lineTo(mx - 1, my - 1); c.lineTo(mx - 1, my + 3); c.closePath(); c.fill(); }
  else if (lab === 'SK') { c.beginPath(); c.moveTo(mx, my - 3.1); c.lineTo(mx + 3, my); c.lineTo(mx + 1.3, my); c.lineTo(mx + 1.3, my + 2.7); c.lineTo(mx - 1.3, my + 2.7); c.lineTo(mx - 1.3, my); c.lineTo(mx - 3, my); c.closePath(); c.fill(); }
  else if (lab === '.' || lab === ',') { c.beginPath(); c.arc(mx, my + 1.6, 1, 0, PI * 2); c.fill(); if (lab === ',') { c.beginPath(); c.moveTo(mx + 0.9, my + 1.8); c.lineTo(mx - 0.6, my + 3.9); c.stroke(); } }
  else if (lab === '-' || lab === '+') { c.lineWidth = 1.2; c.beginPath(); c.moveTo(mx - 2.4, my); c.lineTo(mx + 2.4, my); if (lab === '+') { c.moveTo(mx, my - 2.4); c.lineTo(mx, my + 2.4); } c.stroke(); }
  else uiText(c, lab, mx, my + (lab.length > 1 ? 1.9 : 2.65), lab.length > 1 ? 5.2 : 7.6, F[3], { al: 1, b: 1, sh: 0 }); }
/* the hero's own face: the 3D figure at rest, drawn once large in a private picture, and the head cut out of it round the eye the figure reports */
function hhdFace(h, sl, cls, wr) { const n = HIRES_NOW, key = cls + '|' + (wr ? 1 : 0) + '|' + n + '|' + (window.W3D ? 1 : 0); let F = HHD.face[sl]; if (F && F.key === key) return F.c; F = HHD.face[sl] = { key, c: null };
  try { const API = cls ? (typeof P3D_API !== 'undefined' ? P3D_API : null) : (typeof W3D_API !== 'undefined' ? W3D_API : null); if (!API || !API.mem || !window.W3D || typeof drawHero !== 'function' || typeof HB_W === 'undefined') return null;
    const Z = HHD.fz, O = Math.ceil(Z * n), big = HHD.big && HHD.big.width === HB_W * O ? HHD.big : (HHD.big = mk(HB_W * O, HB_H * O)), x = big.getContext('2d'), d = Object.assign({}, h, { st: 'idle', t: 0.4, face: 1, vx: 0, vy: 0, x: 0, y: GY, hp: h.mhp || 100, wrath: wr ? 5 : 0, inv: 0, hurt: 0, flash: 0 });
    const og = g, oc = camX, oh = H0, w0 = window.W3D_OUT, a0 = window.W3D_AA; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, big.width, big.height); x.imageSmoothingEnabled = false; x.setTransform(O, 0, 0, O, 0, (HB_Y - round(d.y)) * O); g = x; camX = d.x - HB_X; window.W3D_OUT = O; window.W3D_AA = 2;
    try { drawHero(d, true); } finally { g = og; camX = oc; H0 = oh; window.W3D_OUT = w0; window.W3D_AA = a0; x.setTransform(1, 0, 0, 1, 0, 0); }
    const m = API.mem(d), e = m && m.eye; if (!e || !isFinite(e[0] + e[1])) return null; const sz = 16 / Z, hx = HB_X + e[0] + HHD.fo[cls][0], hy = HB_Y + e[1] + HHD.fo[cls][1], out = mk(16 * n, 16 * n), o = out.getContext('2d'); o.imageSmoothingEnabled = true; try { o.imageSmoothingQuality = 'high'; } catch (er) { }
    o.drawImage(big, (hx - sz / 2) * O, (hy - sz / 2) * O, sz * O, sz * O, 0, 0, 16 * n, 16 * n); F.c = out; return out; }
  catch (er) { if (!HHD.ferr) { HHD.ferr = er; console.error('hhdFace:', er); } return null; } }
HHD.fz = 1.42; HHD.fo = [[-2.4, -0.4], [-2.6, -0.9]];   // units per game pixel; from the eye to the middle of the head, in game pixels

function hudHeroHD(h, sl, dt, S, V) { if (HHD.err > 3) return false; const c = main; c.save(); try {
    const { p, cls, dead, hp, mn, mhp, SK, remote, guest, wr, low, pulse, warn, won, wfr, tick, jx, jy, right } = V, M = HHDM[cls], FL = HUDFL[cls][wr ? 1 : 0], cx = HUDCX + 0.5, A = hudBuild(cls);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = false; c.save(); c.translate(HUD.ox, HUD.oy);
    /* in wrath: flames stand on the slab's upper corners and sink as the time runs out */
    if (won) { for (const sd of [0, 1]) { const x0 = sd ? 135.5 : 28.5, dir = sd ? -1 : 1, top = 4 + wfr * 7; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x0, 8); for (let i = 0; i <= 24; i += 2) c.lineTo(x0 + dir * i, 8 - max(0, (top - k * 2.4) * (1 - i / 24) + sin(time * 9 + i * 0.8 + sd * 2 + k) * 1.4 * (1 - i / 24))); c.lineTo(x0 + dir * 24, 8); c.closePath(); c.fillStyle = FL[k]; c.globalAlpha = k ? 0.95 : 0.7; c.fill(); } } c.globalAlpha = 1; }
    /* a blow rims the vial and the face plate in white, then red; under 30 per cent the vial throbs red with the heart */
    { const rim = S.hit > 0.4 ? '#ffffff' : S.hit > 0.26 || pulse ? '#e02a2a' : null; if (rim) { c.fillStyle = rim; hhdArch(c, 15, 0.2, 38.5, 16.2); c.fill(); if (S.hit > 0.26) { uiRR(c, 28.9, 11.9, 22.2, 22.2, 2); c.fill(); } } }
    hhdPut(hhdBase(cls), 0, 0);
    /* blood and mana behind glass */
    const BC = pulse ? HUDBP : HUDBL; hhdVial(c, 15, hp, dead ? 0 : clamp(h.hpLag / mhp, 0, 1), S.sl, BC, 0);
    c.globalAlpha = 0.7; c.fillStyle = BC[0]; for (let i = 0; i < 5; i++) { const b = HUD.bub[i], r = (time * b[1] * (won ? 2.5 : 1) + b[2]) % 30, y = 36.5 - r * 0.977, bx = b[0] * 0.9 + sin(time * 0.9 + i * 2.3); if (r < hp * 30 - 3 && abs(bx) < HUD.vh[round(y)] - 1.5) { c.beginPath(); c.arc(15 + bx, y, 0.55, 0, PI * 2); c.fill(); } } c.globalAlpha = 1;
    hhdVial(c, HUDMX, mn, 0, S.ml, HUDMN, 2);
    for (let i = 0; i < 4; i++) { const r = (time * (5 + i * 2.3) + i * 9) % 30, y = 36.5 - r * 0.977, mx = sin(time * 1.7 + i * 2.1) * 6; if (r < mn * 30 - 2 && abs(mx) < HUD.vh[round(y)] - 1.5) { c.globalAlpha = 0.85 * (1 - r / 34); c.fillStyle = i & 1 ? '#ffffff' : '#c8d4ff'; c.beginPath(); c.arc(HUDMX + mx, y, 0.5, 0, PI * 2); c.fill(); } } c.globalAlpha = 1;
    hhdPut(hhdGlass(), 0, 0);
    /* stamina, which flashes when it is spent; experience */
    const bar = (x, y, w, c0, c1) => { if (w <= 0.2) return; uiRR(c, x, y, max(w, 1.8), 2, 1); c.fillStyle = uiLG(c, 0, y, 0, y + 2, [0, c0, 1, c1]); c.fill(); };
    if (!dead && h.stam < 12 && tick % 2) bar(52, 40, 81, '#8e1420', '#5a0810'); bar(52, 40, 81 * clamp(h.stam / 100, 0, 1), '#e6eeb0', '#7e9048');
    { const xf = clamp(p.xp / xpNeed(p.lvl), 0, 1) * 62, c1 = h.xpPop > 0.45 && !dead ? '#ffffff' : '#ffe6a0'; bar(52, 10, min(31, xf), c1, '#c8963c'); if (xf > 31) bar(102, 10, xf - 31, c1, '#c8963c'); }
    /* the figures on the vials' feet */
    if (!dead) { uiText(c, hudDg(Math.ceil(h.hp)), 15, 44.75, 6.3, low ? (pulse ? '#ffffff' : '#ff6a5a') : '#ffe6a0', { al: 1, b: 1, sh: 0 }); uiText(c, hudDg(floor(h.mana)), HUDMX, 44.75, 6.3, '#a8bcff', { al: 1, b: 1, sh: 0 }); }
    /* the face */
    { c.save(); uiRR(c, 32, 15, 16, 16, 0.5); c.clip(); c.fillStyle = uiLG(c, 0, 15, 0, 31, [0, M.dk[0], 1, M.dk[1]]); c.fillRect(32, 15, 16, 16); const F = hhdFace(h, sl, cls, wr), jf = S.hit > 0.3 ? 0.7 : 0;
      if (F) c.drawImage(F, 32 + jf, 15, 16, 16); else c.drawImage(A.face, S.hit > 0 || dead ? 16 : 0, 0, 16, 16, 32 + jf, 15, 16, 16);
      if (S.hit > 0.4) { c.fillStyle = 'rgba(224,42,42,0.55)'; c.fillRect(32, 15, 16, 16); } else if (pulse || S.hit > 0.26) { c.fillStyle = 'rgba(150,10,22,0.22)'; c.fillRect(32, 15, 16, 16); }
      c.fillStyle = uiLG(c, 0, 15, 0, 31, [0, 'rgba(0,0,0,0.3)', 0.2, 'rgba(0,0,0,0)', 0.7, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,0.45)']); c.fillRect(32, 15, 16, 16); c.restore();
      uiText(c, sl ? 'P2' : 'P1', 40, 40.55, 5.6, '#ffe6a0', { al: 1, b: 1, sh: 0 }); }
    /* the rune device: a ring that closes with the rage round the warrior's dark flame or the paladin's sun; in wrath it burns down with the seconds written on it */
    const full = h.rage >= 100 && !wr && !dead, fr = dead ? 0 : wr ? (won ? wfr : 0) : clamp(h.rage / 100, 0, 1), blink = full && tick % 2;
    c.lineCap = 'butt'; c.beginPath(); c.arc(cx, 19.5, 5.25, 0, PI * 2); c.strokeStyle = 'rgba(5,3,8,0.8)'; c.lineWidth = 1.5; c.stroke();
    if (fr > 0.01) { c.beginPath(); c.arc(cx, 19.5, 5.25, -PI / 2, -PI / 2 + PI * 2 * fr); c.strokeStyle = blink ? '#ffffff' : FL[1]; c.lineWidth = 1.1; c.stroke(); }
    if (!cls) { const s = 0.4 + fr * 0.6; for (let k = 0; k < 3; k++) { const q = s * (1 - k * 0.27), hh = 7.2 * q + sin(time * 11 + k) * 0.3 * (fr > 0.01 ? 1 : 0), w = 3 * q, by = 23.1 - k * 0.2; c.beginPath(); c.moveTo(cx, by - hh); c.bezierCurveTo(cx + w * 0.3, by - hh * 0.6, cx + w, by - hh * 0.45, cx + w * 0.85, by - hh * 0.16); c.quadraticCurveTo(cx, by + w * 0.5, cx - w * 0.85, by - hh * 0.16); c.bezierCurveTo(cx - w, by - hh * 0.45, cx - w * 0.3, by - hh * 0.6, cx, by - hh); c.fillStyle = fr <= 0.01 ? ['#2e0c3c', '#3a1048', '#48145a'][k] : blink ? ['#ffb0d0', '#ffffff', '#ffffff'][k] : FL[k]; c.fill(); } }
    else { const rays = round(fr * 8), on = fr >= 0.5 || wr; c.strokeStyle = FL[1]; c.lineWidth = 0.75; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < rays; i++) { const a = i * PI / 4 - PI / 2, r1 = 3.5 + ((full || wr) && (tick + i) % 2 ? 0.5 : 0); c.moveTo(cx + cos(a) * 2.6, 19.5 + sin(a) * 2.6); c.lineTo(cx + cos(a) * r1, 19.5 + sin(a) * r1); } c.stroke();
      c.beginPath(); c.arc(cx, 19.5, 1.9, 0, PI * 2); c.fillStyle = fr > 0.01 ? (on ? FL[1] : FL[0]) : '#6a4e1c'; c.fill(); if (fr > 0.01) { c.beginPath(); c.arc(cx - 0.3, 19.2, 1, 0, PI * 2); c.fillStyle = blink ? '#ffffff' : FL[2]; c.fill(); } }
    if (S.wrT > 0.46) { const u = (0.7 - S.wrT) / 0.24; c.beginPath(); c.arc(cx, 19.5, 6 + u * 16, 0, PI * 2); c.strokeStyle = S.wrT > 0.58 ? '#ffffff' : FL[1]; c.globalAlpha = 1 - u * 0.8; c.lineWidth = 1.4; c.stroke(); c.globalAlpha = 1; }
    if (wr) uiText(c, hudDg(Math.ceil(h.wrath)), cx, 21.9, 7, warn ? (tick % 2 ? '#ffffff' : '#ff3a2a') : '#ffffff', { al: 1, b: 1, sh: 0, st: ['rgba(5,3,8,0.9)', 1.5] });
    if (!remote) hhdCap(c, HUDKX, 26, S.kb, full ? (tick % 2 ? 1 : 0) : keys[S.kbc] ? 1 : 2);
    /* abilities: lit when they can be paid for; when they cannot, the sign fills clockwise as its cost gathers; absent while locked; each blinks as it comes back and answers its key */
    const NM = ['atk', 'heavy', 'roll', 'cast', SK[0], SK[1]];
    for (let i = 0; i < 6; i++) { const sx = HUDSX[i], own = !dead && (i < 4 || has(h, SK[i - 4])), CO = HUDCOST[i < 4 ? i : SK[i - 4]], fq = !CO ? 1 : clamp((CO[1] === 1 ? h.stam : h.mana) / CO[0], 0, 1), o = own && fq >= 1 ? 1 : 0;
      if (own && o && S.ok[i] === 0) S.bl[i] = 0.45; S.ok[i] = own ? o : -1; S.bl[i] = max(0, S.bl[i] - dt); const bl = (S.bl[i] > 0 && floor(S.bl[i] * 14) % 2 === 0) || (own && o && !remote && keys[S.kc[i]]);
      if (own) { const lit = i < 3 ? '#efe8d2' : M.ic; if (o || bl) { uiRR(c, sx + 0.8, 14.8, 9.4, 9.4, 0.6); c.fillStyle = bl ? 'rgba(255,255,255,0.28)' : i < 3 ? 'rgba(96,34,44,0.5)' : M.sl; c.fill(); }
        hhdIcon(c, NM[i], sx + 2, 16, bl ? '#ffffff' : o ? lit : '#4a4858');
        if (!o && fq > 0.02) { c.save(); c.beginPath(); c.moveTo(sx + 5.5, 19.5); c.arc(sx + 5.5, 19.5, 8, -PI / 2, -PI / 2 + PI * 2 * fq); c.closePath(); c.clip(); hhdIcon(c, NM[i], sx + 2, 16, lit); c.restore(); }
        if (bl) { uiRR(c, sx + 0.5, 14.5, 10, 10, 0.9); c.strokeStyle = '#ffffff'; c.lineWidth = 0.7; c.stroke(); } }
      if (!remote) hhdCap(c, sx, 26, S.kl[i], bl ? 1 : o ? 0 : own ? 2 : 3); }
    /* level on the shield */
    uiText(c, hudDg(p.lvl), cx, 9.2, 7, h.lvlT > 0 && floor(time * 10) % 2 ? '#ffffff' : '#ffe6a0', { al: 1, b: 1, sh: 0 });
    if (dead) { c.globalAlpha = 0.62; hhdPut(hhdSil(cls), 0, 0); c.globalAlpha = 1; }
    /* a new level: the shield and its channels flash, gold bursts from the shield */
    const la = h.lvlT > 0 && !dead ? 2.4 - h.lvlT : 9;
    if (la < 0.07) { c.fillStyle = '#ffffff'; uiRR(c, 51, 0.5, 83, 13, 2); c.fill(); }
    if (la < 1.1) { for (let i = 0; i < 14; i++) { const a = -PI * (i + 0.5) / 14, sp = 40 + hash(i, sl + 20) * 50, life = 0.5 + hash(i, sl + 30) * 0.6; if (la > life) continue; c.globalAlpha = clamp((life - la) * 5, 0, 1); uiDia(c, cx + cos(a) * sp * la, 5 + sin(a) * sp * la + 70 * la * la, la < 0.25 ? 1.3 : 0.8, i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ffe6a0' : '#c8963c'); } c.globalAlpha = 1;
      if (la < 0.4) { const L = 6 + la * 70; c.globalAlpha = 1 - la / 0.4; c.fillStyle = '#ffe6a0'; c.fillRect(cx - L, 5.2, L * 2, 0.6); c.fillRect(cx - 0.3, 5.5 - L, 0.6, L); c.globalAlpha = 1; } }
    /* the line beside the bar: wrath, a new level, or points waiting to be spent */
    const lx = right ? -5 - jx : HUDW + 5 - jx, al = right ? 2 : 0, ly = -jy;
    if (wr) { if (won || !warn) uiText(c, 'VREDE', lx, ly + (S.wrT > 0.58 ? 20 : 18), S.wrT > 0.58 ? 15 : 10.5, warn ? '#ffffff' : cls ? '#ffe6a0' : '#ffb0d0', { al, b: 1, tr: 0.14, st: [cls ? 'rgba(42,18,4,0.9)' : 'rgba(42,4,24,0.9)', 1.6] }); }
    else if (la < 2.4) uiText(c, 'NY NIVÅ', lx, ly + 18 - (la < 0.12 ? 2 : 0), 10.5, floor(time * 10) % 2 && la < 1 ? '#ffffff' : '#ffe6a0', { al, b: 1, tr: 0.14, st: ['rgba(42,18,4,0.9)', 1.6] });
    else if ((p.ap || p.tp) && !dead && !remote) { const kn = twoP && sl && !guest ? 'Backsteg' : 'Tab', kw = uiW(c, kn, 5.6, { b: 1 }) + 6, on = floor(time * 2.5) % 2; uiKey(c, right ? lx - kw : lx, ly + 5, kw, 8.6, kn, 5.6); uiText(c, 'Nya poäng', right ? lx - kw - 4 : lx + kw + 4, ly + 11.6, 7.2, on ? '#ffffff' : '#ffe6a0', { al, i: 1, st: ['rgba(5,3,8,0.85)', 1.4] }); }
    c.restore();
    /* hit chain: big figures that punch in, the rank beneath, and a fuse that burns down */
    if (h.chain >= 3 && h.chainT > 0 && !dead) { let ri = -1; for (let i = 0; i < RANKS.length; i++) if (h.chain >= RANKS[i][0]) ri = i; if (ri > S.rk) S.rkT = 0.4; S.rk = ri;
      const al = right ? 2 : 0, rk = ri >= 0 ? RANKS[ri] : null, s = hudDg(h.chain), pop = h.chainPop > 0.55, x0 = right ? W - 8 : 8, y0 = HUDH + 33, col = rk ? rk[2] : '#8a8474', px = pop ? 17 : h.chainPop > 0.2 ? 15.5 : 15, ink = ['rgba(5,3,8,0.92)', 2.2];
      const wn = uiText(c, s, x0, y0 + 10, px, h.chainPop > 0.2 ? '#ffffff' : '#f0e0d0', { al, b: 1, st: ri >= 2 ? ['rgba(90,8,16,0.95)', 2.2] : ink });
      uiText(c, 'TRÄFFAR', right ? x0 - wn - 4 : x0 + wn + 4, y0 + 9.5, 5.2, '#b8b09a', { al, tr: 0.16, st: ['rgba(5,3,8,0.85)', 1.2] });
      if (rk) uiText(c, rk[1], x0, y0 + 21 - (S.rkT > 0.3 ? 1 : 0), 8.4, S.rkT > 0.2 && floor(time * 14) % 2 ? '#ffffff' : rk[2], { al, b: 1, tr: 0.12, st: ink });
      const tw = 58 * clamp(h.chainT / 2.8, 0, 1), bx = right ? W - 70 : 7, by = y0 + 24; uiRR(c, bx, by, 62, 3, 1.5); c.fillStyle = '#050308'; c.fill(); uiRR(c, bx + 1, by + 0.8, 60, 1.4, 0.7); c.fillStyle = '#2a0a10'; c.fill(); if (tw > 0.5) { uiRR(c, right ? bx + 61 - tw : bx + 1, by + 0.8, tw, 1.4, 0.7); c.fillStyle = col; c.fill(); c.beginPath(); c.arc(right ? bx + 61 - tw : bx + 1 + tw, by + 1.5, 1, 0, PI * 2); c.fillStyle = '#ffffff'; c.fill(); } }
    else S.rk = -1;
    c.restore(); return true; }
  catch (e) { HHD.err++; if (HHD.err === 1) console.error('hudHeroHD:', e); try { c.restore(); c.restore(); } catch (x) { } c.globalAlpha = 1; return false; } }

/* ---------- the dialogue box at display resolution: the same plate, place and size; the heroes speak with their own 3D heads, the other speakers'
   32x32 portraits are edge-smoothed (two passes of the scale2x rule) so no screen pixel block is left ---------- */
function hhdPort(name, pt) { const hi = name === 'KRIGAREN' || name === 'KRIGARE' ? 0 : name === 'PALADINEN' || name === 'PALADIN' ? 1 : -1; if (hi >= 0) for (const h of heroes) if (h && (h.id ? 1 : 0) === hi) { const F = hhdFace(h, (h.slot ? 1 : 0), hi, false); if (F) return F; }
  if (!pt) return null; if (pt.hd) return pt.hd; let w = 32, src = new Uint32Array(pt.getContext('2d').getImageData(0, 0, 32, 32).data.buffer);
  for (let pass = 0; pass < 2; pass++) { const W2 = w * 2, d = new Uint32Array(W2 * W2), at = (x, y) => src[clamp(y, 0, w - 1) * w + clamp(x, 0, w - 1)];
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const P = src[y * w + x], A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1), o = y * 2 * W2 + x * 2; d[o] = C === A && C !== D && A !== B ? A : P; d[o + 1] = A === B && A !== C && B !== D ? B : P; d[o + W2] = D === C && D !== B && C !== A ? C : P; d[o + W2 + 1] = B === D && B !== A && D !== C ? D : P; }
    src = d; w = W2; }
  const c = mk(w, w), x = c.getContext('2d'), im = x.createImageData(w, w); new Uint32Array(im.data.buffer).set(src); x.putImageData(im, 0, 0); return pt.hd = c; }
function hudDlgHD(V) { if (HHD.err > 3) return false; const c = main; c.save(); try { const { name, full, n, pt, tab, L, lh, bw, bh, x0, y0, tx, nw } = V, ink = '#050308', P = HUDPT[name] || HUDPT._; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    uiRR(c, x0 - 1, y0 - 1, bw + 2, bh + 2, 2.4); c.fillStyle = ink; c.fill(); uiRR(c, x0, y0, bw, bh, 1.8); c.fillStyle = uiLG(c, 0, y0, 0, y0 + bh, [0, '#1a1522', 1, '#0c0912']); c.fill(); c.strokeStyle = 'rgba(110,106,136,0.7)'; c.lineWidth = 0.5; c.stroke();
    uiRR(c, x0 + 2.2, y0 + 2.2, bw - 4.4, bh - 4.4, 1); c.strokeStyle = 'rgba(200,150,60,0.32)'; c.lineWidth = 0.4; c.stroke();
    uiRR(c, x0 + 1.2, y0 + 4, 1.6, bh - 8, 0.8); c.fillStyle = uiLG(c, 0, y0, 0, y0 + bh, [0, '#e02a2a', 1, '#7a0c14']); c.fill();
    for (const [qx, qy] of [[x0, y0], [x0 + bw, y0], [x0, y0 + bh], [x0 + bw, y0 + bh]]) { uiDia(c, qx, qy, 2.9, ink); uiDia(c, qx, qy, 1.9, '#c8963c'); uiDia(c, qx - 0.3, qy - 0.4, 0.8, '#ffe6a0'); }
    if (pt) { const fx = x0 + 8, fy = y0 + ((bh - 36) >> 1), im = hhdPort(name, pt); uiRR(c, fx - 1, fy - 1, 38, 38, 2.4); c.fillStyle = ink; c.fill(); uiRR(c, fx, fy, 36, 36, 1.8); c.fillStyle = uiLG(c, fx, fy, fx + 36, fy + 36, [0, '#ffe6a0', 0.45, '#c8963c', 1, '#7a5a20']); c.fill(); uiRR(c, fx + 1.3, fy + 1.3, 33.4, 33.4, 1.2); c.fillStyle = ink; c.fill();
      c.save(); uiRR(c, fx + 2, fy + 2, 32, 32, 0.8); c.clip(); c.fillStyle = uiRG(c, fx + 18, fy + 14, 2, 26, [0, tab[0], 1, P.bg || '#0c0a12']); c.fillRect(fx + 2, fy + 2, 32, 32); if (im) { c.imageSmoothingEnabled = true; try { c.imageSmoothingQuality = 'high'; } catch (e) { } c.drawImage(im, fx + 2, fy + 2, 32, 32); c.imageSmoothingEnabled = false; }
      c.fillStyle = uiLG(c, 0, fy + 2, 0, fy + 34, [0, 'rgba(0,0,0,0.25)', 0.2, 'rgba(0,0,0,0)', 0.75, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,0.4)']); c.fillRect(fx + 2, fy + 2, 32, 32); c.restore(); }
    if (name) { const ty = y0 - 9; uiRR(c, tx - 5, ty - 1, nw + 14, 14, 1.8); c.fillStyle = ink; c.fill(); uiRR(c, tx - 4, ty, nw + 12, 12, 1.2); c.fillStyle = uiLG(c, 0, ty, 0, ty + 12, [0, tab[0], 1, ink]); c.fill(); c.strokeStyle = tab[1]; c.lineWidth = 0.6; c.stroke(); hfText(HF5, name, tx + 2, ty + 3, '#ffe6a0', 0, 3); }
    let left = n; for (let i = 0; i < L.length && left > 0; i++) { const ln = L[i], t = left >= ln.length ? ln : ln.slice(0, left); hfText(HFL, t, tx, y0 + 12 + i * lh, '#e8dcd0', 0, 3); left -= ln.length + 1; }
    if (n >= full.length && floor(time * 2.5) % 2) uiKey(c, x0 + bw - 30, y0 + bh - 11.5, 24, 8, 'Enter', 5.4);
    c.restore(); return true; }
  catch (e) { HHD.err++; if (HHD.err === 1) console.error('hudDlgHD:', e); try { c.restore(); c.restore(); } catch (x) { } c.globalAlpha = 1; return false; } }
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
