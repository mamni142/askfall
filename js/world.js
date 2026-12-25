/* ---------- the three acts ---------- */
const RED = ['#050207', '#0b030a', '#14050e', '#1f0713', '#2e0918', '#440b1d', '#600e22', '#821426', '#a81c28', '#d2302a', '#f0602c', '#ffae5c', '#ffe8b4'];
const MOOR = ['#020507', '#050b0e', '#091416', '#0e1f21', '#14302f', '#1c4340', '#275a53', '#357466', '#4a917a', '#6fb090', '#9ccfa8', '#d0ecc4', '#f4fbe2'];
const BLUE = ['#020309', '#040712', '#070c1e', '#0a142e', '#0e1f44', '#142e5e', '#1c427c', '#28599e', '#3a7abc', '#58a2d8', '#8fd0f0', '#ccf0fc', '#f4fdff'];
/* each act has a second accent colour (ac): warm lantern light on the moor, cyan soul-fire in the cathedral, violet in the crypt */
const ACTS = [
  { name: 'ASKHEDEN', sub: 'AKT I', len: 1700, amb: 0.68, ramp: MOOR, sky: 'storm', wins: [], lights: [[300, 196, 44, 0.8], [900, 196, 44, 0.8], [1480, 196, 44, 0.8]], rim: '#8fc4a8', fogc: ['#16302f', '#234a46', '#33645a'], rain: 'rgba(190,225,212,0.35)', drift: '#c22a2a', ruin: 1, glowc: 'rgba(120,210,170,',
    ac: { rgb: '255,150,50', f: ['#b8480e', '#ff9a3a', '#ffe6a0'] },
    zones: [{ x: 540, w: [[['husk', 3]], [['husk', 4]]] }, { x: 1180, w: [[['husk', 3], ['wraith', 1]], [['lancer', 1], ['husk', 3]]] }],
    talk: [['KLOCKAREN', 'Du kom för sent, edsvuren. Askfall har redan brunnit.'], ['KLOCKAREN', 'Men klockan i katedralen har inte slagit sitt sista slag. Någon håller den tyst.'], ['KLOCKAREN', 'Gå österut över heden. De som reser sig ur askan minns inte längre vad de var.']],
    card: 'Solen dog över Askfall. Under den röda ringen reste sig de döda, och klockorna tystnade. Du svor en gång att skydda staden. Nu återstår bara eden, och svärdet.' },
  { name: 'DEN RÖDA KATEDRALEN', sub: 'AKT II', len: 1900, amb: 0.36, ramp: RED, sky: 'eclipse', wins: [140, 350, 560, 770, 980, 1190, 1400, 1610], lights: [[452, 196, 46, 0.9], [868, 196, 40, 0.8], [1290, 196, 46, 0.9], [1720, 196, 40, 0.8]], rim: '#d2302a', fogc: ['#2e0a16', '#440e1c', '#5e1220'], rain: 'rgba(210,120,130,0.3)', drift: '#ffae5c', ruinFrom: 1500, glowc: 'rgba(255,60,30,',
    ac: { rgb: '60,230,220', f: ['#0e7a8c', '#3fe0d8', '#e8fffa'] },
    zones: [{ x: 520, w: [[['lancer', 2]], [['husk', 3], ['wraith', 2]]] }, { x: 1060, w: [[['brute', 1]], [['lancer', 2], ['wraith', 2]]] }, { x: 1560, w: [[['brute', 1], ['husk', 4]]] }],
    talk: [['KLOCKAREN', 'Här bad de om ljus när solen slocknade. Något annat svarade.'], ['KLOCKAREN', 'Din bror stod längst fram. Han bad högst av dem alla.']],
    card: 'Glaset i katedralen glöder ännu, fast ingen sol lyser genom det. Under valven vandrar de som en gång var församlingen.' },
  { name: 'KRYPTAN UNDER KLOCKAN', sub: 'AKT III', len: 1300, amb: 0.46, ramp: BLUE, sky: 'none', wins: [150, 360, 570, 780, 990, 1200], lights: [[260, 196, 44, 0.8], [680, 196, 44, 0.8], [1100, 196, 44, 0.8]], rim: '#58a2d8', fogc: ['#0c1a38', '#142a56', '#1e3e74'], rain: null, drift: '#96d0e6', glowc: 'rgba(80,170,255,',
    ac: { rgb: '170,100,255', f: ['#5a2a9a', '#b070ff', '#f0dcff'] },
    zones: [{ x: 430, w: [[['wraith', 3]], [['lancer', 2], ['husk', 3]]] }, { x: 990, boss: 1, w: [[['boss', 1]]] }],
    talk: [['KLOCKAREN', 'Här nere vaktar han graven han själv grävde åt staden.'], ['KLOCKAREN', 'Jag kan inte följa dig längre. Slå klockan åt mig när det är över.']],
    card: 'Under klocktornet finns en trappa som ingen präst talade om. Kylan där nere kommer inte från stenen.' }];
let T = null, L = 0, act = 0, sky, far, mid, hall, hc, fore, fog, topEdge;
let ACC = [], WF = null; // accent light sources [[x,y,radius,strength]] and the live-world state
const SPR = 74, BASE = 172, GSPR = {};
const inWin = (dx, y, grow = 0) => { const a = abs(dx), hw = 23 + grow; if (y > BASE + grow || a > hw) return false; if (y >= SPR) return true; return (a + hw) ** 2 + (SPR - y) ** 2 <= (2 * hw) ** 2; };
function wallLight(x, y) { let l = T.amb || 0.3; for (const cx of T.wins) { const dx = max(0, abs(x - cx) - 23); if (dx > 150) continue; const dy = y < 40 ? 40 - y : y > BASE ? (y - BASE) * 0.55 : 0; l += exp(-hypot(dx, dy) / 34) * 1.05; } for (const [lx, ly, r, s] of T.lights) { if (abs(x - lx) > 200) continue; l += exp(-hypot(x - lx, (y - ly) * 1.2) / r) * s; } for (const [lx, ly, r, s] of ACC) { if (abs(x - lx) > 130) continue; l += exp(-hypot(x - lx, y - ly) / r) * s; } return l * (0.45 + 0.55 * min(1, y / 70)); }

/* ---------- pixel-art toolkit ----------
   Nothing here is dithered. Every object is drawn as tones 0..5 of a material (0 outline, 1 deep shadow, 2 shadow, 3 mid,
   4 light, 5 highlight) into an index buffer; lit() then brightens the edges that face the light (always up and to the right)
   and darkens the ones that face away, and edge() closes the shape with a dark outline. One colour table per act. */
const WNT = 6, MWALL = 0, MSTONE = 6, MBONE = 12, MWOOD = 18, MIRON = 24, MRAG = 30, MBLO = 36, MGOLDM = 42, MMOSS = 48, MWAX = 54, MFIRE = 60, MGLS = 66, MGL2 = 72, MFARM = 78, MMIDM = 84, MDRK = 90, MEARTH = 96, MFLESH = 102, MSKYM = 108, MNCOL = 120;
let WCT = [], WCU = null; // colour table as strings and as packed pixels, in three light variants: plain, accent-lit, candle-lit
const w_mixc = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, k) => round(v + (q[k] - v) * t).toString(16).padStart(2, '0')).join(''); };
const WWMAT = { [MBONE]: ['#0e0b0c', '#3a342c', '#6a614e', '#9c9276', '#cbc19e', '#efe8cc'], [MWOOD]: ['#070504', '#1b120b', '#2c1e12', '#40301c', '#5a442a', '#7c603c'], [MIRON]: ['#040508', '#11141b', '#1d222c', '#2e3542', '#485262', '#72808f'],
  [MRAG]: ['#080607', '#1e1718', '#302526', '#483736', '#644c48', '#876a60'], [MBLO]: ['#140306', '#30050a', '#500810', '#780c14', '#a41420', '#d4242a'], [MGOLDM]: ['#120a04', '#3a2408', '#6a4510', '#9a6c1c', '#c8963c', '#ffe08a'],
  [MWAX]: ['#1a140c', '#6a5e48', '#9a8c6c', '#c8bc98', '#e8dfc0', '#fff8e0'], [MFLESH]: ['#0a0808', '#2a2622', '#4a4238', '#6e6250', '#94866c', '#b8aa8c'] };
const WWPAL = [
  { tint: '#2a5a50', [MWALL]: ['#04080a', '#0b1513', '#13221d', '#1c3229', '#284638', '#3a604a'], [MSTONE]: ['#050809', '#111d1c', '#1e322d', '#2f4c43', '#48705f', '#74a084'], [MMOSS]: ['#050a06', '#0f2114', '#1a3a1e', '#2a5628', '#427a34', '#6ea048'],
    [MGLS]: ['#0a0604', '#5a2408', '#b8480e', '#ff9a3a', '#ffc870', '#ffe6a0'], [MGL2]: ['#0a0604', '#5a2408', '#b8480e', '#ff9a3a', '#ffc870', '#ffe6a0'], [MFARM]: ['#173635', '#1a3b3a', '#1e4341', '#234c48', '#2a5850', '#ffd27a'], [MMIDM]: ['#07110f', '#0b1a1c', '#102528', '#163237', '#1e4347', '#2e5f5c'],
    [MDRK]: ['#010203', '#020506', '#040a0a', '#081413', '#0f2220', '#1c3a35'], [MEARTH]: ['#040605', '#0a100c', '#111a13', '#1a2619', '#263423', '#384a31'],
    [MSKYM]: ['#071215', '#0a191c', '#0d2124', '#112a2c', '#163535', '#1b403e', '#214c47', '#295a51', '#32695c', '#3f7c69', '#cfe6c0', '#f2f9df'] },
  { tint: '#7a1420', [MWALL]: ['#070308', '#12060c', '#1c0911', '#290d17', '#3a1320', '#521b29'], [MSTONE]: ['#080408', '#1c0c12', '#30161c', '#4a242a', '#6c3a3c', '#986058'], [MMOSS]: ['#0a0406', '#220a10', '#3a0e16', '#5a141e', '#7e1c26', '#a82c30'],
    [MGLS]: ['#0b030a', '#3a0812', '#6a0e18', '#a01a20', '#d2302a', '#f0602c'], [MGL2]: ['#0b030a', '#7a3010', '#c05a1c', '#f0902c', '#ffc060', '#ffe8b4'], [MFARM]: ['#26091a', '#2c0a17', '#340c19', '#400f1d', '#4e1323', '#ffae5c'], [MMIDM]: ['#0a0307', '#12050b', '#1a0710', '#260a16', '#360e1d', '#521426'],
    [MDRK]: ['#030104', '#060208', '#0a030a', '#12050e', '#1f0713', '#3a0e1c'], [MEARTH]: ['#050206', '#0e050a', '#17080f', '#220c15', '#30111c', '#431826'],
    [MSKYM]: ['#070209', '#0b030a', '#10040c', '#16050f', '#1f0713', '#2a0917', '#380a1a', '#4a0c1e', '#600e22', '#821426', '#f0602c', '#ffe8b4'] },
  { tint: '#28508e', [MWALL]: ['#030409', '#070b18', '#0b1226', '#101b38', '#17274c', '#213865'], [MSTONE]: ['#04050a', '#0e1424', '#1a243a', '#2a3854', '#425474', '#6680a0'], [MMOSS]: ['#040608', '#0c1418', '#142428', '#1e383a', '#2c5250', '#44766c'],
    [MGLS]: ['#040712', '#0e1f44', '#1c427c', '#3a7abc', '#8fd0f0', '#f4fdff'], [MGL2]: ['#040712', '#142e5e', '#28599e', '#58a2d8', '#ccf0fc', '#ffffff'], [MFARM]: ['#0a142e', '#0c1834', '#0e1f44', '#12274e', '#182f5c', '#ccf0fc'], [MMIDM]: ['#030510', '#050816', '#080c1e', '#0c1228', '#111a36', '#1a284c'],
    [MDRK]: ['#010206', '#02040a', '#040812', '#081020', '#0e1a34', '#16284c'], [MEARTH]: ['#02030a', '#060a14', '#0a1020', '#0f182e', '#16223e', '#203054'],
    [MSKYM]: ['#020309', '#03050d', '#040712', '#060a18', '#070c1e', '#0a142e', '#0e1f44', '#142e5e', '#1c427c', '#28599e', '#8fd0f0', '#f4fdff'] }];
function buildPal(i) {
  const P = WWPAL[i], AC = ACTS[i].ac, cs = new Array(MNCOL).fill('#ff00ff'), lum = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  for (const k in WWMAT) WWMAT[k].forEach((c, t) => cs[+k + t] = w_mixc(c, P.tint, +k === MBLO || +k === MGOLDM || +k === MWAX ? 0.05 : 0.15));
  for (const k in P) if (k !== 'tint') P[k].forEach((c, t) => cs[+k + t] = c);
  ['#0a0604', w_mixc(AC.f[0], '#000000', 0.5), AC.f[0], AC.f[1], w_mixc(AC.f[1], AC.f[2], 0.5), AC.f[2]].forEach((c, t) => cs[MFIRE + t] = c);
  const lit = (c, rgb, t) => { const p = hex(c), s = (lum(p) * 1.35 + 9) / max(1, lum(rgb)); return '#' + p.map((v, k) => clamp(round(v + (rgb[k] * s - v) * t), 0, 255).toString(16).padStart(2, '0')).join(''); };
  WCT = cs.concat(cs.map(c => lit(c, AC.rgb.split(',').map(Number), 0.6)), cs.map(c => lit(c, [255, 186, 96], 0.6)));
  WCU = new Uint32Array(WCT.length); WCT.forEach((c, k) => { const p = hex(c); WCU[k] = (0xff000000 | p[2] << 16 | p[1] << 8 | p[0]) >>> 0; });
}
function WPB(w, h) {
  const d = new Int16Array(w * h).fill(-1), B = { w, h, d,
    p(x, y, c) { x = round(x); y = round(y); if (x >= 0 && x < w && y >= 0 && y < h) d[y * w + x] = c; },
    g(x, y) { return x >= 0 && x < w && y >= 0 && y < h ? d[y * w + x] : -1; },
    r(x, y, ww, hh, c) { x = round(x); y = round(y); for (let j = max(0, y); j < min(h, y + hh); j++) for (let k = max(0, x); k < min(w, x + ww); k++) d[j * w + k] = c; },
    row(xa, xb, y, c) { for (let x = round(xa); x < round(xb); x++) B.p(x, y, c); },
    l(x0, y0, x1, y1, c, wd = 1) { x0 = round(x0); y0 = round(y0); x1 = round(x1); y1 = round(y1); const dx = abs(x1 - x0), dy = abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx - dy; for (let n = 0; n < 900; n++) { B.r(x0, y0, wd, wd, c); if (x0 === x1 && y0 === y1) break; const e2 = e * 2; if (e2 > -dy) { e -= dy; x0 += sx; } if (e2 < dx) { e += dx; y0 += sy; } } },
    e(cx, cy, rx, ry, c) { for (let j = floor(cy - ry); j <= cy + ry; j++) for (let k = floor(cx - rx); k <= cx + rx; k++) if (((k - cx) / (rx + 0.3)) ** 2 + ((j - cy) / (ry + 0.3)) ** 2 <= 1) B.p(k, j, c); },
    /* a round form shaded in flat bands by how much its surface faces the light */
    ball(cx, cy, rx, ry, m, lo = 1, hi = 5) { for (let j = floor(cy - ry); j <= cy + ry; j++) for (let k = floor(cx - rx); k <= cx + rx; k++) { const nx = (k - cx) / (rx + 0.3), ny = (j - cy) / (ry + 0.3), q = nx * nx + ny * ny; if (q > 1) continue; const v = (nx - ny) * 0.707 + (1 - q) * 0.25; B.p(k, j, m + clamp(v > 0.62 ? 5 : v > 0.28 ? 4 : v > -0.2 ? 3 : v > -0.55 ? 2 : 1, lo, hi)); } },
    /* an upright shaft shaded as a cylinder */
    cyl(x, y, ww, hh, m, lo = 1) { for (let k = 0; k < ww; k++) { const q = (k + 0.5) / ww, t = ww < 4 ? [2, 3, 4][min(2, k + 3 - ww)] : q < 0.16 ? 1 : q < 0.42 ? 2 : q < 0.64 ? 3 : q < 0.9 ? (ww > 6 && abs(q - 0.76) < 0.5 / ww ? 5 : 4) : 3; B.r(x + k, y, 1, hh, m + max(lo, t)); } },
    f(x0, y0, x1, y1, fn) { for (let j = max(0, y0); j < min(h, y1); j++) for (let k = max(0, x0); k < min(w, x1); k++) { const c = fn(k, j); if (c >= 0) d[j * w + k] = c; else if (c === -2) d[j * w + k] = -1; } },
    /* rows of characters: a digit is a tone of material m, a letter is looked up in lg, a dot is empty */
    s(rows, x, y, m, lg, flip) { for (let j = 0; j < rows.length; j++) { const rw = rows[j], n = rw.length; for (let k = 0; k < n; k++) { const ch = rw[k]; if (ch === '.') continue; B.p(x + (flip ? rows[0].length - 1 - k : k), y + j, ch >= '0' && ch <= '9' ? m + (+ch) : lg[ch]); } } },
    lit(x0 = 0, y0 = 0, x1 = w, y1 = h) { x0 = max(0, x0); y0 = max(0, y0); x1 = min(w, x1); y1 = min(h, y1); const o = d.slice(), op = (x, y) => x < 0 || x >= w || y < 0 || y >= h || o[y * w + x] < 0;
      for (let j = y0; j < y1; j++) for (let k = x0; k < x1; k++) { const c = o[j * w + k]; if (c < 0) continue; let t = c % WNT; if (!t) continue; const u = op(k, j - 1), r = op(k + 1, j); if (u && r) t += 2; else if (u || r) t++; else if (op(k, j + 1) || op(k - 1, j)) t--; d[j * w + k] = c - c % WNT + clamp(t, 1, 5); } return B; },
    edge(oc, x0 = 0, y0 = 0, x1 = w, y1 = h) { x0 = max(0, x0); y0 = max(0, y0); x1 = min(w, x1); y1 = min(h, y1); const add = [];
      for (let j = y0; j < y1; j++) for (let k = x0; k < x1; k++) { if (d[j * w + k] >= 0) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = B.g(k + a, j + b); if (c >= 0 && c % WNT) { add.push(j * w + k, oc === undefined ? c - c % WNT : oc); break; } } }
      for (let k = 0; k < add.length; k += 2) d[add[k]] = add[k + 1]; return B; },
    /* copy another buffer in; lean shears it sideways row by row around its foot */
    put(S, x, y, flip, lean = 0) { x = round(x); y = round(y); for (let j = 0; j < S.h; j++) { const o = round(lean * (S.h - 1 - j)); for (let k = 0; k < S.w; k++) { const c = S.d[j * S.w + (flip ? S.w - 1 - k : k)]; if (c >= 0) B.p(x + k + o, y + j, c); } } return B; },
    crop() { let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) if (d[j * w + k] >= 0) { if (k < x0) x0 = k; if (k > x1) x1 = k; if (j < y0) y0 = j; if (j > y1) y1 = j; } const S = WPB(max(1, x1 - x0 + 1), max(1, y1 - y0 + 1)); S.put(B, -x0, -y0); S.ox = x0; S.oy = y0; return S; },
    cv(v = 0) { const c = mk(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), u = new Uint32Array(im.data.buffer), o = v * MNCOL; for (let k = 0; k < d.length; k++) if (d[k] >= 0) u[k] = WCU[d[k] + o]; x.putImageData(im, 0, 0); return c; } };
  return B;
}

/* ---------- the stock of hand-drawn pieces ---------- */
const WSK9 = ['..00000..', '.0344140.', '034441550', '034414550', '030040040', '020040040', '023404430', '.0244440.', '.0313130.', '..00000..'];
const WSK7 = ['.00000.', '0344550', '0344150', '0004000', '0004000', '0340430', '.03130.', '..000..'];
const WSKJ = ['.00000.', '0344550', '0341450', '0004000', '0104000', '0340430', '.00000.']; // jawless, lying on the ground
const WSK5 = ['.344.', '34454', '30403', '.343.', '.3.3.'];
const WSAINT = ['.00000.', '0345540', '0322240', '0304030', '0344430', '0341430', '.03330.'];
const WGARG = ['......0.........0..', '.....020.......030.', '....02320.....0340.', '....023320...03440.', '000002333200003440.', '0344023333333334400', '0e34433333333334450', '0334443333334444400', '.00034433334440000.', '...0233300344000...', '..023300.0233440...', '..0000...000000....'];
const WCROW = { sit: ['.......000..', '......02330.', '.....023e3bB', '....0223300.', '..002333320.', '.0223344320.', '02233443200.', '0122333200..', '.00122200...', '...0f0f0....'],
  peck: ['............', '............', '....0000....', '..002233000.', '.02233443330', '0223344332e0', '0122333200bB', '.0012220.0b.', '...00000....', '...0f0f0....'],
  up: ['00........00', '0220....0220', '.02320.02320', '..0233023330', '...02333e3bB', '....0233300.', '.....0220...', '......00....'],
  dn: ['............', '....000.000.', '...02330e3bB', '.002333330..', '0233333320..', '0233002320..', '.020..02320.', '..0....0220.', '........00..'] };
const WRAT = [['.........00.', '...00000020.', '.002333332e0', '023333333330', '0.0220.0220.'], ['.........00.', '...00000020.', '.002333332e0', '02333333330.', '.020...020..']];
function w_skull(B, x, y, n = 7, flip, dim) { B.s(n === 9 ? WSK9 : n === 5 ? WSK5 : n === 6 ? WSKJ : WSK7, x, y, MBONE, null, flip); if (dim) B.f(x, y, x + 9, y + 10, (k, j) => { const c = B.g(k, j); return c >= MBONE + 2 && c < MBONE + WNT ? c - 1 : -1; }); }
/* a long bone with knuckled ends */
function w_bone(B, x0, y0, x1, y1, t = 3) { B.l(x0, y0, x1, y1, MBONE + t); for (const [x, y, s] of [[x0, y0, x0 < x1 ? -1 : 1], [x1, y1, x0 < x1 ? 1 : -1]]) { B.p(x, y, MBONE + t + 1); if (abs(x1 - x0) >= abs(y1 - y0)) { B.p(x + s, y - 1, MBONE + t + 1); B.p(x + s, y + 1, MBONE + t - 1); } else { B.p(x - 1, y, MBONE + t - 1); B.p(x + 1, y, MBONE + t + 1); } } }
/* a hanging skeleton, built bone by bone; o: tilt of the head, missing limbs, rags */
function w_skeleton(B, cx, top, o = {}) {
  const tl = o.tilt || 0, h = o.seed || 1;
  for (let y = 0; y < 15; y++) B.p(cx, top + 8 + y, MBONE + (y % 2 ? 2 : 3)); // the spine
  B.r(cx - 3, top + 10, 7, 8, MBONE); B.r(cx - 4, top + 11, 9, 5, MBONE); // the dark hollow of the chest
  B.r(cx - 5, top + 9, 11, 1, MBONE + 3); B.r(cx + 1, top + 9, 5, 1, MBONE + 4); B.p(cx - 6, top + 9, MBONE + 4); B.p(cx + 6, top + 9, MBONE + 5); // collar bones and shoulders
  [5, 5, 4, 3].forEach((rw, k) => { const y = top + 11 + k * 2; for (let q = 1; q <= rw; q++) { const yy = y - (q === 1 ? 1 : 0) + (q === rw ? 1 : 0); B.p(cx - q, yy, MBONE + (q === rw ? 2 : 3)); B.p(cx + q, yy, MBONE + (q === rw ? 3 : 4)); } }); // four curved pairs of ribs, tips hooking down
  B.r(cx, top + 10, 1, 5, MBONE + 4); // breastbone
  B.s(['.33.3.44.', '332333345', '.32.3.34.', '..3...4..'], cx - 4, top + 22, MBONE); B.p(cx - 2, top + 23, MBONE); B.p(cx + 2, top + 23, MBONE); // pelvis
  for (const s of [-1, 1]) { if (s < 0 ? o.noL : o.noR) { B.p(cx + s * 6, top + 10, MBONE + 2); B.p(cx + s * 6, top + 11, MBONE + 1); continue; } const ax = cx + s * 6, sw = s * (hash(h, s + 5) < 0.5 ? 1 : 0), t = s > 0 ? 4 : 3;
    B.r(ax, top + 10, 1, 7, MBONE + t); B.r(ax - (s < 0 ? 1 : 0), top + 16, 2, 2, MBONE + t + 1); B.r(ax + sw, top + 18, 1, 6, MBONE + t); if (s > 0) B.r(ax + sw + 1, top + 19, 1, 4, MBONE + 2);
    B.r(ax + sw - (s < 0 ? 1 : 0), top + 24, 2, 2, MBONE + 3); B.p(ax + sw, top + 26, MBONE + 2); B.p(ax + sw + s, top + 26, MBONE + 3); } // arms: upper arm, elbow, forearm, hand
  for (const s of [-1, 1]) { const lx = cx + s * 3 - (s > 0 ? 1 : 0), cut = s < 0 ? o.cutL : o.cutR, kn = top + 33;
    B.r(lx, top + 26, 2, 7, MBONE + 3); B.r(lx + 1, top + 26, 1, 7, MBONE + 4); B.r(lx - 1, top + 25, 3, 1, MBONE + 4); B.r(lx - (s < 0 ? 1 : 0), kn, 3, 2, MBONE + (s > 0 ? 5 : 4));
    if (cut) { B.p(lx, kn + 2, MBONE + 2); continue; } B.r(lx, kn + 2, 1, 8, MBONE + 3); B.r(lx + 1, kn + 2, 1, 7, MBONE + 4); B.r(lx, kn + 10, 2, 1, MBONE + 4); B.r(lx - (s < 0 ? 1 : 0), kn + 11, 2, 3, MBONE + 3); B.p(lx + (s < 0 ? -1 : 1), kn + 13, MBONE + 4); } // legs: thigh, knee cap, shin, dangling foot
  if (o.rag !== 0) { for (let k = -5; k <= 5; k++) { const hh = 2 + floor(hash(h, k) * 5) - (abs(k) < 2 ? 2 : 0); if (hash(k, h + 3) < 0.75 && hh > 0) B.r(cx + k, top + 9, 1, hh, MRAG + (k > 2 ? 4 : k < -3 ? 2 : 3)); }
    for (let k = -4; k <= 4; k++) { const hh = 3 + floor(hash(h + 1, k) * 7); B.r(cx + k, top + 22, 1, hh, MRAG + (k > 1 ? 4 : k < -2 ? 2 : 3)); if (k % 3 === 0) B.r(cx + k, top + 23, 1, hh - 1, MRAG + 1); } B.r(cx - 4, top + 22, 9, 1, MRAG + 4); }
  w_skull(B, cx - 3 + tl, top, 7, tl < 0); if (tl) B.p(cx + (tl > 0 ? 1 : -1), top + 8, MBONE + 3);
}
/* a hanged body sewn into sackcloth: hooded head sunk on the chest, bound arms, bare feet */
function w_hanged(B, cx, top, h = 1) {
  const tl = hash(h, 1) < 0.5 ? 1 : -1, len = 20 + floor(hash(h, 2) * 5);
  B.ball(cx + tl, top + 3, 3, 3.4, MRAG, 2, 5); B.p(cx + tl - 1, top + 6, MRAG + 1); B.p(cx + tl + 1, top + 5, MRAG + 1);
  for (let y = 0; y < len; y++) { const hw = y < 3 ? 3 + y * 0.6 : y < len * 0.6 ? 4.6 : 4.6 - (y - len * 0.6) * 0.16, x0 = round(cx - hw), x1 = round(cx + hw); for (let x = x0; x <= x1; x++) { const q = (x - x0) / max(1, x1 - x0); B.p(x, top + 7 + y, MRAG + (q < 0.22 ? 2 : q < 0.6 ? 3 : q < 0.9 ? 4 : 3)); } }
  for (let k = 0; k < 3; k++) { const fx = cx - 3 + k * 3 + (hash(h, k + 9) < 0.5 ? 0 : 1); B.r(fx, top + 10 + k, 1, len - 6 - k * 2, MRAG + 2); }
  B.r(cx - 4, top + 13, 9, 1, MWOOD + 4); B.r(cx - 4, top + 14, 9, 1, MWOOD + 2); B.r(cx - 4, top + 20, 9, 1, MWOOD + 4); B.p(cx + 4, top + 13, MWOOD + 5);
  for (let k = -4; k <= 4; k++) if (hash(h + 2, k) < 0.6) B.r(cx + k, top + 7 + len, 1, 1 + floor(hash(k, h) * 3), MRAG + (k > 0 ? 3 : 2));
  for (const s of [-1, 1]) { const fx = cx + s * 2 - (s > 0 ? 1 : 0); B.r(fx, top + 7 + len, 2, 5, MFLESH + (s > 0 ? 4 : 3)); B.r(fx, top + 12 + len, 2 + (s > 0 ? 1 : 0), 2, MFLESH + (s > 0 ? 4 : 3)); B.p(fx, top + 13 + len, MFLESH + 2); }
  B.r(cx - 1, top + 16, 2, 6, MBLO + 2); B.r(cx - 1, top + 16, 1, 3, MBLO + 3); B.p(cx, top + 22, MBLO + 3);
}
/* rope with a twist, chain with links seen flat and edge-on, a noose */
function w_rope(B, x, y0, y1) { for (let y = y0; y < y1; y++) B.p(x, y, MWOOD + ((y & 3) < 2 ? 4 : 2)); }
function w_chain(B, x, y0, y1) { for (let y = y0; y < y1; y++) { const q = (y - y0) & 3; if (q < 2) B.p(x, y, MIRON + (q ? 3 : 5)); else { B.p(x - 1, y, MIRON + 2); B.p(x + 1, y, MIRON + 4); } } }
function w_noose(B, x, y) { B.r(x - 2, y, 1, 4, MWOOD + 3); B.r(x + 2, y, 1, 4, MWOOD + 4); B.r(x - 1, y + 4, 3, 1, MWOOD + 3); B.r(x - 1, y - 1, 3, 1, MWOOD + 4); B.r(x, y - 3, 1, 2, MWOOD + 5); }
/* a candle: lit side, shaded side, runs of wax and a pool at its foot; returns where the flame sits */
function w_candle(B, x, yb, h) { B.r(x, yb - h, 2, h, MWAX + 3); B.r(x + 1, yb - h, 1, h, MWAX + 4); B.p(x + 1, yb - h, MWAX + 5); B.p(x, yb - h - 1, MWAX); if (h > 3) { B.r(x - 1, yb - h + 1, 1, 2 + (h & 1), MWAX + 4); B.p(x - 1, yb - h + 3 + (h & 1), MWAX + 5); } if (h > 6) B.r(x + 2, yb - h + 2, 1, 3, MWAX + 2); B.r(x - 1, yb - 1, 4, 1, MWAX + 2); B.p(x + 2, yb - 1, MWAX + 3); return [x, yb - h - 1]; }
/* gravestones: 0 rounded head, 1 cross, 2 ringed cross, 3 obelisk, 4 broken stub; bevelled, chipped, mossy, carved */
function w_grave(kind, w, h, sd) {
  const S = WPB(w + 8, h + 4), x0 = 4, yb = h + 2, m = MSTONE, cx = x0 + (w >> 1);
  if (kind === 0 || kind === 4) { for (let y = 0; y < h; y++) { const hw = y < w / 2 ? sqrt(max(0, (w / 2) ** 2 - (w / 2 - y) ** 2)) : w / 2; S.row(cx - hw, cx + hw, yb - h + y, m + 3); }
    if (kind === 4) S.f(0, 0, S.w, S.h, (x, y) => y < yb - h * 0.45 + (x - cx) * 0.5 + (hash(x, sd) - 0.5) * 3 ? -2 : -1); }
  else if (kind === 1 || kind === 2) { const aw = w >> 1, ay = yb - h + max(5, round(h * 0.3)); S.r(cx - 2, yb - h, 4, h, m + 3); S.r(cx - aw, ay - 2, aw * 2, 4, m + 3); S.r(cx - 3, yb - h, 6, 2, m + 3); S.r(cx - aw, ay - 3, 2, 6, m + 3); S.r(cx + aw - 2, ay - 3, 2, 6, m + 3);
    if (kind === 2) for (let a = 0; a < 6.3; a += 0.08) { const px = cx + cos(a) * (aw - 2), py = ay + sin(a) * (aw - 2); if (abs(px - cx) > 2 && abs(py - ay) > 2) S.r(px - 0.5, py - 0.5, 2, 2, m + 3); } S.r(cx - 4, yb - 3, 8, 3, m + 3); }
  else { for (let y = 0; y < h; y++) { const hw = y < 5 ? y * 0.6 + 0.5 : 2.5 + (y / h) * (w / 2 - 3); S.row(cx - hw, cx + hw, yb - h + y, m + 3); } S.r(cx - (w >> 1), yb - 4, w, 4, m + 3); S.r(cx - (w >> 1) + 1, yb - 6, w - 2, 2, m + 3); }
  for (let k = 0; k < 3; k++) if (hash(sd, k + 20) < 0.6) { const px = x0 + floor(hash(sd, k + 23) * w), py = yb - h + floor(hash(sd, k + 26) * h * 0.5); if (S.g(px, py) >= 0 && (S.g(px + 1, py) < 0 || S.g(px - 1, py) < 0 || S.g(px, py - 1) < 0)) { S.p(px, py, -1); if (k) S.p(px, py + 1, -1); } } // chips
  S.f(0, 0, S.w, S.h, (x, y) => S.g(x, y) < 0 ? -1 : m + (x < cx - w * 0.2 ? 2 : 3)); S.lit();
  if (kind === 0 && w > 9) { S.f(x0 + 2, yb - h + 3, x0 + w - 2, yb - 2, (x, y) => S.g(x - 2, y) >= 0 && S.g(x + 2, y) >= 0 && S.g(x, y - 2) >= 0 && (S.g(x - 3, y) < 0 || S.g(x, y - 3) < 0) ? m + 1 : -1); // the sunk panel
    const gl = floor(hash(sd, 30) * 3), gy = yb - h + (w >> 1) + 1; if (gl === 0) { S.r(cx, gy - 2, 1, 7, m + 1); S.r(cx - 2, gy, 5, 1, m + 1); S.r(cx + 1, gy - 1, 1, 6, m + 5); } else if (gl === 1) { S.s(['.111.', '11111', '1.1.1', '.111.', '.1.1.'], cx - 2, gy - 2, m); S.r(cx - 2, gy + 4, 5, 1, m + 4); } else for (let k = 0; k < 3; k++) { S.r(cx - 3 + (k & 1), gy - 1 + k * 3, 5 - (k & 1), 1, m + 1); S.r(cx - 3 + (k & 1), gy + k * 3, 5 - (k & 1), 1, m + 4); } }
  if (hash(sd, 31) < 0.5) { let px = cx + round((hash(sd, 32) - 0.5) * w * 0.5), py = yb - h + 2; for (let k = 0; k < h * 0.6; k++) { if (S.g(px, py) > 0) S.p(px, py, m + 1); py++; if (hash(sd + k, 33) < 0.4) px += hash(sd, k) < 0.5 ? 1 : -1; } } // a crack
  for (let x = x0 - 1; x <= x0 + w; x++) { const hh = floor(hash(sd + x, 34) * 4 * (x < cx ? 1.4 : 0.6)); for (let y = 0; y < hh; y++) if (S.g(x, yb - 1 - y) >= 0) S.p(x, yb - 1 - y, MMOSS + (y === hh - 1 ? 4 : 2 + (x & 1))); } // moss creeping up from the foot
  if (hash(sd, 35) < 0.6) for (let x = x0; x < cx; x++) for (let y = yb - h; y < yb - h + 6; y++) if (S.g(x, y) >= 0 && S.g(x, y - 1) < 0 && hash(x, sd + 36) < 0.7) { S.p(x, y, MMOSS + 4); if (hash(x, sd) < 0.5) S.p(x, y + 1, MMOSS + 2); }
  return S.edge();
}
/* a dead tree: trunk and forking limbs with bark furrows, a knot, snapped stubs; m is the material (wood up close, haze far off) */
function w_deadTree(B, x, yb, h, sd, m = MWOOD, wd0 = 5, o = {}) {
  const tips = [], S = WPB(B.w, B.h);
  const br = (px, py, a, len, wd, dep) => { const ex = px + cos(a) * len, ey = py + sin(a) * len; S.l(px - wd / 2, py, ex - wd / 2, ey, m + 2, max(1, round(wd)));
    if (len < 7 || dep > 6) { tips.push([round(ex), round(ey)]); return; } const hh = hash(px * 0.37 + dep, py * 0.61 + sd), sn = hash(py + sd, px) < 0.5 ? -1 : 1;
    if (hh < 0.14 && dep > 0) { S.r(ex - wd / 2 - 1, ey - 1, round(wd) + 2, 2, m + 2); return; } // snapped off
    br(ex, ey, a + sn * (0.18 + hh * 0.45), len * (0.7 + hh * 0.12), max(1, wd - 1), dep + 1); br(ex, ey, a - sn * (0.35 + hash(px + sd, py) * 0.6), len * (0.55 + hash(ex, ey) * 0.2), max(1, wd - 1.6), dep + 1);
    if (wd > 3 && hash(ex, sd) < 0.5) br(px + cos(a) * len * 0.55, py + sin(a) * len * 0.55, a + sn * 1.1, len * 0.42, 1.4, dep + 3); };
  for (let k = 0; k < wd0 + 4; k++) S.r(x - (wd0 >> 1) - 2 + k, yb - (k < 2 || k > wd0 + 1 ? 2 : 5), 1, 5, m + 2); // root flare
  br(x, yb - 3, -PI / 2 + (o.lean || 0), h * 0.36, wd0, 0); S.lit();
  if (wd0 > 3) { for (let y = yb - round(h * 0.4); y < yb; y++) { let a = -1, b = -1; for (let px = x - wd0 - 3; px < x + wd0 + 4; px++) if (S.g(px, y) >= 0) { if (a < 0) a = px; b = px; } if (b - a < 3) continue; const f1 = a + 1 + round((b - a - 2) * (0.3 + 0.12 * sin(y * 0.3 + sd))), f2 = a + round((b - a) * 0.72); if ((y + sd) % 7) S.p(f1, y, m + 1); if ((y * 3 + sd) % 11 > 2) S.p(f2, y, m + 4); }
    const ky = yb - round(h * 0.22); S.e(x, ky, 1.2, 1.8, m); S.p(x + 1, ky - 2, m + 4); S.p(x + 2, ky, m + 4); }
  B.put(S.edge(o.oc), 0, 0); return tips;
}

/* ---------- parallax layers: flat tone bands, hazier and lighter the farther away ---------- */
function bSky(i) {
  if (ACTS[i].sky === 'none') return null; const B = WPB(W, H), EX = 318, EY = 78, ER = 30;
  if (i === 0) B.f(0, 0, W, H, (x, y) => { const d = hypot(x - 340, y - 64), cl = fbm(x * 0.011 + 3, y * 0.045), c2 = fbm(x * 0.03 + 9, y * 0.11);
    if (d < 13 && cl + c2 * 0.3 < 0.74) return MSKYM + (hypot(x - 336, y - 60) < 2.6 || hypot(x - 345, y - 69) < 2 || hypot(x - 334, y - 69) < 1.5 || hypot(x - 344, y - 58) < 1.2 ? 9 : (x - 340) - (y - 64) > -5 ? 11 : 10);
    return MSKYM + clamp(floor((0.2 + 0.52 * (y / 215) + (cl - 0.5) * 0.85 + (c2 - 0.5) * 0.16 + (d < 24 ? 0.2 : d < 40 ? 0.12 : d < 62 ? 0.06 : 0) + (y > 196 ? 0.08 : 0)) * 10), 0, 9); });
  else B.f(0, 0, W, H, (x, y) => { const d = hypot(x - EX, y - EY), a = Math.atan2(y - EY, x - EX); if (d < ER - 1) return MSKYM; if (d < ER + 1.5) return MSKYM + 11; if (d < ER + 3.5 + sin(a * 9 + sin(a * 3) * 2) * 1.5) return MSKYM + 10;
    if (y < 150 && d > ER + 30 && hash(x * 1.3, y * 0.7) > 0.9975) return MSKYM + 9;
    return MSKYM + clamp(floor((0.04 + 0.42 * (y / 215) ** 2 + (fbm(x * 0.012 + 3, y * 0.06) - 0.5) * 0.36 * (0.4 + y / 200) + exp(-(d - ER) / 26) * 0.55 * (0.75 + 0.25 * sin(a * 9 + sin(a * 3) * 2)) + exp(-(d - ER) / 80) * 0.25) * 10), 0, 9); });
  return B.cv();
}
function bFar(i) {
  const w = 560, B = WPB(w, H), h1 = new Float32Array(w).fill(H), h2 = new Float32Array(w).fill(H), lit = [];
  const put = (ht, x, y) => { const xi = ((floor(x) % w) + w) % w; if (y < ht[xi]) ht[xi] = y; }, per = (x, f, s) => sin(x / w * 6.283 * f + s);
  for (let k = 0; k < (i === 0 ? 5 : 12); k++) { const cx = hash(k, 21 + i) * w, tw = 9 + hash(k, 22) * 16, th = (i === 0 ? 50 : 80) + hash(k, 23 + i) * 80, roof = 24 + hash(k, 24) * 40;
    for (let x = floor(cx - tw); x <= cx + tw; x++) { const q = abs(x - cx) / tw; put(h1, x, 204 - th - max(0, 1 - q / 0.4) * roof - (q > 0.78 ? 9 - (q - 0.78) * 30 : 0)); }
    put(h1, cx, 204 - th - roof - 7); if (i > 0) for (let b = 1; b < 26; b++) { put(h1, cx + tw + b, 204 - th * 0.55 + b * 1.6); put(h1, cx - tw - b, 204 - th * 0.55 + b * 1.6); } }
  if (i === 0) { for (const s of [-1, 1]) { const cx = 300 + s * 17; for (let x = cx - 8; x <= cx + 8; x++) { const q = abs(x - cx) / 8; put(h1, x, 96 - max(0, 1 - q / 0.5) * 26 - (q > 0.7 ? 6 : 0)); } put(h1, cx, 62); } for (let x = 291; x < 310; x++) put(h1, x, 118 - max(0, 8 - abs(x - 300)) * 2.4); for (let b = 1; b < 40; b++) { put(h1, 325 + b, 126 + (b % 12 < 3 ? -7 : 0)); put(h1, 275 - b, 136 + (b % 10 < 3 ? -6 : 0)); } } // the cathedral of Askfall, far ahead
  for (let x = 0; x < w; x++) h1[x] = floor(min(h1[x], 178 + per(x, 2, 1) * 9 + per(x, 5, 3) * 5));
  for (let k = 0; k < 26; k++) { const cx = hash(k, 1 + i) * w, tw = 5 + hash(k, 2) * 14, th = (i === 0 ? 22 : 36) + hash(k, 3 + i) * (i === 0 ? 60 : 84), roof = 10 + hash(k, 4) * 26;
    for (let x = floor(cx - tw); x <= cx + tw; x++) { const q = abs(x - cx) / tw; put(h2, x, 208 - th - (1 - q) * roof * (q < 0.25 ? 1.8 : 1) - (q > 0.8 && k % 3 === 0 ? 6 : 0)); }
    if (k % 4 === 0) { put(h2, cx, 208 - th - roof * 1.8 - 6); put(h2, cx - 1, 208 - th - roof * 1.8 - 3); put(h2, cx + 1, 208 - th - roof * 1.8 - 3); }
    if (hash(k, 5) < 0.75) lit.push([floor(cx), 208 - th + 8 + floor(hash(k, 6) * 30), k]); }
  for (let x = 0; x < w; x++) h2[x] = floor(min(h2[x], 190 + per(x, 3, 2) * 7 + per(x, 8, 5) * 3));
  B.f(0, 0, w, H, (x, y) => { const xr = (x + 1) % w; if (y >= h2[x]) return MFARM + (y < h2[xr] || y - h2[x] < 1 ? 3 : y > 214 ? 1 : 2); if (y >= h1[x]) return MFARM + (y < h1[xr] ? 5 - 1 : 4) - (y - h1[x] > 40 ? 0 : 0); return -1; });
  for (const [lx, ly, k] of lit) if (ly > h2[lx] + 2) { B.r(lx, ly, 1, 2, k % 3 === 0 ? MFIRE + 3 : MFARM + 5); if (k % 5 === 0) B.r(lx + 2, ly, 1, 2, MFARM + 5); }
  if (i === 0) { B.r(299, 84, 3, 4, MFARM + 5); B.r(283, 100, 1, 3, MFARM + 5); B.r(317, 100, 1, 3, MFARM + 5); }
  return B.cv();
}
function bMid(i) {
  const w = 720, B = WPB(w, H), m = MMIDM, gy = x => 207 + round(sin(x / w * 6.283 * 3) * 2 + sin(x / w * 6.283 * 7 + 1) * 1.5);
  const arcade = (x0, n, top, span, pw, brk) => { const x1 = x0 + n * span + pw, yd = top - 12; B.r(x0, yd, x1 - x0, 216 - yd, m + 3); B.r(x0 - 2, yd - 3, x1 - x0 + 4, 3, m + 3);
    for (let k = 0; k < n; k++) { const cx = x0 + pw + k * span + (span - pw) / 2, r = (span - pw) / 2; B.f(floor(cx - r), top - 8, round(cx + r), 216, (x, y) => y > top + r * 0.9 || ((x - cx) / r) ** 2 + ((y - top - r * 0.9) / (r * 0.9 + 4)) ** 2 < 1 ? -2 : -1); }
    if (brk) B.f(x0, 0, x1 + 4, 216, (x, y) => (x - x0) > brk - (y - yd) * 0.35 + (hash(floor(y / 5), x0) - 0.5) * 14 + (y > top + 30 ? 14 : 0) && !(x > x0 + brk + 30 && y > top + 70 - (hash(floor(x / 4), 7) * 14)) ? -2 : -1); };
  if (i < 2) { arcade(34, 3, 104, 62, 13, i === 0 ? 150 : 0); arcade(492, 1, 128, 54, 11, 0); B.f(480, 100, 570, 150, (x, y) => y < 122 + (hash(floor(x / 6), 3) - 0.5) * 16 ? -2 : -1); }
  if (i === 0) { // gallows with two hanged, a chapel with one lit window, grave crosses
    B.r(330, 118, 4, 98, m + 3); B.r(322, 116, 50, 4, m + 3); for (let t = 0; t < 14; t++) B.r(334 + t, 134 - t, 2, 1, m + 3); B.r(324, 204, 16, 3, m + 3);
    for (const [hx, ln] of [[352, 14], [366, 20]]) { B.r(hx, 120, 1, ln, m + 2); B.e(hx, 122 + ln, 1.6, 1.8, m + 3); B.r(hx - 2, 124 + ln, 4, 10, m + 3); B.r(hx - 1, 134 + ln, 3, 5, m + 3); B.r(hx - 1, 139 + ln, 1, 3, m + 3); B.r(hx + 1, 139 + ln, 1, 2, m + 3); }
    B.r(628, 170, 22, 46, m + 3); for (let t = 0; t < 14; t++) B.r(625 + t, 170 - t, 28 - t * 2, 1, m + 3); B.r(637, 144, 4, 14, m + 3); B.r(634, 148, 10, 3, m + 3);
    for (let k = 0; k < 9; k++) { const cx = 24 + floor(hash(k, 44) * 670), hh = 9 + floor(hash(k, 45) * 13), ln = round((hash(k, 46) - 0.5) * 4); B.l(cx + ln, gy(cx) - hh, cx, gy(cx) + 3, m + 3, 2); B.r(cx + round(ln * 0.6) - 3, gy(cx) - hh + 4, 8, 2, m + 3); } }
  else if (i === 1) for (const hx of [300, 420, 640]) { B.r(hx - 4, 96, 8, 120, m + 3); B.r(hx - 7, 92, 14, 5, m + 3); B.r(hx - 3, 72, 6, 20, m + 3); B.e(hx, 68, 3, 3.5, m + 3); B.r(hx - 6, 78, 12, 3, m + 3); } // saints on their columns
  for (let x = 0; x < w; x++) B.r(x, gy(x), 1, 24, m + 2);
  B.lit(); B.f(0, 0, w, H, (x, y) => { const c = B.g(x, y); return c === m + 3 && y % 8 === 3 && B.g(x, y - 1) === m + 3 ? m + 2 : -1; }); // courses of masonry
  for (let k = 0; k < (i === 0 ? 5 : 2); k++) { const tx = [270, 430, 590, 16, 700][k] + (i ? 90 : 0); w_deadTree(B, tx, gy(tx) + 2, 96 + hash(k, 33 + i) * 70, k * 7 + i, m, 4 + (k % 3), { lean: (hash(k, 32) - 0.5) * 0.3, oc: m + 1 }); }
  if (i === 0) { B.r(636, 184, 5, 9, MFIRE + 3); B.r(637, 183, 3, 1, MFIRE + 3); B.r(638, 184, 1, 9, m); B.r(636, 188, 5, 1, m); B.p(637, 186, MFIRE + 5); }
  return B.cv();
}
function bFore(i) {
  const w = 1400, B = WPB(w, H), m = MDRK;
  for (const [tx, lean] of [[70, 0.25], [700, -0.2], [1250, 0.2]]) { for (let y = 0; y < H; y++) { const ww = i === 2 ? 26 + (y < 30 ? (30 - y) * 0.5 : y > 236 ? (y - 236) * 0.5 : 0) : 22 + (y / H) * 14 + sin(y * 0.11) * 3, ox = i === 2 ? tx : tx + sin(y * 0.03) * 8 + (H - y) * lean * 0.3; B.row(ox - ww / 2, ox + ww / 2, y, m + 2); }
    if (i < 2) for (const [bx, by, a, ln, wd] of [[tx + 16, 80, -0.5, 46, 6], [tx - 12, 50, -2.3, 40, 5], [tx + 12, 20, -0.2, 52, 5]]) { const br = (px, py, an, len, wdd, d) => { const ex = px + cos(an) * len, ey = py + sin(an) * len; B.l(px, py, ex, ey, m + 2, max(1, round(wdd))); if (len > 6) { br(ex, ey, an - 0.2 - hash(px + d, py) * 0.6, len * 0.74, max(1, wdd - 1), d + 1); br(ex, ey, an + 0.25 + hash(py, px + d) * 0.6, len * 0.7, max(1, wdd - 1), d + 1); } }; br(bx, by, a, ln, wd, 0); } }
  for (let k = 0; k < 12; k++) { const fx = floor(hash(k, 110 + i) * w), len = 14 + floor(hash(k, 111) * 46); if (i === 2) for (let y = 0; y < len; y++) { const wd = Math.ceil((len - y) / len * 5); B.r(fx - wd, y, wd * 2, 1, m + 2); } else { for (let y = 0; y < len; y++) B.p(fx + ((y >> 1) & 1), y, m + 2); B.r(fx - 2, len, 1, 5, m + 2); B.r(fx + 3, len, 1, 5, m + 2); B.r(fx - 1, len + 5, 4, 1, m + 2); B.r(fx - 1, len - 1, 4, 1, m + 2); } } // stalactites, or nooses left on the bough
  for (let fx = 0; fx < w; fx += 7) if ((fx > 250 && fx < 560) || (fx > 860 && fx < 1120)) { const hh = 26 + (fx % 21 === 0 ? 8 : 0); B.r(fx, H - hh, 2, hh, m + 2); B.r(fx - 1, H - hh - 2, 4, 2, m + 2); B.r(fx, H - hh - 5, 2, 3, m + 2); }
  for (const [a, b] of [[250, 560], [860, 1120]]) { B.r(a, H - 20, b - a, 2, m + 2); B.r(a, H - 8, b - a, 3, m + 2); }
  for (let fx = 0; fx < w; fx++) B.r(fx, H - 5 - round(sin(fx / w * 6.283 * 9) * 2 + sin(fx / w * 6.283 * 23) * 1.5 + 2), 1, 14, m + 2);
  B.lit(); B.f(0, 0, w, H, (x, y) => { const c = B.g(x, y); return c === m + 2 ? m + 1 : c === m + 1 ? m : c === m + 3 ? m + 3 : c === m + 4 ? m + 4 : -1; }); return B.cv();
}

/* ---------- the playfield wall and the ground, as clean courses of stone lit block by block ---------- */
function bWall(C) {
  const { i, HB, wall, PILS, slots, HOLES, ROSE } = C, hasW = T.wins.length > 0, BW = i === 2 ? 34 : 28, BH = i === 2 ? 16 : 12;
  const wdxA = new Int16Array(L).fill(999), wiA = new Int8Array(L).fill(-1), pilA = new Int8Array(L).fill(99), nwA = new Int16Array(L).fill(999), hoA = new Int8Array(L).fill(99);
  T.wins.forEach((wx, k) => { const hw = ROSE[k] ? 42 : 33; for (let x = max(0, wx - hw); x <= min(L - 1, wx + hw); x++) { wdxA[x] = x - wx; wiA[x] = k; } });
  for (const px of PILS) for (let x = max(0, px - 16); x <= min(L - 1, px + 16); x++) pilA[x] = x - px;
  for (const hx of HOLES) for (let x = max(0, hx - 14); x <= min(L - 1, hx + 14); x++) hoA[x] = x - hx;
  for (let x = 0; x < L; x++) for (const cx of T.wins) if (abs(x - cx) < abs(nwA[x])) nwA[x] = x - cx;
  /* light in three flat steps */
  const lum = (x, y) => { let l = 0; for (const cx of T.wins) { const dx = max(0, abs(x - cx) - 23); if (dx < 150) l += exp(-hypot(dx, y < 40 ? 40 - y : y > BASE ? (y - BASE) * 0.55 : 0) / 30) * 0.8; } for (const [lx, ly, r, s] of T.lights) if (abs(x - lx) < 200) l += exp(-hypot(x - lx, (y - ly) * 1.2) / r) * s; for (const [lx, ly, r, s] of ACC) if (abs(x - lx) < 130) l += exp(-hypot(x - lx, y - ly) / r) * s; return l; };
  const lv = C.lv = (x, y) => { const l = lum(x, y); return l > 0.62 ? 2 : l > 0.22 ? 1 : 0; };
  const flv = new Int8Array(L); for (let x = 0; x < L; x++) flv[x] = lv(floor(x / 8) * 8 + 4, GY - 4);
  const bt = new Map(), brk = T.wins.map((wx, k) => i === 1 && hash(k, 77) < 0.45);
  const arch = (dx, y, hw, spr, base) => { const a = abs(dx); if (y > base || a > hw) return false; if (y >= spr) return true; return (a + hw) ** 2 + (spr - y) ** 2 <= (2 * hw) ** 2; };
  const ground = (x, yy) => { const l = flv[x];
    if (yy < 6) { const jt = hash(floor(x / 3), 91 + i) < 0.1 && x % 3 === 0; return yy === 0 ? MWALL + (l ? 5 : 4) : yy === 1 ? MWALL + (l > 1 ? 4 : 3) : yy === 5 ? MWALL + 1 : jt ? MWALL + 1 : MWALL + (l > 1 ? 3 : 2) + (yy === 2 && jt ? 0 : 0); }
    if (yy === 6) return MWALL;
    if (i === 0) { if (yy < 9) return MEARTH + 1; const cx = floor(x / 13), cy = floor(yy / 9), h = hash(cx, cy + 40); if (h < 0.3 && yy < 44) { const rx = 2 + h * 12, ry = 1.5 + h * 6, dx = x - cx * 13 - 6, dy = yy - cy * 9 - 4, q = (dx / rx) ** 2 + (dy / ry) ** 2; if (q < 1) return q > 0.55 && dy - dx * 0.4 < 0 ? MWALL + (l ? 4 : 3) : MWALL + 2; if (q < 1.5 && dy > 0) return MEARTH; }
      return MEARTH + (yy > 40 ? 0 : yy > 24 ? 1 : (hash(floor(x / 5), floor(yy / 3)) < 0.14 ? 3 : 2)); }
    if (yy < 9) return x % 6 < 3 ? MWALL + (yy === 7 ? 3 + min(1, l) : 2) : MWALL;
    const fl = (x + 12) % 24, fy = yy - 9;
    if (fy < 16) { const a = abs(fl - 12); if (a < 7 && fy > 2 + max(0, 6 - (7 - a) * 2.4)) return fl - 12 === -6 ? MWALL + 2 : MWALL; if (a < 8 && fy > 1 + max(0, 6 - (8 - a) * 2.4)) return MWALL + (fl > 12 ? 4 : 1); return fy === 0 ? MWALL + 3 + min(1, l) : a > 10 && fy > 3 && fy < 13 ? MWALL + 1 : MWALL + 2 + (l > 1 ? 1 : 0); }
    if (fy < 18) return fy === 16 ? MWALL + 3 : MWALL;
    const row = floor(yy / 9), ox = (row % 2) * 11, lx2 = (x + ox) % 22, ly2 = yy % 9; return lx2 === 0 || ly2 === 0 ? MWALL : MWALL + (yy > 48 ? 1 : ly2 === 1 ? 2 : hash(row, floor((x + ox) / 22)) < 0.3 ? 2 : 1); };
  HB.f(0, 0, L, H, (x, y) => {
    if (y >= GY) return ground(x, y - GY);
    const te = topEdge[x]; if (y < te) return -1;
    if (hoA[x] !== 99) { const dx = hoA[x]; if (arch(dx, y, 8, 86, 128)) return abs(dx) < 1 && y > 104 + hash(x, 3) * 9 || (y > 122 && abs(dx) > 5) ? MSTONE + 2 : -1; if (arch(dx, y, 11, 86, 131)) return MSTONE + (y > 128 ? 5 : dx > 0 ? 4 : arch(dx, y, 10, 86, 130) ? 2 : 3); if (y > 131 && y < 135 && abs(dx) < 14) return MSTONE + (y === 132 ? 5 : 2); }
    const wi = wiA[x], wdx = wdxA[x];
    if (wi >= 0) {
      if (ROSE[wi]) { const dy = y - 98, r = hypot(wdx, dy), a = Math.atan2(dy, wdx); if (r < 40) { if (r >= 36) return MSTONE + (r > 39 ? 1 : wdx - dy > 8 ? 4 : wdx - dy < -30 ? 2 : 3); if (r >= 34) return MSTONE + 1;
          const sec = ((a / (PI / 4)) % 1 + 1) % 1, sn = floor((a + PI) / (PI / 4)), sp = abs(sec - 0.5) > 0.5 - 1.1 / max(4, r * PI / 4);
          if (r < 4) return MGLS; if (r < 7) return MGL2 + 5; if (r < 9.5) return MGLS + 2; if (r < 11.5) return MSTONE + (wdx - dy > 0 ? 4 : 2);
          if (sp || abs(r - 23) < 1.2) return MSTONE + (abs(r - 23) < 1.2 ? 3 : 2); if (brk[wi] && fbm(wdx * 0.11 + wi * 5.3, y * 0.09) > 0.66) return MWALL;
          if (r > 30) return hypot(r - 29.5, (sec - 0.5) * r * 0.78) < 3 ? MGL2 + 4 : MGLS + 1; if (r > 23) return abs(sec - 0.5) < 0.16 && r < 28 ? MGL2 + 3 : (sn & 1 ? MGLS + 3 : MGLS + 4) - (floor(r / 3) & 1 ? 1 : 0) + (abs(sec - 0.5) > 0.36 ? -1 : 0);
          return (sn & 1 ? MGL2 + 2 : MGLS + 4) + (r < 16 ? 1 : 0) - (abs(sec - 0.5) < 0.12 ? 1 : 0); }
        if (r < 42) return MWALL + 1; }
      else if (inWin(wdx, y)) { const a = abs(wdx), rd = hypot(wdx, y - (SPR - 6));
        if (!inWin(wdx, y, -2)) return MSTONE + (inWin(wdx - 1, y - 1, -2) ? 1 : 2);
        if (i === 2) { if ((wdx + 21) % 6 === 0 || y === 100 || y === 140 || y === 101 || y === 141) return MIRON + ((wdx + 21) % 6 === 0 && y !== 100 && y !== 140 ? 1 : 2); if ((wdx + 22) % 6 === 0) return MGLS + 5; const hz = fbm(wdx * 0.09 + wi * 3, y * 0.05); return MGLS + (y < 60 + hz * 30 ? 4 : y < 110 + hz * 40 ? 3 : y < 150 + hz * 20 ? 2 : 1); }
        if (a < 1.5 && y > SPR + 6 || abs(rd - 10.5) < 1.3 && y < SPR + 8 || abs(y - 126) < 1.5 || (y > SPR + 4 && y < SPR + 8 && a > 2)) return MSTONE + (wdx > 0 || y < SPR ? 3 : 2);
        if (brk[wi] && fbm(wdx * 0.11 + wi * 5.3, y * 0.07) > 0.64) return MWALL;
        if (rd < 9.2) return rd < 3 ? MGLS : rd < 5.6 ? MGL2 + 5 : (floor((Math.atan2(y - SPR + 6, wdx) + PI) / (PI / 4)) & 1 ? MGLS + 3 : MGL2 + 3);
        if (y < SPR + 4) return (wdx + y) % 7 === 0 || (wdx - y + 700) % 7 === 0 ? MGLS : MGLS + 2 + (hash(floor((wdx + y) / 7), floor((wdx - y + 700) / 7) + wi) < 0.4 ? 1 : 0);
        const dx = a - 10.5, ft = y - (y > 126 ? 132 : 84); // a mourner under a halo in each light, in dark glass on a ground of red quarries
        if (y < 126 || y < 168) { const top = y > 126 ? 134 : 86, hy = top + 6; if (hypot(dx, y - hy) < 2.3) return MGL2 + 5; if (hypot(dx, y - hy) < 4.6) return hypot(dx, y - hy) < 3.5 ? MGLS + 1 : MGL2 + 4; if (y > hy + 2 && y < top + (y > 126 ? 34 : 37) && abs(dx) < 2.2 + (y - hy) * 0.11) return abs(dx) < 0.6 || (y - hy) % 9 === 8 ? MGLS + 1 : MGLS + (dx > 0 ? 3 : 2) - (wi & 1 ? 0 : 0) + (wi % 3 === 0 ? 0 : 0); }
        if (a > 19 || a < 3.2 || abs(ft) < 0) return (y % 6 === 0) ? MGLS : MGL2 + (hash(floor(y / 6), wi + (wdx > 0 ? 1 : 0)) < 0.5 ? 3 : 2);
        const u = wdx + y, v = wdx - y + 700; if (u % 6 === 0 || v % 6 === 0) return MGLS; const hq = hash(floor(u / 6) + wi * 9, floor(v / 6)); return hq < 0.08 ? MGL2 + 3 : hq < 0.1 ? MFIRE + 3 : MGLS + (hq < 0.4 ? 2 : hq < 0.8 ? 3 : 4); }
      else { if (inWin(wdx, y, 3)) return MSTONE + (inWin(wdx, y, 1) ? 2 : wdx > 0 || y < SPR - 8 ? 4 : 3); if (inWin(wdx, y, 4)) return MWALL + 1;
        if (y > BASE + 5 && y < BASE + 11 && abs(wdx) < 31) return MSTONE + (y === BASE + 6 ? 5 : y === BASE + 10 ? 1 : abs(wdx) === 30 ? 1 : 3); if (y >= BASE + 11 && y < BASE + 13 && abs(wdx) < 28) return MWALL; } }
    const d = pilA[x];
    if (d !== 99 && (i > 0 || te < 60)) { const cap = y > 44 && y < 58, base = y > 196, hw = cap ? round(15 - (57 - y) * 0.0 - (y > 50 ? (y - 50) * 0.6 : 0)) : base ? round(12 + (y - 196) * 0.25) : 10;
      if (abs(d) <= hw) { if (abs(d) === hw) return MSTONE; const q = (d + hw) / (2 * hw); let t = q < 0.14 ? 1 : q < 0.4 ? 2 : q < 0.62 ? 3 : q < 0.9 ? 4 : 3; if (!cap && !base && abs(q - 0.76) < 0.03) t = 5;
        if (cap) return y === 45 ? MSTONE + 5 : y < 48 ? MSTONE + min(5, t + 1) : y === 48 ? MSTONE + 1 : MSTONE + t - ((d + 40) % 5 < 2 && y < 56 ? 1 : 0); if (base) return y === 197 || y === 205 ? MSTONE + min(5, t + 1) : y === 198 || y === 206 ? MSTONE + 1 : MSTONE + t;
        if (y % 38 === 0) return MSTONE + 1; if (y % 38 === 1) return MSTONE + min(5, t + 1); return MSTONE + max(1, t - (i === 1 && (d + 20) % 5 === 0 ? 1 : 0)); } }
    if (hasW && y < 31) { if (y >= 27) return y === 27 ? MSTONE + 4 : y === 30 ? MWALL : x % 4 < 2 ? MSTONE + 3 : MWALL;
      const ax = (x % 16) - 8, a = abs(ax); if (y > 3 && y < 25) { if (a < 5 && y > 8 + a * 1.7) return ax === -4 ? MWALL + 3 : y === 24 ? MWALL + 1 : MWALL; if (a < 6 && y > 6 + a * 1.7) return MSTONE + (ax > 0 ? 3 : 2); if (a >= 7) return MSTONE + (ax > 0 ? 2 : 3); } return y === 25 || y === 3 ? MWALL + 1 : MWALL + 2; }
    if (y >= 186) { const l = lv(floor(x / 30) * 30 + 15, 198);
      if (y < 190) return y === 186 ? MSTONE + (l ? 4 : 3) : y === 189 ? MWALL : MWALL + 3;
      if (i === 2 && y < 210) { const ry = (y - 190) % 7, rw = floor((y - 190) / 7), sx = (x + rw * 3) % 6, sk = WSK5[ry < 5 ? ry : 0][min(4, sx)], hq = hash(floor((x + rw * 3) / 6), rw + 7); if (ry >= 5) return ry === 5 ? MBONE + 1 : MWALL; if (sx === 5 || sk === '.') return MWALL; return sk === '0' ? MWALL : MBONE + clamp((+sk) - 3 + l - (hq < 0.3 ? 1 : 0), 1, 3); }
      const px = (x + 7) % 30; if (y >= 210) return y === 210 ? MWALL + 4 : MWALL + 2; if (px === 0) return MWALL + 1;
      if (px >= 4 && px <= 26 && y >= 194 && y <= 207) { if (y === 194 || px === 4) return MWALL; if (y === 207 || px === 26) return MWALL + 3 + min(1, l); return MWALL + 1; } return MWALL + 2 + min(1, l); }
    if (i === 2 && wi < 0 && y >= 60 && y <= 115) { const u = abs(nwA[x]); if (u >= 42 && u <= 82) { const ry = (y - 61) % 20; if (y >= 61 && ry <= 13 && u > 42 && u < 82 && y < 115) return ry === 13 ? MSTONE + 4 : ry === 12 ? MWALL + 1 : nwA[x] === -81 || nwA[x] === 43 ? MWALL + 2 : MWALL; if (ry === 19 || ry === 14 || u === 42 || u === 82 || y === 60) return MSTONE + (ry === 19 || u === (nwA[x] > 0 ? 42 : 82) ? 1 : 2); } }
    // open edges of a ruin: a pale rim to the right and on top, a dark one to the left
    if (te > 0) { if (y - te < 2) return MWALL + (y === te ? 5 : 4); if (x + 1 < L && topEdge[x + 1] > y) return MWALL + 5; if (x > 0 && topEdge[x - 1] > y) return MWALL + 1; }
    const row = floor(y / BH), ox = (row % 2) * (BW >> 1) + floor(hash(row, 1) * 8), col = floor((x + ox) / BW), lx = (x + ox) - col * BW, ly = y - row * BH, key = row * 4096 + col;
    let b = bt.get(key); if (b === undefined) { const h = hash(row * 7 + 1, col + i * 13), l = lv(col * BW - ox + BW / 2, row * BH + BH / 2); b = (h < 0.035 ? 16 : 0) | (h > 0.5 && h < 0.56 ? 32 : 0) | (h > 0.6 && h < 0.68 ? 64 : 0) | clamp(2 + l + (h < 0.16 ? -1 : h > 0.9 ? 1 : 0) - (y < 46 ? 1 : 0), 1, 4); bt.set(key, b); }
    const t = b & 7; if (lx === 0 || ly === 0) return MWALL + (t > 2 ? 1 : 0);
    if (b & 16) return ly === BH - 1 || lx === 1 ? MWALL + t : ly === BH - 2 && lx > 2 ? MWALL + 1 : MWALL; // a stone fallen out: dark hole, lit lower lip
    if (b & 32 && abs(lx - BW / 2 - (ly - BH / 2) * 0.9 - (ly & 2)) < 0.8) return MWALL + max(0, t - 2); // a crack
    if (b & 64 && lx > BW - 4 && ly < 4 && lx - ly > BW - 5) return MWALL + (t > 2 ? 1 : 0); // a chipped corner
    return MWALL + (ly === 1 ? t + 1 : hash(x, y) > 0.988 ? t - 1 : t); });
}

/* ---------- things that hang and sway: built once as a sprite, sheared a pixel at a time when drawn ---------- */
function cageArt(S, cx, y, sd) {
  w_skull(S, cx - 4 + (sd & 1), y + 7, 7, sd & 1); for (let k = 0; k < 3; k++) { S.r(cx - 3, y + 16 + k * 2, 7, 1, MBONE + (k ? 3 : 4)); S.p(cx - 4, y + 17 + k * 2, MBONE + 2); S.p(cx + 4, y + 17 + k * 2, MBONE + 3); } S.r(cx, y + 15, 1, 8, MBONE + 2);
  for (const dx of [-7, -4, 0, 4, 7]) { S.r(cx + dx, y + 5, 1, 20, MIRON + (dx < -5 ? 2 : dx > 5 ? 5 : dx > 0 ? 4 : 3)); S.l(cx + dx, y + 5, cx + sign(dx), y + 1, MIRON + (dx > 0 ? 4 : 2)); }
  S.r(cx - 7, y + 5, 15, 1, MIRON + 4); S.r(cx - 7, y + 14, 15, 1, MIRON + 2); S.p(cx + 7, y + 14, MIRON + 4); S.r(cx - 8, y + 24, 17, 2, MIRON + 3); S.r(cx - 8, y + 24, 17, 1, MIRON + 4); S.p(cx + 8, y + 24, MIRON + 5); S.r(cx - 1, y, 3, 2, MIRON + 4);
  S.r(cx + 8, y + 18, 2, 1, MBONE + 4); S.r(cx + 9, y + 19, 1, 6, MBONE + 3); S.r(cx + 9, y + 25, 2, 2, MBONE + 4); S.p(cx + 10, y + 27, MBONE + 2); // an arm through the bars
  for (const dx of [-3, 2]) { S.r(cx + dx, y + 26, 1, 7 + (dx > 0 ? 2 : 0), MBONE + 3); S.r(cx + dx + 1, y + 26, 1, 6, MBONE + 4); S.r(cx + dx, y + 33 + (dx > 0 ? 2 : 0), 2, 2, MBONE + 3); } S.r(cx - 5, y + 26, 1, 3, MBLO + 3); S.p(cx - 5, y + 29, MBLO + 4);
}
function mkHang(kind, len, sd, o = {}) {
  const S = WPB(31, len + 56), cx = 15; let fl = null;
  if (kind === 'hanged' || kind === 'skel') { w_rope(S, cx, 0, len + 3); if (kind === 'skel') w_skeleton(S, cx, len, { tilt: sd & 1 ? 1 : -1, seed: sd, noL: sd % 3 === 0, cutR: sd % 4 === 1 }); else w_hanged(S, cx, len, sd); w_noose(S, cx + (kind === 'skel' ? (sd & 1 ? 1 : -1) : 0), len + 6); }
  else { w_chain(S, cx, 0, len);
    if (kind === 'cage') cageArt(S, cx, len, sd);
    else if (kind === 'chand') { fl = []; for (const dx of [-12, 12, -6, 6, 0]) S.l(cx, len, cx + dx, len + 9 + (abs(dx) < 9 ? 3 : 0), MIRON + (dx > 0 ? 3 : 2)); for (let a = 0; a < 6.3; a += 0.05) S.p(cx + cos(a) * 13, len + 11 + sin(a) * 3, MIRON + (sin(a) > 0.2 ? 4 : 2)); S.r(cx - 13, len + 11, 27, 1, MIRON + 3); S.r(cx - 1, len + 12, 3, 4, MIRON + 3); S.p(cx, len + 16, MIRON + 5);
      for (const dx of [-12, -6, 0, 6, 12]) { const yy = len + 11 + (abs(dx) < 9 ? 3 : 0); S.r(cx + dx - 1, yy, 3, 1, MIRON + 4); S.r(cx + dx, yy - 4, 1, 4, MWAX + 4); S.p(cx + dx, yy - 1, MWAX + 2); fl.push([dx, yy - 5]); } }
    else { S.r(cx, len, 1, 4, MIRON + 4); S.r(cx - 2, len + 4, 3, 1, MIRON + 4); S.r(cx - 3, len + 2, 1, 2, MIRON + 3); // a meat hook
      if (o.meat) { S.ball(cx, len + 11, 4, 7, MBLO, 1, 4); for (let k = 0; k < 4; k++) { S.r(cx - 2, len + 6 + k * 3, 5, 1, MBONE + (k & 1 ? 2 : 3)); } S.r(cx - 1, len + 18, 1, 4, MBONE + 3); S.p(cx - 1, len + 22, MBONE + 4); S.r(cx + 1, len + 18, 1, 2, MBLO + 3); } } }
  const Cc = S.edge(kind === 'hanged' || kind === 'skel' ? undefined : MIRON).crop(); return { s: Cc.cv(), px: cx - Cc.ox, fl };
}

/* ---------- everything that stands on, hangs from or is carved into the wall and the ground ---------- */
function bDecor(C) {
  const { i, HB, F, wall, PILS, slots, landY, spots, perch, HOLES } = C, goldC = i !== 1, cv = goldC ? 2 : 1, DC = ['#9cc8c0', '#c8141e', '#96d0e6'][i], lightAt = x => T.lights.some(l => abs(l[0] - x) < 26);
  const res = x => C.RES.some(r => x > r[0] && x < r[1]);
  const drip = (x, y, col, lo, hi) => F.drips.push({ x, y, c: col, lo, hi, t: rnd(0, hi), ye: landY(x, y) });
  const obj = (w, h, fn) => { const S = WPB(w, h); fn(S); return S; };
  const cand = (x, yb, h) => { const S = WPB(8, h + 6), p = w_candle(S, 3, h + 4, h); HB.put(S.edge(), x - 3, yb - h - 4); F.cand.push({ x: x + p[0] - 3, y: yb - h - 4 + p[1] + 1, k: goldC ? 1 : 0, p: hash(x, yb) * 6 }); };
  const glow = (x, y, r, a) => { F.gl.push({ x, y, r, a, k: goldC ? 1 : 0 }); spots.push([x, y, r * 0.9, cv]); };
  const streak = (x, y, len, w2) => { if (!wall(x, y) || !wall(x, y + len)) return; HB.r(x, y, 1, len, MBLO + 2); HB.r(x, y, 1, min(3, len), MBLO + 3); HB.p(x, y + len, MBLO + 3); if (w2) { HB.r(x + 1, y, 1, len >> 1, MBLO + 1); HB.r(x - 1, y, 3, 1, MBLO + 3); } };
  const pool = (x, w) => { HB.r(x - (w >> 1), GY, w, 1, MBLO + 3); HB.r(x - (w >> 1) + 1, GY + 1, w - 2, 1, MBLO + 2); HB.r(x - (w >> 2), GY, 2, 1, MBLO + 5); for (let k = 0; k < w / 5; k++) { const px = x - (w >> 1) + 1 + floor(hash(x, k) * (w - 2)), ln = 3 + floor(hash(k, x) * 9); HB.r(px, GY + 1, 1, ln, MBLO + 2); HB.p(px, GY + 1 + ln, MBLO + 4); } };
  const hang = (kind, x, y0, len, sd, o) => { const h = mkHang(kind, len, sd, o), c = { x, y0, len, kind, s: h.s, px: h.px, fl: h.fl, ph: hash(x, 9) * 6, sp: 1 + hash(x, 10) * 0.6, amp: kind === 'chand' ? 0.025 : 0.04 + hash(x, 11) * 0.04, kick: 0 }; F.cages.push(c); return c; };
  const bonePile = (x, sd) => { const S = WPB(30, 14); w_bone(S, 3, 11, 15, 9); w_bone(S, 9, 12, 24, 11, 2); if (sd & 1) w_bone(S, 17, 6, 22, 11); for (let k = 0; k < 4; k++) if (sd & 2) { S.r(4 + k * 3, 6, 1, 5, MBONE + 3); S.p(5 + k * 3, 5, MBONE + 4); S.p(6 + k * 3, 6, MBONE + 2); } w_skull(S, sd & 2 ? 17 : 6, 4, sd & 4 ? 6 : 7, sd & 1); if (sd & 8) w_skull(S, 1, 6, 6, 1, 1); S.f(0, 13, 30, 14, () => -2); HB.put(S.edge(), x - 15, GY - 13); };

  /* ----- blood: dried runs down the wall faces, and over the front edge of the ground along the whole level ----- */
  for (let k = 0; k < L / 34; k++) { const x = 20 + floor(hash(k, 140 + i) * (L - 40)), te = max(0, topEdge[x]), y = i === 0 ? te + 2 : 32 + floor(hash(k, 141) * 110); if (te < 170 && hash(k, 142) < (i === 1 ? 0.9 : 0.55)) streak(x, y, 6 + floor(hash(k, 143) * 30), hash(k, 144) < 0.3); }
  if (i === 1) for (const wx of T.wins) for (let k = 0; k < 4; k++) { const x = wx - 26 + floor(hash(wx, k) * 52), len = 4 + floor(hash(k, wx) * 20); HB.r(x, BASE + 11, 1, len, MBLO + 2); HB.r(x, BASE + 11, 1, 3, MBLO + 3); HB.p(x, BASE + 11 + len, MBLO + 4); }
  for (let x = 6; x < L - 6; x += 5 + floor(hash(x, 150) * (i === 1 ? 16 : 26))) { const h = hash(x, 151), ln = 2 + floor(h * h * 16), w2 = h > 0.7 ? 2 : 1; HB.r(x - 1, GY, w2 + 2, 1, MBLO + 3); HB.r(x, GY + 1, w2, ln, MBLO + 2); HB.r(x, GY + 1, 1, min(ln, 3), MBLO + 3); HB.p(x, GY + 1 + ln, MBLO + 4); if (h > 0.85) { HB.r(x + 3, GY + 1, 1, ln >> 1, MBLO + 1); HB.r(x - 3, GY, 9, 1, MBLO + 2); HB.p(x + 1, GY, MBLO + 5); } }

  /* ----- pillars: gargoyles with dripping maws, cobwebs under the capitals ----- */
  const web = (ox, oy, s, r) => { for (const [dx, dy] of [[1, 0], [0.83, 0.45], [0.45, 0.83], [0.05, 1]]) HB.l(ox, oy, ox + s * dx * r, oy + dy * r, MIRON + 4); for (const q of [0.45, 0.75, 1]) { let px = ox + s * r * q, py = oy; for (const [dx, dy] of [[0.83, 0.45], [0.45, 0.83], [0.05, 1]]) { const nx = ox + s * dx * r * q * 0.92, ny = oy + dy * r * q * 0.92; HB.l(px, py, nx, ny, MIRON + 3); px = nx; py = ny; } } };
  PILS.forEach((px, n) => { if (px < 30 || px > L - 60 || (i === 0 && topEdge[px] > 40)) return; const G = obj(21, 14, S => { S.s(WGARG, 1, 1, MSTONE, { e: MFIRE + 3 }); S.edge(); });
    if (wall(px + 22, 40) && n % 2 === 0) { HB.put(G, px + 9, 40); drip(px + 29, 53, DC, 1.2, 4); if (i > 0) streak(px + 28, 54, 14 + (n % 3) * 6); }
    if (wall(px - 22, 40) && n % 3 !== 1) { HB.put(G, px - 30, 40, true); if (n % 2) drip(px - 29, 53, DC, 2, 6); }
    for (const s of [-1, 1]) if (wall(px + s * 26, 60) && hash(px, s + 3) < 0.7) web(px + s * 11, 59, s, 19); });

  /* ----- growth: moss and ivy on the moor ruins, roots through the crypt vault ----- */
  if (i === 0) { for (let x = 2; x < L - 2; x++) { const te = topEdge[x]; if (te > 0 && te < GY - 2 && hash(x, 99) < 0.4) { HB.p(x, te, MMOSS + 3); if (hash(x, 98) < 0.5) HB.p(x, te - 1, MMOSS + 4); if (hash(x, 97) < 0.3) HB.r(x, te + 1, 1, 1 + floor(hash(x, 96) * 3), MMOSS + 2); } }
    for (let k = 0; k < L / 30; k++) { const x = 4 + floor(hash(k, 100) * (L - 8)), te = topEdge[x]; if (te < 12 || te > 180) continue; const len = 8 + floor(hash(k, 101) * 34); for (let t = 0; t < len && te + t < GY - 2; t++) { const px = x + round(sin(t * 0.45 + k) * 1.6); HB.p(px, te + t, MMOSS + 2); if (t % 3 === 1) { const s = (t / 3 | 0) & 1 ? 1 : -1; HB.p(px + s, te + t, MMOSS + 4); HB.p(px + s, te + t + 1, MMOSS + 3); } } } }
  if (i === 2) for (let k = 0; k < L / 30; k++) { const x = 6 + floor(hash(k, 100) * (L - 12)); if (abs(C.nw(x)) < 40) continue; const len = 12 + floor(hash(k, 101) * 40); for (let t = 0; t < len; t++) { const px = x + round(sin(t * 0.3 + k) * 2.2); HB.r(px, t, t < len * 0.4 ? 2 : 1, 1, MMOSS + 2); if (t < len * 0.4) HB.p(px + 1, t, MMOSS + 4); HB.p(px - 1, t, MWALL); if (t === floor(len * 0.6) && k % 2) for (let q = 1; q < 9; q++) HB.p(px + (k % 4 ? q : -q), t + q, MMOSS + (q & 1 ? 2 : 3)); } if (k % 3 === 0) drip(x, len, DC, 2, 7); }

  /* ----- signature pieces ----- */
  if (i === 0) {
    { // the hanging tree: a giant dead oak, its limbs heavy with the hanged
      const TX = 432, S = WPB(280, 222), cxy = y => 140 + sin(y * 0.021) * 6, limbs = [[70, 150, 64, 12, 30, 8], [52, 134, 44, 262, 22, 7], [112, 146, 104, 214, 84, 5], [30, 140, 26, 96, 4, 5]], br = (px, py, a, len, wd, d) => { const ex = px + cos(a) * len, ey = py + sin(a) * len; S.l(px, py, ex, ey, MWOOD + 2, max(1, round(wd))); if (len > 7 && d < 5) { br(ex, ey, a - 0.3 - hash(px + d, py) * 0.5, len * 0.7, wd - 1, d + 1); if (hash(py, px + d) < 0.7) br(ex, ey, a + 0.35 + hash(py, px) * 0.5, len * 0.6, wd - 1.4, d + 1); } };
      for (const [y0, x0, ya, xb, yb, wd] of limbs) { S.l(x0 - wd / 2, y0, (x0 + xb) / 2, ya - 6, MWOOD + 2, wd); S.l((x0 + xb) / 2, ya - 6 + (wd >> 1), xb, yb, MWOOD + 2, wd - 2); br(xb, yb, Math.atan2(yb - ya, xb - x0), 22, 3, 1); br((x0 + xb) / 2, ya - 6, -PI / 2 + (xb > x0 ? 0.5 : -0.5), 26, 3, 2); }
      S.lit();
      for (let y = 0; y < 222; y++) { const hw = 12 + (y > 168 ? (y - 168) ** 1.5 * 0.1 : 0) + sin(y * 0.05) * 2 + (y < 40 ? -(40 - y) * 0.12 : 0), c = cxy(y), x0 = round(c - hw), x1 = round(c + hw); for (let x = x0; x <= x1; x++) { const q = (x - x0) / (x1 - x0), fr = (x + round(sin(y * 0.09 + x * 0.7) * 1.3)) % 5; S.p(x, y, MWOOD + (q < 0.1 ? 1 : q < 0.36 ? 2 : q < 0.6 ? 3 : q < 0.92 ? (fr === 0 ? 2 : fr === 1 && q > 0.66 ? 5 : 4) : 3) - (fr === 0 && q < 0.6 && q > 0.1 ? 1 : 0)); } }
      for (const [rx, ln, s] of [[-14, 30, -1], [12, 34, 1], [-4, 16, -1]]) for (let t = 0; t < ln; t++) { const hh = max(1, round(7 * (1 - t / ln))); S.r(140 + rx + s * t, 221 - hh - (t < 6 ? 6 - t : 0), 1, hh + (t < 6 ? 6 - t : 0), MWOOD + (s > 0 ? 3 : 2)); S.p(140 + rx + s * t, 221 - hh - (t < 6 ? 6 - t : 0), MWOOD + (s > 0 ? 5 : 4)); } // roots
      S.e(137, 150, 5, 9, MWOOD); for (let a = 1.2; a < 3.6; a += 0.1) S.p(137 + cos(a) * 6, 150 + sin(a) * 10, MWOOD + 4); for (const [kx, ky] of [[146, 100], [133, 190]]) { S.e(kx, ky, 2, 3, MWOOD + 1); S.p(kx + 2, ky - 3, MWOOD + 5); S.p(kx + 3, ky, MWOOD + 4); }
      S.edge(); for (const [nx, ny] of [[88, 60], [196, 34]]) { w_rope(S, nx, ny, ny + 14); w_noose(S, nx, ny + 16); } w_rope(S, 232, 30, 41); HB.put(S, TX - 140, GY - 217);
      F.eyes.push({ x: TX - 3, y: GY - 67, p: 2.2 });
      [[-88, 52, 'hanged', 30], [-44, 62, 'skel', 18], [50, 46, 'hanged', 40], [96, 36, 'skel', 26]].forEach(([dx, y0, kind, len], k) => { hang(kind, TX + dx, GY - 217 + y0, len, k + 3); pool(TX + dx, 9 + k * 2); if (k & 1) drip(TX + dx, GY - 217 + y0 + len + 44, '#c8141e', 3, 8); perch.push([TX + dx + 14, GY - 217 + y0 - 2]); });
    }
    { // the fallen head of a crowned colossus, sunk to the lip in the heath, eyes shut, weeping
      const X = 774, S = WPB(66, 62), cx = 32;
      S.ball(cx, 44, 26, 30, MSTONE);
      [6, 12, 4, 13, 7].forEach((hh, k) => { const sx = 10 + k * 11; for (let t = 0; t <= hh; t++) { const hw = t * 0.3 + 0.5, y = 18 - hh + t + (abs(k - 2) === 2 ? 3 : abs(k - 2)); S.row(sx - hw, sx + 1, y, MSTONE + 3); S.row(sx + 1, sx + hw + 1.5, y, MSTONE + 4); } });
      S.f(0, 17, 66, 26, (x, y) => { const c = S.g(x, y), yy = y - (abs(x - cx) > 20 ? 2 : abs(x - cx) > 11 ? 1 : 0); if (c < 0 || yy < 17 || yy > 24) return -1; return yy === 17 ? MSTONE + 5 : yy === 24 ? MSTONE + 1 : x % 9 === 5 && yy > 19 && yy < 23 ? MSTONE : MSTONE + (x < 14 ? 2 : x > 38 ? 4 : 3); });
      S.lit(0, 0, 66, 17);
      for (const s of [-1, 1]) { S.e(cx + s * 11, 38, 6, 3, MSTONE + 2);
        for (let d = 4; d < 18; d++) { const y = 33 - round(sin((d - 4) / 13 * PI) * 3) + (d > 13 ? d - 13 : 0); S.r(cx + s * d, y, 1, 2, MSTONE + 1); S.p(cx + s * d, y - 1, MSTONE + (s > 0 ? 5 : 4)); }
        for (let d = 5; d < 17; d++) { const y = 40 + round(sin((d - 5) / 11 * PI) * 2); S.p(cx + s * d, y, MSTONE); S.p(cx + s * d, y + 1, MSTONE + (s > 0 ? 5 : 4)); } }
      S.r(31, 32, 3, 20, MSTONE + 4); S.r(33, 32, 1, 20, MSTONE + 5); S.r(29, 36, 2, 16, MSTONE + 2); S.e(cx, 52, 4, 2.6, MSTONE + 4); S.r(34, 50, 2, 3, MSTONE + 5); S.p(29, 54, MSTONE); S.p(30, 54, MSTONE); S.p(35, 54, MSTONE); S.r(28, 56, 9, 1, MSTONE + 1);
      { let px = 47, py = 8; for (let k = 0; k < 52 && py < 60; k++) { if (S.g(px, py) >= 0) { S.p(px, py, MSTONE); S.p(px - 1, py, MSTONE + 5); } py++; if (hash(k, 61) < 0.5) px += hash(k, 62) < 0.7 ? -1 : 1; } }
      S.r(37, 42, 1, 14, MBLO + 2); S.r(37, 42, 1, 4, MBLO + 3); S.r(38, 45, 1, 7, MBLO + 1); S.p(37, 56, MBLO + 4); S.r(36, 41, 4, 1, MBLO + 2);
      for (let x = 4; x < 30; x++) for (let y = 4; y < 44; y++) if (S.g(x, y) >= 0 && (S.g(x - 1, y) < 0 || S.g(x, y - 1) < 0) && hash(x, y + 64) < 0.7) { S.p(x, y, MMOSS + 4); S.p(x + 1, y + 1, MMOSS + 3); if (hash(x, y) < 0.3) for (let t = 2; t < 3 + hash(y, 67) * 10; t++) if (S.g(x + 1, y + t) >= 0) S.p(x + 1 + round(sin(t * 0.6 + x)), y + t, MMOSS + (t % 3 ? 2 : 4)); }
      S.f(0, 58, 66, 62, () => -2); S.edge(); HB.put(S, X - 38, GY - 58, false, 0.13); perch.push([X + 22, GY - 55]);
      for (const [dx, w2, h2] of [[38, 11, 7], [52, 6, 4], [-52, 9, 6]]) HB.put(obj(w2 + 2, h2 + 2, R => { R.ball(1 + w2 / 2, 1 + h2 / 2, w2 / 2, h2 / 2, MSTONE); R.f(0, h2, w2 + 2, h2 + 2, () => -2); R.edge(); }), X + dx, GY - h2);
    }
    { // a broken aqueduct: one pier whole with half its arch, the next a stump
      const X = 1052, S = WPB(134, 152), inA = (x, y) => { const r = hypot(x - 62, y - 62); return y <= 62 && r >= 39 && r < 49 && Math.atan2(62 - y, 62 - x) < 1.85 + hash(floor(r / 3), 71) * 0.25; };
      S.f(0, 0, 134, 152, (x, y) => { const st = (x < 23 && y > 6) || (y < 16 && y > 2 && x < 70 - (y < 9 ? 6 : 0) + hash(floor(y / 4), 72) * 8) || inA(x, y) || (x < 62 && y < 62 && y > 10 && hypot(x - 62, y - 62) >= 49 && x < 50 + hash(floor(y / 8), 73) * 10) || (x >= 100 && x < 123 && y > 84 + hash(floor(x / 6), 74) * 12);
        if (!st) return -1; if (inA(x, y)) { const a = Math.atan2(62 - y, 62 - x); return MSTONE + (floor(a * 7.5) % 2 ? 3 : 2) - ((a * 7.5) % 1 < 0.12 ? 1 : 0); } const rw = floor(y / 8), bx = (x + (rw & 1) * 6) % 12; return y % 8 === 0 || bx === 0 ? MSTONE + 1 : MSTONE + (hash(rw, floor((x + (rw & 1) * 6) / 12) + 75) < 0.25 ? 2 : 3); });
      S.r(-1, 1, 76, 2, MSTONE + 4); S.r(0, 16, 60, 1, MSTONE + 1); S.lit(); S.edge();
      for (let x = 2; x < 66; x++) if (hash(x, 76) < 0.5 && S.g(x, 1) >= 0) { S.p(x, 1, MMOSS + 4); if (hash(x, 77) < 0.3) for (let t = 0; t < 4 + hash(x, 78) * 22; t++) S.p(x + round(sin(t * 0.5 + x)), 2 + t, MMOSS + (t % 3 ? 2 : 4)); }
      HB.put(S, X, GY - 151); perch.push([X + 40, GY - 150]); for (const [dx, w2, h2, ln] of [[58, 13, 8, 0.1], [76, 10, 7, -0.15], [44, 8, 6, 0]]) HB.put(obj(w2 + 2, h2 + 2, R => { R.r(1, 1, w2, h2, MSTONE + 3); R.r(1, 1, 3, h2, MSTONE + 2); R.lit(); R.edge(); }), X + dx, GY - h2 - 1, false, ln);
    }
    { // a breaking wheel on its pole, the broken man still on it
      const X = 1392, S = WPB(40, 92); S.cyl(18, 18, 4, 74, MWOOD); for (let y = 30; y < 90; y += 13) S.r(18, y, 4, 1, MWOOD + 1); for (let a = 0; a < 6.3; a += 0.04) for (const r of [14, 16]) S.p(20 + cos(a) * r, 14 + sin(a) * r * 0.42, MWOOD + (sin(a) < -0.2 ? 4 : cos(a) > 0.5 ? 3 : 2)); for (let a = 0; a < 3.2; a += 0.52) S.l(20 - cos(a) * 14, 14 - sin(a) * 6, 20 + cos(a) * 14, 14 + sin(a) * 6, MWOOD + 3); S.r(18, 12, 5, 4, MWOOD + 4);
      w_skull(S, 24, 4, 7); for (let k = 0; k < 4; k++) { S.r(12 + k * 3, 9, 1, 4, MBONE + 3); S.p(13 + k * 3, 8, MBONE + 4); } w_bone(S, 8, 13, 3, 24); w_bone(S, 30, 16, 34, 30); w_bone(S, 13, 17, 11, 31, 2); S.r(11, 14, 14, 2, MRAG + 3); S.r(14, 16, 3, 7, MRAG + 2); S.r(21, 16, 2, 5, MRAG + 3); S.r(17, 20, 1, 9, MBLO + 2);
      HB.put(S.edge(), X - 20, GY - 92); perch.push([X + 10, GY - 86]); pool(X, 11);
    }
  }
  if (i === 1) { // the great bell of Askfall, fallen and split, its yoke under it
    const X = 716, S = WPB(60, 58), cx = 30, hwf = y => y < 6 ? 8 + y * 1.3 : y < 34 ? 16 + (y - 6) * 0.16 : 20.5 + (y - 34) ** 1.5 * 0.2;
    for (let y = 0; y < 46; y++) { const hw = hwf(y), x0 = round(cx - hw), x1 = round(cx + hw), band = y === 8 || y === 31 || y === 41; for (let x = x0; x <= x1; x++) { const q = (x - x0) / (x1 - x0); S.p(x, 10 + y, MGOLDM + (band ? 1 : (y === 9 || y === 32 || y === 42) && q > 0.3 ? 4 : q < 0.12 ? 1 : q < 0.44 ? 2 : q < 0.7 ? 3 : q < 0.78 ? (y % 2 ? 5 : 4) : q < 0.93 ? 3 : 2)); } }
    S.r(cx - 25, 54, 51, 2, MGOLDM + 1); S.r(cx - 6, 55, 12, 1, MGOLDM); S.r(cx + 4, 54, 18, 1, MGOLDM + 3); // the lip
    for (const dx of [-7, -1, 5]) { S.r(cx + dx, 4, 3, 6, MIRON + 3); S.r(cx + dx, 4, 3, 1, MIRON + 5); S.p(cx + dx + 1, 6, MIRON); S.p(cx + dx + 1, 7, MIRON); } S.r(cx - 9, 2, 19, 2, MIRON + 3); S.r(cx - 9, 2, 19, 1, MIRON + 5); // the crown loops
    for (let x = cx - 12; x < cx + 13; x += 3) { S.r(x, 26, 1, 4 + (x & 1), MGOLDM + 1); if (x % 2) S.r(x + 1, 27, 1, 2, MGOLDM + 1); } // worn letters round the waist
    { let px = cx + 9, py = 55; for (let k = 0; k < 34; k++) { S.p(px, py, MGOLDM); S.p(px + 1, py, MGOLDM); S.p(px - 1, py, MGOLDM + 5); py--; if (hash(k, 81) < 0.5) px += hash(k, 82) < 0.7 ? -1 : 1; } S.f(cx + 8, 48, cx + 16, 58, (x, y) => S.g(x, y) >= 0 && (x - cx - 8) + (y - 48) * 0.9 > 7 + hash(y, 83) * 2 && x < cx + 15 ? -2 : -1); } // the split, and the shard gone from the lip
    S.edge(); HB.put(S, X - 36, GY - 55, false, 0.2);
    HB.put(obj(40, 12, R => { R.r(1, 4, 36, 5, MWOOD + 3); R.r(1, 4, 36, 1, MWOOD + 5); R.r(1, 8, 36, 1, MWOOD + 1); for (let x = 5; x < 36; x += 8) R.r(x, 5, 1, 3, MWOOD + 2); R.r(8, 3, 3, 7, MIRON + 3); R.r(8, 3, 3, 1, MIRON + 5); R.r(26, 3, 3, 7, MIRON + 3); R.r(26, 3, 3, 1, MIRON + 5); R.f(32, 0, 40, 12, (x, y) => R.g(x, y) >= 0 && x - y * 0.5 > 34 + hash(y, 84) * 2 ? -2 : -1); R.edge(); }), X - 64, GY - 10, false, -0.2); // its yoke
    HB.put(obj(10, 9, R => { R.ball(5, 5, 3.4, 3.4, MIRON); R.r(1, 2, 3, 2, MIRON + 3); R.f(0, 8, 10, 9, () => -2); R.edge(); }), X + 26, GY - 8); // and the clapper
    T.wins.forEach((wx, k) => { if (k % 3 === 0 && topEdge[wx] <= 0) { const c = hang('chand', wx + 46, 0, 26 + (k % 2) * 10, k); spots.push([wx + 46, c.len + 8, 20, 1]); } });
  }
  if (i === 2) for (const px of [465, 885]) { // two hooded bell-wardens of stone carry the vault
    const S = WPB(34, 118), fold = (x, y) => (x + round(sin(y * 0.06 + x * 0.3) * 1.5)) % 5;
    for (let y = 16; y < 106; y++) { const hw = y < 26 ? 8 + (y - 16) * 0.5 : 12 + (y > 80 ? (y - 80) * 0.12 : 0), x0 = round(17 - hw), x1 = round(17 + hw); for (let x = x0; x <= x1; x++) { const q = (x - x0) / (x1 - x0), f = fold(x, y); S.p(x, y, MSTONE + clamp((q < 0.14 ? 1 : q < 0.42 ? 2 : q < 0.64 ? 3 : q < 0.92 ? 4 : 3) + (y > 34 ? (f === 0 ? -1 : f === 1 ? 1 : 0) : 0), 1, 5)); } }
    S.ball(17, 11, 8, 10, MSTONE); S.e(17, 13, 4, 6, MSTONE); S.r(15, 16, 5, 3, MSTONE + 2); S.r(16, 16, 3, 1, MSTONE + 3); S.p(17, 18, MSTONE);
    for (const s of [-1, 1]) for (let t = 0; t < 14; t++) { S.r(17 + s * (12 - t * 0.7) - 1, 28 + t, 3, 2, MSTONE + (s > 0 ? 4 : 2)); S.p(17 + s * (12 - t * 0.7) - 1, 30 + t, MSTONE + 1); } // sleeves meeting at the chest
    S.r(13, 41, 9, 3, MSTONE + 5); S.r(13, 44, 9, 1, MSTONE + 1); S.r(16, 45, 3, 2, MGOLDM + 3); S.ball(17, 50, 4, 4, MGOLDM, 1, 4); S.r(12, 53, 11, 2, MGOLDM + 3); S.r(12, 53, 11, 1, MGOLDM + 4); S.r(17, 55, 1, 2, MIRON + 3);
    S.r(2, 106, 30, 12, MSTONE + 3); S.r(2, 106, 30, 1, MSTONE + 5); S.r(2, 112, 30, 1, MSTONE + 1); S.r(2, 107, 3, 11, MSTONE + 2); S.r(4, 0, 26, 5, MSTONE + 3); S.r(4, 0, 26, 1, MSTONE + 5); S.r(4, 4, 26, 1, MSTONE + 1);
    HB.put(S.edge(), px - 17, 79); F.eyes.push({ x: px, y: 93, p: px * 0.1 });
  }

  /* ----- the slots between windows and pillars ----- */
  for (const s of slots) { const x = s.x, k = s.kind;
    if (k === 'sconce') { const y = 150; HB.put(obj(15, 20, S => { S.r(6, 5, 3, 11, MIRON + 2); S.r(7, 4, 1, 13, MIRON + 3); S.r(4, 10, 7, 2, MIRON + 3); S.r(2, 6, 11, 1, MIRON + 4); S.p(12, 6, MIRON + 5); S.r(3, 7, 9, 1, MIRON + 3); S.r(4, 8, 7, 1, MIRON + 2); S.r(2, 3, 1, 3, MIRON + 3); S.r(12, 3, 1, 3, MIRON + 4); S.r(7, 17, 1, 2, MIRON + 3); S.r(5, 6, 5, 1, MFIRE + 2); S.edge(); }), x - 7, y - 6); F.sc.push({ x, y }); }
    else if (k === 'niche') { const yb = 168, v = s.n % 3;
      for (let yy = 0; yy < 38; yy++) { const hw = yy < 11 ? round(sqrt(1 - ((11 - yy) / 11) ** 2) * 11) : 11, y = yb - 38 + yy; if (hw < 1) { HB.r(x - 2, y, 4, 1, MSTONE + 4); continue; } HB.r(x - hw, y, hw * 2, 1, MWALL); HB.p(x - hw, y, MWALL + 2); if (yy > 10) HB.p(x - hw + 1, y, MWALL + 1); HB.p(x - hw - 1, y, MSTONE + 2); HB.p(x - hw - 2, y, MSTONE + 3); HB.p(x + hw, y, MSTONE + 4); HB.p(x + hw + 1, y, MSTONE + 3); if (yy < 11) { HB.p(x - hw - 1, y - 1, MSTONE + 3); HB.p(x + hw, y - 1, MSTONE + 4); } }
      HB.r(x - 2, yb - 41, 4, 4, MSTONE + 4); HB.r(x - 2, yb - 41, 4, 1, MSTONE + 5); HB.r(x - 2, yb - 38, 4, 1, MSTONE + 1); HB.r(x - 15, yb, 30, 3, MSTONE + 3); HB.r(x - 15, yb, 30, 1, MSTONE + 5); HB.r(x - 15, yb + 2, 30, 1, MSTONE + 1); HB.r(x - 13, yb + 3, 26, 1, MWALL); HB.p(x - 16, yb + 1, MSTONE); HB.p(x + 15, yb + 1, MSTONE);
      if (v === 0) { w_skull(HB, x - 10, yb - 8, 7, 0, 1); w_skull(HB, x + 4, yb - 8, 7, 1, 1); w_skull(HB, x - 3, yb - 8, 7); w_skull(HB, x - 7, yb - 15, 7, 1); w_skull(HB, x, yb - 15, 7, 0, 1); w_skull(HB, x - 4, yb - 22, 7); cand(x + 12, yb, 5); cand(x - 13, yb, 3); }
      else if (v === 1) { HB.put(obj(18, 36, S => { for (let a = 0; a < 6.3; a += 0.1) S.p(9 + cos(a) * 5.4, 6 + sin(a) * 5.4, MGOLDM + (cos(a) - sin(a) > 0.3 ? 4 : 2)); for (let y = 10; y < 32; y++) { const hw = y < 13 ? 3 + (y - 10) : 5 + (y - 13) * 0.08, x0 = round(9 - hw), x1 = round(9 + hw); for (let px = x0; px <= x1; px++) { const q = (px - x0) / (x1 - x0); S.p(px, y, MSTONE + (q < 0.2 ? 2 : q < 0.65 ? 3 : 4) - (y > 17 && (px === 7 || px === 11) ? 1 : 0)); } }
          S.l(4, 13, 8, 17, MSTONE + 2); S.l(14, 13, 10, 17, MSTONE + 5); S.r(8, 15, 3, 3, MSTONE + 5); S.r(8, 18, 3, 1, MSTONE + 1); S.s(WSAINT, 6, 3, MSTONE); S.r(3, 32, 13, 3, MSTONE + 3); S.r(3, 32, 13, 1, MSTONE + 5); S.r(3, 34, 13, 1, MSTONE + 1); S.edge(); }), x - 9, yb - 35); cand(x - 13, yb, 4); cand(x + 12, yb, 6); }
      else { F.eyes.push({ x, y: yb - 16, p: x * 0.37 }); HB.put(obj(24, 9, S => { w_bone(S, 2, 6, 12, 5); w_bone(S, 10, 7, 21, 6, 2); w_skull(S, 14, 0, 6, 1); S.f(0, 8, 24, 9, () => -2); S.edge(); }), x - 12, yb - 8); HB.l(x - 10, yb - 32, x - 2, yb - 24, MIRON + 3); HB.l(x - 10, yb - 25, x - 5, yb - 33, MIRON + 3); HB.l(x - 9, yb - 28, x - 4, yb - 27, MIRON + 4); }
      if (v < 2) glow(x, yb - 6, 22, 0.35); }
    else if (k === 'cage' || k === 'chain') { const y0 = max(0, topEdge[x] + 2), len = k === 'cage' ? 46 + floor(hash(x, 3) * 30) - (i === 2 ? 14 : 0) : 56 + floor(hash(x, 4) * 40), meat = hash(x, 12) < 0.6; if (y0 > 0) { HB.r(x - 8, y0 + 1, 12, 3, MIRON + 2); HB.r(x - 8, y0 + 1, 12, 1, MIRON + 4); HB.r(x - 9, y0, 2, 9, MIRON + 1); HB.p(x + 3, y0 + 1, MIRON + 5); }
      hang(k, x, y0 + (y0 > 0 ? 3 : 0), len, s.n, { meat }); if (k === 'cage' || meat) { drip(x, y0 + len + (k === 'cage' ? 28 : 22), '#c8141e', 1.5, 5); pool(x, 9); }
      if (k === 'chain') hang('chain', x + 13, y0 + (y0 > 0 ? 3 : 0), len - 22, s.n + 1, {}); }
    else if (k === 'impale') { const ln = s.n % 2 ? 0.05 : -0.05; HB.put(obj(26, 66, S => { S.r(12, 0, 2, 66, MWOOD + 2); S.r(13, 2, 1, 64, MWOOD + 4); S.p(12, 0, -1); S.p(12, 1, -1); S.r(12, 2, 2, 20, MBLO + 2); S.r(13, 3, 1, 12, MBLO + 3); for (let y = 30; y < 62; y += 9) S.p(12, y, MWOOD + 1);
        w_skeleton(S, 13, 8, { tilt: s.n & 1 ? 1 : -1, seed: s.n + 2, noR: s.n % 3 === 1, cutL: s.n % 4 === 2 }); S.r(13, 3, 1, 5, MWOOD + 4); S.r(13, 17, 1, 14, MWOOD + 3); S.r(12, 30, 2, 3, MBLO + 3); S.r(12, 54, 2, 12, MBLO + 1); S.edge(); }), x - 13 - (ln > 0 ? 3 : 0), GY - 66, false, ln);
      pool(x, 15); if (s.n % 3 === 0) drip(x + 3, GY - 22, '#c8141e', 2, 6); perch.push([x + (ln > 0 ? 3 : -3), GY - 67]); }
    else if (k === 'sarc') { const open = s.n % 2 === 0; HB.put(obj(52, 30, S => { S.r(3, 25, 46, 4, MSTONE + 2); S.r(3, 25, 46, 1, MSTONE + 4); S.r(5, 13, 42, 12, MSTONE + 3); S.r(5, 13, 3, 12, MSTONE + 2); S.r(44, 13, 3, 12, MSTONE + 4);
        for (let q = 9; q < 42; q += 7) { S.r(q, 16, 4, 8, MSTONE); S.p(q + 1, 15, MSTONE); S.p(q + 2, 15, MSTONE); S.r(q + 4, 16, 1, 8, MSTONE + 4); S.p(q + 1, 20, MSTONE + 2); S.p(q + 2, 19, MSTONE + 2); }
        const lx = open ? 5 : 0; S.r(3 + lx, 9, 46, 4, MSTONE + 3); S.r(3 + lx, 9, 46, 1, MSTONE + 5); S.r(3 + lx, 12, 46, 1, MSTONE + 1); if (open) S.r(5, 12, 5, 2, MSTONE);
        for (let px = 8; px < 44; px++) { const hh = px < 12 ? 2 + (px - 8) * 0.5 : px > 36 ? 4 : px > 20 && px < 27 ? 5 : 4; S.r(px + lx, 9 - round(hh), 1, round(hh), MSTONE + 3); S.p(px + lx, 9 - round(hh), MSTONE + 5); S.p(px + lx, 8, MSTONE + 2); } // the effigy: feet, folded hands, head on a pillow
        S.ball(41 + lx, 4, 3, 3, MSTONE); S.r(37 + lx, 7, 9, 2, MSTONE + 2); S.r(37 + lx, 7, 9, 1, MSTONE + 4); S.p(40 + lx, 4, MSTONE); S.p(42 + lx, 4, MSTONE); S.r(8 + lx, 5, 2, 3, MSTONE + 4); S.edge(); }), x - 26, GY - 29);
      if (!open) { cand(x - 24, GY - 4, 4); cand(x + 22, GY - 4, 3); glow(x, GY - 16, 22, 0.3); } else F.eyes.push({ x: x - 19, y: GY - 16, p: x * 0.2 }); }
    else if (k === 'post') { HB.put(obj(24, 72, S => { S.cyl(4, 8, 3, 62, MWOOD); for (let y = 18; y < 66; y += 11) S.r(4, y, 3, 1, MWOOD + 1); S.r(2, 66, 7, 4, MSTONE + 3); S.r(2, 66, 7, 1, MSTONE + 5); S.r(1, 69, 9, 2, MSTONE + 2); for (let a = 0; a < 3.2; a += 0.15) S.p(10 - cos(a) * 5, 8 - sin(a) * 5, MIRON + (a > 1.3 ? 4 : 2)); S.r(4, 5, 3, 4, MIRON + 3); S.r(15, 8, 1, 3, MIRON + 4);
        S.r(13, 11, 5, 1, MIRON + 4); S.r(12, 12, 7, 1, MIRON + 3); S.p(18, 12, MIRON + 5); S.r(12, 13, 7, 9, MFIRE + 2); S.r(13, 14, 5, 7, MFIRE + 3); S.r(12, 13, 1, 9, MIRON + 2); S.r(18, 13, 1, 9, MIRON + 4); S.r(15, 13, 1, 9, MIRON + 2); S.r(11, 22, 9, 2, MIRON + 3); S.r(11, 22, 9, 1, MIRON + 5); S.r(15, 24, 1, 2, MIRON + 3); S.edge(); }), x - 5, GY - 70); F.sc.push({ x: x + 10, y: GY - 50, lan: 1 }); }
    else if (k === 'gibbet') { const d = s.n % 2 ? 1 : -1; HB.put(obj(40, 112, S => { S.cyl(18, 4, 4, 106, MWOOD); for (let y = 16; y < 104; y += 17) S.r(18, y, 4, 1, MWOOD + 1); S.r(8, 6, 32, 4, MWOOD + 3); S.r(8, 6, 32, 1, MWOOD + 5); S.r(8, 9, 32, 1, MWOOD + 1); for (let t = 0; t < 14; t++) S.r(22 + t, 24 - t, 2, 2, MWOOD + (t & 1 ? 3 : 4)); S.r(17, 4, 6, 3, MIRON + 3); S.r(17, 4, 6, 1, MIRON + 5); S.r(35, 5, 2, 6, MIRON + 3); S.r(15, 106, 10, 5, MSTONE + 3); S.r(15, 106, 10, 1, MSTONE + 5); S.edge(); }), d > 0 ? x - 20 : x - 20, GY - 111, d < 0);
      const hx = x + d * 16; hang(s.n % 3 === 0 ? 'cage' : s.n % 3 === 1 ? 'hanged' : 'skel', hx, GY - 101, 12 + floor(hash(x, 3) * 10), s.n + 5); drip(hx, GY - 46, '#c8141e', 2, 6); pool(hx, 13); perch.push([x - d * 8, GY - 107]); }
    else if (k === 'cairn') { HB.put(obj(26, 18, S => { for (const [bx, by, rx, ry] of [[6, 14, 5, 3], [15, 14, 6, 3.4], [22, 15, 3.4, 2.6], [10, 9, 5, 3], [18, 9, 4, 2.6], [14, 5, 4, 2.4]]) { S.ball(bx, by, rx, ry, MSTONE); S.p(bx - rx, by + 1, MSTONE); } S.f(0, 17, 26, 18, () => -2); S.edge(); }), x - 13, GY - 17); w_skull(HB, x - 2, GY - 23, 7); cand(x - 11, GY, 4); cand(x + 9, GY, 3); glow(x, GY - 8, 22, 0.4); }
    else if (k === 'web') { web(x - 14, 136, 1, 22); web(x + 14, 136, -1, 18); HB.r(x - 3, 149, 2, 2, MIRON); HB.p(x - 4, 148, MIRON + 1); HB.p(x - 1, 148, MIRON + 1); } }

  /* ----- ground dressing: growth, flowers, bones, graves, candles ----- */
  for (let k = 0; k < L / (i === 0 ? 5 : 16); k++) { const x = floor(hash(k, 60 + i) * L), h = 2 + floor(hash(k, 61) * (i === 0 ? 8 : 4)), l = C.lv(x, GY - 2); for (let q = 0; q < 3; q++) HB.l(x + q, GY - 1, x + q + (q - 1) * 2, GY - h + abs(q - 1), MMOSS + (q === 2 ? 3 + min(1, l) : q ? 2 : 1 + min(1, l))); }
  for (let k = 0; k < L / 24; k++) { const x = floor(hash(k, 70 + i) * L), y = GY - 3 - floor(hash(k, 71) * 4); HB.r(x, y + 1, 1, GY - y - 1, MMOSS + 2); HB.r(x - 1, y, 3, 1, MBLO + 4); HB.r(x, y - 1, 1, 3, MBLO + 4); HB.p(x, y, MGOLDM + 5); HB.p(x + 1, y - 1, MBLO + 5); }
  for (let k = 0; k < L / 100; k++) { const x = 60 + floor(hash(k, 80 + i) * (L - 120)); if (!lightAt(x) && !res(x)) bonePile(x, floor(hash(x, 1) * 16)); }
  for (let x = 12; x < L; x += 24) if (i > 0 && hash(x, 9) < 0.55) { w_skull(HB, x - 3, GY + 15, 7, hash(x, 8) < 0.5, 1); if (hash(x, 19) < 0.3) F.eyes.push({ x: x + 1, y: GY + 18, p: x * 0.11 }); }
  if (i === 0) for (let k = 0; k < L / 60; k++) { const x = 20 + floor(hash(k, 83) * (L - 40)), y = GY + 12 + floor(hash(k, 84) * 22); if (hash(k, 85) < 0.5) w_skull(HB, x, y, hash(k, 86) < 0.5 ? 7 : 6, k & 1, 1); else HB.put(obj(16, 6, S => { w_bone(S, 2, 3, 13, 2 + (k & 1), 2); S.edge(); }), x, y); for (let t = 0; t < 10 + hash(k, 87) * 18; t++) HB.p(x + 30 + round(sin(t * 0.4 + k) * 2), GY + 6 + t, MEARTH + (t & 3 ? 3 : 4)); } // what lies under the heath, and roots
  for (let k = 0; k < L / 130; k++) { const x = 70 + floor(hash(k, 85 + i) * (L - 180)), w = 9 + floor(hash(k, 86) * 14), m = i === 1 ? MBLO : i === 0 ? MSTONE : MGLS; HB.r(x, GY, w, 1, m + 3); HB.r(x + 2, GY + 1, w - 4, 1, m + 2); HB.r(x + 1, GY, 2, 1, m + 5); HB.p(x + w - 3, GY, m + 4); }
  for (let k = 0; k < L / (i === 0 ? 95 : 150); k++) { const x = 80 + floor(hash(k, 90 + i) * (L - 200)), w = 9 + floor(hash(k, 91) * 6), h = 14 + floor(hash(k, 92) * (i === 0 ? 20 : 11)), kind = floor(hash(k, 94 + i) * 5), ln = (hash(k, 93) - 0.5) * 0.3; if (lightAt(x) || res(x)) continue;
    const S = w_grave(kind, kind === 1 || kind === 2 ? w + 4 : w, kind === 4 ? h * 0.8 | 0 : h, k * 13 + i); HB.put(S, x - (S.w >> 1), GY - S.h + 2, false, ln); perch.push([x + round(ln * h) + 1, GY - S.h + 3]); if (hash(k, 95) < 0.4) { HB.r(x - 8, GY - 1, 5, 1, MEARTH + 3); HB.r(x - 7, GY - 2, 3, 1, MEARTH + 4); } }
  for (let x = 150; x < L - 130; x += 120 + floor(hash(x, 14) * 90)) { if (lightAt(x) || res(x) || slots.some(s => abs(s.x - x) < 26 && (s.kind === 'impale' || s.kind === 'sarc' || s.kind === 'cairn'))) continue; const n = 3 + floor(hash(x, 15) * 3); HB.r(x - 6, GY - 1, 6 + n * 4, 1, MWAX + 2); HB.r(x - 4, GY - 1, 3, 1, MWAX + 3); for (let q = 0; q < n; q++) cand(x - 4 + q * 4 + (q % 2), GY, 2 + floor(hash(x, q) * 6)); glow(x + n, GY - 6, 24, 0.4); }
  /* braziers under the fires, and the gate out */
  for (const [bx] of T.lights) HB.put(obj(21, 22, S => { S.r(2, 3, 17, 1, MIRON + 4); S.p(18, 3, MIRON + 5); S.r(3, 4, 15, 1, MIRON + 3); S.r(4, 5, 13, 2, MIRON + 2); for (let q = 5; q < 16; q += 3) S.r(q, 5, 1, 2, MFIRE + 2); S.r(6, 7, 9, 1, MIRON + 2); S.r(8, 8, 5, 1, MIRON + 1); S.r(4, 2, 13, 1, MFIRE + 1); S.p(7, 2, MFIRE + 3); S.p(12, 2, MFIRE + 3);
    S.r(9, 9, 3, 4, MIRON + 2); S.r(10, 9, 1, 4, MIRON + 4); S.r(8, 11, 5, 1, MIRON + 3); S.l(10, 13, 4, 20, MIRON + 2); S.l(10, 13, 16, 20, MIRON + 4); S.r(10, 13, 1, 8, MIRON + 3); S.r(6, 17, 9, 1, MIRON + 2); S.r(3, 20, 3, 1, MIRON + 3); S.r(15, 20, 3, 1, MIRON + 4); S.edge(); }), bx - 10, 193);
  { const gx = L - 46; for (let y = 0; y < 78; y++) { const hw = y < 22 ? round(sqrt(max(0, 400 - (20 - min(20, y)) ** 2)) * 0.9) : 18, yy = GY - 78 + y, jt = y > 20 && y % 9 === 0; if (y < 2) { HB.r(gx - hw - 5, yy, hw * 2 + 10, 1, MSTONE); continue; }
      HB.r(gx - hw - 5, yy, 5, 1, MSTONE + (jt ? 1 : 2)); HB.r(gx + hw, yy, 5, 1, MSTONE + (jt ? 1 : 4)); HB.p(gx - hw - 6, yy, MSTONE); HB.p(gx + hw + 5, yy, MSTONE); HB.p(gx + hw + 4, yy, MSTONE + 5); HB.p(gx - hw - 5, yy, MSTONE + 3); HB.r(gx - hw, yy, hw * 2, 1, MWALL); HB.p(gx - hw, yy, MWALL + 2); HB.p(gx - hw + 1, yy, MWALL + 1);
      if (y < 22) for (let px = gx - hw - 5; px < gx + hw + 5; px++) if (HB.g(px, yy - 1) !== MWALL && abs(px - gx) < hw + 5 && hypot(px - gx, (y - 20) / 0.9) > 19.5) HB.p(px, yy, MSTONE + (px > gx ? 4 : (px + y) % 9 === 0 ? 1 : 3)); }
    HB.r(gx - 6, GY - 90, 13, 13, MSTONE + 3); HB.r(gx - 6, GY - 90, 13, 1, MSTONE + 5); HB.r(gx - 7, GY - 90, 1, 13, MSTONE); HB.r(gx + 7, GY - 90, 1, 13, MSTONE); HB.r(gx - 6, GY - 78, 13, 1, MSTONE + 1); w_skull(HB, gx - 4, GY - 88, 9);
    HB.r(gx - 27, GY - 3, 54, 3, MSTONE + 3); HB.r(gx - 27, GY - 3, 54, 1, MSTONE + 5); HB.r(gx - 28, GY - 3, 1, 3, MSTONE); HB.r(gx + 27, GY - 3, 1, 3, MSTONE); F.eyes.push({ x: gx - 6, y: GY - 34, p: 1.7 }, { x: gx + 8, y: GY - 22, p: 4.1 }); }
  if (i === 2) for (const wx of T.wins) for (const sg of [-1, 1]) for (let r = 0; r < 3; r++) { const x = wx + sg * 62, y = 61 + r * 20, h = hash(wx + sg, r); if (x < 30 || x > L - 30) continue; // what lies in the burial slots
    if (h < 0.36) HB.put(obj(40, 12, S => { w_skull(S, 1, 2, 6, 1); S.r(8, 8, 26, 1, MBONE + 2); for (let q = 0; q < 5; q++) { S.r(10 + q * 2, 5, 1, 3, MBONE + 3); S.p(10 + q * 2, 4, MBONE + 4); } w_bone(S, 22, 7, 36, 8, 2); w_bone(S, 21, 9, 34, 9, 2); S.r(19, 6, 3, 2, MBONE + 3); S.f(0, 10, 40, 12, () => -2); S.edge(MWALL); }), x - 19, y + 3);
    else if (h < 0.58) { w_skull(HB, x - 12, y + 5, 7, 0, 1); w_skull(HB, x - 5, y + 5, 7, 1); w_skull(HB, x - 9, y - 1, 6, 0, 1); w_skull(HB, x + 3, y + 5, 7, 0, 1); cand(x + 13, y + 13, 4); glow(x + 13, y + 6, 14, 0.25); }
    else if (h < 0.74) HB.put(obj(34, 11, S => { S.r(1, 3, 32, 7, MWOOD + 2); S.r(1, 3, 32, 1, MWOOD + 4); S.r(1, 9, 32, 1, MWOOD + 1); for (const q of [6, 16, 26]) { S.r(q, 3, 2, 7, MIRON + 2); S.p(q, 4, MIRON + 5); } S.r(29, 5, 3, 3, MGOLDM + 3); S.edge(MWALL); }), x - 17, y + 3);
    else if (h < 0.86) F.eyes.push({ x: x + round((h - 0.8) * 100), y: y + 7, p: h * 40 }); }
}

/* ---------- breakable props and platform slabs, baked as sprites ---------- */
function bProps(i) {
  const fin = S => { S.edge(); S.f(0, S.h - 1, S.w, S.h, () => -2); return S.cv(); }, rub = (S, x0, x1, yb, m, sd) => { for (let x = x0; x < x1; x++) { const hh = 2 + floor(hash(x, sd) * 7); S.r(x, yb - hh, 1, hh, m + (x > (x0 + x1) / 2 + 2 ? 4 : hash(x, sd + 1) < 0.4 ? 2 : 3)); } };
  const P = {};
  { const S = WPB(16, 19); S.ball(8, 10, 5, 5.5, MSTONE); S.r(6, 3, 5, 2, MSTONE + 3); S.r(9, 3, 2, 2, MSTONE + 4); S.r(5, 2, 7, 1, MSTONE + 4); S.p(11, 2, MSTONE + 5); S.r(6, 16, 5, 1, MSTONE + 2); S.r(5, 17, 7, 1, MSTONE + 3); S.p(11, 17, MSTONE + 4); S.r(3, 9, 11, 1, MGOLDM + 3); S.r(9, 9, 3, 1, MGOLDM + 5); S.r(4, 10, 9, 1, MSTONE + 1); S.r(2, 6, 1, 4, MSTONE + 2); S.p(3, 5, MSTONE + 2); S.r(14, 6, 1, 4, MSTONE + 4); S.p(13, 5, MSTONE + 4); for (let k = 5; k < 12; k += 2) S.p(k, 12, MSTONE + 1);
    const D = WPB(16, 8); D.r(2, 5, 11, 1, MSTONE + 2); D.r(3, 3, 3, 3, MSTONE + 3); D.p(4, 2, MSTONE + 4); D.r(8, 2, 4, 4, MSTONE + 3); D.p(11, 1, MSTONE + 5); D.r(9, 3, 2, 1, MSTONE + 1); D.p(13, 5, MGOLDM + 5); D.p(6, 5, MGOLDM + 4); P.urn = { a: fin(S), d: fin(D) }; }
  { const S = WPB(20, 40), D = WPB(20, 14); for (let y = 0; y < 37; y++) { const w = round(y < 9 ? 8 + y * 0.7 : 14 - (y - 9) * 0.15), x0 = 9 - (w >> 1), band = y === 6 || y === 22 || y === 32; for (let x = 0; x < w; x++) { const q = x / (w - 1); S.p(x0 + x, 1 + y, band ? MIRON + (q > 0.6 ? 4 : 2) : MWOOD + (x0 + x === 7 || x0 + x === 11 ? 1 : q < 0.2 ? 2 : q < 0.7 ? 3 : 4)); } if (band) { S.p(x0 + 1, 1 + y, MIRON + 5); S.p(x0 + w - 2, 1 + y, MIRON + 5); } }
    S.r(4, 1, 9, 1, MWOOD + 5); S.r(8, 10, 2, 13, MGOLDM + 3); S.r(9, 10, 1, 13, MGOLDM + 5); S.r(5, 14, 8, 2, MGOLDM + 3); S.r(5, 14, 8, 1, MGOLDM + 5); S.r(7, 28, 4, 4, MWOOD); S.r(8, 29, 2, 2, MGOLDM + 4); S.r(15, 12, 1, 18, MWOOD); S.r(16, 19, 2, 1, MBONE + 4); S.r(17, 20, 1, 3, MBONE + 3); S.p(18, 22, MBONE + 4); S.p(16, 21, MBONE + 2);
    rub(D, 2, 17, 12, MWOOD, 5); D.r(1, 11, 17, 1, MWOOD + 2); w_bone(D, 5, 10, 13, 9); w_skull(D, 11, 5, 6); D.p(3, 11, MGOLDM + 5); P.coffin = { a: fin(S), d: fin(D) }; }
  { const S = WPB(30, 56), D = WPB(30, 22), base = B => { const o = B.h - 11; B.r(4, o, 22, 9, MSTONE + 3); B.r(4, o, 22, 1, MSTONE + 5); B.r(4, o + 1, 2, 8, MSTONE + 2); B.r(22, o + 1, 4, 8, MSTONE + 4); B.r(3, o + 7, 24, 2, MSTONE + 2); B.r(3, o + 7, 24, 1, MSTONE + 4); B.r(10, o + 2, 10, 4, MSTONE); B.r(11, o + 3, 8, 1, MGOLDM + 3); B.p(18, o + 3, MGOLDM + 5); };
    for (const s of [-1, 1]) for (let y = 0; y < 24; y++) { const ww = max(1, round(8 - abs(y - 7) * 0.45)), x0 = s < 0 ? 11 - ww : 19; for (let x = 0; x < ww; x++) S.p(x0 + x, 6 + y, MSTONE + (y % 4 === 3 ? 1 : s > 0 ? (x === ww - 1 ? 5 : 4) : (x === 0 ? 3 : 2))); } // wings, feather by feather
    for (let y = 0; y < 32; y++) { const w = round(y < 5 ? 7 + y * 0.6 : 10 + y * 0.12), x0 = 15 - (w >> 1); for (let x = 0; x < w; x++) { const q = x / (w - 1); S.p(x0 + x, 13 + y, MSTONE + (q < 0.2 ? 2 : q < 0.66 ? 3 : 4) - (y > 8 && (x === 2 || x === w - 3) ? 1 : 0)); } }
    S.s(WSAINT, 12, 6, MSTONE); S.l(9, 17, 13, 22, MSTONE + 2); S.l(21, 17, 17, 22, MSTONE + 5); S.r(13, 21, 5, 3, MSTONE + 5); S.r(13, 24, 5, 1, MSTONE + 1); S.r(11, 25, 9, 1, MSTONE + 5); S.r(15, 24, 1, 21, MSTONE + 5); S.r(16, 26, 1, 19, MSTONE + 2); base(S); base(D); rub(D, 9, 21, 11, MSTONE, 7); D.r(5, 9, 4, 2, MSTONE + 3); D.p(8, 8, MSTONE + 5);
    P.statue = { a: fin(S), d: fin(D) }; }
  { const S = WPB(26, 104), D = WPB(26, 30), base = B => { const o = B.h - 10; B.r(3, o + 2, 20, 6, MSTONE + 3); B.r(3, o + 2, 20, 1, MSTONE + 5); B.r(3, o + 3, 2, 5, MSTONE + 2); B.r(19, o + 3, 4, 5, MSTONE + 4); B.r(5, o, 16, 2, MSTONE + 3); B.r(5, o, 16, 1, MSTONE + 4); B.r(2, o + 7, 22, 1, MSTONE + 2); };
    S.cyl(7, 10, 12, 86, MSTONE); for (const x of [9, 12, 15]) S.r(x, 12, 1, 82, MSTONE + (x < 12 ? 1 : x < 15 ? 2 : 3)); for (const y of [40, 68]) { S.r(6, y, 14, 3, MSTONE + 3); S.r(6, y, 14, 1, MSTONE + 5); S.r(6, y + 2, 14, 1, MSTONE + 1); S.r(15, y + 1, 4, 1, MSTONE + 4); }
    S.r(5, 8, 16, 2, MSTONE + 3); S.r(3, 3, 20, 5, MSTONE + 3); S.r(3, 3, 20, 1, MSTONE + 5); S.r(17, 4, 6, 4, MSTONE + 4); S.r(3, 4, 3, 4, MSTONE + 2); S.r(2, 1, 22, 2, MSTONE + 4); S.r(2, 1, 22, 1, MSTONE + 5); S.r(10, 5, 6, 2, MSTONE); S.r(11, 5, 4, 1, MGOLDM + 3); S.e(4, 6, 1.5, 1.5, MSTONE + 1); S.e(21, 6, 1.5, 1.5, MSTONE + 2);
    base(S); base(D); for (let x = 7; x < 19; x++) { const hh = 5 + floor(hash(x, 9) * 14), q = (x - 7) / 11; D.r(x, 20 - hh, 1, hh, MSTONE + (q < 0.16 ? 1 : q < 0.42 ? 2 : q < 0.64 ? 3 : 4)); D.p(x, 20 - hh, MSTONE + 5); } P.pillar = { a: fin(S), d: fin(D) }; }
  return P;
}
function bPlat(q, i) {
  const w = q.w, S = WPB(w + 2, 22);
  for (let x = 0; x < w; x++) { const jt = hash(floor(x / 3) + q.x, 5) < 0.14 && x % 3 === 0 && x > 2 && x < w - 3; S.p(x + 1, 0, MSTONE + 5); S.p(x + 1, 1, MSTONE + 4); S.r(x + 1, 2, 1, 3, MSTONE + (jt ? 1 : x > w - 4 ? 4 : 3)); S.p(x + 1, 5, MSTONE + 1); if (x % 9 > 2 && x % 9 < 6) S.r(x + 1, 6, 1, 2 + ((x * 7) % 3), MSTONE + (x % 9 === 5 ? 3 : 2)); }
  S.r(0, 0, 1, 6, MSTONE); S.r(w + 1, 0, 1, 6, MSTONE); for (const sx of [3, w - 4]) { S.r(sx, 0, 3, 2, MIRON + 3); S.p(sx + 2, 0, MIRON + 5); S.p(sx + 1, 1, MIRON); }
  for (let k = 0; k < 2 + w / 22; k++) { const x = 3 + floor(hash(q.x, k + 20) * (w - 5)), ln = 3 + floor(hash(k, q.x + 21) ** 2 * 13); S.r(x - 1, 0, 3, 1, MBLO + 3); S.r(x, 1, 1, ln, MBLO + 2); S.r(x, 1, 1, min(3, ln), MBLO + 3); S.p(x, 1 + ln, MBLO + 4); if (k === 0) S.r(x + 1, 1, 1, ln >> 1, MBLO + 1); }
  if (i === 0) for (let x = 2; x < w - 1; x++) if (hash(x, q.x + 30) < 0.3) { S.p(x, 0, MMOSS + 4); if (hash(x, q.x) < 0.4) S.r(x, 1, 1, 1 + floor(hash(x, 31) * 3), MMOSS + 2); }
  return S.cv();
}

function buildAct(i) {
  act = i; T = ACTS[i]; L = T.len; ACC = []; buildPal(i);
  const hasW = T.wins.length > 0, goldC = i !== 1, DC = ['#9cc8c0', '#c8141e', '#96d0e6'][i];
  const F = { cand: [], gl: [], sc: [], cages: [], crows: [], rats: [], eyes: [], drips: [], drops: [], wisps: [], mist: [], ratT: 3, lp: 0, bolt: null, wisp: null, ps: new Map(), spr: {} };

  /* ---- layout first: platforms in hop-able groups, traps, so the decoration can react to them ---- */
  soak = new Float32Array(L); mists = []; beams = []; plats = []; traps = []; rocks = []; rockT = 5;
  { let x = 290; const add = (px, hi, w) => { if (px < L - 175) plats.push({ x: round(px), y: hi ? GY - 86 : GY - 44, w }); };
    while (x < L - 220) { const r = random(), w0 = 44 + floor(random() * 22);
      if (r < 0.28) { add(x, 0, w0 + 8); x += rnd(150, 200); }
      else if (r < 0.6) { add(x, 0, w0); add(x + rnd(56, 72), 1, 40); x += rnd(190, 240); }
      else if (r < 0.84) { const s = rnd(58, 68); add(x, 0, w0); add(x + s, 1, 44); add(x + s * 2, 0, w0); x += s * 2 + rnd(130, 170); }
      else { const s = rnd(56, 66), s2 = rnd(70, 82); add(x, 0, w0); add(x + s, 1, 38); add(x + s + s2, 1, 38); add(x + s * 2 + s2, 0, w0); x += s * 2 + s2 + rnd(130, 170); } } }
  for (let x = 380; x < L - 160; x += rnd(190, 300)) { let tx = round(x); if (T.lights.some(l => abs(l[0] - tx) < 28)) tx += 44; const type = random() < 0.35 ? 'thorn' : 'spike'; traps.push({ x: tx, type, ph: 0, t: 0 }); if (type === 'spike' && random() < 0.25 && tx + 30 < L - 160) traps.push({ x: tx + 30, type: 'spike', ph: 0, t: 0 }); }
  const landY = (x, y0) => { let ye = GY; for (const q of plats) if (abs(x - q.x) < q.w / 2 && q.y > y0 && q.y < ye) ye = q.y; return ye; };

  /* ---- the layers behind ---- */
  sky = bSky(i); if (sky) { far = bFar(i); mid = bMid(i); } else far = mid = mk(2, 2);

  /* ---- playfield wall: where it stands, its pillars, its windows, and the free slots between them ---- */
  topEdge = new Float32Array(L);
  for (let x = 0; x < L; x++) { let k = T.ruin ? 1 - clamp((fbm(x * 0.007, 5) - 0.42) * 5, 0, 1) * 0.86 : T.ruinFrom ? clamp((x - T.ruinFrom) / 330, 0, 1) ** 1.3 * 0.72 : 0; topEdge[x] = k <= 0 ? -5 : min(GY, floor((k * 208 + (fbm(x * 0.05, 2) - 0.5) * 50 * k) / 12) * 12 + (hash(floor(x / 9), 5) < 0.5 ? 0 : 6)); }
  const wall = (x, y) => x >= 2 && x < L - 2 && topEdge[floor(x)] <= y && topEdge[floor(x) - 2] <= y && topEdge[floor(x) + 2] <= y;
  const PILS = []; if (hasW) { PILS.push(T.wins[0] - 105); for (const wx of T.wins) PILS.push(wx + 105); } else for (let x = 35; x < L; x += 210) PILS.push(x + floor(hash(x, 8) * 60));
  const RES = i === 0 ? [[392, 472], [706, 846], [1040, 1196], [1370, 1414]] : i === 1 ? [[640, 770]] : [];
  if (i === 0) for (const [a, b] of [RES[1], RES[2]]) for (let x = a + 4; x < b - 4; x++) topEdge[x] = GY; // the fallen head and the aqueduct stand free of the wall
  const HOLES = [], ROSE = i === 1 ? { 2: 1, 5: 1 } : {}, nw = x => { let b = 999; for (const cx of T.wins) if (abs(x - cx) < abs(b)) b = x - cx; return b; };
  if (i === 0) for (let x = 60; x < L - 90; x += 12) { let ok = !PILS.some(p => abs(p - x) < 30) && !HOLES.some(h => abs(h - x) < 90); for (let d = -18; d <= 18 && ok; d += 3) if (topEdge[x + d] > 44) ok = false; if (ok) HOLES.push(x); }
  const slots = [], KIND = [['sconce', 'impale', 'niche', 'sconce', 'cage', 'niche', 'sconce', 'web'], ['sconce', 'cage', 'niche', 'impale', 'sconce', 'chain', 'niche', 'sconce'], ['sconce', 'sarc', 'niche', 'sconce', 'chain', 'sarc', 'niche', 'cage']][i];
  { const xs = []; if (hasW) for (const wx of T.wins) xs.push(wx - 61, wx + 61); else for (let x = 96; x < L - 120; x += 84 + floor(hash(x, 3) * 40)) if (!PILS.some(p => abs(p - x) < 30)) xs.push(x);
    xs.forEach((x, n) => { if (x < 40 || x > L - 112 || HOLES.some(h => abs(h - x) < 28)) return; let kind = KIND[n % 8]; const nearL = d => T.lights.some(l => abs(l[0] - x) < d);
      if (RES.some(r => x > r[0] - 18 && x < r[1] + 18)) return;
      if (kind === 'sconce' && nearL(40)) kind = 'niche'; if (kind === 'sconce' && !wall(x, 126)) kind = i === 0 ? 'post' : 'niche'; if (kind === 'niche' && !wall(x, 116)) kind = i === 0 ? 'cairn' : 'impale'; if ((kind === 'cage' || kind === 'chain') && !wall(x, 44)) kind = i === 0 ? 'gibbet' : 'impale'; if (kind === 'web' && !wall(x, 150)) kind = i === 0 ? 'cairn' : 'impale'; if (kind !== 'sconce' && kind !== 'niche' && kind !== 'web' && kind !== 'cage' && kind !== 'chain' && nearL(30)) return;
      slots.push({ x, kind, n }); if (kind === 'sconce') ACC.push([x, 146, 30, 0.75]); if (kind === 'post') ACC.push([x + 10, GY - 50, 34, 0.8]); }); }
  const HB = WPB(L, H), spots = [], perch = [], C = { i, HB, F, wall, PILS, slots, landY, spots, perch, HOLES, ROSE, nw, RES };
  bWall(C); bDecor(C);

  /* ---- accent light baked into the stone: a hard-edged pool of the accent colour round every flame ---- */
  { const VM = new Uint8Array(L * H), st = (sx, sy, r, v) => { for (let y = max(0, floor(sy - r)); y < min(H, sy + r); y++) for (let x = max(0, floor(sx - r)); x < min(L, sx + r); x++) { const d = hypot(x - sx, (y - sy) * 1.15); if (d < r - 2 || (d < r && (x + y) & 1)) VM[y * L + x] = v; } };
    for (const [ax, ay, r] of ACC) st(ax, ay, r * 1.4, 1); for (const s of spots) st(s[0], s[1], s[2], s[3]);
    hall = mk(L, H); hc = hall.getContext('2d'); const im = hc.createImageData(L, H), u = new Uint32Array(im.data.buffer), d = HB.d; for (let k = 0; k < d.length; k++) if (d[k] >= 0) u[k] = WCU[d[k] + VM[k] * MNCOL]; hc.putImageData(im, 0, 0); }
  fore = bFore(i);

  /* ---- breakable props ---- */
  props = []; for (let x = 230; x < L - 120; x += rnd(70, 130)) { if (T.lights.some(l => abs(l[0] - x) < 26) || traps.some(t => abs(t.x - x) < 20)) continue; const r = random(), type = r < 0.4 ? 'urn' : r < (i === 2 ? 0.72 : 0.62) ? 'coffin' : r < 0.87 ? 'statue' : 'pillar', P = PDEF[type]; props.push({ x: round(x), type, hp: P.hp, max: P.hp, w: P.w, h: P.h }); }
  F.pspr = bProps(i); for (const q of plats) F.ps.set(q, bPlat(q, i));
  fog = paint(512, 90, (x, y) => { const v = fbm(x * 0.03, y * 0.09) * 0.6 + fbm((512 - x) * 0.03, y * 0.09 + 7) * 0.6 * (x / 512) + fbm(x * 0.03 + 16, y * 0.09) * 0.6 * (1 - x / 512) - 0.62; return v * (1 - abs(y - 45) / 45) > 0.03 ? 0.5 : -1; }, T.fogc);

  /* ---- living things ---- */
  { const lg = { e: MFIRE + 3, b: MBONE + 2, B: MBONE + 3, f: MBONE + 1 }, two = (rows, m) => [0, 1].map(fl => { const S = WPB(rows[0].length, rows.length); S.s(rows, 0, 0, m, lg, fl); return S.cv(); });
    for (const k in WCROW) F.spr[k] = two(WCROW[k], MIRON); F.spr.rat = WRAT.map(r => two(r, MRAG)); }
  F.wisp = paint(120, 30, (x, y) => { const dx = (x - 60) / 60, dy = (y - 15) / 15, v = fbm(x * 0.06 + i * 3, y * 0.16) * 1.3 - (dx * dx + dy * dy) * 0.9 - 0.3; return v > 0.04 ? (v > 0.22 ? 0.95 : 0.5) : -1; }, T.fogc);
  for (let k = 0; k < 7; k++) F.mist.push({ x: rnd(-100, W + 100), y: GY - 6 - rnd(0, 46), v: rnd(5, 16) * (k % 2 ? 1 : -1), a: rnd(0.16, 0.34), s: k % 3 === 0 ? 2 : 1 });
  if (i < 2) { for (let x = 210; x < L - 150; x += 46) { const te = topEdge[floor(x)]; if (te > 96 && te < 186 && abs(topEdge[floor(x) + 4] - te) < 1 && hash(x, 31) < 0.5) perch.push([x + 2, te]); } for (const q of plats) if (hash(q.x, 32) < 0.4) perch.push([q.x + round((hash(q.x, 33) - 0.5) * q.w * 0.6), q.y]); }
  else { perch.length = 0; for (const q of plats) if (hash(q.x, 32) < 0.7) perch.push([q.x + round((hash(q.x, 33) - 0.5) * q.w * 0.5), q.y + 7]); }
  perch.sort((a, b) => hash(a[0], 38) - hash(b[0], 38));
  for (const [px, py] of perch) if (px > 190 && F.crows.length < 16 && !F.crows.some(c => abs(c.hx - px) < 14)) F.crows.push({ x: px, y: py, hx: px, hy: py, st: 0, t: 0, vx: 0, vy: 0, f: hash(px, 34) < 0.5 ? 1 : -1, p: hash(px, 35) * 6, bat: i === 2, ht: rnd(1, 6), hp: 0, hd: 1 });
  for (const q of plats) if (hash(q.x, 36) < 0.55) { const dx = q.x + round((hash(q.x, 37) - 0.5) * (q.w - 10)); F.drips.push({ x: dx, y: q.y + 7, c: DC, lo: 1.5, hi: 6, t: rnd(0, 5), ye: landY(dx, q.y + 8) }); }
  for (let k = 0, n = i === 2 ? 8 : 4; k < n; k++) F.wisps.push({ x: 160 + (L - 320) * (k + 0.5) / n + rnd(-40, 40), y: i === 0 ? GY - rnd(14, 40) : rnd(70, 160), p: rnd(0, 6), s: rnd(0.35, 0.7) });
  WF = F;
}

/* ---------- breakable props ---------- */
function drawProp(p, cx) { const X = round(p.x - cx) + (p.sh > 0 ? round(rnd(-1.5, 1.5)) : 0); if (X < -30 || X > W + 30) return; const S = WF && WF.pspr && WF.pspr[p.type]; if (!S) return; const c = p.dead ? S.d : S.a; g.drawImage(c, X - (c.width >> 1), GY + 1 - c.height); if (p.dead) return;
  if (p.type === 'statue' && p.hp < p.max) { R(X - 1, GY - 45, 1, 1, T.ac.f[2]); R(X + 1, GY - 45, 1, 1, T.ac.f[2]); }
  if (p.hp < p.max) for (let i = 0; i < (p.max - p.hp) * 3; i++) { const dx = round((hash(i, p.x) - 0.5) * p.w * 1.3), dy = round(GY - 6 - hash(p.x, i) * (p.h - 10)); R(X + dx, dy, 1, 2 + (i % 3), WCT[MSTONE]); R(X + dx + 1, dy + 1, 1, 1, WCT[MSTONE + 5]); } }

/* ---------- the living world ---------- */
function gspr(rgb) { let s = GSPR[rgb]; if (!s) { s = GSPR[rgb] = mk(64, 64); const x = s.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.35, `rgba(${rgb},0.38)`); gr.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); } return s; }
function wglow(x, y, r, rgb, a) { if (a <= 0.01) return; g.globalCompositeOperation = 'lighter'; g.globalAlpha = min(1, a); g.drawImage(gspr(rgb), round(x - r), round(y - r), r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
const GOLD = '255,200,90';
/* a hanging sprite drawn sheared about its top, one whole pixel at a time, so it sways without blurring */
function w_sway(s, X, Y, sa) { const h = s.height, w = s.width; if (abs(sa) * h < 0.5) { g.drawImage(s, X, Y); return; } let y0 = 0; while (y0 < h) { const o = round(sa * y0); let y1 = y0 + 1; while (y1 < h && round(sa * y1) === o) y1++; g.drawImage(s, 0, y0, w, y1 - y0, X + o, Y + y0, w, y1 - y0); y0 = y1; } }
/* hooks called by game.js: updWorld once per update, drawBackFx behind characters, drawFrontFx in front (screen x = world x - cx) */
function updWorld(dt) {
  const F = WF; if (!F || !T || !(dt > 0)) return; const mx = camX + W / 2;
  for (const c of F.crows) {
    if (c.st === 0) { let fled = false; for (const h of heroes) if (h.st !== 'dead' && abs(h.x - c.x) < 62 && abs(h.y - 18 - c.y) < 120) { c.st = 1; c.t = 0; c.f = h.x < c.x ? 1 : -1; c.vx = c.f * rnd(45, 95); c.vy = c.bat ? rnd(10, 40) : -rnd(40, 80); for (let k = 0; k < 3; k++) part(c.x + rnd(-3, 3), c.y - 3, rnd(-20, 20), rnd(-10, 25), rnd(0.7, 1.3), k ? '#0a0a12' : T.ramp[5], { g: 50 }); if (!c.bat && typeof tone === 'function') tone(rnd(480, 560), 300, 0.13, 0.05, 'sawtooth'); fled = true; break; }
      if (!fled && !c.bat) { if (c.hp > 0) { c.hp -= dt; c.x += c.hd * 16 * dt; if (c.hp <= 0) c.x = round(c.x); } else if ((c.ht -= dt) <= 0) { c.ht = rnd(2, 7); c.hd = c.x - c.hx > 4 ? -1 : c.x - c.hx < -4 ? 1 : random() < 0.5 ? 1 : -1; if (random() < 0.6) { c.hp = 0.2; c.f = c.hd; } else c.f = -c.f; } } }
    else if (c.st === 1) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; if (c.bat) c.vy += (sin(c.t * 9 + c.p) * 260 - (c.y > 60 ? 70 : 0)) * dt; else c.vy -= 70 * dt; if (c.y < -24 || c.t > 5 || abs(c.x - mx) > W / 2 + 60) { c.st = 2; c.t = rnd(14, 28); } }
    else { c.t -= dt; if (c.t <= 0 && abs(c.hx - mx) > W / 2 + 50) { c.st = 0; c.x = c.hx; c.y = c.hy; c.hp = 0; } } }
  F.ratT -= dt; if (F.ratT <= 0) { F.ratT = rnd(3, 8); if (F.rats.length < 2) { const d = random() < 0.5 ? 1 : -1; F.rats.push({ x: camX + (d > 0 ? -14 : W + 14), d, v: rnd(70, 115), p: 0, t: rnd(0.6, 2) }); } }
  for (const r of F.rats) { r.t -= dt; if (r.p > 0) r.p -= dt; else { r.x += r.d * r.v * dt; if (r.t <= 0) { r.p = rnd(0.3, 0.9); r.t = rnd(0.8, 2.2); } }
    for (const h of heroes) if (h.st !== 'dead' && abs(h.x - r.x) < 38 && h.y > GY - 30) { r.d = sign(r.x - h.x) || 1; r.v = 175; r.p = 0; }
    if (abs(r.x - mx) > W / 2 + 70 || r.x < -20 || r.x > L + 20) r.dead = 1; }
  if (F.rats.some(r => r.dead)) F.rats = F.rats.filter(r => !r.dead);
  for (const s of F.drips) { if (abs(s.x - mx) > W / 2 + 30) continue; s.t -= dt; if (s.t <= 0) { s.t = rnd(s.lo, s.hi); if (F.drops.length < 40) F.drops.push({ x: s.x, y: s.y, vy: 0, ye: s.ye, c: s.c }); } }
  for (const d of F.drops) { d.vy += 520 * dt; d.y += d.vy * dt; if (d.y >= d.ye) { d.dead = 1; for (let k = 0; k < 3; k++) part(d.x, d.ye - 1, rnd(-26, 26), -rnd(20, 60), rnd(0.18, 0.36), d.c, { g: 320 }); } }
  if (F.drops.some(d => d.dead)) F.drops = F.drops.filter(d => !d.dead);
  for (const s of F.sc) if (!s.lan && abs(s.x - mx) < W / 2 + 20 && random() < dt * 1.2) part(s.x + rnd(-2, 2), s.y - 6, rnd(-6, 6), -rnd(14, 34), rnd(0.5, 1), T.ac.f[1], { add: 1 });
  for (const m of F.mist) { m.x += m.v * dt; if (m.x < camX - 150) m.x += W + 300; else if (m.x > camX + W + 150) m.x -= W + 300; }
  for (const c of F.cages) { if (c.kick > 0) c.kick = max(0, c.kick - dt * 0.25); if (abs(c.x - mx) < W / 2) for (const h of heroes) if (h.st !== 'dead' && abs(h.x - c.x) < 16 && h.y - 30 < c.y0 + c.len + 24) c.kick = 0.3; }
  if (typeof lightning !== 'undefined') { if (lightning > F.lp + 0.5) { let x = camX + rnd(50, W - 50), y = 0; const pts = []; while (y < 196) { pts.push([round(x), y]); y += 2; x += rnd(-2.5, 2.5) + (random() < 0.1 ? rnd(-9, 9) : 0); } F.bolt = pts; } F.lp = lightning; }
}
function drawBackFx(cx) {
  const F = WF; if (!F || !T) return; const A = T.ramp, AC = T.ac, on = x => x > cx - 50 && x < cx + W + 50;
  if (F.bolt && typeof lightning !== 'undefined' && lightning > 0.5) { for (const [px, py] of F.bolt) if (px >= 0 && px < L && topEdge[px] > py) { R(px - cx - 1, py, 3, 2, 'rgba(190,240,225,0.3)'); R(px - cx, py, 1, 2, '#f4fbe2'); }
    for (let sx = 0; sx < W; sx += 2) { const wx = sx + cx; if (wx >= 0 && wx < L) { const te = topEdge[wx]; if (te > 0 && te < GY) R(sx, te, 2, 1, A[11]); } } }
  for (const e of F.eyes) { if (!on(e.x) || sin(time * 0.33 + e.p) < -0.25) continue; let nr = false; for (const h of heroes) if (abs(h.x - e.x) < 44) nr = true; if (nr) continue; const bl = (time * 0.6 + e.p) % 1, shut = bl < 0.09 && hash(floor(time * 0.6 + e.p), 3) < 0.6, X = round(e.x - cx); if (shut) continue; R(X - 2, e.y, 1, 1, AC.f[1]); R(X + 1, e.y, 1, 1, AC.f[1]); if (bl > 0.5) { R(X - 2, e.y, 1, 1, AC.f[2]); R(X + 1, e.y, 1, 1, AC.f[2]); } }
  for (const q of F.gl) if (q.a > 0 && on(q.x)) wglow(q.x - cx, q.y, q.r + sin(time * 9 + q.x) * 2, q.k ? GOLD : AC.rgb, q.a * (0.8 + 0.2 * sin(time * 13 + q.x * 0.7)));
  /* candle flames in three colours: a dark foot, a body, a white tip that leans as it flickers */
  const fl3 = (X, y, k, p) => { const f = sin(time * 15 + p) + sin(time * 23 + p * 2), hh = f > 0.6 ? 3 : 2, ln = f < -1.1 ? 1 : f > 1.3 ? -1 : 0; R(X, y - 1, 1, 1, k ? '#c8501a' : AC.f[0]); R(X, y - hh, 1, hh - 1, k ? '#ffb040' : AC.f[1]); R(X + ln, y - hh - 1, 1, 1, k ? '#fff8dc' : AC.f[2]); };
  for (const q of F.cand) if (on(q.x)) fl3(round(q.x - cx), q.y, q.k, q.p);
  for (const s of F.sc) { if (!on(s.x)) continue; const X = round(s.x - cx); if (s.lan) { const f = sin(time * 14 + s.x) + sin(time * 21 + s.x * 2); R(X - 1, s.y - 3, 3, 3, AC.f[1]); R(X, s.y - 5 - (f > 0.5 ? 1 : 0), 1, 3, AC.f[1]); R(X + (f < -1 ? 1 : 0), s.y - 3, 1, 2, AC.f[2]); wglow(X, s.y - 3, 30 + sin(time * 10 + s.x) * 3, AC.rgb, 0.5 + 0.1 * sin(time * 17 + s.x)); } else { flame(X, s.y, 3, AC.f[0], AC.f[1], AC.f[2]); wglow(X, s.y - 4, 34 + sin(time * 10 + s.x) * 3, AC.rgb, 0.5 + 0.1 * sin(time * 17 + s.x)); } }
  for (const c of F.cages) { if (!on(c.x)) continue; const sa = sin(sin(time * c.sp + c.ph) * c.amp + c.kick * sin(time * 5.5 + c.ph)), X = round(c.x - cx) - c.px; w_sway(c.s, X, c.y0, sa); if (c.fl) for (const [dx, dy] of c.fl) fl3(X + c.px + dx + round(sa * dy), c.y0 + dy, 1, dx + c.x); }
  for (const s of F.drips) if (on(s.x) && s.t < 0.7) R(s.x - cx, s.y, 1, s.t < 0.3 ? 2 : 1, s.c);
  for (const d of F.drops) R(d.x - cx, d.y - 2, 1, 3, d.c);
  for (const w of F.wisps) { const fx = t => w.x + sin(t * w.s + w.p) * 46 + sin(t * w.s * 2.3 + w.p) * 9, fy = t => w.y + sin(t * w.s * 1.7 + w.p * 2) * 13; const wx = fx(time); if (!on(wx)) continue; const X = round(wx - cx), Y = round(fy(time)), pulse = 0.6 + 0.4 * sin(time * 3 + w.p);
    for (let q = 1; q < 5; q++) R(round(fx(time - q * 0.09) - cx), round(fy(time - q * 0.09)) + q, 1, 1, q < 3 ? AC.f[1] : AC.f[0]); R(X - 1, Y - 1, 3, 3, AC.f[1]); R(X, Y - 2, 1, 5, AC.f[1]); R(X, Y - 1, 1, 2, AC.f[2]); wglow(X, Y, 13, AC.rgb, 0.45 * pulse + 0.2); }
  for (const r of F.rats) { const X = round(r.x - cx), mv = r.p <= 0, s = F.spr.rat[mv ? floor(time * 14) & 1 : 0][r.d > 0 ? 0 : 1]; g.drawImage(s, X - 6, GY - 5); for (let q = 0; q < 5; q++) R(X - r.d * (6 + q), GY - 2 + round(sin(time * 14 + q) * (mv ? 0.9 : 0.4)), 1, 1, WCT[MRAG + 4]); }
  for (const c of F.crows) { if (c.st === 2 || !on(c.x)) continue; const X = round(c.x - cx), Y = round(c.y), fi = c.f > 0 ? 0 : 1;
    if (c.st === 1) g.drawImage(F.spr[sin(time * (c.bat ? 26 : 17) + c.p) > 0 ? 'up' : 'dn'][fi], X - 6, Y - 6);
    else if (c.bat) { const K = '#07060c'; R(X - 1, Y, 3, 5, K); R(X - 2, Y + 1, 5, 3, K); R(X - 1, Y + 5, 1, 1, K); R(X + 1, Y + 5, 1, 1, K); R(X - 2, Y + 1, 1, 2, A[4]); R(X + 2, Y + 1, 1, 2, A[5]); if (sin(time * 0.9 + c.p) > 0.3) { R(X - 1, Y + 4, 1, 1, AC.f[1]); R(X + 1, Y + 4, 1, 1, AC.f[1]); } }
    else g.drawImage(F.spr[c.hp <= 0 && hash(floor(time * 1.6 + c.p), c.hx) > 0.78 ? 'peck' : 'sit'][fi], X - 6, Y - 10 - (c.hp > 0 ? round(sin(c.hp / 0.2 * PI) * 3) : 0)); }
}
function drawFrontFx(cx) {
  const F = WF; if (!F || !T) return; const AC = T.ac;
  for (const q of plats) { const x0 = round(q.x - q.w / 2 - cx); if (x0 > W || x0 + q.w < 0) continue; let s = F.ps.get(q); if (!s) F.ps.set(q, s = bPlat(q, act)); g.drawImage(s, x0 - 1, q.y); }
  if (F.wisp) for (const m of F.mist) { const X = round(m.x - cx); if (X < -260 || X > W + 20) continue; g.globalAlpha = m.a * (0.75 + 0.25 * sin(time * 0.5 + m.y)); g.drawImage(F.wisp, X, round(m.y - 15 * m.s + sin(time * 0.4 + m.x * 0.01) * 3), 120 * m.s, 30 * m.s); } g.globalAlpha = 1;
  if (act !== 1) { g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 4; k++) { const x = (((k * 290 + 120 - cx * 0.85) % 1160) + 1160) % 1160 - 240, a = 0.03 + 0.022 * sin(time * 0.35 + k * 2.1), w = 22 + k * 7; if (a <= 0 || x > W + 120) continue; g.fillStyle = T.glowc + a + ')'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - 96, GY); g.lineTo(x - 26 - 96, GY); g.fill(); } g.globalCompositeOperation = 'source-over'; }
  const n = act === 1 ? 16 : 12;
  for (let k = 0; k < n; k++) { const sp = (act === 2 ? 6 : 16) + hash(k, 3) * 24, ph = hash(k, 4) * 6.28, x = round((((hash(k, 1) * 997 - cx * 0.9 + sin(time * 0.9 + ph) * 14) % 520) + 520) % 520 - 20), yy = (hash(k, 2) * 300 + time * sp) % 300 - 15, y = round(act === 1 ? 270 - yy : yy);
    if (act === 0) { const col = k % 3 === 0 ? '#e08a2a' : k % 3 === 1 ? '#8a5a1e' : '#c2561a', tw = floor(time * 5 + ph) % 3; if (tw === 0) R(x, y, 2, 1, col); else if (tw === 1) R(x, y, 1, 2, col); else { R(x, y, 1, 1, col); R(x + 1, y + 1, 1, 1, col); } }
    else if (act === 1) { if (sin(time * 6 + ph) > -0.4) R(x, y, 1, 1, k % 4 === 0 ? AC.f[1] : k % 2 ? '#ff7a3a' : '#ffd060'); }
    else if (sin(time * 2 + ph) > -0.2) R(x, y, 1, 1, k % 3 === 0 ? AC.f[1] : k % 3 === 1 ? '#96d0e6' : '#f0dcff'); }
  if (typeof lightning !== 'undefined' && lightning > 0 && T.sky === 'storm') { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(170,225,205,${min(1, lightning) * 0.16})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
}
