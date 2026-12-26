/* Askfall: the hero select. A ruined crypt chapel seen straight on, all of it pixel art at one canvas pixel per pixel (a 480x270 core, baked out to whatever W and H are): the far wall
   with the rose window of the red ring, hooded saints and two deep side arches; a mid layer of piers, ribs, gargoyles, torn
   banners and swinging censers; the two daises; and a foreground of thorns, bones and candles. Each layer is painted once
   (base stone plus "lit" copies in fire, blood and gold ramps, faded in where light falls) and drifts in parallax.
   The heroes are the game's own drawHero/updHero, boxed in so nothing leaks into the real game. All text uses the bitmap
   fonts of js/hud.js; there is no DOM text here. */
const SELIRON = ['#030206', '#07050c', '#0c0912', '#120e1a', '#1a1422', '#231a2c', '#2e2236', '#3a2c42', '#48384e', '#5a485e', '#70606e', '#8c7c86', '#b0a2a6'];
const STONE = ['#040205', '#0a040a', '#12070f', '#1c0a14', '#28101a', '#341620', '#421c26', '#50242c', '#602e34', '#733a3c', '#8a514c', '#a67268', '#c8a498'];
const SELR = {
  fire: ['#070304', '#120606', '#1e0a08', '#2e100a', '#44180c', '#5e2410', '#7c3414', '#9c4818', '#bc6220', '#d8822c', '#eca544', '#f8c868', '#ffe9a8'],
  blood: ['#060204', '#0e0306', '#18050a', '#26070e', '#380a12', '#4e0e16', '#68121a', '#861820', '#a62028', '#c42e30', '#dc4a3c', '#f07250', '#ffa878'],
  gold: ['#060508', '#0e0c0e', '#181416', '#241e1e', '#342a26', '#483a2e', '#5e4e38', '#786644', '#948052', '#b29c64', '#d0ba7c', '#e8d69a', '#fff4c8'] };
const SEL = { bg: null, pick: [0, 1], ready: [false, false], dh: [], just: false, t0: 0, px: null, NX: [172, 308], M: 20, M2: 30, FOOT: 178, PX: [2, 392], BX: [28, 366],
  lit: [0, 0], pul: [0, 0], was: [0, 0], selT: [-9, -9], beam0: [240, 240], wing: -9, cam: 0, kick: 0, fl: 0, out: -1, shk: 0, last: 0, hp: [], ha: [], hfx: [], L: null, steps: null, bolt: -9, boltN: -1 };
const CLS = [
  { name: 'KRIGAREN', kind: 'TVÅHANDSSVÄRD · VREDE', role: 'TVÅHANDSSVÄRD', st: [9, 6, 7, 3], col: '255,60,40', ink: '#f04a36', hi: '#ff7a3a', lo: '#8a1a1c', field: '#2a060a', el: ['#ff9a5a', '#e02a2a', '#7a1030', '#b03cff'] },
  { name: 'PALADINEN', kind: 'HAMMARE OCH SKÖLD · LJUS', role: 'HAMMARE OCH SKÖLD', st: [6, 4, 8, 8], col: '255,205,110', ink: '#ffd27a', hi: '#ffe08a', lo: '#8a6a24', field: '#0e1430', el: ['#ffffff', '#fff0b0', '#ffc850', '#e0a030'] }];
/* the picture is laid out on a 480x270 core that sits centred on the canvas, whatever its size: the hall is baked wider and taller
   round it (ox to each side, oy above, by below), the tablets hang at the canvas edges and the key rail lies along its foot */
function selFrame() { const ox = max(0, (W - 480) >> 1), ex = max(0, H - 270), oy = round(ex * 2 / 3); return { rw: W, rh: H, ox, oy, by: ex - oy, hs: ox >= 60 && ex >= 60 ? 2 : 1 }; }
const SELSAY = [['INGEN BÖN. BARA STÅL.', 'ASKAN MINNS HANS NAMN.'], ['LJUSET VIKER INTE.', 'HANS ED BÄR I MÖRKRET.']];
/* what the boards say is what the game does: three moves every hero has from the first room, and what each talent branch gives (js/game.js TAL) */
const SELMOVE = [[['HUGG', 'FYRA I FÖLJD', 'atk'], ['TUNGT', 'LÅNGSAMT OCH HÅRT', 'heavy'], ['RUNSTÖT', 'FULL MÄTARE KRÄVS', 'burst']], [['SLAG', 'FYRA I FÖLJD', 'atk'], ['TUNGT', 'LÅNGSAMT OCH HÅRT', 'heavy'], ['LJUSSTÖT', 'FULL MÄTARE KRÄVS', 'burst']]];
const SELTAL = [['BLOD LÄKER', 'SNABBA STEG', 'MER RUNKRAFT'], ['TYNGRE SLAG', 'TÅL MER', 'LJUS LÄKER']], SELFACT = [['SVÄRD', 'ANFALL'], ['SKÖLD', 'VÄRN']], SELCARD = r => 63 + r * 19;
function selSmall(s, x, y, col, al, cx) { const k = g; if (cx) g = cx; try { if (typeof HF3 !== 'undefined' && ![...s].some(c => c !== ' ' && !HF3.g[c])) hfText(HF3, s, round(x), round(y), col, al || 0, 0, 0, 1); else { g = k; return selTxt(1, s, x, y - 1, col, al, 0, 1, cx); } } catch (e) { } g = k; }
function selKeysFor(i) { try { const net = selNet(), p = twoP ? (SEL.pick[0] === i ? 0 : SEL.pick[1] === i ? 1 : 0) : 0, m = net ? KM[net === 2 ? 0 : 1] : twoP ? KM[p + 1] : KM[0]; return ['atk', 'heavy', 'burst'].map(k => { const n = selKeyName(Array.isArray(m[k]) ? m[k][0] : m[k]); return n.length > 3 ? n.slice(0, 3) : n; }); } catch (e) { return ['?', '?', '?']; } }
const SELATTR = ['STYRKA', 'SMIDIGHET', 'LIVSKRAFT', 'ENERGI'];
const SELBMP = {
  sword: ['....#....', '....#....', '....#....', '....#....', '....#....', '....#....', '....#....', '..#####..', '....#....', '....#....', '...###...'],
  hammer: ['.#######.', '.#######.', '.#######.', '.#######.', '....#....', '....#....', '....#....', '....#....', '....#....', '....#....', '...###...'],
  skull: ['..#####..', '.#######.', '#########', '#..###..#', '#..###..#', '####.####', '.#######.', '.#.#.#.#.', '.#.#.#.#.'],
  garg: ['......##....', '.#...####...', '###..#####..', '###########.', '.###########', '..#########.', '...##.###...', '..##...#....'],
  bat: [['#...#', '.###.', '..#..'], ['.....', '#####', '.#.#.']],
  t: [[['...#...', '...#...', '..###..', '.#####.', '.#####.', '.#####.', '..###..'], ['...####', '....###', '...#.##', '..#...#', '.#.....', '#......', '.......'], ['...#...', '..##...', '..###..', '.##.##.', '.#...#.', '.##.##.', '..###..']],
    [['.#####.', '.#####.', '.#####.', '...#...', '...#...', '...#...', '...#...'], ['#######', '#######', '#######', '#######', '.#####.', '..###..', '...#...'], ['...#...', '.#...#.', '..###..', '#.###.#', '..###..', '.#...#.', '...#...']]] };
/* bitmap text from js/hud.js (loaded after this file, present at run time); cx draws into another canvas */
function selTxt(big, s, x, y, col, al, st, sc, cx) { const k = g; if (cx) g = cx; sc = sc || 1;
  try { if (typeof hfText === 'function' && ![...s].some(c => c !== ' ' && !HF5.g[c])) { hfText(HF5, s, round(x), round(y), col, al || 0, st === 3 ? 3 : 0, 0, sc); g = k; return; } } catch (e) { }
  try { const f = HF5, p0 = st === 3 ? 1 : 0, adv = c => { const G = f.g[c]; return ((G ? G.w : c === '·' || c === ',' ? 1 : f.sp) + 1) * sc; }; let w = -sc; for (const c of s) w += adv(c); x = round(al === 1 ? x - w / 2 : al === 2 ? x - w : x); y = round(y);
    for (let pass = p0; pass < 2; pass++) { let px = x; g.fillStyle = pass ? col : '#050308'; const dot = (X, Y) => pass ? g.fillRect(px + X * sc, y + Y * sc, sc, sc) : g.fillRect(px + X * sc - 1, y + Y * sc - 1, sc + 2, sc + 3);
      for (const c of s) { const G = f.g[c]; if (G) { for (let Y = 0; Y < f.h; Y++) for (let X = 0; X < G.w; X++) if (G.rows[Y] >> (G.w - 1 - X) & 1) dot(X, Y); if (G.acc === 1) { dot(G.w > 3 ? 1 : 0, -2); dot(G.w > 3 ? 3 : 2, -2); } else if (G.acc === 2) dot(G.w >> 1, -2); } else if (c === '·') dot(0, 3); else if (c === ',') { dot(0, 6); dot(0, 7); } px += adv(c); } } } catch (e) { }
  g = k; }
const SELTC = new Map();
function selLine(s, x, y, col) { let c = SELTC.get(s + col); if (!c) { if (SELTC.size > 40) SELTC.clear(); c = mk(s.length * 7 + 8, 14); selTxt(1, s, c.width >> 1, 4, col, 1, 0, 1, c.getContext('2d')); SELTC.set(s + col, c); } g.drawImage(c, round(x) - (c.width >> 1), round(y) - 4); }
function selHalo(x, y, r, col, a) { x = round(x); y = round(y); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = col; for (let dy = -r; dy <= r; dy++) { const w = round(sqrt(r * r - dy * dy)); g.fillRect(x - w, y + dy, w * 2 + 1, 1); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
/* the large face for the heading and the two names: drawn pixel for pixel at native size, flat ink, hard outline, drop shadow */
const SELBF = {
  A: ['..###..', '.#####.', '##...##', '##...##', '##...##', '#######', '#######', '##...##', '##...##', '##...##', '##...##'],
  D: ['#####..', '######.', '##..###', '##...##', '##...##', '##...##', '##...##', '##...##', '##..###', '######.', '#####..'],
  E: ['#######', '#######', '##.....', '##.....', '#####..', '#####..', '##.....', '##.....', '##.....', '#######', '#######'],
  G: ['.#####.', '#######', '##...##', '##.....', '##.....', '##.####', '##.####', '##...##', '##...##', '#######', '.#####.'],
  H: ['##...##', '##...##', '##...##', '##...##', '#######', '#######', '##...##', '##...##', '##...##', '##...##', '##...##'],
  I: ['####', '####', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '####', '####'],
  J: ['...####', '...####', '.....##', '.....##', '.....##', '.....##', '.....##', '##...##', '##...##', '#######', '.#####.'],
  K: ['##...##', '##..###', '##.###.', '#####..', '####...', '####...', '#####..', '##.###.', '##..###', '##...##', '##...##'],
  L: ['##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '#######', '#######'],
  N: ['##...##', '###..##', '###..##', '####.##', '####.##', '##.####', '##.####', '##..###', '##..###', '##...##', '##...##'],
  P: ['######.', '#######', '##...##', '##...##', '##...##', '#######', '######.', '##.....', '##.....', '##.....', '##.....'],
  R: ['######.', '#######', '##...##', '##...##', '#######', '######.', '##.###.', '##..##.', '##..###', '##...##', '##...##'],
  T: ['########', '########', '...##...', '...##...', '...##...', '...##...', '...##...', '...##...', '...##...', '...##...', '...##...'],
  V: ['##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '.##.##.', '.##.##.', '.#####.', '..###..', '..###..'] };
/* gothic display capitals for the two names: thick stems, thin joins, spurs and slab feet */
const SELGF = {
  K: ['###...###', '###..###.', '###..##..', '###.###..', '###.##...', '######...', '#####....', '######...', '###.###..', '###..###.', '###..###.', '###...###', '###...###'],
  R: ['#######..', '########.', '###...###', '###...###', '###...###', '###..###.', '#######..', '######...', '###.###..', '###..###.', '###..###.', '###...###', '###...###'],
  I: ['#####', '#####', '.###.', '.###.', '.###.', '.###.', '.###.', '.###.', '.###.', '.###.', '.###.', '#####', '#####'],
  G: ['..######.', '.########', '###...###', '###....#.', '###......', '###......', '###.#####', '###.#####', '###...###', '###...###', '###...###', '.########', '..######.'],
  A: ['...###...', '..#####..', '..#####..', '.###.###.', '.###.###.', '###...###', '###...###', '#########', '#########', '###...###', '###...###', '###...###', '###...###'],
  E: ['#########', '#########', '###....##', '###......', '###......', '######...', '######...', '###......', '###......', '###......', '###....##', '#########', '#########'],
  N: ['###...###', '####..###', '####..###', '#####.###', '#####.###', '###.#.###', '###.#.###', '###.#.###', '###.#####', '###.#####', '###..####', '###..####', '###...###'],
  P: ['#######..', '########.', '###...###', '###...###', '###...###', '###...###', '########.', '#######..', '###......', '###......', '###......', '###......', '###......'],
  L: ['###......', '###......', '###......', '###......', '###......', '###......', '###......', '###......', '###......', '###......', '###....##', '#########', '#########'],
  D: ['#######..', '########.', '###..####', '###...###', '###...###', '###...###', '###...###', '###...###', '###...###', '###...###', '###..####', '########.', '#######..'] };
/* col: one flat colour, or [top edge, body, lower edge, left edge] for a bevelled material */
function selBig(s, x, y, col, al, cx, F) { const k = g; if (cx) g = cx; F = F || SELBF; const P3 = Array.isArray(col) ? col : null, gl = c => F[c === 'Ä' ? 'A' : c], wd = c => { const G = gl(c); return (G ? G[0].length : 4) + 2; }; let w = -2; for (const c of s) w += wd(c); x = round(al === 1 ? x - w / 2 : al === 2 ? x - w : x);
  for (let pass = 0; pass < 2; pass++) { let px = x; const dot = (X, Y, c) => { if (pass) { g.fillStyle = c; g.fillRect(px + X, y + Y, 1, 1); } else { g.fillStyle = '#050308'; g.fillRect(px + X - 1, y + Y - 1, 3, 4); } };
    for (const c of s) { const G = gl(c); if (G) { const at = (X, Y) => Y >= 0 && Y < G.length && G[Y][X] === '#';
      G.forEach((r, Y) => { for (let X = 0; X < r.length; X++) if (r[X] === '#') dot(X, Y, !P3 ? col : !at(X, Y - 1) ? P3[0] : !at(X, Y + 1) || !at(X + 1, Y) ? P3[2] : !at(X - 1, Y) ? P3[3] : P3[1]); });
      if (F === SELGF) { const n = G.length; for (const Y of [0, n - 1]) if (at(0, Y)) dot(-1, Y, P3 ? P3[Y ? 2 : 0] : col); if (at(0, 5) && at(0, 6) && at(0, 7)) dot(-1, 6, P3 ? P3[3] : col); }
      if (c === 'Ä') for (const X of [0, 1, 5, 6]) { dot(X, -3, P3 ? P3[0] : col); dot(X, -2, P3 ? P3[2] : col); } } px += wd(c); } }
  g = k; }
const SELICO = [['.#####.', '#######', '#######', '#.#.#.#', '#######', '.#####.', '..###..'], ['.###...', '.###...', '.###...', '.####..', '.######', '#######', '#######'], ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'], ['...#...', '..##...', '..###..', '.#####.', '.##.##.', '.#...#.', '..###..']];
const SELSK = [['...hhhhh...', '..hhhhhhh..', '.hh#######.', '.h########.', '.#oo###oo#.', '.#ooo#ooo#.', '.##oo#oo##.', '..###o###..', '..l#ooo#l..', '...#####...', '...#o#o#...', '...l#l#l...'],
  ['..hhhh...', '.hh####..', '.h######.', '.#oo##o#.', '.#oo##o#.', '.###o###.', '..#####l.', '..#o#ol..', '...lll...'], ['.hhhh..', 'hh####.', 'h#oo##.', '###o##l', '.##l#l.', '..l.l..']];
const SELPIP = ['.#.', '###', '###', '###', '.#.'], SELGEM = [[10, 37], [75, 37], [42, 121], [10, 176], [75, 176]];

/* ---------- building the chapel (once, in steps so the title screen never hitches) ---------- */
function selSteps() {
  const FR = selFrame(), RW = FR.rw, RH = FR.rh, OX = FR.ox, OY = FR.oy, BY = FR.by, W = 480, H = 270, CY = -OY, RG = FR.hs > 1 ? CY + 12 : CY >> 1, CLR = OY >= 40, WT = CY + 50, RY = 54 + CY, LS = 100 + (CY >> 1), BS = 112 + round(CY * 0.6), WIDE = OX >= 60;
  const M = SEL.M + OX, LW = W + M * 2, LH = RH, HX = SEL.NX, L = SEL.L = { cand: [] }, A = {}, ops = { far: [], mid: [], stage: [] }; SEL.fr = FR;
  const B4 = (x, y) => BAYER[(x & 3) + (y & 3) * 4] / 16;
  const arch = (dx, y, hw, sp) => y >= sp ? abs(dx) < hw : hypot(abs(dx) + hw, y - sp) < 2 * hw;
  const wall = (x, y, bw, bh, base) => { const row = floor(y / bh), X = x + 1040 + (row & 1) * (bw >> 1), bx = X % bw, by = ((y % bh) + bh) % bh; if (by === 0 || bx === 0) return base * 0.42; return base + hash(floor(X / bw), row + bw) * 0.06 + (by === 1 ? 0.03 : 0) + (bx === 1 ? 0.012 : 0) - (by === bh - 1 ? 0.02 : 0); };
  /* the rose: the red ring at the heart, eight petals, foils between their tips; null where the tracery is stone */
  const rose = (dx, dy) => { const r = hypot(dx, dy), a = Math.atan2(dy, dx), k = ((a / PI * 4) % 1 + 1) % 1, ak = abs(k - 0.5), LEAD = '#08050a';
    if (r < 5.2) return '#05030a'; if (r < 6.5) return '#fff0b0'; if (r < 8) return '#ff9a3a'; if (r < 9) return LEAD;
    for (let j = 0; j < 8; j++) { const fa = (j + 0.5) * PI / 4, d = hypot(dx - cos(fa) * 21.5, dy - sin(fa) * 21.5); if (d < 3.2) return d > 2.3 ? LEAD : d < 1 ? '#fff0b0' : '#e0a830'; }
    if (r < 24.5) { const tip = r > 17 ? (r - 17) / 7.5 : 0, hw = 0.44 - tip * tip * 0.44; if (ak > 0.46 || r > 23.6) return ak < hw + 0.05 || r < 17 ? LEAD : null; if (ak > hw) return ak < hw + 0.045 ? LEAD : null;
      const pet = floor(a / PI * 4 + 8) & 1, cell = hash(floor(r / 4), floor(a * 5) + 9); if (abs(r % 5 - 2.5) > 2.1) return LEAD; return (pet ? ['#5a0a12', '#8c141a', '#b02420', '#d0442a'] : ['#74101a', '#a01c1e', '#c8341e', '#e8702c'])[clamp(floor(cell * 2 + (1 - r / 24) * 2.6), 0, 3)]; }
    return null; };
  const lanc = (id, x, y) => { const lx = x - (id ? 248.5 : 231.5), al = abs(lx), LEAD = '#08050a';
    if (!arch(lx - 1, y, 7.5, LS) || !arch(lx + 1, y, 7.5, LS) || !arch(lx, y - 1, 7.5, LS) || y > 146) return LEAD;
    if (!id) { if ((al < 1 && y >= 112 && y <= 140) || (al < 4 && (y === 115 || y === 116)) || (al < 2 && y >= 109 && y <= 111)) return '#f4eee0'; } else if ((al < 4 && y >= 109 && y <= 115) || (al < 1 && y > 115 && y <= 140)) return '#fff4c8';
    if ((x + y) % 6 === 0 || (x - y + 600) % 6 === 0) return LEAD;
    return (id ? ['#5a3c0c', '#7e5a14', '#a27a20', '#c49c34', '#e0be58'] : ['#4a0810', '#6a0c14', '#8c141a', '#b02420', '#cc3c26'])[clamp(floor(hash(floor((x + y) / 6) + id * 31, floor((x - y + 600) / 6)) * 2.4 + (1 - abs(y - 120) / 34) * 2.8), 0, 4)]; };
  const saint = (dx, y, top, lt, sw) => { const hy = y - top; if (hy < 0 || hy > 54) return -1; const side = dx * lt > 0 ? 0.08 : -0.04;
    if (hy >= 48) return abs(dx) <= 9 ? (hy === 48 ? 0.4 : 0.24) : -1;
    if (hypot(dx, hy - 6) < 5.3) return abs(dx) < 2.2 && hy > 4 && hy < 9 ? 0.04 : 0.3 + side + (hy < 3 ? 0.06 : 0);
    if (hy >= 10) { const hw = 5 + min(3.5, (hy - 10) * 0.2); if (abs(dx) <= hw) { if (sw && abs(dx) < 1 && hy > 17) return 0.5; if (sw && abs(dx) < 4 && hy === 19) return 0.5; if (!sw && abs(dx) < 3 && hy > 16 && hy < 24) return 0.42; return 0.22 + side - ((dx + 12) % 3 === 0 ? 0.06 : 0) + (hy < 13 ? 0.05 : 0); } }
    return -1; };
  /* far wall: the rose over two lancets and the altar; a saint in a niche at each side; a tall plain bay of darkness behind each hero */
  const CW8 = WIDE ? [140, 173, 206] : [140];
  const far = (x, y) => {
    if (y >= 186) return 0.03;
    const dx = x - 240, adx = abs(dx), rr = hypot(dx, y - RY);
    if (rr < 29) return rr >= 28 ? 0.06 : rr >= 27 ? 0.42 : rr >= 24.5 ? 0.25 : rose(dx, y - RY) ? 9 : 0.27;
    for (const s of [-1, 1]) if (y < 148 && arch(dx - s * 8.5, y, 7.5, LS)) return 9;
    if (y < 150 && arch(dx, y, 19, LS)) return 0.3;
    if (y < 152 && arch(dx, y, 21, LS)) return arch(dx, y, 20, LS) ? 0.06 : 0.42;
    for (const s of [-1, 1]) for (const [d0, sw] of WIDE ? [[140, s < 0], [206, s > 0]] : [[140, s < 0]]) { const nx = dx - s * d0; if (y < 172 && arch(nx, y, 10.5, 114)) { const v = saint(nx, y, 116, -s, sw); return v >= 0 ? v : 0.04; } if (y < 174 && arch(nx, y, 12.5, 114)) return arch(nx, y, 11.5, 114) ? 0.08 : 0.4; }
    if (adx <= 20 && y >= 156 && y < 160) return y === 156 ? 0.52 : 0.34;
    if (adx <= 17 && y >= 160) return adx < 14 && y > 163 && y < 182 ? 0.13 : adx === 17 ? 0.1 : 0.24;
    for (const hx of HX) { const nx = x - hx; if (arch(nx, y, 44, BS)) { if (!arch(nx, y, 43, BS)) return 0.42; if (!arch(nx, y, 41, BS)) return 0.25; if (!arch(nx, y, 40, BS)) return 0.06; const an = abs(nx), lt = (hx < 240 ? 1 : -1) * nx; if (y >= 168) return y === 168 ? 0.167 : 0.084;      // a side chapel running back into the dark: two pairs of columns, each pair smaller and dimmer, and its far floor
        if (an >= 31 && an <= 35) return an === (lt > 0 ? 31 : 35) ? 0.167 : 0.084; if (an >= 23 && an <= 25 && y >= BS - 34 && y < 162) return 0.084; if (an <= 25 && y >= 160 && y < 162) return 0.084; return 0.03; } }
    if (CLR) { for (const d0 of CW8) { const nx = adx - d0; if (y < WT + 50 && arch(nx, y, 6.5, WT + 12)) return 9; if (y < WT + 52 && arch(nx, y, 8.5, WT + 12)) return arch(nx, y, 7.5, WT + 12) ? 0.06 : 0.42; if (y >= WT + 52 && y < WT + 55 && abs(nx) <= 10) return y === WT + 52 ? 0.46 : 0.2; }
      for (const [c0, hw] of [[0, 118], [183, 61]]) { const nx = adx - c0, S0 = 24 + (hw > 100 ? 0 : 30); if (y < S0 && arch(nx, y, hw, S0) !== arch(nx, y, hw - 3, S0)) return arch(nx, y, hw - 1, S0) ? 0.1 : 0.36; } }
    if (y >= 174) return y === 174 ? 0.36 : y === 175 ? 0.08 : 0.2;
    if (y >= 168) return y === 168 ? 0.3 : (x % 9 === 0 ? 0.08 : 0.16);
    return clamp(wall(x, y, 16, 7, 0.15) * (0.5 + 0.6 * (y + OY) / (186 + OY)), 0.02, 1); };
  /* nearer: a low cornice on a corbel table, wall shafts with ringed capitals and stepped bases */
  const COL = [[122, 5, 43 + CY], [358, 5, 43 + CY], [218, 3, 86], [262, 3, 86]]; if (WIDE) COL.push([8, 5, 43 + CY], [472, 5, 43 + CY]);
  const mid = (x, y) => {
    const yc = y - CY; if (yc < 43 && abs(x - 240) >= 31) { if (yc < 30) return wall(x, yc + 3, 16, 6, 0.07); if (yc === 30) return 0.46; if (yc < 34) return 0.26; if (yc === 34) return 0.07; const p = ((x % 10) + 10) % 10 - 4.5, d = hypot(p, yc - 42.5); return d < 3.6 ? -1 : d < 4.6 ? 0.36 : 0.19; }
    for (const [cx, hw, top] of COL) { const dx = x - cx, a = abs(dx), lt = cx < 240 ? 1 : -1;
      if (y >= 174 && y < 186) { const w = hw + (y >= 182 ? 4 : y >= 178 ? 3 : 1); if (a <= w) return y === 174 || y === 178 || y === 182 ? 0.42 : a === w ? 0.08 : dx * lt > 0 ? 0.24 : 0.17; }
      if (y >= top && y < 174) { const ring = y < top + 5 || (top < 60 && y >= 104 && y < 110) || (top < 0 && y >= 40 && y < 46), w = hw + (ring ? 2 : 0); if (a > w) continue;
        if (ring) return y === top || y === 104 || y === 40 ? 0.46 : y === top + 4 || y === 109 || y === 45 ? 0.08 : a === w ? 0.1 : 0.27;
        if (dx * lt === hw) return 0.42; if (dx * lt === -hw) return 0.06; if ((y - top) % 22 === 0) return 0.1; return dx * lt > 0 ? 0.26 : dx * lt < -1 ? 0.13 : 0.19; } }
    return -1; };
  /* the two daises, three steps each, and the flags of the floor with a ring inlaid before the altar */
  const stage = (x, y) => {
    for (const hx of HX) { const a = abs(x - hx);
      if (y >= 174 && y <= 181 && a <= 26 + (y - 174) * 0.5) return y === 174 ? 0.24 : a % 11 === 10 ? 0.22 : 0.34;
      if (y >= 182 && y <= 186 && a <= 30) return y === 182 ? 0.5 : y === 184 && (x & 3) < 2 ? 0.1 : a > 28 ? 0.13 : 0.19;
      if (y >= 187 && y <= 189 && a <= 33 + (y - 187)) return y === 187 ? 0.22 : a % 13 === 12 ? 0.2 : 0.32;
      if (y >= 190 && y <= 194 && a <= 36) return y === 190 ? 0.46 : a > 34 ? 0.11 : 0.17;
      if (y >= 195 && y <= 197 && a <= 39 + (y - 195)) return y === 195 ? 0.2 : a % 13 === 12 ? 0.19 : 0.3;
      if (y >= 198 && y <= 203 && a <= 42) return y === 198 ? 0.42 : y === 201 && x % 6 < 3 ? 0.08 : a > 40 ? 0.1 : 0.15; }
    if (y < 186) return -1;
    const py = y - 150, iz = floor(2400 / py / 5), o = (iz & 1) * 0.5, ix = floor((x - 240) / py * 60 / 22 + o);
    let v = 0.2 + hash(ix + 40, iz) * 0.08;
    if (floor(2400 / (py - 1) / 5) !== iz || floor((x - 241) / py * 60 / 22 + o) !== ix) v *= 0.45;
    if (hash(ix + 7, iz + 3) > 0.8) { const cr = fbm(x * 0.21 + ix, y * 0.21); if (abs(cr - 0.5) < 0.012) v *= 0.3; }      // cracked flags
    { const ex = (x - 240) / 24, ey = (y - 215) / 6.5, er = hypot(ex, ey); if (abs(er - 1) < 0.07 || abs(er - 0.62) < 0.08) v = 0.36; else if (er < 1 && abs(abs(ex) - abs(ey)) < 0.07 && er > 0.2) v = 0.3; else if (er < 0.2) v = 0.34; else if (er < 1) v *= 0.8; }
    v *= 1.1 - 0.34 * (y - 186) / 84;
    { const u = 240 + (x - 240) * 36 / py, au = abs(u - 240); if (abs(u - 122) <= 9 || abs(u - 358) <= 9 || abs(au - 22) <= 5) v *= 0.5; else if (au >= 9 && au < 17) v *= 1.4; else if (au > 40 && au < 96 && abs(au - 68) > 44 - (y - 186) * 0.2) v *= 0.8; }
    for (const hx of HX) if (y >= 204 && y < 207 && abs(x - hx) < 45) v *= 0.5;
    return clamp(v, 0.02, 1); };
  const field = fn => { const F = new Float32Array(LW * LH); for (let y = 0, i = 0; y < LH; y++) for (let x = 0; x < LW; x++) F[i++] = fn(x - M, y - OY); return F; };
  const P = (k, x, y, w, h, c) => ops[k].push([x, y, w, h, c]), P2 = (k, x, y, w, h, c) => { P(k, x, y, w, h, c); P(k, W - x - w, y, w, h, c); };
  const S = (k, x, y, v) => { if (x >= -M && x < W + M && y >= -OY && y < H + BY) A[k][(y + OY) * LW + x + M] = v; }, S2 = (k, x, y, v) => { S(k, x, y, v); S(k, W - 1 - x, y, v); };
  const bake = k => { const F = A[k]; for (const o of ops[k]) for (let y = max(-OY, o[1]); y < min(H + BY, o[1] + o[3]); y++) for (let x = max(-M, o[0]); x < min(W + M, o[0] + o[2]); x++) F[(y + OY) * LW + x + M] = 9;
    const c = paint(LW, LH, (x, y) => { const v = F[y * LW + x]; return v > 1 ? 0 : round(v * 12) / 12; }, STONE), cx = c.getContext('2d'); for (const o of ops[k]) { cx.fillStyle = o[4]; cx.fillRect(o[0] + M, o[1] + OY, o[2], o[3]); } return c; };
  const spot = (x, y, cx, cy, rx, ry) => { const d = hypot((x - cx) / rx, (y - cy) / ry); return d >= 1 ? 0 : (1 - d) * (1 - d); };
  const Ffire = (x, y) => min(1, spot(x, y, 122, 152, 34, 44) + spot(x, y, 358, 152, 34, 44) + spot(x, y, 240, 158, 26, 26) * 0.8 + spot(x, y, 36, 252, 40, 18) * 0.45 + spot(x, y, 444, 252, 40, 18) * 0.45);
  const Fhero = i => (x, y) => spot(x, y, HX[i], 142, 60, 88);
  const lit = (k, F, ramp, gain) => { const V = A[k]; return paint(LW, LH, (x, y) => { const v = V[y * LW + x]; if (v < 0 || v > 1) return -1; const f0 = F(x - M, y - OY); if (f0 < 0.07) return -1; const f = Math.ceil(f0 * 4) / 4; return round(clamp(round(v * 12) / 12 * (1 + gain * f) + 0.08 * f * f, 0, 1) * 12) / 12; }, ramp); };
  const cand = (k, x, y, h, f) => { P(k, x, y - h, 2, h, '#b0a088'); P(k, x + 1, y - h, 1, h, '#6e6258'); P(k, x, y - h, 2, 1, '#e8d8b0'); if (h > 3) P(k, x - 1, y - 2, 1, 2, '#8c8070'); L.cand.push([x + 1, y - h - 1, f]); };
  const skullAt = (k, x, y) => { P(k, x, y, 6, 4, '#8c8478'); P(k, x + 1, y - 1, 4, 1, '#b0a698'); P(k, x + 1, y + 1, 1, 2, '#120e1a'); P(k, x + 4, y + 1, 1, 2, '#120e1a'); P(k, x + 1, y + 4, 4, 1, '#5a5048'); };
  const GL = [], gmask = col => { const c = mk(LW, LH), x = c.getContext('2d'); x.fillStyle = col; for (const p of GL) x.fillRect(p[0] + M, p[1] + OY, 1, 1); return c; };
  const decor = () => {
    for (let y = RY - 30; y < RY + 30; y++) for (let x = 210; x < 271; x++) { const c = hypot(x - 240, y - RY) < 24.5 ? rose(x - 240, y - RY) : null; if (c) { P('far', x, y, 1, 1, c); if (c !== '#08050a' && c !== '#05030a') GL.push([x, y]); } }
    for (let y = LS - 14; y < 148; y++) for (let x = 222; x < 259; x++) for (const s of [-1, 1]) if (arch(x - 240 - s * 8.5, y, 7.5, LS)) { const c = lanc(s < 0 ? 0 : 1, x, y); P('far', x, y, 1, 1, c); if (c !== '#08050a') GL.push([x, y]); }
    if (CLR) for (const s of [-1, 1]) for (const d0 of CW8) { const cx = 240 + s * d0; for (let y = WT - 2; y < WT + 50; y++) for (let x = cx - 7; x <= cx + 7; x++) if (arch(x - cx, y, 6.5, WT + 12)) { const lead = (x + y) % 5 === 0 || (x - y + 800) % 5 === 0 || x === cx || !arch(x - cx - 1, y, 6.5, WT + 12) || !arch(x - cx + 1, y, 6.5, WT + 12), ro = hypot(x - cx, y - WT - 14);
      const c = ro < 1.6 ? '#ffe890' : ro < 3.2 ? (ro > 2.4 ? '#08050a' : '#ff9a3a') : lead ? '#08050a' : ['#5a0a12', '#8c141a', '#b02420', '#d0442a', '#e8702c'][clamp(floor(hash(floor((x + y) / 5) + d0, floor((x - y + 800) / 5)) * 3 + (1 - abs(y - WT - 22) / 30) * 2.4), 0, 4)]; P('far', x, y, 1, 1, c); if (c !== '#08050a') GL.push([x, y]); } }
    P('far', 232, 156, 17, 22, '#2c060c'); P('far', 232, 156, 1, 22, '#1a0408'); P('far', 248, 156, 1, 22, '#44101a'); P('far', 232, 175, 17, 1, '#8a6a24'); P('far', 240, 161, 1, 10, '#8a6a24'); P('far', 237, 164, 7, 1, '#8a6a24'); for (let x = 232; x < 249; x += 2) P('far', x, 178, 1, 2, '#5a4418');
    for (const [x, h] of [[222, 6], [226, 10], [252, 9], [256, 5], [247, 4]]) cand('far', x, 156, h, 0.35); skullAt('far', 237, 151);
    P('far', 229, 153, 2, 3, '#8a6a24'); P('far', 228, 152, 4, 1, '#c8963c'); P('far', 249, 152, 3, 4, '#6a5230'); P('far', 249, 152, 3, 1, '#c8963c');                 // chalice and reliquary on the altar
    for (const s of [0, 1]) for (const [x, h] of [[87, 4], [111, 6], [114, 3]]) cand('far', s ? W - x - 2 : x, 174, h, 0.35);
    /* gargoyles under the cornice, cobwebs in its corners, chains with hooks, iron for the banners */
    SELBMP.garg.forEach((r, j) => { for (let p = 0; p < r.length; p++) if (r[p] === '#') S2('mid', 128 + p, 44 + CY + j, j < 2 ? 0.36 : j > 5 ? 0.1 : 0.22 - (p % 3 === 0 ? 0.05 : 0)); }); S2('mid', 137, 47 + CY, 0.02);
    for (let k = 0; k < 5; k++) { const a = 0.2 + k * 0.28; for (let r = 3; r < 18 - k; r++) if ((r + k) % 3) S2('mid', round(84 + cos(a) * r), round(43 + CY + sin(a) * r), 0.3); } for (const r of [7, 12]) for (let a = 0.2; a < 1.35; a += 0.08) if (hash(round(a * 50), r) > 0.3) S2('mid', round(84 + cos(a) * r), round(43 + CY + sin(a) * r), 0.26);
    for (const [x, n0] of WIDE ? [[146, 16], [96, 24], [162, 9], [58, 18], [22, 30]] : [[146, 16], [96, 24], [162, 9]]) { const n = n0 - (CY >> 1), T = 43 + CY; for (let k = 0; k < n; k++) P2('mid', x, T + k, 1, 1, k % 3 === 2 ? '#3a3442' : '#1c1824'); P2('mid', x - 1, T + n, 3, 1, '#3a3442'); P2('mid', x + 1, T + 1 + n, 1, 2, '#2e2836'); P2('mid', x - 1, T + 3 + n, 3, 1, '#2e2836'); P2('mid', x - 1, T + 2 + n, 1, 1, '#2e2836'); }
    for (const hx of HX) { for (let k = 0; k < 14 + RG - CY; k++) P('mid', hx, 43 + CY + k, 1, 1, k % 3 === 2 ? '#3a3442' : '#1c1824'); for (const d of [-1, 1]) for (let k = 0; k < 6; k++) P('mid', hx + d * (2 + k * 2), 52 + RG + k, 2, 1, '#1c1824');      // an iron ring of candles over each dais
      { const R = 58 + RG; P('mid', hx - 13, R, 27, 3, '#15121a'); P('mid', hx - 13, R, 27, 1, '#48384e'); P('mid', hx - 13, R + 2, 27, 1, '#08060a'); for (const d of [-12, -6, 0, 6, 12]) { P('mid', hx + d, R + 3, 1, 2, '#15121a'); if (d) cand('mid', hx + d - (d > 0 ? 1 : 0), R, 3 + (abs(d) === 6 ? 1 : 0), 0.6); } P('mid', hx - 1, R + 3, 3, 2, '#2e2836'); P('mid', hx, R + 5, 1, 2, '#6a5230'); } }
    { const bx = FR.hs > 1 ? 115 : 194; P2('mid', bx, 44 + CY, 20, 1, '#2a2432'); P2('mid', bx, 45 + CY, 20, 1, '#08060a'); P2('mid', bx - 1, 43 + CY, 2, 4, '#1a1620'); P2('mid', bx + 19, 43 + CY, 2, 4, '#1a1620'); }
    /* braziers before the outer shafts, wax on the steps, bones and wax on the flags, blood down the warrior's steps */
    for (const s of [0, 1]) { const q = (x, y, w, h, c) => P('stage', s ? W - x - 14 - w : x + 14, y - 12, w, h, c); q(101, 171, 15, 1, '#5a4a58'); q(102, 172, 13, 3, '#15121a'); q(103, 175, 11, 1, '#0a080e'); q(104, 172, 1, 3, '#2e2836'); q(107, 176, 3, 16, '#15121a'); q(108, 176, 1, 16, '#2e2836'); q(106, 182, 5, 1, '#2e2836'); for (let k = 0; k < 6; k++) { q(106 - k, 192 + k, 2, 1, '#15121a'); q(110 + k, 192 + k, 2, 1, '#15121a'); } q(103, 170, 11, 1, '#c8501c'); q(105, 170, 3, 1, '#ffae5c'); q(110, 170, 1, 1, '#ffd27a'); }
    for (let y = 186; y < 258 + BY; y++) { const k = (y - 150) / 36, hw = round(8 * k), z = floor(900 / (y - 150)); P('stage', 240 - hw, y, hw * 2 + 1, 1, z % 3 === 0 ? '#2c060c' : '#3e0a10'); P('stage', 240 - hw, y, max(1, round(k)), 1, '#8a6a24'); P('stage', 240 + hw - max(1, round(k)) + 1, y, max(1, round(k)), 1, '#8a6a24'); if (hw > 6) { P('stage', 240 - hw + round(k) + 1, y, 1, 1, '#1a0408'); P('stage', 240 + hw - round(k) - 1, y, 1, 1, '#1a0408'); } }      // the runner from the altar toward us
    { const BP = { h: '#e0d4b8', '#': '#a89c84', l: '#6e6258', o: '#120c14' }, WP = { h: '#ffe0a8', '#': '#c8a878', l: '#7a5a48', o: '#1a0c10' }, spr = (rows, x, y, pal, flip) => rows.forEach((r, j) => { for (let p = 0; p < r.length; p++) { const ch = r[flip ? r.length - 1 - p : p]; if (ch !== '.') P('stage', x + p, y + j, 1, 1, pal[ch]); } });
      const bone = (x0, y0, x1, y1) => { const n = max(abs(x1 - x0), abs(y1 - y0)); for (let k = 0; k <= n; k++) { const x = round(x0 + (x1 - x0) * k / n), y = round(y0 + (y1 - y0) * k / n); P('stage', x, y, 1, 1, BP.h); P('stage', x, y + 1, 1, 1, BP['#']); P('stage', x, y + 2, 1, 1, '#07050c'); } for (const [x, y] of [[x0, y0], [x1, y1]]) { P('stage', x - 1, y - 1, 3, 4, BP['#']); P('stage', x - 1, y - 1, 3, 1, BP.h); P('stage', x, y + 1, 1, 1, BP.l); P('stage', x - 1, y + 3, 3, 1, '#07050c'); } };
      const tall = (x, y, h) => { cand('stage', x, y, h, 1); P('stage', x - 1, y - 1, 4, 1, '#8c8070'); P('stage', x + 2, y - h + 2, 1, min(4, h - 3), '#e8d8b0'); P('stage', x + 2, y - h + 2 + min(4, h - 3), 1, 1, '#b0a088'); };
      for (let k = 0; k < 3; k++) for (let a = 0.3; a < 2.6; a += 0.16) P('stage', round(246 + cos(a) * (6 + k * 3)), round(229 - sin(a) * (4 + k * 1.5) + k * 2), 1, 1, k & 1 ? BP['#'] : BP.l);         // ribs
      tall(241, 232, 6); tall(252, 240, 13); tall(222, 236, 5);
      bone(224, 229, 236, 226); spr(SELSK[1], 224, 232, BP); spr(SELSK[2], 250, 242, WP, 1); tall(232, 243, 9);
      bone(244, 252, 259, 249); spr(SELSK[0], 234, 241, WP); spr(SELSK[2], 224, 248, BP); bone(221, 254, 233, 255); tall(248, 254, 4); P('stage', 247, 254, 5, 1, '#8c8070'); }
    for (const s of [0, 1]) for (const [x, y, h] of [[137, 187, 5], [205, 187, 4], [131, 195, 6], [211, 195, 3], [134, 195, 3], [104, 214, 7], [109, 217, 4], [22, 252, 9], [30, 256, 6], [40, 250, 12], [50, 257, 5], [92, 250, 6], [98, 253, 4]]) cand('stage', s ? W - x - 2 : x, y, h, 1);
    for (const [x, y, w] of [[128, 207, 9], [150, 210, 5], [208, 208, 6], [120, 205, 4], [186, 211, 7]]) { P('stage', x, y, w, 2, '#5a0810'); P('stage', x + 1, y, max(1, w - 3), 1, '#8a0e16'); } for (const [x, y, h] of [[152, 182, 4], [167, 182, 3], [189, 182, 4], [158, 190, 4], [183, 190, 3], [146, 198, 5], [176, 198, 4], [200, 198, 5]]) { P('stage', x, y, 1, h, '#8a0e16'); P('stage', x, y + h, 1, 1, '#c8141e'); }
    for (const [x, y, w] of [[304, 211, 3], [338, 209, 2], [226, 206, 3], [262, 208, 2], [92, 226, 4], [386, 230, 3]]) { P('stage', x, y, w, 2, '#2e2236'); P('stage', x, y, w, 1, '#48384e'); P('stage', x, y + 2, w + 1, 1, '#07050c'); } };
  const shaft = i => { const c = mk(LW, LH), x = c.getContext('2d'), cl = 240 + (i ? 6 : -6), hx = HX[i], a0 = hx - 30, a1 = hx + 30; x.fillStyle = i ? '#ffe9a8' : '#ff5a3c';
    for (let y = RY + 2; y < 206; y++) { const t = (y - RY - 2) / (204 - RY), xl = cl - 8 + (a0 - cl + 8) * t, xr = cl + 8 + (a1 - cl - 8) * t; for (let p = floor(xl); p <= xr; p++) { const u = (p - xl) / (xr - xl); if (u < 0 || u > 1) continue; if (u > 0.05 && u < 0.95 && sin(u * 16 + i * 2) > 0.35) x.fillRect(p + M, y + OY, 1, 1); } } return c; };
  const fog = () => { const fw = 256, fh = 44, c = mk(fw, fh), x = c.getContext('2d'); x.fillStyle = '#3a3048'; for (let y = 0; y < fh; y++) for (let p = 0; p < fw; p++) { const u = p / fw, n = fbm(p * 0.035, y * 0.11) * (1 - u) + fbm((p - fw) * 0.035, y * 0.11) * u; if ((n * 1.7 - 0.5) * sin(PI * y / fh) > 0.44 && (y & 1)) x.fillRect(p, y, 1, 1); } return c; };
  const vine = (F, pts, c0, c1) => { for (let j = 0; j < pts.length - 1; j++) { const [x0, y0] = pts[j], [x1, y1] = pts[j + 1], n = ceilN(hypot(x1 - x0, y1 - y0)); for (let k = 0; k <= n; k++) { const x = round(x0 + (x1 - x0) * k / n), y = round(y0 + (y1 - y0) * k / n); F(x, y, 2, 2, c0); F(x, y, 1, 1, c1); if ((k + j * 3) % 5 === 0) { const d = (k + j) & 1 ? 1 : -1; F(x + d * 2, y - 1, 1, 1, c1); F(x + d * 3, y - 2, 1, 1, c0); } } } }, ceilN = v => max(1, Math.ceil(v));
  const front = () => { const M2 = SEL.M2 + OX, c = mk(W + M2 * 2, 84 + BY), x = c.getContext('2d'), F = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px + M2, py - 186 + BY, w, h); };
    for (const s of [0, 1]) { const q = (px, py, w, h, col) => F(s ? W - px - w + OX : px - OX, py, w, h, col), V = pts => vine(q, pts, '#0c120c', '#2a3a24');
      V([[-20, 268], [4, 252], [10, 236], [24, 226], [30, 210], [44, 204], [52, 192]]); V([[10, 236], [-6, 222], [2, 206], [-4, 196]]); V([[-10, 270], [26, 262], [48, 266], [70, 256], [92, 262], [108, 254]]); V([[70, 256], [78, 244], [90, 240]]); V([[24, 226], [40, 228], [54, 222]]);
      for (const [rx, ry] of [[52, 191], [90, 239], [-4, 195], [108, 253], [54, 221]]) { q(rx - 1, ry - 1, 4, 3, '#7a0c14'); q(rx, ry - 2, 2, 5, '#7a0c14'); q(rx, ry - 1, 2, 2, '#d0281e'); q(rx, ry - 1, 1, 1, '#ff8a6a'); }
      { const B = '#050308', E = '#231a2c'; q(99, 204, 3, 56, B); q(100, 204, 1, 56, E); q(91, 206, 19, 2, B); q(91, 206, 19, 1, E); for (const [dx, hh] of [[-8, 7], [0, 10], [8, 7]]) { q(99 + dx, 204 - (dx ? 0 : 2), 3, 2, B); q(100 + dx - 1, 205 - hh - (dx ? 0 : 2), 3, hh, '#c8b898'); q(100 + dx + 1, 205 - hh - (dx ? 0 : 2), 1, hh, '#7a6e60'); q(100 + dx - 1, 205 - hh - (dx ? 0 : 2), 3, 1, '#f0e0b8'); } q(96, 222, 9, 2, B); q(97, 221, 7, 1, E); q(94, 254, 13, 4, B); q(95, 253, 11, 1, E); for (const yy of [212, 232, 244]) q(98, yy, 5, 2, B);     // an iron candle stand, close to us
        q(48, 226, 30, 40, B); q(52, 220, 22, 6, B); q(56, 216, 14, 4, B); q(60, 213, 6, 3, B); q(48, 226, 1, 40, E); q(52, 220, 1, 6, E); q(56, 216, 1, 4, E); q(60, 213, 6, 1, E); q(60, 213, 1, 3, E); q(77, 226, 1, 40, '#120e1a'); q(58, 230, 10, 1, E); q(57, 231, 1, 9, E); q(58, 240, 10, 1, '#120e1a'); q(68, 231, 1, 9, '#120e1a'); q(62, 222, 2, 2, E); q(54, 246, 18, 1, E); }                                                  // a pew end
      q(-30, 262, 70, 8, '#040307'); q(-30, 262, 70, 1, '#1c1624'); q(4, 258, 14, 4, '#040307'); q(4, 258, 14, 1, '#231a2c'); }
    return c; };
  const banner = (i, lit2) => { const bw = 14, bh = 46, c = mk(bw + 8, bh), x = c.getContext('2d'), R0 = i ? ['#070a1c', '#0e1430', '#18204a', '#243068', '#e0be58'] : ['#16040a', '#2c060c', '#4a0a12', '#6e1018', '#d8b46a'], bmp = i ? SELBMP.hammer : SELBMP.sword;
    for (let y = 0; y < bh; y++) for (let p = 0; p < bw; p++) { const rag = y > bh - 14 && hash(p >> 1, i + 3) * 14 < y - (bh - 14), tear = hash(p >> 1, (y >> 1) + i * 9) > 0.92 && y > 10 || hash(p, y + i * 40) > 0.98; if (rag || tear) continue; const fold = sin(p * 1.05 + i) * 0.5 + 0.5, trim = y < 2 || y === 4; let k = fold > 0.72 ? 2 : fold > 0.3 ? 1 : 0; if (lit2) k++; if (p === 0 || p === bw - 1) k = max(0, k - 1); x.fillStyle = trim ? R0[4] : R0[min(3, k)]; x.globalAlpha = trim ? (lit2 ? 0.9 : 0.5) : 1; x.fillRect(p + 4, y, 1, 1); }
    x.globalAlpha = lit2 ? 1 : 0.6; x.fillStyle = R0[4]; bmp.forEach((r, y) => { for (let p = 0; p < r.length; p++) if (r[p] === '#') x.fillRect(6 + p, 10 + y, 1, 1); }); x.globalAlpha = 1; return c; };
  /* a slab of carved stone with a bevel, chisel marks, iron corners and rivets */
  const slab = (w, h, top, gable) => paint(w, h, (x, y) => { const v = slab0(x, y, w, h, top, gable); return v < 0 ? v : round(v * 12) / 12; }, SELIRON), slab0 = (x, y, w, h, top, gable) => { const cx = (w - 1) / 2, g2 = gable ? max(0, round(abs(x - cx) * 0.3) - 2) : 0, y0 = top + g2, e = min(x, w - 1 - x, y - y0, h - 1 - y); if (y < y0 || e < 0) return -1; if (e === 0) return 0.02;
    if (e < 4) return x < 4 || y - y0 < 4 ? (e === 1 ? 0.5 : 0.34) : e === 1 ? 0.1 : 0.17; return e === 4 ? 0 : 0.02; };
  const iron = (F, w, y0, h) => { for (const [cx2, cy, sx, sy] of [[0, y0, 1, 1], [w - 1, y0, -1, 1], [0, h - 1, 1, -1], [w - 1, h - 1, -1, -1]]) { for (let k = 0; k < 9; k++) { F(cx2 + sx * k - (sx < 0 ? 0 : 0), cy, 1, 1, '#15121a'); F(cx2, cy + sy * k, 1, 1, '#15121a'); F(cx2 + sx * k, cy + sy, 1, 1, k < 7 ? '#2e2836' : '#15121a'); F(cx2 + sx, cy + sy * k, 1, 1, k < 7 ? '#2e2836' : '#15121a'); } F(cx2 + sx * 2, cy + sy * 2, 2, 2, '#0a080e'); F(cx2 + sx * 2 + (sx < 0 ? 1 : 0), cy + sy * 2 + (sy < 0 ? 1 : 0), 1, 1, '#8c7c86'); F(cx2 + sx * 7, cy + sy, 1, 1, '#8c7c86'); F(cx2 + sx, cy + sy * 7, 1, 1, '#8c7c86'); } };
  const bit = (F, b, px, py, col) => b.forEach((r, y) => { for (let p = 0; p < r.length; p++) if (r[p] === '#') F(px + p, py + y, 1, 1, col); });
  /* a shaped plate: the rim is bevelled ring by ring, lit from the top left; T lists the rings from the outside in */
  const shaped = (w, h, inside, T) => { const D = new Uint8Array(w * h), n = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : D[y * w + x]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) D[y * w + x] = inside(x, y) ? 99 : 0;
    for (let d = 1; d <= T.length; d++) { const hit = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (D[y * w + x] !== 99) continue; const e = d - 1; if (n(x - 1, y) === e || n(x + 1, y) === e || n(x, y - 1) === e || n(x, y + 1) === e) hit.push(y * w + x); } for (const i of hit) D[i] = d; }
    const c = mk(w, h), cx = c.getContext('2d'); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = D[y * w + x]; if (!d) continue; const t = d === 99 ? T.field : T[d - 1]; cx.fillStyle = Array.isArray(t) ? t[n(x - 1, y - 1) < n(x + 1, y + 1) ? 0 : 1] : t; cx.fillRect(x, y, 1, 1); } return [c, cx]; };
  const links = (F, x, y0, y1) => { for (let y = y0, k = 0; y < y1; y += 4, k++) { if (k & 1) { F(x, y - 1, 1, 6, '#2a2432'); } else { F(x - 1, y, 3, 4, '#3a3442'); F(x, y + 1, 1, 2, '#050308'); F(x - 1, y, 1, 3, '#70606e'); F(x + 1, y + 1, 1, 3, '#15121a'); } } };
  const ribbon = (F, x0, x1, y, h, c) => { for (const [tx, d] of [[x0 - 4, 1], [x1 + 1, -1]]) for (let r = 0; r < h; r++) { const cutIn = abs(r - (h - 1) / 2) < 1.2 ? 2 : abs(r - (h - 1) / 2) < 2.2 ? 1 : 0; F(d > 0 ? tx + cutIn : tx, y + 2 + r, 4 - cutIn, 1, c[2]); } F(x0 - 1, y + h, 1, 2, '#050308'); F(x1 + 1, y + h, 1, 2, '#050308');
    F(x0 - 1, y - 1, x1 - x0 + 3, h + 2, '#050308'); F(x0, y, x1 - x0 + 1, h, c[1]); F(x0, y, x1 - x0 + 1, 1, c[0]); F(x0, y + h - 1, x1 - x0 + 1, 1, c[2]); F(x0, y, 1, h, c[2]); F(x1, y, 1, h, c[2]); };
  const drip = (F, x, y, len, on) => { F(x, y, 1, len, on ? '#8a0e16' : '#4a0a10'); F(x, y + len, 2, 3, on ? '#c8141e' : '#6a0e14'); F(x - 1, y + len + 1, 1, 1, on ? '#8a0e16' : '#4a0a10'); F(x, y + len + 3, 1, 1, on ? '#8a0e16' : '#4a0a10'); if (on) F(x, y + len, 1, 1, '#ff7a6a'); };
  const panel = (i, on, KEYS, HP) => { const C = CLS[i], pw = 86, ph = 206, cm = 42.5, B = 182;
    const inside = (x, y) => { const dx = abs(x - cm); if (y < 7) return y >= 4 ? dx < 2 : dx < 1 || (y === 2 && dx < 2); if (y < 31) return dx <= 39 * sin(PI / 2 * ((y - 6) / 25) ** 0.7); if (y < 36) return dx <= 42; if (y < B) return dx <= 39.5; if (y < B + 6) return dx <= 42; if (y < B + 10) return (dx >= 28 && dx <= 38) || dx <= 7 - (y - B - 6); if (y < B + 22) return dx <= max(0.6, 5.5 - (y - B - 10) * 0.45); return false; };
    const inl = on ? (i ? ['#e8c45c', '#8a6a24'] : ['#d03a34', '#68121a']) : (i ? ['#7a6434', '#3a2c1c'] : ['#6a1a1c', '#2c0a0e']), acc = on ? C.hi : C.lo, gold = on ? '#ffd27a' : '#a08a58', tx = on ? '#f4ecd8' : '#b8aca0', dimtx = on ? '#b0a49c' : '#8a8078', K = '#050308';
    const [c, x] = shaped(pw, ph, inside, Object.assign([K, on ? ['#70606e', '#120e1a'] : ['#48384e', '#0c0912'], ['#2e2836', '#1c1824'], ['#0c0912', '#3a3442'], inl], { field: on ? (i ? '#0a0e24' : '#16060a') : (i ? '#07091a' : '#0e0508') }));
    const F = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
    x.globalCompositeOperation = 'destination-over'; links(F, 20, 0, 16); links(F, 65, 0, 16); x.globalCompositeOperation = 'source-over';
    /* the emblem in its medallion: a wreath of thorns for the warrior, rays for the paladin */
    for (let a = 0; a < 48; a++) { const an = a / 48 * PI * 2, r0 = 11.2, px = cm + cos(an) * r0, py = 26.5 + sin(an) * r0; if (i) { if (a % 4 === 0) for (let r = 11; r < (a % 8 ? 13.2 : 15.2); r += 0.9) F(round(cm + cos(an) * r - 0.5), round(26.5 + sin(an) * r - 0.5), 1, 1, r > 13 ? inl[1] : inl[0]); } else { F(round(px - 0.5), round(py - 0.5), 1, 1, a % 3 ? (on ? '#7a9456' : '#46583a') : (on ? '#3a4a30' : '#243020')); if (a % 4 === 1) for (const r of [12.6, 13.8, 15]) F(round(cm + cos(an + 0.25) * r - 0.5), round(26.5 + sin(an + 0.25) * r - 0.5), 1, 1, r > 14 ? (on ? '#d8e0a0' : '#7a8a5a') : (on ? '#a8c070' : '#5a6e44')); if (a % 12 === 6) F(round(cm + cos(an) * 12.4 - 0.5), round(26.5 + sin(an) * 12.4 - 0.5), 1, 1, on ? '#e02a2a' : '#7a1418'); } }
    for (let py = 17; py < 37; py++) for (let px = 33; px < 53; px++) { const r = hypot(px - cm, py - 26.5); if (r > 9.6) continue; F(px, py, 1, 1, r > 8.5 ? K : r > 6.7 ? (px + py < 68 ? (on ? '#f0d070' : '#8a7448') : (on ? '#8a6a24' : '#4a3c20')) : r > 5.9 ? K : C.field); }
    bit(F, (i ? SELBMP.hammer : SELBMP.sword).slice(1, 10), 38, 22, on ? '#f4e6c8' : '#9a8c7c');
    for (const [gx, gy] of SELGEM) { F(gx - 2, gy - 2, 5, 5, K); F(gx - 1, gy - 1, 3, 3, inl[1]); F(gx - 1, gy - 1, 2, 2, inl[0]); if (on) F(gx - 1, gy - 1, 1, 1, '#fff4d8'); }
    /* true facts: the health the game gives this hero, the weapon, the part he plays */
    bit(F, SELICO[2], 11, 43, K); bit(F, SELICO[2], 10, 42, acc); selTxt(1, 'LIV', 20, 42, tx, 0, 0, 1, x); F(51, 40, 25, 11, K); F(52, 41, 23, 9, on ? '#231a2c' : '#17121c'); F(52, 41, 23, 1, on ? '#48384e' : '#2a2432'); selTxt(1, String(HP), 64, 42, gold, 1, 3, 1, x);
    bit(F, SELICO[0], 11, 54, K); bit(F, SELICO[0], 10, 53, acc); selTxt(1, SELFACT[i][0], 20, 53, tx, 0, 0, 1, x); selSmall(SELFACT[i][1], 76, 55, dimtx, 2, x);
    /* three moves, each on its own card: the key that does it, its name, one line */
    SELMOVE[i].forEach((mv, r) => { const y = SELCARD(r), kw = max(11, KEYS[r].length * 6 + 5); F(8, y, 70, 17, K); F(9, y + 1, 68, 15, on ? '#1c1622' : '#130f18'); F(9, y + 1, 68, 1, on ? '#3a2c42' : '#231a2c'); F(9, y + 15, 68, 1, '#0a080e');
      F(10, y + 2, kw, 9, '#030206'); F(11, y + 2, kw - 2, 7, on ? '#3a2c42' : '#2a2230'); F(11, y + 2, kw - 2, 1, on ? '#8c7c86' : '#5a485e'); F(11, y + 9, kw - 2, 1, '#17121c'); selTxt(1, KEYS[r], 10 + (kw >> 1) + (KEYS[r].length === 1 ? 1 : 0), y + 2, on ? '#f4ecd8' : '#a89c98', 1, 3, 1, x);
      selTxt(1, mv[0], 13 + kw, y + 2, on ? gold : dimtx, 0, 0, 1, x); selSmall(mv[1], 11, y + 11, dimtx, 0, x); });
    F(11, 120, 64, 3, K); F(12, 121, 62, 1, inl[0]); for (const d of [-1, 1]) { F(42 + d * 8, 120, 3, 3, K); F(43 + d * 8, 121, 1, 1, gold); F(42 + d * 31, 121, 2, 2, inl[0]); }
    /* three talent paths, each a small crest, its name and what it gives */
    for (let r = 0; r < 3; r++) { const y = 122 + r * 15, br = typeof TAL !== 'undefined' && TAL[i] && TAL[i][r]; for (let j = 0; j < 11; j++) { const w = j < 7 ? 11 : 11 - (j - 6) * 2, px = 10 + ((11 - w) >> 1); F(px, y + j, w, 1, K); if (w > 2 && j > 0) F(px + 1, y + j, w - 2, 1, j === 1 ? inl[0] : j < 7 ? C.field : inl[1]); } bit(F, SELBMP.t[i][r], 12, y + 2, acc); if (br) selTxt(1, br.n, 23, y, tx, 0, 0, 1, x); selSmall(SELTAL[i][r], 24, y + 8, dimtx, 0, x); }
    ribbon(F, 17, 68, 168, 10, on ? ['#3a3442', '#17121c', '#0c0912'] : ['#231d2b', '#100c14', '#08060a']);
    bit(F, SELBMP.skull, 39, B + 1, K); bit(F, SELBMP.skull, 38, B, on ? '#d8d0b8' : '#8a8474'); F(41, B + 3, 2, 2, '#0a0408'); F(44, B + 3, 2, 2, '#0a0408'); F(43, B + 5, 1, 1, '#0a0408'); F(42, B + 18, 2, 3, inl[0]); F(42, B + 18, 1, 1, on ? '#fff4d8' : inl[0]);
    if (!i) { for (const [bx, bl] of [[5, 13], [8, 5], [80, 9], [77, 17], [3, 4]]) drip(F, bx, 36, bl, on); for (const [bx, bl] of [[30, 3], [56, 5]]) drip(F, bx, 16 + (bx > 40 ? 2 : 0), bl, on); for (const [px, w] of [[4, 9], [71, 11]]) { F(px, B - 1, w, 2, on ? '#8a0e16' : '#4a0a10'); F(px + 1, B - 1, w - 4, 1, on ? '#c8141e' : '#6a0e14'); if (on) F(px + 2, B - 1, 2, 1, '#ff7a6a'); } drip(F, 6, B + 6, 5, on); drip(F, 78, B + 6, 3, on); }
    else for (const [px, py] of [[13, 60], [72, 108], [14, 150], [70, 158]]) { F(px, py - 1, 1, 3, inl[1]); F(px - 1, py, 3, 1, inl[1]); F(px, py, 1, 1, inl[0]); }
    return c; };
  const pip = i => { const c = mk(3, 5), x = c.getContext('2d'); bit((px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); }, SELPIP, 0, 0, CLS[i].hi); x.fillStyle = i ? '#fff4c8' : '#ffc0a0'; x.fillRect(1, 0, 1, 2); x.fillRect(0, 1, 1, 1); x.fillStyle = CLS[i].lo; x.fillRect(2, 3, 1, 1); x.fillRect(1, 4, 1, 1); return c; };
  const plate = () => { const pw = 160, c = mk(pw, 34), x = c.getContext('2d'), F = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
    links(F, 22, 0, 6); links(F, pw - 23, 0, 6);
    x.drawImage(slab(pw, 28, 3, 0), 0, 0); iron(F, pw, 3, 28); for (const px of [10, pw - 13]) { F(px, 14, 3, 3, '#c02a24'); F(px + 1, 13, 1, 5, '#c02a24'); F(px + 1, 15, 1, 1, '#ffb080'); }
    for (const [bx, bl] of [[30, 2], [101, 3], [131, 1]]) drip(F, bx, 28, bl, 1);
    selBig('VÄLJ DIN HJÄLTE', pw / 2, 11, ['#fff8e8', '#dccdb4', '#94847a', '#f0e4d0'], 1, x); return c; };
  /* the name on a cartouche: notched iron or steel, a crest with the emblem above, the role on a strip beneath */
  const plaque = (i, on) => { const C = CLS[i], pw = 110, ph = 46, cm = 54.5, K = '#050308';
    const inside = (x, y) => { const dx = abs(x - cm); if (y < 8) return dx <= (y < 3 ? 4 + y * 2 : 9); if (y < 31) return dx <= 52 - max(0, 3 - (y - 8)) - max(0, y - 27) && !(dx > 49 && abs(y - 19) < 3); if (y < 43) return dx <= 43 || (y >= 33 && dx <= 49 && !(dx > 46 && abs(y - 38) < 2)); return false; };
    const trim = on ? (i ? ['#e8c45c', '#8a6a24'] : ['#b02428', '#4e0e16']) : (i ? ['#7a6434', '#3a2c1c'] : ['#5a1418', '#2c0a0e']);
    const [c, x] = shaped(pw, ph, inside, Object.assign([K, on ? (i ? ['#8c9cb4', '#1a2030'] : ['#70606e', '#120e1a']) : ['#48384e', '#0c0912'], i ? ['#3a4658', '#222a3a'] : ['#2e2836', '#1c1824'], trim], { field: i ? (on ? '#0c1220' : '#080c16') : (on ? '#120c12' : '#0c080c') }));
    const F = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
    F(4, 31, 102, 1, K); F(12, 32, 86, 1, trim[1]);
    for (const px of [8, 100]) for (const py of [14, 25]) { F(px - 1, py - 1, 3, 3, K); F(px, py, 1, 1, on ? '#b0a2a6' : '#5a485e'); }
    if (i) { F(52, 3, 5, 2, trim[0]); F(54, 5, 1, 4, trim[0]); F(52, 3, 5, 1, on ? '#fff4c8' : trim[0]); } else { F(54, 2, 1, 7, on ? '#f4e6c8' : '#9a8c7c'); F(52, 6, 5, 1, trim[0]); F(54, 9, 1, 1, trim[0]); }
    selBig(C.name, cm + 0.5, 13, on ? (i ? ['#fff4c8', '#e8b84a', '#8a6a24', '#ffd98a'] : ['#ffa88a', '#d8281e', '#7a0c14', '#f04a36']) : (i ? ['#b09a5c', '#8a7438', '#4a3c1c', '#9a8648'] : ['#a8463c', '#7a1a1c', '#3a0a0e', '#8a2a26']), 1, x, SELGF);
    if (!i) for (const [bx, bl] of [[22, 2], [47, 3], [71, 1], [88, 3]]) { F(bx, 26, 1, bl, on ? '#8a0e16' : '#4a0a10'); F(bx, 26 + bl, 1, 2, on ? '#d8281e' : '#6a0e14'); }
    else if (on) for (const [px, py] of [[20, 11], [90, 11]]) { F(px, py - 1, 1, 3, '#e8c45c'); F(px - 1, py, 3, 1, '#e8c45c'); F(px, py, 1, 1, '#fff4c8'); }
    selTxt(1, C.role, cm + 0.5, 34, on ? '#f4ecd8' : '#a89c98', 1, 0, 1, x); return c; };
  /* the keys, each on its own carved cap, on a rail of iron along the foot of the picture */
  const hint = it => { const W = RW, c = mk(W, 15), x = c.getContext('2d'), F = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); }, tw = s => { let w = -1; for (const ch of s) { const G = HF5.g[ch]; w += (G ? G.w : ch === ',' || ch === '·' ? 1 : HF5.sp) + 1; } return w; }, AR = '←→↑↓';
    F(0, 0, W, 15, '#07050c'); F(0, 0, W, 1, '#3a2c42'); F(0, 1, W, 1, '#1a1422'); F(0, 2, W, 1, '#030206'); for (let px = 6; px < W; px += 36) { F(px, 6, 2, 2, '#231a2c'); F(px, 6, 1, 1, '#48384e'); }
    const wOf = s => s === '*' ? 5 : s[0] === '[' ? (AR.includes(s[1]) || s.length === 2 ? 11 : tw(s.slice(1)) + 6) : tw(s), gap = (a, b) => a[0] === '[' && b[0] === '[' ? 2 : a === '*' || b === '*' ? 8 : 5; let tot = 0; it.forEach((s, j) => { tot += wOf(s) + (j ? gap(it[j - 1], s) : 0); });
    let px = (W - tot) >> 1; it.forEach((s, j) => { if (j) px += gap(it[j - 1], s); const w = wOf(s);
      if (s === '*') { F(px + 2, 5, 1, 5, '#8a6a24'); F(px + 1, 6, 3, 3, '#8a6a24'); F(px, 7, 5, 1, '#8a6a24'); F(px + 2, 7, 1, 1, '#ffd27a'); }
      else if (s[0] === '[') { F(px, 1, w, 13, '#030206'); F(px + 1, 2, w - 2, 9, '#3a2c42'); F(px + 1, 2, w - 2, 1, '#8c7c86'); F(px + 1, 2, 1, 9, '#5a485e'); F(px + 1, 11, w - 2, 2, '#17121c'); const k = s.slice(1), d = AR.indexOf(k);
        if (d >= 0 && k.length === 1) { for (let j2 = 0; j2 < 4; j2++) { if (d < 2) F(d === 0 ? px + 2 + j2 : px + 8 - j2, 6 - j2, 1, 1 + j2 * 2, '#f4ecd8'); else F(px + 5 - j2, d === 2 ? 3 + j2 : 9 - j2, 1 + j2 * 2, 1, '#f4ecd8'); } if (d < 2) F(d === 0 ? px + 6 : px + 2, 5, 3, 3, '#f4ecd8'); else F(px + 4, d === 2 ? 7 : 3, 3, 3, '#f4ecd8'); } else selTxt(1, k, px + (w >> 1) + (k.length === 1 ? 1 : 0), 3, '#f4ecd8', 1, 3, 1, x); }
      else selTxt(1, s, px, 4, '#c8bca8', 0, 0, 1, x); px += w; }); return c; };
  const shadow = () => { const c = mk(36, 5), x = c.getContext('2d'); x.fillStyle = '#020104'; for (let y = 0; y < 5; y++) for (let p = 0; p < 36; p++) { const d = hypot((p - 17.5) / 18, (y - 2) / 2.5); if (d < 1) x.fillRect(p, y, 1, 1); } return c; };
  /* the dark at the rim of the picture: flat bands top and bottom, and corners closed in with an ordered dither */
  const edge = () => { const c = mk(RW, RH), x = c.getContext('2d'); x.fillStyle = '#020105';
    x.globalAlpha = 1; const T = [[0.035, 0.5], [0.07, 0.36], [0.105, 0.22], [0.14, 0.1]], Bm = [[0.025, 0.56], [0.05, 0.4], [0.075, 0.24], [0.1, 0.1]]; let y0 = 0;
    for (const [n, a] of T) { const y1 = round(n * RH); x.globalAlpha = a; x.fillRect(0, y0, RW, y1 - y0); y0 = y1; } y0 = RH; for (const [n, a] of Bm) { const y1 = RH - round(n * RH); x.globalAlpha = a; x.fillRect(0, y1, RW, y0 - y1); y0 = y1; }
    x.globalAlpha = 0.5; for (let y = 0; y < RH; y++) for (let p = 0; p < RW; p++) { const d = hypot((p - RW / 2) / (RW * 0.62), (y - RH * 0.48) / (RH * 0.66)), k = clamp((d - 0.72) / 0.36, 0, 1); if (k > 0 && B4(p, y) < k) x.fillRect(p, y, 1, 1); }
    return c; };
  return [
    () => { A.far = field(far); }, () => { A.mid = field(mid); }, () => { A.stage = field(stage); decor(); },
    () => { L.far = bake('far'); L.mid = bake('mid'); L.stage = bake('stage'); },
    () => { L.farL = [lit('far', Ffire, SELR.fire, 2.2), lit('far', Fhero(0), SELR.blood, 2.0), lit('far', Fhero(1), SELR.gold, 2.0)]; },
    () => { L.midL = [lit('mid', Ffire, SELR.fire, 3), lit('mid', Fhero(0), SELR.blood, 2.4), lit('mid', Fhero(1), SELR.gold, 2.4)]; },
    () => { L.stageL = [lit('stage', Ffire, SELR.fire, 2.4), lit('stage', Fhero(0), SELR.blood, 2.6), lit('stage', Fhero(1), SELR.gold, 2.6)]; },
    () => { L.shaft = [shaft(0), shaft(1)]; L.fog = fog(); L.front = front(); L.shadow = shadow(); L.edge = edge(); L.glass = [gmask('#ff5a3c'), gmask('#ffd27a'), gmask('#ff9a5a'), gmask('#9aa8ff')]; },
    () => { L.ban = [[banner(0, 0), banner(0, 1)], [banner(1, 0), banner(1, 1)]]; L.mkPan = panel; L.pan = [null, null]; L.panK = ['', '']; L.pip = [pip(0), pip(1)]; L.mkHint = hint; L.hint = null; L.hintK = ''; L.plq = [[plaque(0, 0), plaque(0, 1)], [plaque(1, 0), plaque(1, 1)]]; L.plate = plate();
      SEL.off = mk(300, 170); SEL.ox = SEL.off.getContext('2d');
      try { if (typeof wFlames === 'function') L.braz = [0, 1].map(v => wFlames(16, 36, 8, WFM, 120 + v * 9, 4)); } catch (e) { L.braz = null; }
      for (let i = 0; i < 2; i++) { const h = mkHero0(0); h.id = i; h.slot = 0; h.km = { l: [], r: [], jump: [], drop: [] }; h.face = i ? -1 : 1; h.hx = h.x = -6000 - i * 900; h.y = GY; try { h.pg = mkProg(); applyStats(h); } catch (e) { } SEL.dh[i] = h; }
      A.far = A.mid = A.stage = null; SEL.bg = L.far; }];
}
function buildSel() { if (SEL.bg) return; if (!SEL.steps) SEL.steps = selSteps(); while (SEL.steps.length) SEL.steps.shift()(); }
function selWarm() { if (SEL.bg) return; try { if (!SEL.steps) SEL.steps = selSteps(); if (SEL.steps.length) SEL.steps.shift()(); if (SEL.steps.length) setTimeout(selWarm, 60); } catch (e) { SEL.steps = null; } }
function selDom() { const e = $('sel'); if (e && !SEL.dom) { e.innerHTML = ''; SEL.dom = true; } }

/* ---------- the player's own keys (js/game.js KM, set by the settings screen): what they are called, and which of them steer this screen ---------- */
function selNet() { try { return typeof NET !== 'undefined' && NET.on && NET.phase === 'game' ? (NET.role === 'guest' ? 2 : 1) : 0; } catch (e) { return 0; } }
function selKeyName(c) { let s = ''; try { s = typeof setName === 'function' ? setName(c) : c.replace('Key', ''); } catch (e) { } s = String(s || '').toUpperCase(); if (s === 'MELLANSLAG') s = 'MELLANSLAG'; return [...s].filter(ch => '←→↑↓,'.includes(ch) || (typeof HF5 !== 'undefined' && HF5.g[ch]) || ch === ' ').join('') || '?'; }
function selHintItems() { const K = typeof KM !== 'undefined' ? KM : null, one = v => Array.isArray(v) ? v[0] : v, cap = c => '[' + selKeyName(c), net = selNet(); if (!K) return ['[ENTER', 'BÖRJA'];
  if (net) { const m = K[net === 2 ? 0 : 1]; return [cap(one(m.l)), cap(one(m.r)), 'VÄLJ', '*', cap(m.atk), '[ENTER', 'REDO', '*', 'VARJE SPELARE VÄLJER SJÄLV']; }
  if (!twoP) { const m = K[0], a = [cap(one(m.l)), cap(one(m.r))]; if (Array.isArray(m.l) && m.l[1] && Array.isArray(m.r) && m.r[1]) a.push(cap(m.l[1]), cap(m.r[1])); return [...a, 'VÄLJ', '*', '[ENTER', 'BÖRJA', '*', '[ESC', 'TILLBAKA']; }
  return ['S1', cap(one(K[1].l)), cap(one(K[1].r)), cap(K[1].atk), '*', 'S2', cap(one(K[2].l)), cap(one(K[2].r)), cap(K[2].atk), '*', '[ENTER', 'BÅDA REDO', '*', '[ESC', 'TILLBAKA']; }
/* a pressed key becomes one of the screen's own commands (the names of the default keys), so rebinding in the settings carries over */
function selCode(c) { if (c === 'NumpadEnter') return 'Enter'; if (['Enter', 'Escape', 'Backspace'].includes(c)) return c;
  try { const K = KM, has = (v, k) => Array.isArray(v) ? v.includes(k) : v === k;
    if (!twoP) { const m = K[0]; return has(m.l, c) ? 'KeyA' : has(m.r, c) ? 'KeyD' : c === m.atk || c === 'Space' ? 'KeyJ' : ''; }
    const a = K[1], b = K[2]; if (selNet()) return has(a.l, c) ? 'KeyA' : has(a.r, c) ? 'KeyD' : c === a.atk ? 'KeyJ' : '';   /* online: this keyboard only steers its own player (js/net.js carries the other one) */
    return has(a.l, c) ? 'KeyA' : has(a.r, c) ? 'KeyD' : c === a.atk ? 'KeyJ' : has(b.l, c) ? 'ArrowLeft' : has(b.r, c) ? 'ArrowRight' : c === b.atk ? 'Comma' : ''; }
  catch (e) { return c; } }

/* ---------- flow ---------- */
function selOpen() { buildSel(); state = 'select'; SEL.just = true; SEL.t0 = SEL.last = time; SEL.out = -1; SEL.ready = [false, false]; SEL.lit = [0, 0]; SEL.pul = [0, 0]; SEL.was = [0, 0]; SEL.selT = [-9, -9]; SEL.beam0 = [240, 240]; SEL.wing = -9; SEL.hfx = []; SEL.shk = 0; SEL.kick = 0; SEL.fl = 0; SEL.px = null;
  if (!twoP) SEL.pick[1] = 1 - SEL.pick[0]; SEL.cam = 0;
  SEL.dh.forEach((h, i) => { h.st = 'idle'; h.t = 0; h.wrath = 0; h.wOn = h.wIn = h.wOut = 0; h.busy = 0; h.fx = null; h.show = 0; h.x = h.hx; h.y = GY; h.vx = h.vy = 0; h.cape = null; h.next = time + 6 + i * 2; h.pd = false; h.chainN = 0; h.go = -1; });
  for (const id of ['sub', 'start', 'keys']) $(id).classList.add('hide'); selDom(); $('sel').classList.remove('hide'); }
function selGo() { const both = SEL.pick[0] !== SEL.pick[1] && twoP; SEL.wipe = Date.now(); SEL.wipeC = both ? 2 : SEL.pick[0]; SEL.out = -1; $('sel').classList.add('hide'); state = 'title'; advance0(); }
function selConfirm() { if (SEL.out >= 0) { if (time - SEL.out > 0.12) selGo(); return; } const tok = SEL.out = time; SEL.ready = [true, true];
  for (let i = 0; i < 2; i++) if (SEL.pick[0] === i || (twoP && SEL.pick[1] === i)) selPose(i, 'burst');
  try { sfx.swing(); tone(70, 38, 0.6, 0.3, 'sawtooth'); sfx.bell(); } catch (e) { }
  setTimeout(() => { if (state === 'select' && SEL.out === tok) selGo(); }, 1500); }
function selTick(i) { try { noise(0.05, 900, 0.12); tone(i ? 520 : 140, i ? 780 : 90, 0.16, 0.1, i ? 'triangle' : 'sawtooth'); } catch (e) { } }
/* a hero's moment: the beam finds them, the sigil lights ring by ring, they answer with their flourish */
function selCall(i) { SEL.selT[i] = time; SEL.pul[i] = 1; const o = 1 - i; SEL.beam0[i] = SEL.lit[o] > 0.3 ? SEL.NX[o] : 240; const h = SEL.dh[i]; if (h) { h.go = time + 0.1; h.show = 1; h.card = 1; h.next = time + 2.6; } }
function selKey(code) {
  if (SEL.out >= 0) { if (['Enter', 'KeyJ', 'Space', 'Comma'].includes(code)) selConfirm(); return; }
  if (code === 'Escape' || code === 'Backspace') { $('sel').classList.add('hide'); for (const id of ['sub', 'start', 'keys']) $(id).classList.remove('hide'); state = 'title'; return; }
  const set = (p, i) => { if (SEL.pick[p] !== i) { SEL.pick[p] = i; selTick(i); if (twoP) selCall(i); } }, rdy = p => { SEL.ready[p] = !SEL.ready[p]; selTick(SEL.pick[p]); if (SEL.ready[p]) { const i = SEL.pick[p]; SEL.pul[i] = 1; SEL.hfx.push({ i, k: 1, t: time }); SEL.fl = max(SEL.fl, 0.5); try { i ? sfx.holy() : sfx.clang(); } catch (e) { } } };
  if (!twoP) { if (['KeyA', 'ArrowLeft'].includes(code)) set(0, 0); else if (['KeyD', 'ArrowRight'].includes(code)) set(0, 1); else if (['Enter', 'KeyJ', 'Space'].includes(code)) return selConfirm(); }
  else { if (!SEL.ready[0]) { if (code === 'KeyA') set(0, 0); if (code === 'KeyD') set(0, 1); } if (!SEL.ready[1]) { if (code === 'ArrowLeft') set(1, 0); if (code === 'ArrowRight') set(1, 1); }
    if (code === 'KeyJ') rdy(0); if (code === 'Comma') rdy(1); if (code === 'Enter') SEL.ready = [true, true]; if (SEL.ready[0] && SEL.ready[1]) return selConfirm(); }
}

/* ---------- the display heroes: the game's own update and draw, boxed in so nothing reaches the real game ---------- */
function selBox(h, fn) {
  const k = [H0, camX, heroes, ens, props, plats, lock, shake, flash, zoom, hs, slow, AC, g, lightning], k2 = typeof kickX !== 'undefined' ? [kickX, kickY, chromaT] : null;
  const arr = [arcs, parts, shots, bursts, beams, gibs]; if (typeof fxRings !== 'undefined') arr.push(fxRings, fxNums, hazards, holyZ, bloodPools); if (typeof gmarks !== 'undefined') arr.push(gmarks, ufx); const n = arr.map(a => a.length), X = h.fx || (h.fx = { arcs: [], parts: [], rings: [], bursts: [] });
  try { H0 = h; heroes = [h]; ens = []; props = []; plats = []; lock = [h.hx - 900, h.hx + 900]; camX = h.hx - 240; AC = null; hs = 0; slow = 0; fn();
    /* what the hero's own code threw off (weapon trails, sparks, dust, rings) is kept in the hero's private lists and drawn below exactly as the game draws it */
    for (let j = n[0]; j < arcs.length; j++) if (arcs[j] && X.arcs.length < 16) X.arcs.push(arcs[j]);
    for (let j = n[1]; j < parts.length; j++) if (parts[j] && X.parts.length < 320) X.parts.push(parts[j]);
    for (let j = n[3]; j < bursts.length; j++) if (bursts[j] && X.bursts.length < 6) X.bursts.push(bursts[j]);
    if (arr.length > 6) for (let j = n[6]; j < fxRings.length; j++) if (fxRings[j] && X.rings.length < 12) X.rings.push(fxRings[j]); }
  catch (e) { SEL.err = e; }
  finally { [H0, camX, heroes, ens, props, plats, lock, shake, flash, zoom, hs, slow, AC, g, lightning] = k; if (k2) [kickX, kickY, chromaT] = k2; arr.forEach((a, j) => { if (a.length > n[j]) a.length = n[j]; }); }
}
/* the same steps the game's update takes for these lists, and the same drawing its render does (js/game.js), so a strike here looks as it does in play */
function selFxStep(X, dt) { for (const p of X.parts) { if (p.stuck) { p.life -= dt; continue; } p.vy += (p.g || 0) * dt; if (p.dr) { const k = 1 - min(1, p.dr * dt); p.vx *= k; p.vy *= k; } p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.y > GY && p.vy > 0) p.life = min(p.life, 0.1); }
  for (const a of X.arcs) a.life -= dt; for (const b of X.bursts) b.life -= dt; for (const r of X.rings) { if (r.dl > 0) r.dl -= dt; else r.life -= dt; }
  X.parts = X.parts.filter(p => p.life > 0); X.arcs = X.arcs.filter(a => a.life > 0); X.bursts = X.bursts.filter(b => b.life > 0); X.rings = X.rings.filter(r => r.life > 0); }
function selFxDraw(X) { const C4 = typeof FXC !== 'undefined' ? FXC : [['#ff5a9a', '#a8163c', '#3a0a3c']];
  g.globalCompositeOperation = 'lighter';
  for (const a of X.arcs) { const u = 1 - a.life / a.max;
    if (a.cut) continue;
    if (a.imp) { const r = round(a.r * (0.4 + 0.6 * u)), c = C4[a.col] || C4[0], x = round(a.x), y = round(a.y); g.globalAlpha = 1 - u * u; g.fillStyle = c[0]; g.fillRect(x - r, y - 1, r * 2 + 1, 3); g.fillRect(x - 1, y - r, 3, r * 2 + 1); g.fillStyle = '#ffffff'; g.fillRect(x - r, y, r * 2 + 1, 1); g.fillRect(x, y - r, 1, r * 2 + 1); const d = round(r * 0.5); for (let k = 1; k <= d; k++) { g.fillRect(x + k, y + k, 1, 1); g.fillRect(x - k, y + k, 1, 1); g.fillRect(x + k, y - k, 1, 1); g.fillRect(x - k, y - k, 1, 1); } continue; }
    const o = a.o; if (!o) continue; const ox = o.x, oy = o.y - 26, C = C4[o.wrath > 0 ? 1 : o.id ? 3 : 0] || C4[0], head = min(1, u * 2.3), tail = max(0, u * 2.3 - 0.95), span = a.a1 - a.a0, TH = a.wide ? 16 : 10, stp = 1.4 / (abs(span) * a.r), fade = min(1, (1 - u) * 1.9); g.globalAlpha = fade;
    for (let k = tail; k < head; k += stp) { const q = (k - tail) / (head - tail + 0.001), an = a.a0 + span * k, th = 1 + TH * q ** 0.8 * (q > 0.9 ? 1 - (q - 0.9) * 5 : 1), ca = cos(an) * a.f, sa = sin(an);
      for (let r = a.r - th; r <= a.r; r += 1.4) { const rr = (a.r - r) / th; if (rr > 0.45 && hash(floor(k * 97), floor(r)) > q * 1.5) continue; g.fillStyle = rr < 0.16 ? '#ffffff' : rr < 0.42 ? C[0] : rr < 0.75 ? C[1] : C[2]; g.fillRect(round(ox + ca * r), round(oy + sa * r), 2, 2); }
      if (q > 0.55) { g.fillStyle = C[0]; g.fillRect(round(ox + ca * (a.r + 2)), round(oy + sa * (a.r + 2)), 1, 1); } }
    if (u < 0.45) { const an = a.a0 + span * head, x = round(ox + cos(an) * a.f * a.r), y = round(oy + sin(an) * a.r); g.fillStyle = '#ffffff'; g.fillRect(x - 4, y, 9, 1); g.fillRect(x, y - 4, 1, 9); } }
  for (const b of X.bursts) { const u = 1 - b.life / b.max, n = 30, c1 = b.col === 3 ? '#ffe08a' : b.col === 2 ? '#ff2a4a' : b.col ? '#ff5a2a' : '#e04a9a', c2 = b.col === 3 ? '#c8963c' : b.col ? '#8c1420' : '#6a1a6a'; if (typeof line !== 'function') break;
    for (let i = 0; i < n; i++) { const a = -PI * (i + 0.5) / n + sin(b.seed + i * 3.7) * 0.07, len = b.r * (0.3 + 0.7 * hash(i, floor(b.seed * 9))) * (0.25 + 0.75 * min(1, u * 3)), r0 = len * u * 0.55; g.globalAlpha = (1 - u) ** 1.5;
      line(g, b.x + cos(a) * r0, b.y + sin(a) * r0 * 0.9, b.x + cos(a) * len, b.y + sin(a) * len * 0.9, i % 3 ? c1 : c2, i % 4 === 0 ? 2 : 1); if (i % 2) line(g, b.x + cos(a) * r0, b.y + sin(a) * r0 * 0.9, b.x + cos(a) * len * 0.6, b.y + sin(a) * len * 0.54, '#ffffff', 1); } }
  for (const r of X.rings) { if (r.dl > 0) continue; const u = 1 - r.life / r.max, rad = r.r * (1 - (1 - u) ** 2.6), n = clamp(round(rad * 1.5), 12, 150), c = C4[r.col] || C4[0], fl = r.flat == null ? 0.3 : r.flat; g.globalAlpha = (1 - u) ** 1.2;
    for (let i = 0; i < n; i++) { const an = i / n * PI * 2, sn = sin(an); g.fillStyle = i % 3 ? c[0] : '#ffffff'; g.fillRect(round(r.x + cos(an) * rad), round(r.y + sn * rad * fl), 2, sn > 0 ? 2 : 1); if (fl < 1 && i % 5 === 0 && u < 0.6) { g.fillStyle = c[1]; g.fillRect(round(r.x + cos(an) * rad), round(r.y + sn * rad * fl) - 2 - round(hash(i, floor(r.x)) * 6 * (1 - u)), 1, 3); } } }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  for (const p of X.parts) { g.globalAlpha = clamp(min(1, p.life / p.max * 2.5) * (p.a == null ? 1 : p.a), 0, 1); if (p.add) g.globalCompositeOperation = 'lighter'; g.fillStyle = p.c; const s = p.s || 1;
    if (p.tr) { const vl = hypot(p.vx, p.vy) || 1, n = min(4, 1 + floor(vl / 70)); for (let k = 0; k < n; k++) g.fillRect(round(p.x - p.vx / vl * k * 1.5), round(p.y - p.vy / vl * k * 1.5), s, s); } else g.fillRect(round(p.x), round(p.y), s, s);
    if (p.add) g.globalCompositeOperation = 'source-over'; }
  g.globalAlpha = 1; }
/* the showcase: the real moves of the game, started the way the game starts them */
function selPose(i, kind) { const h = SEL.dh[i]; if (!h) return; h.t = 0; h.did = false; h.pd = false; h.sw = (h.sw || 0) + 1; h.buf = 0; h.vx = 0; h.chainN = 0;
  if (kind === 'burst') h.st = 'burst'; else if (kind === 'heavy') { h.st = 'heavy'; h.t = 0.2; h.call = 1; }
  else if (kind === 'skill') { try { if (h.pg && typeof SKILLS !== 'undefined') h.pg.tal[SKILLS[i][0]] = 1; h.st = 'idle'; selBox(h, () => useSkill(h, 0)); } catch (e) { } if (h.st !== 'skill') { h.st = 'atk'; h.combo = 1; h.chainN = 4; } }
  else { h.st = 'atk'; h.combo = 1; h.chainN = 4; }
  h.next = time + 3.2 + hash(i, floor(time)) * 1.5; }
function selHero(i, dt, hx, fy, l, dim) {
  const h = SEL.dh[i], ox = SEL.ox; if (!h) return;
  h.hp = h.hpLag = h.mhp || 100; h.inv = 0; h.stam = 100; h.mana = h.mmana || 100; h.y = GY; h.vy = 0; h.onG = true; h.face = i ? -1 : 1; if (h.st === 'atk' && h.combo < h.chainN) h.buf = 1;
  /* always the normal palette here: no wrath, no charge, nothing left over from a pose; only the oath itself (the burst) may flare */
  h.rage = 0; h.rl = 0; h.pr = 0; h.surge = 0; if (h.st !== 'burst') { h.wrath = 0; h.wOn = 0; h.wIn = 0; h.wOut = 0; h.rad = 0; }
  { const now = Date.now(); if (h.st === 'idle') h.busy = now; else if (now - (h.busy || now) > 2600 && SEL.out < 0) { h.st = 'idle'; h.t = 0; h.did = false; h.busy = now; } if (!h.busy) h.busy = now; }
  if (h.go > 0 && time >= h.go) { h.go = -1; selPose(i, 'heavy'); }
  if (dt > 0) selBox(h, () => { const t0 = h.t, s0 = h.st; updHero(dt); if (h.st === 'skill' && typeof updSkill === 'function') updSkill(h, dt); if (h.t === t0 && h.st === s0) h.t += dt; });
  if (!['idle', 'atk', 'heavy', 'burst', 'skill'].includes(h.st)) { h.st = 'idle'; h.t = 0; }
  h.y = GY; h.onG = true; h.x = h.hx + clamp(h.x - h.hx, -10, 10); if (h.st === 'idle') h.x += (h.hx - h.x) * min(1, dt * 4); h.face = h.st === 'skill' ? h.face : i ? -1 : 1;
  if (h.did && !h.pd && (h.st === 'heavy' || h.st === 'burst')) { const big = h.st === 'burst' && SEL.out >= 0; SEL.hfx.push({ i, k: big ? 2 : 1, t: time }); SEL.shk = max(SEL.shk, big ? 8 : 3); SEL.kick = (i ? 1 : -1) * (big ? 6 : 4); SEL.fl = max(SEL.fl, big ? 1 : 0.6);
    if (h.call || big) { h.call = 0; try { if (!big) { i ? sfx.holy() : sfx.heavy(); } } catch (e) { } } } h.pd = !!h.did;
  if (dt > 0 && h.fx) selFxStep(h.fx, dt);
  /* the game's own sprite, untouched: same pixels, outline and light as in play; the hero not chosen is only a clean step darker */
  ox.setTransform(1, 0, 0, 1, 0, 0); ox.globalAlpha = 1; ox.globalCompositeOperation = 'source-over'; ox.clearRect(0, 0, 300, 170); ox.imageSmoothingEnabled = false;
  selBox(h, () => { g = ox; camX = h.x - 150; ox.translate(0, 150 - GY); drawHero(); ox.setTransform(1, 0, 0, 1, -camX, 150 - GY); ox.globalAlpha = 1; ox.globalCompositeOperation = 'source-over'; if (h.fx) selFxDraw(h.fx); });
  ox.setTransform(1, 0, 0, 1, 0, 0); ox.globalAlpha = 1; ox.globalCompositeOperation = 'source-over';
  const kd = clamp(0.24 * (1 - l) + dim, 0, 0.8); if (kd > 0.02) { ox.globalCompositeOperation = 'source-atop'; ox.fillStyle = `rgba(5,3,9,${(round(kd * 8) / 8).toFixed(3)})`; ox.fillRect(0, 0, 300, 170); ox.globalCompositeOperation = 'source-over'; }
  { const Z = (SEL.fr && SEL.fr.hs) || 1; main.imageSmoothingEnabled = false; main.globalAlpha = 1; main.drawImage(SEL.off, 0, 0, 300, 170, round(hx + (h.x - h.hx) * Z) - 150 * Z, fy - 150 * Z, 300 * Z, 170 * Z); }       // the live sprite, pixel for pixel, at a whole-number size
}

/* ---------- the picture ---------- */
function drawSel() {
  buildSel(); g = main;
  const FR = SEL.fr || selFrame(), RW = FR.rw, RH = FR.rh, OX = FR.ox, OY = FR.oy, BY = FR.by, W = 480, H = 270, CY = -OY, RY = 54 + CY, Z = FR.hs || 1, CUT = clamp((typeof FIN !== 'undefined' && FIN && FIN.cut) | 0, 0, 60), FS = () => g.fillRect(-OX, -OY, RW, RH);
  const L = SEL.L, M = SEL.M + OX, t = time, dt = clamp(t - SEL.last, 0, 0.05), tin = t - SEL.t0, out = SEL.out >= 0 ? t - SEL.out : -1, HX = SEL.NX; SEL.last = t;
  const on = i => SEL.pick[0] === i || (twoP && SEL.pick[1] === i), F = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(round(x), round(y), w, h); };
  for (let i = 0; i < 2; i++) { const tg = on(i) ? 1 : 0; SEL.lit[i] += (tg - SEL.lit[i]) * min(1, dt * (tg ? 5 : 8)); SEL.pul[i] = max(0, SEL.pul[i] - dt * 2.6); if (tg && !SEL.was[i] && out < 0 && t - SEL.selT[i] > 0.05) selCall(i); SEL.was[i] = tg;
    const h = SEL.dh[i]; if (h && tg && out < 0 && h.st === 'idle' && t > h.next && SEL.lit[i] > 0.9) { const k = h.show = ((h.show || 0) + 1) % 3; h.card = k; selPose(i, k === 0 ? 'atk' : k === 1 ? 'heavy' : 'burst'); h.call = 0; } }
  SEL.cam += (((on(1) ? 1 : 0) - (on(0) ? 1 : 0)) * 8 - SEL.cam) * min(1, dt * 3.2); SEL.shk = max(0, SEL.shk - dt * 22); SEL.kick *= max(0, 1 - dt * 9); SEL.fl = max(0, SEL.fl - dt * 3.5);
  /* lightning beyond the glass, now and then */
  { const n = floor(t / 13); if (n !== SEL.boltN) { SEL.boltN = n; SEL.bolt = n * 13 + 3 + hash(n, 77) * 8; SEL.boltS = 0; } }
  const bt = t - SEL.bolt, bolt = out >= 0 ? 0 : bt >= 0 && bt < 0.08 ? 1 : bt >= 0.14 && bt < 0.5 ? max(0, 0.8 - (bt - 0.14) * 2.4) : 0; if (bolt && !SEL.boltS) { SEL.boltS = 1; try { noise(0.9, 110, 0.14, 0.6, 0.25); } catch (e) { } }
  const cam = SEL.cam + sin(t * 0.23) * 2 + SEL.kick, sk = SEL.shk > 0.3 ? round((hash(floor(t * 60), 3) - 0.5) * SEL.shk * 2) : 0, sky = SEL.shk > 0.3 ? round((hash(floor(t * 60), 8) - 0.5) * SEL.shk) : 0, off = f => -round(cam * f) + sk;
  const lit = SEL.lit, fl = round((0.82 + 0.18 * sin(t * 11.3) * sin(t * 6.1) + (hash(floor(t * 14), 1) < 0.12 ? -0.12 : 0)) * 16) / 16, intro = ease(clamp(tin / 0.9, 0, 1));
  const cf = out >= 0 ? ease(clamp(out / 0.35, 0, 1)) : 0, la = i => clamp((lit[i] * (0.86 + 0.08 * sin(t * (i ? 1.3 : 2.4) + i)) + SEL.pul[i] * 0.3) * intro * (out >= 0 && !on(i) ? 1 - cf : 1), 0, 1), lay = (c, f) => g.drawImage(c, off(f) - M, sky - OY);
  const lits = (arr, f, k) => { const a = [fl * intro * k * (1 - cf * 0.6), la(0), la(1)]; for (let j = 0; j < 3; j++) if (a[j] > 0.01) { g.globalAlpha = min(1, a[j]); lay(arr[j], f); } g.globalAlpha = 1; };
  const step = (v, n) => round(v * n) / n, pos = [];
  for (let i = 0; i < 2; i++) pos[i] = [HX[i] + off(1) + (i ? -1 : 1) * round(2 * ease(lit[i])) + (out >= 0 && !on(i) ? (i ? 1 : -1) * round(5 * Z * ease(clamp((out - 0.3) / 0.35, 0, 1))) : 0), SEL.FOOT + round(ease(lit[i])) + sky];
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false; g.fillStyle = '#020104'; g.fillRect(0, 0, RW, RH); g.translate(OX, OY);
  /* far wall: the rose, the lancets, the saints, the altar; haze lifts it away from the piers */
  lay(L.far, 0.35); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.3 * intro; lay(L.far, 0.35); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; lits(L.farL, 0.35, 1);
  { const wx = 240 + off(0.35), blaze = out >= 0.3 ? step(clamp(1 - (out - 0.3) / 0.9, 0, 1), 6) : 0;
    g.globalCompositeOperation = 'lighter';
    if (bolt > 0) { g.globalAlpha = 0.4 * bolt; lay(L.far, 0.35); g.globalAlpha = bolt; lay(L.glass[3], 0.35); }
    if (blaze > 0) { g.globalAlpha = blaze; lay(L.glass[on(0) && on(1) ? 2 : on(1) ? 1 : 0], 0.35); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    for (let k = 0; k < 8; k++) { const a = k / 12 * PI * 2 + t * 0.12, r = 8.5 + 3 * (0.5 + 0.5 * sin(t * 2.3 + k * 2.1)); F(wx + cos(a) * r, RY + sky + sin(a) * r, 1, 1, k & 1 ? '#ffd27a' : '#ff7a3a'); } }
  g.fillStyle = 'rgba(34,40,84,0.15)'; g.fillRect(-OX, -OY, RW, 186 + OY + sky);
  for (const c of L.cand) if (c[2] < 0.5) selCandle(c[0] + off(0.35), c[1] + sky, t, c[0]);
  g.globalAlpha = 0.16; for (let x = -(((t * 5) % 256 + 256) % 256) + off(0.45) - 256; x < W + OX; x += 256) g.drawImage(L.fog, round(x), 146 + sky); g.globalAlpha = 1;
  /* bats, sometimes */
  { const n = floor(t / 9), u = (t - n * 9) / 3.2, d = hash(n, 5) > 0.5 ? 1 : -1; if (u < 1 && hash(n, 6) > 0.35) for (let k = 0; k < 4; k++) { const x = (d > 0 ? -20 - OX : W + OX + 20) + d * (u * (RW + 60) - k * 14 - hash(k, n) * 10), y = 34 + CY + hash(k, n + 2) * (50 - CY * 0.5) + sin(t * 5 + k * 2) * 5 - u * 14, fr = SELBMP.bat[floor(t * 9 + k) & 1]; fr.forEach((r, j) => { for (let p = 0; p < 5; p++) if (r[p] === '#') F(x + p, y + j, 1, 1, '#07050c'); }); } }
  /* piers, ribs and gargoyles; torn banners; censers swinging on their chains */
  lay(L.mid, 0.6); lits(L.midL, 0.6, 1);
  for (const c of L.cand) if (c[2] === 0.6) { const i = c[0] < 240 ? 0 : 1, x = c[0] + off(0.6), y = c[1] + sky; selCandle(x, y, t, c[0]); if (la(i) > 0.5) { F(x, y - 7 - (floor(t * 9 + c[0]) & 1), 1, 2, i ? '#ffe890' : '#ff6a1e'); selHalo(x, y - 3, 6, i ? '#ffd27a' : '#ff5a3c', 0.14); } }
  for (let i = 0; i < 2; i++) { const b0 = Z > 1 ? 118 : 197, bx = (i ? W - b0 - 14 : b0) + off(0.6) - 4, by = 46 + CY + sky, B = L.ban[i], a = clamp(max(0.25, la(i)), 0, 1);
    for (let y = 0; y < 46; y++) { const sx = round(sin(t * 1.15 + y * 0.13 + i * 2) * (y / 46) * 1.6); g.drawImage(B[0], 0, y, 22, 1, bx + sx, by + y, 22, 1); g.globalAlpha = a; g.drawImage(B[1], 0, y, 22, 1, bx + sx, by + y, 22, 1); g.globalAlpha = 1; } }
  for (let s = 0; s < 2; s++) { const ax = (s ? 346 : 134) + off(0.6), len = (s ? 30 : 36) - (CY >> 1), th = sin(t * 1.25 + s * 2.1) * 0.11 + sin(t * 0.53 + s) * 0.04, ex = ax + sin(th) * len, ey = 43 + CY + cos(th) * len + sky;
    for (let k = 0; k < len; k++) F(ax + sin(th) * k, 43 + CY + cos(th) * k + sky, 1, 1, (k >> 1) & 1 ? '#3a3442' : '#1c1824');
    F(ex - 1, ey, 3, 2, '#3a3442'); F(ex - 3, ey + 2, 7, 5, '#15121a'); F(ex - 2, ey + 7, 5, 1, '#15121a'); F(ex - 3, ey + 2, 7, 1, '#6a5230'); F(ex - 2, ey + 4, 1, 1, '#ff8a3a'); F(ex, ey + 4, 1, 1, '#ffd27a'); F(ex + 2, ey + 4, 1, 1, '#ff8a3a'); F(ex, ey + 8, 1, 2, '#3a3442');
    for (let k = 0; k < 6; k++) { const u = (t * 0.22 + k / 6 + s * 0.4) % 1, x = ex + sin(t * 0.9 + k * 1.9 + u * 5) * (1 + u * 4), y = ey - u * 26, z = 1; if ((k + floor(t * 6)) % 3 || u < 0.5) { g.globalAlpha = (1 - u) * 0.5; F(x, y, z, z, '#6a6078'); } } g.globalAlpha = 1; }
  /* light through the rose, with dust turning in it; the sweeping beam of a new choice */
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 2; i++) { g.globalAlpha = step(clamp((0.03 + 0.15 * la(i) + 0.08 * bolt) * intro, 0, 1), 32); lay(L.shaft[i], 0.8); }
  for (let i = 0; i < 2; i++) for (let k = 0; k < 7; k++) { const u = (hash(k, i + 20) + t * 0.02 * (0.5 + hash(k, i + 30))) % 1, y = RY + 6 + u * (184 - RY), c0 = 240 + (HX[i] - 240) * u, x = c0 + (hash(k, i + 40) - 0.5) * (14 + 40 * u) + sin(t * 0.5 + k) * 3, a = (0.25 + 0.6 * lit[i]) * (0.5 + 0.5 * sin(t * 1.3 + k * 1.7)) * intro; if (a > 0.08) { g.globalAlpha = min(1, a); F(x + off(0.8), y + sky, 1, 1, i ? '#fff0c0' : '#ff9a7a'); } }
  for (let i = 0; i < 2; i++) { const s = t - SEL.selT[i]; if (s < 0 || s > 0.75 || tin < 0.2) continue; const u = ease(clamp(s / 0.3, 0, 1)), bx = SEL.beam0[i] + off(1) + (pos[i][0] - SEL.beam0[i] - off(1)) * u, a = s < 0.45 ? 1 : step(1 - (s - 0.45) / 0.3, 4), wx = 240 + off(0.35);
    for (let y = RY; y < pos[i][1] + 5; y++) { const q = (y - RY) / (pos[i][1] + 5 - RY), cx = wx + (bx - wx) * q, w = 3 + q * 22; g.globalAlpha = a * 0.34; g.fillStyle = `rgb(${CLS[i].col})`; g.fillRect(round(cx - w), y + sky, round(w * 2), 1); if (y % 3) { g.globalAlpha = a * 0.5; g.fillStyle = '#fff4d8'; g.fillRect(round(cx - w * 0.3), y + sky, max(1, round(w * 0.6)), 1); } } }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  /* the floor and the two daises; the sigil rings; name plaques at the foot of the steps */
  lay(L.stage, 1); lits(L.stageL, 1, 0.85);
  for (const c of L.cand) if (c[2] > 0.9 && c[2] < 1.2) selCandle(c[0] + off(1), c[1] + sky, t, c[0]);
  for (const s of [0, 1]) { const fx = (s ? W - 122 : 122) + off(1), fy = 159 + sky; if (L.braz) g.drawImage(L.braz[s][(floor(t * 11) + s * 3) & 7], fx - 8, fy - 33); else try { flame(fx, fy, 5, '#c8281e', '#ff8a3a', '#ffe8b4'); } catch (e) { }
    for (let k = 0; k < 6; k++) { const u = (t * (0.5 + hash(k, s) * 0.5) + hash(k, s + 4)) % 1; F(fx + (hash(k, s + 9) - 0.5) * 10 + sin(t * 3 + k * 2) * 3 * u, fy - 8 - u * 30, 1, 1, u < 0.4 ? '#ffd27a' : u < 0.7 ? '#ff7a3a' : '#a81c28'); }
    selHalo(fx, fy - 7, 13, '#ff7a32', 0.12 * fl * intro); selHalo(fx, fy - 6, 7, '#ffd296', 0.16 * fl * intro); }
  for (let i = 0; i < 2; i++) { const px = HX[i] + off(1) - 55 + (i ? 6 : -6), py = 210 - (BY >= 24 ? 5 : 0) - (CUT > 6 ? CUT - 6 : 0) + sky, l = step(clamp(la(i), 0, 1), 5); g.drawImage(L.plq[i][0], px, py); if (l > 0.02) { g.globalAlpha = l; g.drawImage(L.plq[i][1], px, py); g.globalAlpha = 1;
      const sh = ((t * 0.45 + i * 0.5) % 1) * 190 - 40; if (sh > 3 && sh < 104) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.45 * l; for (let r = 8; r < 31; r += 2) { const sx = round(sh - (r - 8) * 0.5); if (sx > 2 && sx < 105) g.drawImage(L.plq[i][1], sx, r, 3, 2, px + sx, py + r, 3, 2); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
      selHalo(px + 54, py + 5, 4, i ? '#ffd27a' : '#ff5a3c', l * (0.2 + 0.12 * sin(t * 3.1)));
      if (BY >= 24 && out < 0) { const s = t - SEL.selT[i]; SELSAY[i].forEach((ln, r) => { const n = clamp(floor((s - 0.35 - r * 0.45) * 40), 0, ln.length); if (n > 0) selLine(ln.slice(0, n), px + 55 - ((ln.length - n) * 3), py + 51 + r * 11, r ? (i ? '#c8b070' : '#b88078') : (i ? '#fff0c0' : '#ffb8a0')); }); }
      for (let k = 0; k < 4; k++) { const u = (t * (0.3 + hash(k, 90 + i) * 0.3) + hash(k, 92 + i)) % 1, mx = px + 10 + hash(k, 93 + i) * 90, my = py + 8 - u * 12; g.globalAlpha = l * (1 - u); F(mx, my, 1, 1, i ? '#fff0c0' : '#ff7a3a'); } g.globalAlpha = 1; } }
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 2; i++) { const s = t - SEL.selT[i], C = CLS[i]; if (lit[i] < 0.03) continue; for (let r = 0; r < 3; r++) { const ig = s - 0.18 - r * 0.12; if (ig < 0) continue; const rr = 30 + r * 8, fl2 = max(0, 1 - ig * 3), n = 44 + r * 12, spin = t * (r & 1 ? -0.25 : 0.25);
      for (let k = 0; k < n; k++) { const a = k / n * PI * 2 + spin; if (sin(a) < -0.2) continue; const dash = (k + r) % 5; if (dash === 4 && fl2 < 0.3) continue; g.globalAlpha = lit[i] * (0.35 + 0.65 * fl2) * (dash ? 1 : 0.6); g.fillStyle = fl2 > 0.5 ? '#fff4d8' : dash ? C.el[1] : C.el[0]; g.fillRect(round(pos[i][0] + cos(a) * rr), round(pos[i][1] + 12 + sin(a) * rr * 0.3), 1, 1); } } }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (out >= 0) { g.fillStyle = `rgba(3,2,7,${(step(0.62 * cf, 8)).toFixed(3)})`; FS(); }
  /* the heroes: the one in shadow first, the chosen one over it */
  const ord = lit[0] <= lit[1] ? [0, 1] : [1, 0];
  for (const i of ord) { const l = lit[i], hx = pos[i][0], fy = pos[i][1];
    g.globalCompositeOperation = 'lighter'; for (const [rx, ry, al] of [[25 * Z, 4 * Z, 0.1 + 0.16 * l], [17 * Z, 3 * Z, 0.1 + 0.2 * l], [9 * Z, 2 * Z, 0.14 * l]]) { g.globalAlpha = clamp(al * intro * (out >= 0 && !on(i) ? 1 - cf : 1), 0, 1); g.fillStyle = i ? '#ffe9a8' : '#ff6a4a'; for (let dy = -ry; dy <= ry; dy++) { const w = round(rx * sqrt(1 - dy * dy / ((ry + 0.5) * (ry + 0.5)))); g.fillRect(hx - w, fy + dy, w * 2 + 1, 1); } } g.globalCompositeOperation = 'source-over';      // the hard pool of light on the dais
    g.globalAlpha = 0.6; g.drawImage(L.shadow, 0, 0, 36, 5, hx - 18 * Z, fy - 2 * Z, 36 * Z, 5 * Z); g.globalAlpha = 0.4; for (let r = 0; r < 24; r++) F(hx - 7 * Z - round(r * 0.3), fy + 3 * Z + r, 14 * Z + round(r * 0.6), 1, '#020104'); g.globalAlpha = 1;
    try { selHero(i, dt, hx, fy, clamp(l, 0, 1), out >= 0 && !on(i) ? 0.5 * cf : 0); } catch (e) { SEL.err = e; } g = main; }
  selFx(dt, pos, out);
  /* embers and dripping blood on the warrior's side, descending motes on the paladin's */
  g.globalCompositeOperation = 'lighter';
  if (lit[0] > 0.03) { for (let k = 0; k < 12; k++) { const sp = 0.16 + hash(k, 51) * 0.3, u = (t * sp + hash(k, 52)) % 1, x = pos[0][0] + (hash(k, 53) - 0.5) * 70 + sin(t * 1.7 + k * 1.3) * 3 * u, y = pos[0][1] + 10 - u * (50 + hash(k, 54) * 70), s = 1; if (abs(x - pos[0][0]) < 14 && y < pos[0][1] - 24 && y > pos[0][1] - 56) continue; g.globalAlpha = lit[0] * (1 - u) * (k % 3 ? 1 : 0.6); F(x, y, s, s, u < 0.25 ? '#ffd27a' : u < 0.5 ? '#ff7a3a' : u < 0.75 ? '#d0281e' : k & 1 ? '#8a2ad0' : '#6a0c14'); }
    g.globalCompositeOperation = 'source-over'; for (let k = 0; k < 4; k++) { const per = 2.2 + hash(k, 81) * 2, u = ((t + hash(k, 82) * 9) % per) / per, x = HX[0] + off(1) + (k & 1 ? 1 : -1) * (16 + hash(k, 83) * 22), y0 = 43 + CY + hash(k, 84) * 6, yf = (k & 1 ? 181 : 205) + sky; g.globalAlpha = lit[0];
      if (u < 0.35) F(x, y0, 1, 1 + round(u * 8), '#8a0e16'); else if (u < 0.8) { const q = (u - 0.35) / 0.45, y = y0 + q * q * (yf - y0); F(x, y, 1, 3, '#c8141e'); F(x, y + 2, 1, 1, '#ff6a5a'); } else { const q = (u - 0.8) / 0.2, r = round(1 + q * 4); g.globalAlpha = lit[0] * (1 - q); F(x - r, yf, 1, 1, '#c8141e'); F(x + r, yf, 1, 1, '#c8141e'); F(x, yf - round(q * 3), 1, 1, '#e02a2a'); } } g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; }
  if (lit[1] > 0.03) for (let k = 0; k < 12; k++) { const u = (t * (0.05 + hash(k, 61) * 0.08) + hash(k, 62)) % 1, x = pos[1][0] + (hash(k, 63) - 0.5) * 70 + sin(t * 0.8 + k) * 3, y = pos[1][1] - 104 + u * 112, tw = 0.5 + 0.5 * sin(t * 3.1 + k * 2.4); if (abs(x - pos[1][0]) < 14 && y > pos[1][1] - 56 && y < pos[1][1] - 24) continue; g.globalAlpha = lit[1] * sin(u * PI) * (0.35 + 0.65 * tw); F(x, y, 1, 1, k & 1 ? '#fff0c0' : '#ffc850'); if (tw > 0.86 && k % 3 === 0) { F(x - 1, y, 3, 1, '#fff0c0'); F(x, y - 1, 1, 3, '#fff0c0'); } }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  /* ground mist, thorn roots in the corners, falling ash */
  g.globalAlpha = 0.2; for (let x = -(((-t * 7) % 256 + 256) % 256) + off(1.2) - 256; x < W + OX; x += 256) g.drawImage(L.fog, round(x), 192 + sky); g.globalAlpha = 1;
  g.drawImage(L.front, off(1.5) - SEL.M2 - OX, 186 - CUT + sky);
  for (const s of [0, 1]) for (const [dx, hh] of [[-8, 7], [0, 12], [8, 7]]) selCandle((s ? W - 101 - dx + OX : 100 + dx - OX) + off(1.5), 204 - hh + BY - CUT + sky, t, dx + s * 9);
  for (const s of [0, 1]) { const cx = (s ? W - 89 + OX : 88 - OX) + off(1.9) + round(sin(t * 0.7 + s * 2) * 1.2), n = s ? 9 : 12, y9 = n * 6 - OY; for (let k = 0; k < n; k++) { const y = k * 6 - 2 - OY; if (k & 1) { F(cx, y, 1, 7, '#231a2c'); } else { F(cx - 1, y, 3, 7, '#07050c'); F(cx, y + 1, 1, 5, '#020104'); F(cx - 1, y + 1, 1, 4, '#2e2236'); } } F(cx - 2, y9 - 2, 5, 2, '#07050c'); F(cx + 1, y9, 1, 4, '#231a2c'); F(cx - 2, y9 + 4, 4, 1, '#231a2c'); F(cx - 2, y9 + 2, 1, 2, '#231a2c'); }
  for (let k = 0; k < 26; k++) { const big = k % 6 === 0, v = (big ? 20 : 9) + hash(k, 71) * 12, AW = RW + 80, AH = RH + 20, y = (hash(k, 72) * AH + t * v) % AH - 10 - OY, x = ((hash(k, 73) * AW + sin(t * 0.5 + k) * 9 + t * 4 + (big ? off(1.8) : off(0.9))) % AW + AW) % AW - 40 - OX; if (y < 30 - OY || y > 218 + BY || x < 86 - OX || x > 394 + OX || (abs(x - pos[0][0]) < 18 || abs(x - pos[1][0]) < 18) && y > 110 || abs(x - 240) < 84 && y < 36 - OY) continue; g.globalAlpha = big ? 0.5 : 0.3 + 0.4 * hash(k, 74); F(x, y, big ? 2 : 1, big ? 2 : 1, big ? '#4a4050' : k % 5 === 0 ? '#ff7a3a' : k & 1 ? '#8c7e88' : '#6a5e6c'); }
  g.globalAlpha = 1; g.drawImage(L.edge, -OX, -OY);
  /* carved frames: the hanging title slab and the two reliquary tablets, text and all in pixels */
  const pin = ease(clamp(tin / 0.5, 0, 1)), pa = step(clamp(tin / 0.3, 0, 1) * (out >= 0 ? 1 - clamp(out / 0.25, 0, 1) : 1), 5), py = round((1 - pin) * -34) - OY, PY = -OY;
  g.globalAlpha = pa; g.drawImage(L.plate, 160, py);
  for (let i = 0; i < 2; i++) { const X = (Z > 1 ? SEL.BX[i] : SEL.PX[i] + (i ? OX : -OX)) + (Z > 1 ? off(1) : 0) + round((1 - pin) * (i ? 96 : -96)), l = step(clamp(lit[i], 0, 1), 6), C = CLS[i]; { const ks = selKeysFor(i), hp = (SEL.dh[i] && SEL.dh[i].mhp) || 0, sig = ks.join('|') + hp; if (sig !== L.panK[i] || !L.pan[i]) { L.panK[i] = sig; L.pan[i] = [L.mkPan(i, 0, ks, hp), L.mkPan(i, 1, ks, hp)]; } }
    g.globalAlpha = pa; g.drawImage(L.pan[i][0], X, PY); if (l > 0.02) { g.globalAlpha = pa * l; g.drawImage(L.pan[i][1], X, PY); }
    if (l > 0.5 && pa > 0.9) { g.globalAlpha = 1; const s = t - SEL.selT[i];
      { const h = SEL.dh[i], r = h && h.st !== 'idle' && out < 0 ? h.card : -1; if (r >= 0) { const y = PY + SELCARD(r), c = i ? '#ffd27a' : '#ff5a3c', b = floor(t * 6) & 1; F(X + 7, y - 1, 72, 1, c); F(X + 7, y + 17, 72, 1, c); F(X + 7, y - 1, 1, 19, c); F(X + 78, y - 1, 1, 19, c); F(X + (i ? -4 - b : 82 + b), y + 6, 3, 5, c); F(X + (i ? -1 - b : 85 + b), y + 7, 1, 3, c); F(X + 8, y, 2, 2, '#fff4d8'); F(X + 76, y + 15, 2, 2, '#fff4d8'); } }         // the move being shown on the hero is framed on the board
      { const gi = floor(t * 1.6) % 8; if (gi < 5) { const [gx, gy0] = SELGEM[gi], gy = gy0 + PY, q = (t * 1.6) % 1; if (q < 0.5) { F(X + gx - 1, gy - 1, 2, 2, '#fff4d8'); F(X + gx - 3, gy, 7, 1, '#fff4d8'); F(X + gx, gy - 3, 1, 7, '#fff4d8'); } } }                                      // gems glint in turn
      selHalo(X + 43, PY + 26, 6, i ? '#ffd27a' : '#ff5a3c', step(0.14 + 0.1 * sin(t * 2.6), 16));                                                                                                // the emblem breathes
      { const sh = ((t * 0.3 + i * 0.4) % 1) * 260 - 60; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.4; for (let r = 8; r < 200; r += 4) { const sx = round(sh - r * 0.3); if (sx >= 0 && sx < 83 && (sx < 6 || sx > 77 || r < 14 || r > 180)) g.drawImage(L.pan[i][1], sx, r, 3, 4, X + sx, PY + r, 3, 4); }             // a slow sheen along the frame
        g.globalAlpha = 0.25 * fl; g.fillStyle = '#ff9a4a'; g.fillRect(X + (i ? 3 : 82), PY + 38, 1, 142); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }                               // firelight on the edge that faces the hall
      for (let k = 0; k < 5; k++) { const u = (t * (0.25 + hash(k, 110 + i) * 0.25) + hash(k, 112 + i)) % 1, mx = X + 14 + hash(k, 113 + i) * 58, my = PY + (i ? 200 - u * 22 : 190 + u * u * 16); g.globalAlpha = (1 - u) * 0.9; F(mx, my, 1, i ? 1 : 2, i ? (k & 1 ? '#fff0c0' : '#ffc850') : '#c8141e'); } g.globalAlpha = 1; }
    g.globalAlpha = pa; const a = twoP && SEL.pick[0] === i, b = twoP && SEL.pick[1] === i, ty = PY + 170, gd = '#ffd27a', bn = '#d8ccb8';
    if (!twoP) { if (SEL.pick[0] === i) selLine('DITT VAL', X + 43, ty, gd); }
    else if (a && b) selLine('S1 OCH S2', X + 43, ty, SEL.ready[0] && SEL.ready[1] ? gd : bn); else if (a || b) { const n = a ? 0 : 1; selLine('S' + (n + 1) + (SEL.ready[n] ? ' REDO' : ' VÄLJ'), X + 43, ty, SEL.ready[n] ? gd : bn); } }
  g.globalAlpha = pa; { const it = selHintItems(), key = it.join('|'); if (key !== L.hintK) { L.hintK = key; try { L.hint = L.mkHint(it); } catch (e) { L.hint = null; } } if (L.hint) g.drawImage(L.hint, -OX, 255 + BY - CUT); } g.globalAlpha = 1;
  /* who holds which hero */
  if (out < 0) for (let i = 0; i < 2; i++) { const who = twoP ? [0, 1].filter(p => SEL.pick[p] === i) : SEL.pick[0] === i ? [-1] : [], y0 = pos[i][1] - (Z > 1 ? 132 : 108) + round(sin(t * 3.2 + i) * 1.5);
    who.forEach((p, n) => { const x = pos[i][0] + (who.length > 1 ? (n ? 8 : -8) : 0) - 4, rd = p >= 0 && SEL.ready[p]; g.globalAlpha = clamp(tin / 0.5, 0, 1);
      if (p < 0) { F(x - 1, y0 + 4, 11, 1, '#020104'); for (let k = 0; k < 5; k++) { F(x + k - 1, y0 + 5 + k, 11 - k * 2, 1, '#020104'); if (k < 4) F(x + k, y0 + 5 + k, 9 - k * 2, 1, k ? '#ffd27a' : '#fff0c0'); } return; }
      F(x - 1, y0 - 1, 11, 9, '#020104'); F(x, y0 + 8, 9, 2, '#020104'); F(x + 2, y0 + 10, 5, 1, '#020104'); F(x, y0, 9, 8, rd ? '#ffd27a' : '#2a2030'); F(x + 1, y0 + 8, 7, 1, rd ? '#e0a830' : '#2a2030'); F(x + 3, y0 + 9, 3, 1, rd ? '#e0a830' : '#2a2030'); F(x, y0, 9, 1, rd ? '#fff4c8' : '#8a7a90');
      const ink = rd ? '#3a1404' : '#e8d8c8'; if (p) { F(x + 2, y0 + 2, 1, 5, ink); F(x + 6, y0 + 2, 1, 5, ink); F(x + 1, y0 + 2, 7, 1, ink); F(x + 1, y0 + 6, 7, 1, ink); } else { F(x + 4, y0 + 2, 1, 5, ink); F(x + 3, y0 + 2, 3, 1, ink); F(x + 3, y0 + 6, 3, 1, ink); }
      if (rd && floor(t * 8) % 3) { F(x - 3, y0 + 4, 2, 1, '#ffd27a'); F(x + 10, y0 + 4, 2, 1, '#ffd27a'); F(x + 4, y0 - 3, 1, 2, '#ffd27a'); } }); g.globalAlpha = 1; }
  /* transitions: the brief flash of a choice, the oath's pillar, flood and darkness, the chapel fading up */
  if (SEL.fl > 0.05 && out < 0) { const i = lit[1] > lit[0] ? 1 : 0; g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(${CLS[i].col},${(step(SEL.fl, 5) * 0.22).toFixed(3)})`; FS(); g.globalCompositeOperation = 'source-over'; }
  if (out >= 0) { const e = out - 0.35, both = on(0) && on(1), c = both ? '255,150,90' : CLS[on(1) ? 1 : 0].col;
    if (e >= 0) { g.globalCompositeOperation = 'lighter'; if (e < 0.14) { g.fillStyle = `rgba(${c},${(e < 0.07 ? 0.24 : 0.1).toFixed(3)})`; FS(); } g.globalCompositeOperation = 'source-over';
      const k = clamp((e - 0.45) / 0.45, 0, 1.2); if (k > 0) { g.setTransform(1, 0, 0, 1, 0, 0); selCurtain(k, both ? 2 : on(1) ? 1 : 0); g.translate(OX, OY); } }
    if (out > 1.3) { g.setTransform(1, 0, 0, 1, 0, 0); return selGo(); } }
  const fi = clamp(1 - tin / 0.55, 0, 1); if (fi > 0) { g.fillStyle = `rgba(0,0,0,${step(fi * fi, 8).toFixed(3)})`; FS(); }
  g.setTransform(1, 0, 0, 1, 0, 0);
}
/* the curtain between this screen and the act: blood running down for the warrior, light rising for the paladin; k 0 open .. 1.2 shut */
function selCurtain(k, who) { const F = (x, y, w, h, c) => { if (h > 0) { g.fillStyle = c; g.fillRect(x, y, w, h); } };
  for (let x = 0; x < W; x += 2) { const hgt = round(clamp(k * 1.25 - hash(x >> 3, 31) * 0.2 - hash(x >> 1, 32) * 0.07, 0, 1) ** 2 * H), i = who === 2 ? (x < W / 2 ? 0 : 1) : who; if (hgt <= 0) continue; if (i) { F(x, H - hgt, 2, hgt, '#000'); F(x, H - hgt - 2, 2, 2, '#ffe9a8'); F(x, H - hgt - 6, 1, 4, '#c8963c'); } else { F(x, 0, 2, hgt, '#000'); F(x, hgt, 2, 2, '#8a0e16'); F(x, hgt + 2, 1, 4, '#c8141e'); F(x, hgt + 6, 1, 1, '#e02a2a'); } } }
function selCandle(x, y, t, seed) { const f = sin(t * 17 + seed) * sin(t * 7.3 + seed * 2), dx = f > 0.5 ? 1 : f < -0.6 ? -1 : 0; x = round(x); g.fillStyle = '#d02c12'; g.fillRect(x - 1, y - 1, 3, 1); g.fillStyle = '#ff6a1e'; g.fillRect(x - 1, y - 2, 3, 1); g.fillRect(x + dx, y - 5, 1, 2); g.fillRect(x, y - 3, 1, 1); g.fillStyle = '#ffb030'; g.fillRect(x, y - 3, 1, 2); g.fillStyle = '#ffe890'; g.fillRect(x, y - 1, 1, 1); selHalo(x, y - 3, 3, '#ffae5c', f > 0 ? 0.3 : 0.22); }
/* weapon trails and sparks caught from the boxed heroes, plus the screen's own flourish and oath effects */
function selFx(dt, pos, out) {
  g.globalCompositeOperation = 'lighter';
  SEL.hfx = SEL.hfx.filter(f => time - f.t < 1.4); for (const f of SEL.hfx) { const p = pos[f.i]; if (!p) continue; const e = time - f.t, C = CLS[f.i], big = f.k === 2, cx = p[0], cy = p[1] + 4, life = big ? 1.4 : 0.6, a = clamp(1 - e / life, 0, 1), a4 = round(a * 4) / 4;
    /* pixel shockwave: stepped rings racing over the flags */
    for (const [dl, sp] of big ? [[0, 300], [0.08, 210], [0.18, 140]] : [[0, 170], [0.07, 110]]) { const ee = e - dl; if (ee < 0) continue; const rr = round(10 + ee * sp), n = round(rr * 1.6) + 16; for (let k = 0; k < n; k++) { const an = k / n * PI * 2; g.globalAlpha = a4 * a4; g.fillStyle = k % 3 ? C.el[1] : '#fff4d8'; g.fillRect(round(cx + cos(an) * rr), round(cy + 8 + sin(an) * rr * 0.3), 1, 1); if (big) g.fillRect(round(cx + cos(an) * (rr - 2)), round(cy + 8 + sin(an) * (rr - 2) * 0.3), 1, 1); } }
    for (let k = 0; k < (big ? 60 : 30); k++) { const an = -PI * hash(k, f.i + 5), v = (big ? 60 : 40) + hash(k, 6) * (big ? 170 : 100), x = cx + cos(an) * v * e, y = cy - 4 + sin(an) * v * e + (f.i ? (e < 0.25 ? -40 : 80) : 160) * e * e; g.globalAlpha = a4; g.fillStyle = f.i ? (k & 1 ? '#fff0c0' : '#ffc850') : (k % 3 === 0 ? '#ffb080' : k % 3 === 1 ? '#e02a2a' : '#b03cff'); g.fillRect(round(x), round(y), 1, 1 + (!f.i && e > 0.2 ? 1 : 0)); }
    if (!f.i) { g.globalCompositeOperation = 'source-over'; for (let k = 0; k < 7; k++) { const x = cx + (hash(k, 95) - 0.5) * 48, run = round(min(1, e * 2.2 - hash(k, 96) * 0.4) * (k & 1 ? 9 : 16)); if (run > 0) { g.globalAlpha = min(1, a * 2); g.fillStyle = '#8a0e16'; g.fillRect(round(x), cy, 1, run); g.fillStyle = '#e02a2a'; g.fillRect(round(x), cy + run - 1, 1, 1); } } g.globalCompositeOperation = 'lighter'; }      // blood down the steps
    else for (let k = 0; k < 24; k++) { const q = (e * 0.9 + hash(k, 97)) % 1, x = cx + (hash(k, 98) - 0.5) * 72, y = cy - 104 + q * 104; if (abs(x - cx) < 12 && y > cy - 56 && y < cy - 26) continue; g.globalAlpha = a4 * (1 - q * 0.5); g.fillStyle = k & 1 ? '#fff0c0' : '#ffc850'; g.fillRect(round(x), round(y), 1, 1 + (k % 3)); }                                    // gold rain
    if (big) { const Zf = (SEL.fr && SEL.fr.hs) || 1, T3 = f.i ? ['#c88a1c', '#ffd870', '#fff6d0'] : ['#5a1470', '#e02a6a', '#ffb0d0'], fr = floor(time * 13); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      for (let k = -22; k <= 22; k++) { const x = cx + k * 2 * Zf + ((k & 1) ? 1 : 0), rise = clamp((e - abs(k) * 0.01) * 3.6, 0, 1) * clamp((1.3 - e) * 3, 0, 1), hh = round(rise * (16 + hash(k, fr) * 26 + (22 - abs(k)) * 2.4 + (abs(k) % 5 === 0 ? 18 : 0)) * Zf); if (hh < 2) continue; const y1 = cy + 6 + round(abs(k) * 0.3);
        if (!f.i) { g.fillStyle = '#16041f'; g.fillRect(x - 1, y1 - hh - 1, 4, hh + 1); } g.fillStyle = T3[0]; g.fillRect(x, y1 - hh, 2, hh); g.fillStyle = T3[1]; g.fillRect(x, y1 - round(hh * 0.62), 2, round(hh * 0.62)); g.fillStyle = T3[2]; g.fillRect(x + (f.i ? 0 : (k + fr) & 1), y1 - round(hh * 0.28), 1, round(hh * 0.28)); if (!f.i) { g.fillStyle = T3[1]; g.fillRect(x + ((k + fr) & 1 ? 2 : -1), y1 - hh - 2, 1, 2); } }
      g.globalCompositeOperation = 'lighter'; const grow = min(1, e * 6), w = round(14 * grow * (0.6 + 0.4 * a)) + 1, top = SEL.fr ? SEL.fr.oy : 0, hgt = round(min(1, e * 5) * (cy + top));                                                                                      // the pillar, floor to vault
      for (let b = 0; b < 4; b++) { const ww = round(w * (1.5 - b * 0.4)); g.globalAlpha = min(1, a * 1.6) * (0.3 + b * 0.2); g.fillStyle = C.el[3 - b]; for (let y = cy - hgt; y < cy; y++) g.fillRect(cx - ww + round(sin(y * 0.3 + time * 14 + b) * (2 - b * 0.5)), y, ww * 2, 1); }
      for (let k = 0; k < 26; k++) { const q = (time * (1.2 + hash(k, 41)) + hash(k, 42)) % 1; g.globalAlpha = a; g.fillStyle = C.el[k & 1]; g.fillRect(round(cx + (hash(k, 43) - 0.5) * w * 4), round(cy - q * (cy + top)), 1, 3 + (k % 3)); } } }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
/* ---------- hooks ---------- */
const mkHero0 = mkHero, advance0 = advance;
mkHero = function (i) { const h = mkHero0(i); h.slot = i; h.id = SEL.pick[i] ?? i; return h; };
advance = function () { if (state === 'title') return selOpen(); if (state === 'select') { if (SEL.just) return; if (SEL.out >= 0) return selConfirm(); if (SEL.px != null) { const i = SEL.px < 0.5 ? 0 : 1; SEL.px = null; if (SEL.pick[0] !== i && !SEL.ready[0]) { SEL.pick[0] = i; selTick(i); if (twoP) selCall(i); return; } } if (!twoP) selConfirm(); return; } advance0(); };
addEventListener('pointerdown', e => { SEL.px = e.target === cv ? e.offsetX / cv.clientWidth : null; }, true);
addEventListener('keydown', e => { if (e.repeat || state !== 'select') return; if (SEL.just) { SEL.just = false; return; } const c = selCode(e.code); if (c) selKey(c); });
addEventListener('pointerup', () => { SEL.just = false; });
{ const r0 = render; render = function () { if (state === 'select') return drawSel(); r0();
    if (SEL.wipe) { const e = (Date.now() - SEL.wipe) / 1000; if (e > 0.9 || e < 0 || state === 'title') SEL.wipe = 0; else try { const k0 = g; g = main; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; selCurtain(1.2 * (1 - e / 0.9) ** 1.5, SEL.wipeC); g = k0; } catch (x) { SEL.wipe = 0; } } }; }
setTimeout(selWarm, 700);
