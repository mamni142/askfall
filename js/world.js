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
const BONE = '#b8b09a', BONEH = '#d8d0b8', BONED = '#8a8474';
const inWin = (dx, y, grow = 0) => { const a = abs(dx), hw = 23 + grow; if (y > BASE + grow || a > hw) return false; if (y >= SPR) return true; return (a + hw) ** 2 + (SPR - y) ** 2 <= (2 * hw) ** 2; };
function wallLight(x, y) { let l = T.amb || 0.3; for (const cx of T.wins) { const dx = max(0, abs(x - cx) - 23); if (dx > 150) continue; const dy = y < 40 ? 40 - y : y > BASE ? (y - BASE) * 0.55 : 0; l += exp(-hypot(dx, dy) / 34) * 1.05; } for (const [lx, ly, r, s] of T.lights) { if (abs(x - lx) > 200) continue; l += exp(-hypot(x - lx, (y - ly) * 1.2) / r) * s; } for (const [lx, ly, r, s] of ACC) { if (abs(x - lx) > 130) continue; l += exp(-hypot(x - lx, y - ly) / r) * s; } return l * (0.45 + 0.55 * min(1, y / 70)); }
const GARG = ['......2..........', '.....232.....3...', '....23432...343..', '22223444322234443', '2334444444444K443', '2333444444444443.', '.223333333322K...', '...2222..223333..', '....22.....222...'];
const CARV = [['.44444.', '4444444', '41K4K14', '4444444', '.44144.', '.41414.', '..444..'], ['...4...', '...4...', '.44444.', '...4...', '...4...', '...4...', '...4...'], ['..444..', '.4...4.', '4..4..4', '4.444.4', '4..4..4', '.4...4.', '..444..']];
const PALX = { K: 0, o: BONE, O: BONEH, n: BONED, r: '#7a0c14', R: '#c8141e', g: '#c8963c', G: '#ffe08a' };

function buildAct(i) {
  act = i; T = ACTS[i]; L = T.len; ACC = [];
  const A = T.ramp, EX = 318, EY = 78, ER = 30, hasW = T.wins.length > 0, amb = T.amb || 0.3, AC = T.ac;
  const F = { cand: [], gl: [], sc: [], cages: [], crows: [], rats: [], eyes: [], drips: [], drops: [], wisps: [], mist: [], ratT: 3, lp: 0, bolt: null, wisp: null };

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

  /* ---- sky ---- */
  sky = T.sky === 'none' ? null : paint(W, H, (x, y) => {
    if (T.sky === 'storm') { const d = hypot(x - 340, y - 64), cl = fbm(x * 0.012 + 3, y * 0.05); return clamp(0.26 + 0.36 * (y / 215) + (cl - 0.5) * 0.58 + (fbm(x * 0.05, y * 0.12 + 9) - 0.5) * 0.16 + exp(-d / 40) * 0.42 + (d < 13 ? 0.3 - (hypot(x - 336, y - 61) < 3 ? 0.08 : 0) : 0) + exp(-abs(y - 204) / 12) * 0.1, 0, 0.95); }
    const d = hypot(x - EX, y - EY), a = Math.atan2(y - EY, x - EX); if (d < ER - 1) return 0;
    if (y < 150 && d > ER + 26 && hash(x * 1.3, y * 0.7) > 0.9972) return 0.55 + hash(y, x) * 0.3;
    return clamp(0.05 + 0.36 * (y / 215) ** 2.2 + (fbm(x * 0.012 + 3, y * 0.07) - 0.5) * 0.26 * (0.3 + y / 200) + exp(-(d - ER) / 4) * 0.95 + exp(-(d - ER) / 22) * 0.5 * (0.75 + 0.25 * sin(a * 9 + sin(a * 3) * 2) + 0.2 * sin(a * 23)) + exp(-(d - ER) / 70) * 0.24, 0, 1); }, A);

  /* ---- far skyline: a hazy back row of great spires and a darker near row ---- */
  { const w = 560, h1 = new Float32Array(w).fill(H), h2 = new Float32Array(w).fill(H), lit = [];
    const put = (ht, x, y) => { const xi = ((floor(x) % w) + w) % w; if (y < ht[xi]) ht[xi] = y; };
    for (let k = 0; k < (i === 0 ? 5 : 12); k++) { const cx = hash(k, 21 + i) * w, tw = 9 + hash(k, 22) * 16, th = (i === 0 ? 50 : 80) + hash(k, 23 + i) * 80, roof = 24 + hash(k, 24) * 40;
      for (let x = floor(cx - tw); x <= cx + tw; x++) { const q = abs(x - cx) / tw; put(h1, x, 204 - th - max(0, 1 - q / 0.4) * roof - (q > 0.78 ? 9 - (q - 0.78) * 30 : 0)); }
      put(h1, cx, 204 - th - roof - 7); if (i > 0) for (let b = 1; b < 26; b++) { put(h1, cx + tw + b, 204 - th * 0.55 + b * 1.6); put(h1, cx - tw - b, 204 - th * 0.55 + b * 1.6); } }
    for (let x = 0; x < w; x++) h1[x] = min(h1[x], 168 + fbm(x * 0.018, 3 + i) * 26);
    for (let k = 0; k < 26; k++) { const cx = hash(k, 1 + i) * w, tw = 5 + hash(k, 2) * 14, th = (i === 0 ? 22 : 36) + hash(k, 3 + i) * (i === 0 ? 60 : 84), roof = 10 + hash(k, 4) * 26;
      for (let x = floor(cx - tw); x <= cx + tw; x++) { const q = abs(x - cx) / tw; put(h2, x, 208 - th - (1 - q) * roof * (q < 0.25 ? 1.8 : 1) - (q > 0.8 && k % 3 === 0 ? 6 : 0)); }
      if (k % 4 === 0) { put(h2, cx, 208 - th - roof * 1.8 - 6); put(h2, cx - 1, 208 - th - roof * 1.8 - 3); put(h2, cx + 1, 208 - th - roof * 1.8 - 3); }
      if (hash(k, 5) < 0.75) lit.push([floor(cx), 208 - th + 8 + floor(hash(k, 6) * 30), k]); }
    for (let x = 0; x < w; x++) h2[x] = min(h2[x], 180 + fbm(x * 0.03, 9) * 20);
    const b0 = i === 0 ? 0.44 : 0.2, f0 = i === 0 ? 0.2 : 0.08;
    far = paint(w, H, (x, y) => { if (y >= h2[x]) return clamp(f0 + (y - 60) / 150 * 0.2 + (y - h2[x] < 1 ? 0.1 : 0) + (hash(x, y) - 0.5) * 0.05, 0, 0.5); if (y >= h1[x]) return clamp(b0 + (y - 60) / 150 * 0.14 + (y - h1[x] < 1 ? 0.06 : 0) + (hash(x, y) - 0.5) * 0.04, 0, 0.6); return -1; }, A);
    const c2 = far.getContext('2d'); for (const [lx, ly, k] of lit) { c2.fillStyle = k % 3 === 0 ? AC.f[1] : A[11]; c2.fillRect(lx, ly, 1, 2); if (k % 5 === 0) c2.fillRect(lx + 2, ly, 1, 2); } }

  /* ---- mid layer: ruins, arches, dead trees, gallows, statues ---- */
  { const w = 720, solid = new Uint8Array(w * H), accs = [];
    const put = (px, py, v) => { if (px >= 0 && px < w && py >= 0 && py < H) solid[py * w + px] = v; }, set = (px, py) => put(px, py, 1);
    const rect = (x0, y0, ww, hh, v = 1) => { for (let yy = y0; yy < y0 + hh; yy++) for (let xx = x0; xx < x0 + ww; xx++) put(xx, yy, v); };
    if (i === 1) { for (let xx = 262; xx < 338; xx++) rect(xx, 26 + floor(hash(floor(xx / 7), 51) * 22), 1, 190); for (let yy = 34; yy < 108; yy++) for (let xx = 264; xx < 336; xx++) { const d = hypot(xx - 300, yy - 70), a = Math.atan2(yy - 70, xx - 300); if (d < 32 && d > 13 && abs(((a / (PI / 4)) % 1 + 1) % 1 - 0.5) < 0.4 || d < 10) put(xx, yy, 0); } }
    for (let k = 0; k < 9; k++) { const cx = 30 + k * 84 + floor(hash(k, 11 + i) * 20), top = 70 + floor(hash(k, 12 + i) * 70), pw = 9 + floor(hash(k, 13) * 5); if (i === 0 && k % 3) continue;
      rect(cx - pw / 2 | 0, top, pw, 215 - top); rect((cx - pw / 2 | 0) - 2, top - 3, pw + 4, 4); rect((cx - pw / 2 | 0) - 3, 196, pw + 6, 20); if (hash(k, 14) < 0.7) for (let a = 0; a < 1.2; a += 0.012) for (let t = 0; t < 5; t++) set(round(cx + 42 - cos(a) * (42 + t)), round(top + 30 - sin(a) * (42 + t) * 0.9));
      if (i === 1 && k % 2 === 0) { rect(cx - 3, top - 22, 6, 19); rect(cx - 2, top - 27, 4, 5); rect(cx - 6, top - 19, 3, 11); rect(cx + 3, top - 19, 3, 11); rect(cx - 7, top - 21, 2, 5); rect(cx + 5, top - 21, 2, 5); } }
    const br = (px, py, a, len, wd) => { const ex = px + cos(a) * len, ey = py + sin(a) * len; for (let t = 0; t <= len; t++) for (let k = 0; k < wd; k++) set(round(px + cos(a) * t) + k, round(py + sin(a) * t)); if (len > 5) { br(ex, ey, a - 0.25 - hash(px, py) * 0.6, len * 0.72, max(1, wd - 1)); br(ex, ey, a + 0.2 + hash(py, px) * 0.6, len * 0.7, max(1, wd - 1)); } };
    for (let k = 0; k < (i === 0 ? 9 : 3); k++) br(40 + hash(k, 31 + i) * 640, 215, -1.57 + (hash(k, 32) - 0.5) * 0.5, 26 + hash(k, 33) * 26, 3 + (k % 3));
    if (i === 0) {
      for (const gx of [205, 565]) { rect(gx, 118, 3, 98); rect(gx - 2, 118, 38, 3); for (let t = 0; t < 13; t++) { set(gx + 3 + t, 133 - t); set(gx + 4 + t, 133 - t); } rect(gx + 29, 121, 1, 15); rect(gx + 28, 136, 3, 4); rect(gx + 27, 140, 5, 12); rect(gx + 27, 152, 2, 9); rect(gx + 30, 152, 2, 7); rect(gx + 26, 141, 1, 8); rect(gx + 32, 141, 1, 9); }
      for (let k = 0; k < 8; k++) { const cx = 24 + floor(hash(k, 44) * 670), hh = 10 + floor(hash(k, 45) * 15); rect(cx, 208 - hh, 2, hh + 6); rect(cx - 3, 208 - hh + 3, 8, 2); }
      rect(380, 120, 9, 96); rect(378, 116, 13, 4); rect(444, 152, 9, 64); for (let a = 0; a < 1.75; a += 0.01) for (let t = 0; t < 5; t++) set(round(416 - cos(a) * (30 + t)), round(124 - sin(a) * (30 + t)));
      rect(630, 172, 18, 44); for (let t = 0; t < 11; t++) rect(628 + t, 172 - t, 22 - t * 2, 1); rect(638, 150, 2, 12); rect(635, 154, 8, 2); rect(637, 182, 4, 7, 0); accs.push([637, 182, 4, 7]); }
    if (i === 1) for (const hx of [128, 452, 640]) { const hy = 46 + floor(hash(hx, 52) * 26); for (let yy = 0; yy < hy; yy += 3) rect(hx, yy, 1, 2); rect(hx - 13, hy, 27, 2); rect(hx - 9, hy + 2, 19, 1); rect(hx - 1, hy + 3, 3, 3); for (let q = -12; q <= 12; q += 6) { rect(hx + q, hy - 3, 1, 3); accs.push([hx + q, hy - 5, 1, 2]); } }
    for (let xx = 0; xx < w; xx++) rect(xx, 204 + floor(fbm(xx * 0.05, 4) * 8), 1, 20);
    mid = paint(w, H, (px, py) => solid[py * w + px] ? clamp(0.04 + (py - 70) / 150 * 0.22 + (fbm(px * 0.2, py * 0.2) - 0.5) * 0.1 + (px > 0 && solid[py * w + px - 1] ? 0 : 0.14) + (py > 0 && solid[(py - 1) * w + px] ? 0 : 0.07), 0, 0.5) : -1, A);
    const m2 = mid.getContext('2d'); for (const [ax, ay, aw, ah] of accs) { m2.fillStyle = AC.f[1]; m2.fillRect(ax, ay, aw, ah); m2.fillStyle = AC.f[2]; m2.fillRect(ax, ay + ah - 1, 1, 1); } }

  /* ---- playfield wall ---- */
  topEdge = new Float32Array(L);
  for (let x = 0; x < L; x++) { let k = T.ruin ? 1 - clamp((fbm(x * 0.007, 5) - 0.42) * 5, 0, 1) * 0.86 : T.ruinFrom ? clamp((x - T.ruinFrom) / 330, 0, 1) ** 1.3 * 0.72 : 0; topEdge[x] = k <= 0 ? -5 : min(GY, floor((k * 208 + (fbm(x * 0.05, 2) - 0.5) * 50 * k) / 12) * 12 + (hash(floor(x / 9), 5) < 0.5 ? 0 : 6)); }
  const wall = (x, y) => x >= 2 && x < L - 2 && topEdge[floor(x)] <= y && topEdge[floor(x) - 2] <= y && topEdge[floor(x) + 2] <= y;
  const cracks = new Uint8Array(L * H);
  for (let k = 0; k < L / 20; k++) { let x = hash(k, 40) * L, y = hash(k, 41) * 185, a = hash(k, 42) * 6; for (let t = 0; t < 14 + hash(k, 43) * 30; t++) { a += (hash(k, t) - 0.5) * 1.3; x += cos(a); y += sin(a) * 0.9 + 0.3; if (x > 1 && x < L - 1 && y > 0 && y < 186) cracks[floor(y) * L + floor(x)] = 1; } }
  const PILS = []; if (hasW) { PILS.push(T.wins[0] - 105); for (const wx of T.wins) PILS.push(wx + 105); } else for (let x = 35; x < L; x += 210) PILS.push(x + floor(hash(x, 8) * 60));
  /* decoration slots: the free wall between a window and a pillar */
  const slots = [], KIND = [['sconce', 'impale', 'niche', 'sconce', 'cage', 'niche', 'sconce', 'web'], ['sconce', 'cage', 'niche', 'impale', 'sconce', 'chain', 'niche', 'sconce'], ['sconce', 'sarc', 'niche', 'sconce', 'chain', 'sarc', 'niche', 'cage']][i];
  { const xs = []; if (hasW) for (const wx of T.wins) xs.push(wx - 61, wx + 61); else for (let x = 96; x < L - 120; x += 84 + floor(hash(x, 3) * 40)) if (!PILS.some(p => abs(p - x) < 30)) xs.push(x);
    xs.forEach((x, n) => { if (x < 40 || x > L - 112) return; let kind = KIND[n % 8]; const nearL = d => T.lights.some(l => abs(l[0] - x) < d);
      if (kind === 'sconce' && nearL(40)) kind = 'niche'; if (kind === 'sconce' && !wall(x, 126)) kind = i === 0 ? 'post' : 'niche'; if (kind === 'niche' && !wall(x, 116)) kind = i === 0 ? 'cairn' : 'impale'; if ((kind === 'cage' || kind === 'chain') && !wall(x, 44)) kind = i === 0 ? 'gibbet' : 'impale'; if (kind === 'web' && !wall(x, 150)) kind = i === 0 ? 'cairn' : 'impale'; if (kind !== 'sconce' && kind !== 'niche' && kind !== 'web' && kind !== 'cage' && kind !== 'chain' && nearL(30)) return;
      slots.push({ x, kind, n }); if (kind === 'sconce') ACC.push([x, 146, 30, 0.75]); if (kind === 'post') ACC.push([x + 9, GY - 50, 34, 0.8]); }); }
  const wdxA = new Int16Array(L).fill(999), wiA = new Int8Array(L).fill(-1), pilA = new Int8Array(L).fill(99), nwA = new Int16Array(L).fill(999), flA = new Float32Array(L);
  T.wins.forEach((wx, k) => { for (let x = max(0, wx - 33); x <= min(L - 1, wx + 33); x++) { wdxA[x] = x - wx; wiA[x] = k; } });
  for (const px of PILS) for (let x = max(0, px - 16); x <= min(L - 1, px + 16); x++) pilA[x] = x - px;
  for (let x = 0; x < L; x++) { let l = amb * 0.9; for (const cx of T.wins) { l += exp(-abs(x - cx - 25) / 48) * 0.75; if (abs(x - cx) < abs(nwA[x])) nwA[x] = x - cx; } for (const [lx, , r, s] of T.lights) l += exp(-abs(x - lx) / r) * s; for (const [lx, , r, s] of ACC) l += exp(-abs(x - lx) / r) * s * 0.5; flA[x] = l; }
  const brk = T.wins.map((wx, k) => i === 1 && hash(k, 77) < 0.45), BW = i === 2 ? 34 : 28, BH = i === 2 ? 16 : 12;
  hall = paint(L, H, (x, y) => {
    if (y >= GY) { const l = flA[x], yy = y - GY;
      if (yy < 2) return clamp((0.56 + (hash(x, 7) - 0.5) * 0.2) * l + (x % 31 === 0 ? -0.2 : 0), 0, 0.74); if (yy < 5) return clamp(0.3 * l + (hash(x, y) - 0.5) * 0.06, 0, 1); if (yy < 7) return 0.03;
      if (yy < 9) return x % 6 < 3 ? clamp((yy === 7 ? 0.46 : 0.3) * l, 0, 0.6) : 0.04;
      const fl = (x + 12) % 24, fy = yy - 9;
      if (fy < 16) { const a = abs(fl - 12); if (a < 7 && fy > 2 + max(0, 6 - (7 - a) * 2.4)) return 0.02 + (a === 6 ? 0.12 * l : 0); return clamp((0.36 + (hash(floor((x + 12) / 24), 3) - 0.5) * 0.1 + (fy === 0 ? 0.14 : 0) + (a > 10 && fy > 3 && fy < 13 ? -0.1 : 0) + (hash(x, y) - 0.5) * 0.08) * l * 0.8, 0, 1); }
      if (fy < 18) return fy === 16 ? clamp(0.42 * l, 0, 0.6) : 0.03;
      const row = floor(yy / 9), ox = (row % 2) * 11, lx2 = (x + ox) % 22, ly2 = yy % 9; if (lx2 === 0 || ly2 === 0) return 0.03;
      return clamp((0.24 + hash(row, floor((x + ox) / 22)) * 0.12 + (ly2 === 1 ? 0.07 : 0) + (hash(x, y) - 0.5) * 0.07) * l * (1 - yy / 90), 0, 1); }
    if (y < topEdge[x]) return -1;
    const l = wallLight(x, y), wi = wiA[x], wdx = wdxA[x];
    if (wi >= 0) {
      if (inWin(wdx, y)) { const a = abs(wdx), rd = hypot(wdx, y - (SPR - 6));
        if (a < 1.5 && y > SPR + 8 || abs(rd - 10) < 1.3 && y < SPR + 6 || abs(y - 124) < 1.5 || abs(a - 11.5) < 1 && y > SPR + 8 && y < 124 || !inWin(wdx, y, -2)) return 0.07 + (inWin(wdx - 1, y - 1, -2) ? 0 : 0.1);
        if (brk[wi] && fbm(wdx * 0.11 + wi * 5.3, y * 0.07) > 0.64) return 0.015;
        if (i === 2) { const u = wdx + y * 0.6 + 300, v = wdx - y * 0.6 + 300; if (u % 9 < 1 || v % 9 < 1) return 0.22; return clamp(0.58 + hash(floor(u / 9) + wi * 9, floor(v / 9)) * 0.36 + (rd < 9 ? 0.12 : 0) - (y - SPR) / 400, 0, 1); }
        const cellx = floor((wdx + 40) / 6), celly = floor((y + (cellx % 2) * 4) / 8); if ((wdx + 40) % 6 < 1 || (y + (cellx % 2) * 4) % 8 < 1) return 0.2;
        return clamp(0.66 + hash(cellx + wi * 9, celly) * 0.3 + (rd < 9 ? 0.12 : 0) - (y - SPR) / 400, 0, 1); }
      if (inWin(wdx, y, 6)) return clamp((0.52 + (inWin(wdx, y, 5) ? 0 : 0.2) + (hash(x, y) - 0.5) * 0.08) * min(1.5, l), 0, 0.7);
      if (y > BASE + 6 && y < BASE + 11 && abs(wdx) < 31) return clamp((y === BASE + 7 ? 0.7 : 0.42) * min(1.4, l), 0, 0.68); }
    const d = pilA[x];
    if (d !== 99) { const cap = y > 44 && y < 58, base = y > 196, hw = cap ? 16 - (58 - y) * 0.2 : base ? 13 + (y - 196) * 0.2 : 10;
      if (abs(d) <= hw) { const k = d / hw, ring = (y % 38) < 2 || (cap && y < 47) || (base && (y === 197 || y === 204)), side = wallLight(x + (k > 0 ? 26 : -26), y) - l;
        return clamp((0.3 + 0.34 * sqrt(max(0, 1 - k * k)) + abs(k) ** 3 * max(0, side) * 1.6 + (ring ? -0.14 : 0) + (floor((d + 20) / 4) % 2 ? 0.03 : -0.03) + (hash(x, y) - 0.5) * 0.07) * min(1.45, l + 0.1), 0, 0.74); } }
    if (cracks[y * L + x]) return 0.04;
    if (hasW && y < 31) { if (y >= 27) return clamp((x % 4 < 2 ? 0.5 : 0.2) * l * 1.3 + (y === 27 ? 0.08 : 0), 0, 0.6);
      if (y > 3) { const a = abs(x % 16 - 8); if (a < 5 && y > 8 + a * 1.7 && y < 25) return a === 4 ? 0.16 * l + 0.03 : 0.02; if (y >= 25) return clamp(0.6 * l, 0, 0.5); if (a >= 6) return clamp(0.52 * l, 0, 0.5); } }
    if (y >= 186) {
      if (y < 190) return y === 186 ? clamp(0.6 * l, 0, 0.7) : y === 189 ? 0.05 : clamp(0.4 * l + (hash(x, y) - 0.5) * 0.05, 0, 0.6);
      const px = (x + 7) % 30; if (px === 0) return 0.05;
      if (px >= 4 && px <= 26 && y >= 194 && y <= 209) { if (y === 194 || px === 4) return 0.07; if (y === 209 || px === 26) return clamp(0.52 * l, 0, 0.66); return clamp((0.2 + (hash(x, y) - 0.5) * 0.07) * l, 0, 0.5); }
      return clamp((0.36 + (hash(x, y) - 0.5) * 0.09 + (y === 190 ? 0.1 : 0)) * l, 0, 0.64); }
    if (i === 2 && wi < 0 && y >= 61 && y <= 114) { const u = abs(nwA[x]); if (u >= 43 && u <= 81) { const ry = (y - 61) % 20; if (ry <= 13) { if (u === 43 || u === 81 || ry === 0) return 0.05; if (ry === 13) return clamp(0.6 * l, 0, 0.66); return ry < 4 ? 0.015 : 0.035 + (ry > 10 ? 0.03 : 0); } } }
    const row = floor(y / BH), ox = (row % 2) * (BW >> 1) + floor(hash(row, 1) * 8), col = floor((x + ox) / BW), lx = (x + ox) % BW, ly = y % BH;
    if (lx === 0 || ly === 0) return 0.06 * l;
    if (hash(row * 7 + 1, col + i * 13) < 0.045) return ly <= 2 || lx <= 2 ? 0.03 : ly === BH - 1 ? clamp(0.5 * l, 0, 0.6) : 0.09 * l;
    let v = 0.26 + hash(row, col) * 0.15 + (ly === 1 ? 0.09 : 0) + (lx === 1 ? 0.05 : 0) - (ly === BH - 1 ? 0.07 : 0) - (lx === BW - 1 ? 0.05 : 0) + (hash(x, y) - 0.5) * 0.09 + (fbm(x * 0.07, y * 0.07) - 0.5) * 0.2;
    v *= 0.82 + 0.18 * vn(x * 0.33, y * 0.035 + 5); if (y > BASE + 10 && wi >= 0) v *= 0.72 + 0.28 * vn(x * 0.5, 3); if (y - topEdge[x] < 3) v += 0.15;
    return clamp(v * l, 0, 0.66); }, A);

  /* ---- hand-placed detail on top of the painted wall ---- */
  hc = hall.getContext('2d'); const c = hc, R = (x, y, w, h, col) => { c.fillStyle = typeof col === 'number' ? A[clamp(round(col), 0, 12)] : col; c.fillRect(round(x), round(y), w, h); };
  const lv = (x, y) => clamp(round(wallLight(x, y) * 3.8), 2, 6);
  const stamp = (m, x, y, b, flip) => { const w = m[0].length; for (let r = 0; r < m.length; r++) for (let j = 0; j < m[r].length; j++) { const ch = m[r][j]; if (ch === '.') continue; const v = PALX[ch]; R(x + (flip ? w - 1 - j : j), y + r, 1, 1, v !== undefined ? v : b + (+ch) - 3); } };
  const skull = (x, y, dim) => { R(x, y, 5, 4, dim ? BONED : BONE); R(x + 1, y - 1, 3, 1, dim ? BONE : BONEH); R(x + 1, y + 4, 3, 1, dim ? '#5e5a50' : BONED); R(x + 1, y + 1, 1, 2, '#12080c'); R(x + 3, y + 1, 1, 2, '#12080c'); };
  const candle = (x, y, h, gold) => { R(x, y - h, 1, h, BONEH); R(x - 1, y - 1, 3, 1, BONE); if (h > 3) R(x + 1, y - h + 1, 1, 2, BONE); F.cand.push({ x, y: y - h, k: gold ? 1 : 0, p: hash(x, y) * 6 }); };
  const drip = (x, y, col, lo, hi) => F.drips.push({ x, y, c: col, lo, hi, t: rnd(0, hi), ye: landY(x, y) });
  const DC = i === 1 ? '#c8141e' : i === 0 ? '#9cc8c0' : '#96d0e6', goldC = i !== 1;
  // plinth carvings
  for (let pk = 0; pk < L / 30; pk++) { const x = pk * 30 + 8; if (hash(pk, 5 + i) < 0.5 && wall(x, 192) && pilA[min(L - 1, x)] === 99) stamp(CARV[floor(hash(pk, 6) * 3)], x - 3, 198, lv(x, 200) - 1); }
  // pillars: gargoyles with dripping maws, cobwebs under the capitals
  PILS.forEach((px, n) => { if (px < 30 || px > L - 60) return; const b = lv(px, 50);
    if (wall(px + 22, 40) && n % 2 === 0) { stamp(GARG, px + 14, 42, b, false); drip(px + 29, 51, DC, 1.2, 4); }
    if (wall(px - 22, 40) && n % 3 !== 1) { stamp(GARG, px - 30, 42, b, true); if (n % 2) drip(px - 29, 51, DC, 2, 6); }
    for (const s of [-1, 1]) if (wall(px + s * 26, 60) && hash(px, s + 3) < 0.7) { const ox = px + s * 11, oy = 59; c.globalAlpha = 0.45; for (const [dx, dy] of [[19, 0], [16, 9], [9, 16], [1, 20]]) line(c, ox, oy, ox + s * dx, oy + dy, A[8]); for (const q of [0.5, 0.85]) { line(c, ox + s * 19 * q, oy, ox + s * 15 * q, oy + 7 * q, A[7]); line(c, ox + s * 16 * q, oy + 9 * q, ox + s * 10 * q, oy + 13 * q, A[7]); line(c, ox + s * 9 * q, oy + 16 * q, ox + s * 3 * q, oy + 17 * q, A[7]); } c.globalAlpha = 1; } });
  // roots and vines
  if (i === 0) for (let k = 0; k < L / 26; k++) { const x = 4 + floor(hash(k, 100) * (L - 8)), te = topEdge[x]; if (te < 12 || te > 188) continue; const len = 6 + floor(hash(k, 101) * 34); for (let t = 0; t < len; t++) { const px = x + round(sin(t * 0.45 + k) * 1.6); if (te + t >= GY) break; R(px, te + t, 1, 1, t % 6 === 2 ? 8 : 3); if (t % 6 === 2) R(px + (k % 2 ? 1 : -1), te + t, 1, 1, 6); } }
  if (i === 2) for (let k = 0; k < L / 30; k++) { const x = 6 + floor(hash(k, 100) * (L - 12)); if (abs(nwA[x]) < 36) continue; const len = 12 + floor(hash(k, 101) * 40); for (let t = 0; t < len; t++) { const px = x + round(sin(t * 0.3 + k) * 2.2); R(px, t, t < len * 0.4 ? 2 : 1, 1, 1); if (t % 3 === 0) R(px, t, 1, 1, 4); if (t === floor(len * 0.6) && k % 2) for (let q = 1; q < 9; q++) R(px + (k % 4 ? q : -q), t + q, 1, 1, 1); } if (k % 3 === 0) drip(x, len, DC, 2, 7); }
  if (i === 1) for (const wx of T.wins) for (let k = 0; k < 4; k++) { const x = wx - 26 + floor(hash(wx, k) * 52), len = 5 + floor(hash(k, wx) * 22); R(x, 184, 1, len, '#5a0810'); R(x, 184, 1, 3, '#8c1420'); R(x, 184 + len, 1, 1, '#a01018'); }
  // crypt burial slots
  if (i === 2) for (const wx of T.wins) for (const s of [-1, 1]) for (let r = 0; r < 3; r++) { const x = wx + s * 62, y = 61 + r * 20, h = hash(wx + s, r); if (x < 30 || x > L - 30) continue;
    if (h < 0.34) { skull(x - 12, y + 8, 1); R(x - 5, y + 11, 18, 1, BONED); R(x - 3, y + 10, 1, 1, BONE); R(x + 4, y + 9, 1, 3, BONED); R(x + 8, y + 9, 1, 3, BONED); }
    else if (h < 0.56) { skull(x - 8, y + 8, 1); skull(x - 1, y + 8, 1); skull(x - 4, y + 4, 1); candle(x + 11, y + 13, 4, 1); }
    else if (h < 0.72) { R(x - 14, y + 7, 28, 6, 1); R(x - 14, y + 7, 28, 1, 5); R(x - 9, y + 5, 16, 2, 2); R(x - 9, y + 5, 16, 1, 6); }
    else if (h < 0.84) F.eyes.push({ x: x + round((h - 0.78) * 100), y: y + 7, p: h * 40 }); }
  // the slots
  for (const s of slots) { const x = s.x, k = s.kind;
    if (k === 'sconce') { const y = 150, b = lv(x, y); R(x - 1, y + 1, 3, 9, 1); R(x - 1, y + 1, 1, 9, b + 2); R(x - 4, y, 9, 2, 1); R(x - 4, y, 9, 1, b + 4); R(x - 3, y + 2, 7, 1, 1); R(x - 2, y + 3, 5, 1, 0); R(x, y + 10, 1, 3, 1); R(x - 5, y - 2, 1, 3, 1); R(x + 5, y - 2, 1, 3, 1); R(x - 6, y - 3, 1, 1, b + 3); R(x + 6, y - 3, 1, 1, b + 3); F.sc.push({ x, y }); }
    else if (k === 'niche') { const yb = 168, b = lv(x, 150), v = s.n % 3;
      for (let yy = 0; yy < 36; yy++) { const hw = yy < 10 ? round(sqrt(1 - ((10 - yy) / 10) ** 2) * 11) : 11, y = yb - 36 + yy; if (hw < 1) continue; R(x - hw, y, hw * 2, 1, yy < 14 ? 0 : 1); R(x - hw - 1, y, 1, 1, 0); R(x + hw, y, 1, 1, b + 3); }
      R(x - 14, yb, 28, 2, b + 3); R(x - 14, yb, 28, 1, b + 5); R(x - 13, yb + 2, 26, 1, 1); R(x - 1, yb - 39, 3, 2, b + 3);
      if (v === 0) { skull(x - 9, yb - 5, 1); skull(x - 3, yb - 5); skull(x + 3, yb - 5, 1); skull(x - 6, yb - 10); skull(x, yb - 10, 1); skull(x - 3, yb - 15); candle(x + 9, yb, 5, goldC); candle(x - 10, yb - 5, 3, goldC); }
      else if (v === 1) { R(x - 3, yb - 20, 6, 20, b); R(x - 3, yb - 20, 1, 20, b + 2); R(x + 1, yb - 20, 2, 20, b - 1); R(x - 2, yb - 26, 4, 6, b + 1); R(x - 3, yb - 27, 6, 2, b); R(x - 1, yb - 24, 2, 3, 0); R(x - 5, yb - 16, 2, 8, b); R(x + 3, yb - 16, 2, 8, b - 1); R(x - 1, yb - 14, 2, 2, b + 3); candle(x - 8, yb, 4, goldC); candle(x + 8, yb, 6, goldC); candle(x + 6, yb, 3, goldC); }
      else { F.eyes.push({ x, y: yb - 15, p: x * 0.37 }); R(x - 6, yb - 2, 5, 2, BONED); R(x + 2, yb - 1, 6, 1, BONED); R(x + 7, yb - 2, 1, 3, BONE); line(c, x - 10, yb - 30, x - 2, yb - 22, A[5]); line(c, x - 10, yb - 24, x - 5, yb - 30, A[5]); }
      F.gl.push({ x, y: yb - 8, r: 20, a: v === 2 ? 0 : 0.35, k: goldC ? 1 : 0 }); }
    else if (k === 'cage' || k === 'chain') { const y0 = max(0, topEdge[x] + 2), len = k === 'cage' ? 52 + floor(hash(x, 3) * 36) - (i === 2 ? 14 : 0) : 60 + floor(hash(x, 4) * 44); if (y0 > 0) { R(x - 8, y0 + 1, 12, 2, 1); R(x - 8, y0 + 1, 12, 1, 5); R(x - 9, y0, 2, 9, 1); }
      F.cages.push({ x, y0: y0 + (y0 > 0 ? 3 : 0), len, kind: k, ph: hash(x, 9) * 6, sp: 1 + hash(x, 10) * 0.6, amp: 0.05 + hash(x, 11) * 0.05, kick: 0, b: lv(x, y0 + len), meat: hash(x, 12) < 0.6 });
      if (k === 'cage' || hash(x, 12) < 0.6) drip(x, y0 + len + (k === 'cage' ? 24 : 16), '#c8141e', 1.5, 5);
      if (k === 'chain') F.cages.push({ x: x + 13, y0: y0 + (y0 > 0 ? 3 : 0), len: len - 22, kind: 'chain', ph: hash(x, 13) * 6, sp: 1.3, amp: 0.07, kick: 0, b: lv(x, y0 + len), meat: false }); }
    else if (k === 'impale') { const b = lv(x, GY - 30), lean = s.n % 2 ? 3 : -3, sx = t => x + round(lean * t / 60);
      for (let t = 0; t < 60; t++) { R(sx(t), GY - 1 - t, t > 54 ? 1 : 2, 1, 1); if (t < 54) R(sx(t), GY - 1 - t, 1, 1, t < 24 ? '#5a0810' : b); }
      const bx = sx(40), by = GY - 46; R(bx - 4, by + 2, 9, 12, 2); R(bx - 4, by + 2, 1, 12, 3); for (let q = 0; q < 5; q++) { R(bx - 3, by + 3 + q * 2, 7, 1, q % 2 ? BONED : BONE); } R(bx, by + 2, 2, 12, 1); R(bx, by - 1, 1, 1, BONEH);
      skull(bx - 5 - (lean > 0 ? 0 : -3), by - 4); R(bx - 6, by + 3, 1, 11, BONED); R(bx - 6, by + 14, 1, 2, BONE); R(bx + 5, by + 3, 1, 9, BONED); R(bx + 6, by + 11, 1, 3, BONE);
      R(bx - 3, by + 14, 3, 2, BONED); R(bx + 1, by + 14, 3, 2, BONED); R(bx - 3, by + 16, 1, 10, BONED); R(bx + 3, by + 16, 1, 8, BONE); R(bx - 4, by + 26, 2, 1, BONED); R(bx - 4, by + 13, 9, 1, 2); R(bx - 5, by + 15, 2, 5, 2); R(bx + 4, by + 15, 1, 4, 2);
      R(x - 7, GY, 15, 1, '#8c1420'); R(x - 5, GY + 1, 11, 1, '#5a0810'); R(bx + 1, by + 14, 1, 9, '#7a0c14'); if (s.n % 3 === 0) drip(bx + 3, by + 25, '#c8141e', 2, 6); }
    else if (k === 'sarc') { const b = lv(x, GY - 12); R(x - 23, GY - 4, 46, 4, b - 1); R(x - 23, GY - 4, 46, 1, b + 1); R(x - 20, GY - 15, 40, 11, b); R(x - 20, GY - 15, 1, 11, b + 2); R(x + 17, GY - 15, 3, 11, b - 1);
      for (let q = -15; q <= 13; q += 7) { R(x + q, GY - 13, 4, 8, 1); R(x + q + 1, GY - 14, 2, 1, 1); R(x + q + 4, GY - 13, 1, 8, b + 2); }
      R(x - 22, GY - 18, 44, 3, b + 1); R(x - 22, GY - 18, 44, 1, b + 4); R(x - 22, GY - 15, 44, 1, 0);
      R(x - 15, GY - 22, 27, 4, b); R(x - 15, GY - 22, 27, 1, b + 3); R(x + 11, GY - 24, 6, 6, b + 1); R(x + 11, GY - 24, 6, 1, b + 4); R(x + 13, GY - 22, 2, 2, 1); R(x - 17, GY - 24, 3, 6, b); R(x - 17, GY - 24, 3, 1, b + 3); R(x - 2, GY - 24, 4, 2, b + 2); R(x - 9, GY - 23, 18, 1, b + 2);
      if (s.n % 2) { candle(x - 21, GY - 18, 4, 1); candle(x + 20, GY - 18, 3, 1); F.gl.push({ x, y: GY - 20, r: 22, a: 0.3, k: 1 }); } else F.eyes.push({ x: x - 12, y: GY - 9, p: x * 0.2 }); }
    else if (k === 'post') { for (let t = 0; t < 64; t++) { R(x, GY - 1 - t, 2, 1, 1); if (t % 2) R(x, GY - 1 - t, 1, 1, 5); } R(x - 2, GY - 3, 6, 3, 2); R(x - 2, GY - 3, 6, 1, 6); for (let a = 0; a < 3.2; a += 0.2) R(x + 5 - cos(a) * 4.5, GY - 64 - sin(a) * 5, 1, 1, a < 1.6 ? 5 : 1); R(x + 9, GY - 64, 1, 4, 1);
      R(x + 6, GY - 60, 7, 1, 1); R(x + 7, GY - 61, 5, 1, 4); R(x + 6, GY - 59, 1, 10, 1); R(x + 12, GY - 59, 1, 10, 1); R(x + 7, GY - 59, 5, 10, '#3a1c08'); R(x + 9, GY - 59, 1, 10, 1); R(x + 5, GY - 49, 9, 2, 1); R(x + 5, GY - 49, 9, 1, 6); R(x + 9, GY - 47, 1, 2, 1); F.sc.push({ x: x + 9, y: GY - 50, wd: 2 }); }
    else if (k === 'gibbet') { const d = s.n % 2 ? 1 : -1; for (let t = 0; t < 104; t++) { R(x, GY - 1 - t, 3, 1, 1); if (t % 3) R(x + (d > 0 ? 0 : 2), GY - 1 - t, 1, 1, 4); } R(x - 3, GY - 4, 9, 4, 2); R(x - 3, GY - 4, 9, 1, 5); const ax = d > 0 ? x : x - 20; R(ax, GY - 102, 23, 3, 1); R(ax, GY - 102, 23, 1, 5); for (let t = 0; t < 12; t++) R(x + 1 + d * (2 + t), GY - 88 - t, 2, 1, 1); R(x, GY - 106, 3, 3, 3);
      F.cages.push({ x: x + 1 + d * 19, y0: GY - 99, len: 24 + floor(hash(x, 3) * 10), kind: 'cage', ph: hash(x, 9) * 6, sp: 1 + hash(x, 10) * 0.6, amp: 0.07, kick: 0, b: 3, meat: false }); drip(x + 1 + d * 19, GY - 50, '#c8141e', 2, 6); }
    else if (k === 'cairn') { R(x - 9, GY - 4, 18, 4, 3); R(x - 9, GY - 4, 18, 1, 6); R(x - 3, GY - 3, 1, 3, 1); R(x + 4, GY - 3, 1, 3, 1); R(x - 6, GY - 8, 12, 4, 4); R(x - 6, GY - 8, 12, 1, 7); R(x, GY - 7, 1, 3, 1); R(x - 4, GY - 11, 8, 3, 3); R(x - 4, GY - 11, 8, 1, 6); R(x + 5, GY - 8, 1, 4, 2); skull(x - 2, GY - 16); candle(x - 8, GY - 4, 4, 1); candle(x + 7, GY - 4, 3, 1); candle(x + 5, GY - 8, 2, 1); F.gl.push({ x, y: GY - 10, r: 24, a: 0.4, k: 1 }); }
    else if (k === 'web') { c.globalAlpha = 0.4; for (let q = 0; q < 8; q++) { const a = q * PI / 4 + 0.3; line(c, x, 150, x + cos(a) * 17, 150 + sin(a) * 15, A[9]); } for (const rr of [6, 11, 15]) for (let q = 0; q < 8; q++) { const a0 = q * PI / 4 + 0.3, a1 = a0 + PI / 4; line(c, x + cos(a0) * rr, 150 + sin(a0) * rr * 0.88, x + cos(a1) * rr, 150 + sin(a1) * rr * 0.88, A[8]); } c.globalAlpha = 1; R(x + 3, 153, 2, 2, 0); } }
  // weeds, flowers, skulls, bones, graves (ground dressing)
  for (let k = 0; k < L / 6; k++) { const x = floor(hash(k, 60 + i) * L), h = 2 + floor(hash(k, 61) * (i === 0 ? 9 : 5)), lit = wallLight(x, GY) > 0.75; for (let q = 0; q < 3; q++) line(c, x + q, GY, x + q + (q - 1) * 2, GY - h + abs(q - 1), lit ? (q ? A[7] : A[5]) : (q ? A[4] : A[3])); }
  for (let k = 0; k < L / 20; k++) { const x = floor(hash(k, 70 + i) * L), y = GY - 3 - floor(hash(k, 71) * 4); R(x, y + 1, 1, GY - y - 1, 4); R(x - 1, y, 3, 1, '#c22a2a'); R(x, y - 1, 1, 3, '#c22a2a'); R(x, y, 1, 1, '#ffb060'); }
  for (let k = 0; k < L / 110; k++) { const x = 60 + floor(hash(k, 80 + i) * (L - 120)); skull(x, GY - 5); if (hash(x, 1) < 0.6) { skull(x + 7, GY - 4); R(x - 6, GY - 2, 6, 1, BONE); R(x - 7, GY - 3, 1, 3, BONEH); } else if (hash(x, 2) < 0.6) { R(x + 8, GY - 1, 17, 1, BONED); for (let q = 0; q < 5; q++) { R(x + 10 + q * 3, GY - 5, 1, 4, BONE); R(x + 11 + q * 3, GY - 6, 1, 1, BONEH); } } }
  for (let x = 12; x < L; x += 24) if (hash(x, 9) < 0.55) skull(x - 2, GY + 15);
  for (let x = 0; x < L; x += 24) if (hash(x, 19) < 0.16) F.eyes.push({ x, y: GY + 17, p: x * 0.11 });
  for (let k = 0; k < L / 130; k++) { const x = 70 + floor(hash(k, 85 + i) * (L - 180)), w = 9 + floor(hash(k, 86) * 14); if (i === 0) { R(x, GY, w, 1, 9); R(x + 2, GY + 1, w - 4, 1, 6); R(x + 1, GY, 2, 1, 11); } else if (i === 1) { R(x, GY, w, 1, '#a01018'); R(x + 1, GY + 1, w - 2, 1, '#5a0810'); R(x + 2, GY, 2, 1, '#e02a2a'); } else { R(x, GY, w, 1, 10); R(x + 3, GY, 2, 1, 12); R(x + 1, GY + 1, w - 3, 1, 7); } }
  const perch = [];
  for (let k = 0; k < L / 150; k++) { const x = 80 + floor(hash(k, 90 + i) * (L - 200)), w = 9 + floor(hash(k, 91) * 6), h = 14 + floor(hash(k, 92) * (i === 0 ? 22 : 11)), lean = round((hash(k, 93) - 0.5) * 6);
    for (let y = 0; y < h; y++) { const xx = x + round(lean * (h - y) / h), yy = GY - h + y, top = y < 3 ? 3 - y : 0; R(xx + top, yy, w - top * 2, 1, 3); R(xx + w - 2 - top, yy, 2, 1, 6); R(xx + top, yy, 1, 1, 1); if (y > h - 4 && (xx + y) % 3 === 0) R(xx + 1, yy, 2, 1, 5); } R(x + round(lean * 0.5) + (w >> 1), GY - h + 5, 1, 6, 0); R(x + round(lean * 0.5) + (w >> 1) - 2, GY - h + 7, 5, 1, 0); perch.push([x + lean + (w >> 1), GY - h]); }
  // candle clusters at the wall foot
  for (let x = 150; x < L - 130; x += 120 + floor(hash(x, 14) * 90)) { if (T.lights.some(l => abs(l[0] - x) < 26) || slots.some(s => abs(s.x - x) < 26 && (s.kind === 'impale' || s.kind === 'sarc'))) continue; const n = 3 + floor(hash(x, 15) * 3); R(x - 5, GY - 1, 5 + n * 3, 1, BONED); for (let q = 0; q < n; q++) candle(x - 4 + q * 3 + (q % 2), GY, 2 + floor(hash(x, q) * 6), goldC); F.gl.push({ x: x + n, y: GY - 6, r: 24, a: 0.4, k: goldC ? 1 : 0 }); }
  for (const [bx] of T.lights) { line(c, bx - 6, GY, bx, GY - 14, A[0]); line(c, bx + 6, GY, bx, GY - 14, A[0]); R(bx, GY - 16, 1, 16, 0); R(bx - 7, GY - 19, 15, 3, 1); R(bx - 7, GY - 19, 15, 1, 7); R(bx - 5, GY - 16, 11, 1, 9); R(bx - 8, GY - 20, 1, 2, 5); R(bx + 8, GY - 20, 1, 2, 5); R(bx - 3, GY - 8, 7, 1, 2); }
  { const gx = L - 46; for (let y = 0; y < 76; y++) { const hw = y < 20 ? round(sqrt(400 - (20 - y) ** 2) * 0.9) : 18; R(gx - hw - 4, GY - 76 + y, hw * 2 + 8, 1, y % 9 === 0 ? 3 : 5); R(gx - hw, GY - 76 + y, hw * 2, 1, 0); R(gx - hw - 4, GY - 76 + y, 1, 1, 8); R(gx + hw + 3, GY - 76 + y, 1, 1, 2); }
    R(gx - 4, GY - 84, 9, 9, 5); R(gx - 4, GY - 84, 9, 1, 8); skull(gx - 2, GY - 81); R(gx - 26, GY - 2, 52, 2, 4); R(gx - 26, GY - 2, 52, 1, 7); F.eyes.push({ x: gx - 6, y: GY - 34, p: 1.7 }, { x: gx + 8, y: GY - 22, p: 4.1 }); }
  // bake the accent colour into the stone around every accent light
  const tint = (x, y, r, a) => { const x0 = round(x - r), y0 = round(y - r), t = mk(r * 2, r * 2), tx = t.getContext('2d'); tx.drawImage(hall, -x0, -y0); const gr = tx.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, `rgba(${AC.rgb},${a})`); gr.addColorStop(1, `rgba(${AC.rgb},0)`); tx.globalCompositeOperation = 'color'; tx.fillStyle = gr; tx.fillRect(0, 0, r * 2, r * 2); tx.globalCompositeOperation = 'lighter'; tx.globalAlpha = 0.2; tx.fillRect(0, 0, r * 2, r * 2); tx.globalAlpha = 1; tx.globalCompositeOperation = 'destination-in'; tx.drawImage(hall, -x0, -y0); c.drawImage(t, x0, y0); };
  for (const [ax, ay] of ACC) tint(ax, min(ay + 10, GY - 30), 64, 0.85);
  if (!goldC) for (const q of F.gl) if (q.a > 0) tint(q.x, q.y, 26, 0.6);

  /* ---- foreground silhouettes ---- */
  { const w = 1400; fore = mk(w, H); const x = fore.getContext('2d'), K = '#020104', R2 = (a, b, ww, hh, col = K) => { x.fillStyle = col; x.fillRect(a, b, ww, hh); };
    const br = (px, py, a, len, wd, d = 0) => { const ex = px + cos(a) * len, ey = py + sin(a) * len; line(x, px, py, ex, ey, K, wd); if (len > 6) { br(ex, ey, a - 0.2 - hash(px + d, py) * 0.6, len * 0.74, max(1, wd - 1), d + 1); br(ex, ey, a + 0.25 + hash(py, px + d) * 0.6, len * 0.7, max(1, wd - 1), d + 1); } };
    for (const [tx, lean] of [[70, 0.25], [700, -0.2], [1250, 0.2]]) { for (let y = 0; y < H; y++) { const ww = 22 + (y / H) * 14 + sin(y * 0.11) * 3, ox = tx + sin(y * 0.03) * 8 + (H - y) * lean * 0.3; R2(round(ox - ww / 2), y, round(ww), 1); if (y % 3 === 0) R2(round(ox + ww / 2 - 2), y, 1, 2, A[2]); } if (i < 2) { br(tx + 20, 80, -0.5, 46, 6); br(tx - 10, 50, -2.3, 40, 5); br(tx + 14, 20, -0.2, 52, 5); } }
    for (let k = 0; k < 12; k++) { const fx = floor(hash(k, 110 + i) * w), len = 14 + floor(hash(k, 111) * 46); if (i === 2) { for (let y = 0; y < len; y++) { const wd = Math.ceil((len - y) / len * 5); R2(fx - wd, y, wd * 2, 1); } R2(fx, len, 1, 3, A[3]); } else { for (let y = 0; y < len; y += 3) R2(fx + (y % 2), y, 2, 2); R2(fx - 2, len, 5, 2); R2(fx + 2, len + 2, 1, 4); R2(fx - 1, len + 5, 3, 1); R2(fx - 2, len + 3, 1, 2); } }
    for (let fx = 0; fx < w; fx += 7) if ((fx > 250 && fx < 560) || (fx > 860 && fx < 1120)) { const hh = 26 + (fx % 21 === 0 ? 8 : 0); R2(fx, H - hh, 2, hh); R2(fx - 1, H - hh - 2, 4, 2); R2(fx, H - hh - 5, 2, 3); R2(fx + 1, H - hh - 6, 1, 1, A[5]); }
    for (const [a, b] of [[250, 560], [860, 1120]]) { R2(a, H - 20, b - a, 2); R2(a, H - 8, b - a, 3); }
    for (let fx = 0; fx < w; fx++) R2(fx, H - 5 - floor(fbm(fx * 0.08, 1 + i) * 7), 1, 14); }

  /* ---- breakable props ---- */
  props = []; for (let x = 230; x < L - 120; x += rnd(70, 130)) { if (T.lights.some(l => abs(l[0] - x) < 26) || traps.some(t => abs(t.x - x) < 20)) continue; const r = random(), type = r < 0.4 ? 'urn' : r < (i === 2 ? 0.72 : 0.62) ? 'coffin' : r < 0.87 ? 'statue' : 'pillar', P = PDEF[type]; props.push({ x: round(x), type, hp: P.hp, max: P.hp, w: P.w, h: P.h }); }
  fog = paint(512, 90, (x, y) => { const v = fbm(x * 0.03, y * 0.09) * 0.6 + fbm((512 - x) * 0.03, y * 0.09 + 7) * 0.6 * (x / 512) + fbm(x * 0.03 + 16, y * 0.09) * 0.6 * (1 - x / 512) - 0.62; return v * (1 - abs(y - 45) / 45) > 0.03 ? 0.5 : -1; }, T.fogc);

  /* ---- living things ---- */
  F.wisp = paint(120, 30, (x, y) => { const dx = (x - 60) / 60, dy = (y - 15) / 15, v = fbm(x * 0.06 + i * 3, y * 0.16) * 1.3 - (dx * dx + dy * dy) * 0.9 - 0.3; return v > 0.04 ? (v > 0.22 ? 0.95 : 0.5) : -1; }, T.fogc);
  for (let k = 0; k < 7; k++) F.mist.push({ x: rnd(-100, W + 100), y: GY - 6 - rnd(0, 46), v: rnd(5, 16) * (k % 2 ? 1 : -1), a: rnd(0.16, 0.34), s: k % 3 === 0 ? 2 : 1 });
  if (i < 2) { for (let x = 210; x < L - 150; x += 46) { const te = topEdge[floor(x)]; if (te > 96 && te < 186 && abs(topEdge[floor(x) + 4] - te) < 1 && hash(x, 31) < 0.5) perch.push([x + 2, te]); } for (const q of plats) if (hash(q.x, 32) < 0.4) perch.push([q.x + round((hash(q.x, 33) - 0.5) * q.w * 0.6), q.y]); }
  else { perch.length = 0; for (const q of plats) if (hash(q.x, 32) < 0.7) perch.push([q.x + round((hash(q.x, 33) - 0.5) * q.w * 0.5), q.y + 7]); }
  for (const [px, py] of perch) if (px > 190 && F.crows.length < 14) F.crows.push({ x: px, y: py, hx: px, hy: py, st: 0, t: 0, vx: 0, vy: 0, f: hash(px, 34) < 0.5 ? 1 : -1, p: hash(px, 35) * 6, bat: i === 2 });
  for (const q of plats) if (hash(q.x, 36) < 0.55) { const dx = q.x + round((hash(q.x, 37) - 0.5) * (q.w - 10)); F.drips.push({ x: dx, y: q.y + 7, c: DC, lo: 1.5, hi: 6, t: rnd(0, 5), ye: landY(dx, q.y + 8) }); }
  for (let k = 0, n = i === 2 ? 8 : 4; k < n; k++) F.wisps.push({ x: 160 + (L - 320) * (k + 0.5) / n + rnd(-40, 40), y: i === 0 ? GY - rnd(14, 40) : rnd(70, 160), p: rnd(0, 6), s: rnd(0.35, 0.7) });
  WF = F;
}

/* ---------- breakable props ---------- */
function drawProp(p, cx) { const X = round(p.x - cx) + (p.sh > 0 ? round(rnd(-1.5, 1.5)) : 0); if (X < -30 || X > W + 30) return; const A = T.ramp, k = wallLight(p.x, GY - 12) > 0.75 ? 1 : 0, c0 = A[3 + k], c1 = A[5 + k], c2 = A[7 + k], c3 = A[9 + k], K = A[1], jag = i => floor(hash(i, p.x) * 7);
  if (p.type === 'urn') { if (p.dead) { R(X - 5, GY - 1, 10, 1, c0); R(X - 4, GY - 2, 3, 2, c1); R(X + 1, GY - 3, 3, 3, c0); R(X + 1, GY - 3, 1, 1, c2); R(X - 1, GY - 1, 2, 1, c2); R(X + 4, GY - 1, 1, 1, '#c8963c'); return; }
    R(X - 4, GY, 9, 1, A[0]); R(X - 2, GY - 1, 5, 1, c0); R(X - 3, GY - 2, 6, 1, c1); R(X - 3, GY - 4, 6, 2, c1); R(X - 4, GY - 9, 8, 5, c1); R(X - 3, GY - 10, 6, 1, c1); R(X - 4, GY - 9, 1, 5, c0); R(X - 3, GY - 4, 1, 2, c0); R(X + 1, GY - 9, 2, 5, c2); R(X + 2, GY - 9, 1, 2, c3); R(X + 3, GY - 8, 1, 4, c0);
    R(X - 4, GY - 7, 8, 1, '#c8963c'); R(X + 1, GY - 7, 2, 1, '#ffe08a'); R(X - 3, GY - 5, 6, 1, K); R(X - 2, GY - 12, 4, 2, c0); R(X, GY - 12, 1, 2, c1); R(X - 3, GY - 13, 6, 1, c2); R(X - 3, GY - 13, 1, 1, c1); R(X - 1, GY - 14, 2, 1, c2); R(X - 5, GY - 9, 1, 3, c0); R(X + 4, GY - 9, 1, 3, c1); }
  else if (p.type === 'coffin') { if (p.dead) { for (let i = -7; i < 7; i++) R(X + i, GY - 3 - jag(i), 1, 3 + jag(i), i % 3 ? c0 : c1); R(X - 3, GY - 2, 5, 1, BONE); R(X + 2, GY - 4, 1, 3, BONED); R(X - 6, GY - 1, 3, 1, '#c8963c'); return; }
    R(X - 8, GY, 16, 1, A[0]);
    for (let y = 0; y < 36; y++) { const w = round(y < 9 ? 8 + y * 0.7 : 14 - (y - 9) * 0.15), x0 = X - (w >> 1), yy = GY - 36 + y, band = y === 6 || y === 22 || y === 32; R(x0, yy, w, 1, band ? K : c1); R(x0 + w - 2, yy, 2, 1, band ? K : c0); R(x0, yy, 1, 1, c2); if (band) { R(x0 + 1, yy, 1, 1, c3); R(x0 + w - 3, yy, 1, 1, c2); } else if (y % 2) R(X + 3, yy, 1, 1, c0); }
    R(X - 4, GY - 36, 8, 1, c2); R(X - 1, GY - 30, 2, 14, '#c8963c'); R(X - 4, GY - 26, 8, 2, '#c8963c'); R(X - 1, GY - 30, 1, 14, '#ffe08a'); R(X - 4, GY - 26, 8, 1, '#ffe08a'); R(X - 2, GY - 11, 4, 4, K); R(X - 1, GY - 10, 2, 2, '#c8963c');
    R(X + 6, GY - 18, 2, 1, BONEH); R(X + 7, GY - 17, 1, 3, BONE); R(X + 8, GY - 16, 1, 3, BONED); R(X + 6, GY - 16, 1, 2, BONED); }
  else if (p.type === 'statue') { R(X - 11, GY, 22, 1, A[0]); R(X - 10, GY - 2, 20, 2, c0); R(X - 10, GY - 2, 20, 1, c1); R(X - 9, GY - 8, 18, 6, c0); R(X - 9, GY - 8, 18, 1, c2); R(X - 9, GY - 7, 1, 5, c1); R(X + 6, GY - 7, 3, 5, K); R(X - 4, GY - 6, 8, 3, K); R(X - 3, GY - 5, 6, 1, '#c8963c');
    if (p.dead) { for (let i = -5; i < 5; i++) R(X + i, GY - 9 - jag(i), 1, 1 + jag(i), i % 2 ? c1 : c0); R(X - 8, GY - 1, 4, 1, c2); R(X + 5, GY - 3, 3, 2, c1); return; }
    for (let y = 0; y < 22; y++) { const ww = max(1, round(6 - abs(y - 6) * 0.35)), yy = GY - 47 + y; R(X - 4 - ww, yy, ww, 1, y % 4 === 3 ? c0 : c1); R(X - 4 - ww, yy, 1, 1, c2); R(X + 4, yy, ww, 1, y % 4 === 3 ? K : c0); R(X + 3 + ww, yy, 1, 1, c1); }
    for (let y = 0; y < 30; y++) { const w = round(y < 6 ? 7 : 8 + y * 0.2), x0 = X - (w >> 1), yy = GY - 38 + y; R(x0, yy, w, 1, c1); R(x0 + w - 2, yy, 2, 1, c0); R(x0, yy, 1, 1, c2); if (y > 8) { R(x0 + 2, yy, 1, 1, c0); R(x0 + w - 4, yy, 1, 1, c0); } }
    R(X - 3, GY - 46, 6, 8, c1); R(X - 4, GY - 47, 8, 2, c1); R(X - 4, GY - 47, 8, 1, c2); R(X - 4, GY - 46, 1, 6, c2); R(X + 3, GY - 46, 1, 7, c0); R(X - 1, GY - 44, 3, 4, A[0]);
    if (p.hp < p.max) { R(X - 1, GY - 43, 1, 1, T.ac.f[2]); R(X + 1, GY - 43, 1, 1, T.ac.f[2]); }
    R(X - 2, GY - 37, 5, 2, c2); R(X - 3, GY - 35, 7, 1, c3); R(X, GY - 39, 1, 2, c0); R(X, GY - 34, 1, 25, c3); R(X + 1, GY - 34, 1, 24, c0); R(X, GY - 9, 1, 1, c2); }
  else { R(X - 11, GY, 22, 1, A[0]); R(X - 9, GY - 6, 18, 6, c0); R(X - 9, GY - 6, 18, 1, c2); R(X - 9, GY - 5, 1, 5, c1); R(X + 6, GY - 5, 3, 5, K); R(X - 8, GY - 8, 16, 2, c1); R(X - 8, GY - 8, 16, 1, c2);
    if (p.dead) { for (let i = -6; i < 6; i++) { const hh = 6 + jag(i) * 2; R(X + i, GY - 8 - hh, 1, hh, i > 2 ? c0 : i < -3 ? c2 : c1); } return; }
    R(X - 6, GY - 92, 12, 84, c1); R(X - 6, GY - 92, 1, 84, c2); R(X - 4, GY - 92, 1, 84, c0); R(X - 1, GY - 92, 1, 84, c0); R(X, GY - 92, 1, 84, c2); R(X + 2, GY - 92, 1, 84, c0); R(X + 4, GY - 92, 2, 84, c0); R(X + 5, GY - 92, 1, 84, K);
    for (const y of [32, 62]) { R(X - 7, GY - y, 14, 3, c0); R(X - 7, GY - y, 14, 1, c2); R(X - 7, GY - y + 2, 14, 1, K); }
    R(X - 8, GY - 94, 16, 2, c1); R(X - 10, GY - 98, 20, 4, c0); R(X - 10, GY - 98, 20, 1, c2); R(X - 11, GY - 97, 2, 3, c1); R(X + 9, GY - 97, 2, 3, c0); R(X - 9, GY - 100, 18, 2, c1); R(X - 9, GY - 100, 18, 1, c3); R(X - 3, GY - 97, 6, 2, K); R(X - 2, GY - 97, 4, 1, '#c8963c'); }
  if (p.hp < p.max) for (let i = 0; i < (p.max - p.hp) * 3; i++) R(X + (hash(i, p.x) - 0.5) * p.w * 1.3, GY - 6 - hash(p.x, i) * (p.h - 10), 1, 2 + (i % 3), A[1]); }

/* ---------- the living world ---------- */
function gspr(rgb) { let s = GSPR[rgb]; if (!s) { s = GSPR[rgb] = mk(64, 64); const x = s.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.35, `rgba(${rgb},0.38)`); gr.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); } return s; }
function wglow(x, y, r, rgb, a) { if (a <= 0.01) return; g.globalCompositeOperation = 'lighter'; g.globalAlpha = min(1, a); g.drawImage(gspr(rgb), round(x - r), round(y - r), r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
const GOLD = '255,200,90';
/* hooks called by game.js: updWorld once per update, drawBackFx behind characters, drawFrontFx in front (screen x = world x - cx) */
function updWorld(dt) {
  const F = WF; if (!F || !T || !(dt > 0)) return; const mx = camX + W / 2;
  for (const c of F.crows) {
    if (c.st === 0) { for (const h of heroes) if (h.st !== 'dead' && abs(h.x - c.x) < 62 && abs(h.y - 18 - c.y) < 120) { c.st = 1; c.t = 0; c.f = h.x < c.x ? 1 : -1; c.vx = c.f * rnd(45, 95); c.vy = c.bat ? rnd(10, 40) : -rnd(40, 80); for (let k = 0; k < 3; k++) part(c.x + rnd(-3, 3), c.y - 3, rnd(-20, 20), rnd(-10, 25), rnd(0.7, 1.3), k ? '#0a0a12' : T.ramp[5], { g: 50 }); if (!c.bat && typeof tone === 'function') tone(rnd(480, 560), 300, 0.13, 0.05, 'sawtooth'); break; } }
    else if (c.st === 1) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; if (c.bat) c.vy += (sin(c.t * 9 + c.p) * 260 - (c.y > 60 ? 70 : 0)) * dt; else c.vy -= 70 * dt; if (c.y < -24 || c.t > 5 || abs(c.x - mx) > W / 2 + 60) { c.st = 2; c.t = rnd(14, 28); } }
    else { c.t -= dt; if (c.t <= 0 && abs(c.hx - mx) > W / 2 + 50) { c.st = 0; c.x = c.hx; c.y = c.hy; } } }
  F.ratT -= dt; if (F.ratT <= 0) { F.ratT = rnd(3, 8); if (F.rats.length < 2) { const d = random() < 0.5 ? 1 : -1; F.rats.push({ x: camX + (d > 0 ? -14 : W + 14), d, v: rnd(70, 115), p: 0, t: rnd(0.6, 2) }); } }
  for (const r of F.rats) { r.t -= dt; if (r.p > 0) r.p -= dt; else { r.x += r.d * r.v * dt; if (r.t <= 0) { r.p = rnd(0.3, 0.9); r.t = rnd(0.8, 2.2); } }
    for (const h of heroes) if (h.st !== 'dead' && abs(h.x - r.x) < 38 && h.y > GY - 30) { r.d = sign(r.x - h.x) || 1; r.v = 175; r.p = 0; }
    if (abs(r.x - mx) > W / 2 + 70 || r.x < -20 || r.x > L + 20) r.dead = 1; }
  if (F.rats.some(r => r.dead)) F.rats = F.rats.filter(r => !r.dead);
  for (const s of F.drips) { if (abs(s.x - mx) > W / 2 + 30) continue; s.t -= dt; if (s.t <= 0) { s.t = rnd(s.lo, s.hi); if (F.drops.length < 40) F.drops.push({ x: s.x, y: s.y, vy: 0, ye: s.ye, c: s.c }); } }
  for (const d of F.drops) { d.vy += 520 * dt; d.y += d.vy * dt; if (d.y >= d.ye) { d.dead = 1; for (let k = 0; k < 3; k++) part(d.x, d.ye - 1, rnd(-26, 26), -rnd(20, 60), rnd(0.18, 0.36), d.c, { g: 320 }); } }
  if (F.drops.some(d => d.dead)) F.drops = F.drops.filter(d => !d.dead);
  for (const s of F.sc) if (abs(s.x - mx) < W / 2 + 20 && random() < dt * 1.2) part(s.x + rnd(-2, 2), s.y - 6, rnd(-6, 6), -rnd(14, 34), rnd(0.5, 1), T.ac.f[1], { add: 1 });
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
  for (const q of F.cand) { if (!on(q.x)) continue; const X = round(q.x - cx), fl = sin(time * 15 + q.p) + sin(time * 23 + q.p * 2), hh = fl > 0.6 ? 3 : 2; R(X, q.y - hh, 1, hh, q.k ? '#ffb040' : AC.f[1]); R(X, q.y - 1, 1, 1, q.k ? '#fff8dc' : AC.f[2]); if (fl < -1.2) R(X + 1, q.y - 2, 1, 1, q.k ? '#ffb040' : AC.f[1]); }
  for (const s of F.sc) { if (!on(s.x)) continue; const X = round(s.x - cx); flame(X, s.y, s.wd || 3, AC.f[0], AC.f[1], AC.f[2]); wglow(X, s.y - 4, 34 + sin(time * 10 + s.x) * 3, AC.rgb, 0.5 + 0.1 * sin(time * 17 + s.x)); }
  for (const c of F.cages) { if (!on(c.x)) continue; const a = sin(time * c.sp + c.ph) * c.amp + c.kick * sin(time * 5.5 + c.ph), sa = sin(a), ca = cos(a), X0 = c.x - cx, b = c.b; let px = X0, py = c.y0;
    for (let d = 0; d < c.len; d += 3) { px = X0 + sa * d; py = c.y0 + ca * d; R(px, py, 1, 2, (d / 3 | 0) % 2 ? A[b + 2] : A[1]); } px = round(X0 + sa * c.len); py = round(c.y0 + ca * c.len);
    if (c.kind === 'cage') { R(px - 1, py, 3, 2, A[1]); R(px - 3, py + 1, 7, 1, A[b + 1]); R(px - 6, py + 2, 13, 1, A[b + 3]); R(px - 6, py + 3, 13, 1, A[1]);
      R(px - 2, py + 8, 4, 4, BONE); R(px - 1, py + 7, 2, 1, BONEH); R(px - 1, py + 9, 1, 1, '#12080c'); R(px + 1, py + 9, 1, 1, '#12080c'); R(px - 1, py + 12, 2, 1, BONED); R(px, py + 13, 1, 7, BONE); R(px - 2, py + 13, 5, 1, BONED); R(px - 2, py + 15, 5, 1, BONED); R(px - 2, py + 17, 5, 1, BONED);
      for (let q = -6; q <= 6; q += 3) R(px + q, py + 4, 1, 17, q === 6 ? A[b + 2] : q === -6 ? A[1] : A[b]); R(px - 6, py + 12, 13, 1, A[b]); R(px - 7, py + 21, 15, 2, A[1]); R(px - 7, py + 21, 15, 1, A[b + 2]);
      R(px + 4, py + 18, 1, 3, BONED); R(px + 5, py + 23, 1, 6, BONE); R(px + 5, py + 29, 2, 1, BONED); R(px - 3, py + 23, 1, 2, '#7a0c14'); R(px + 1, py + 23, 1, 3, '#7a0c14'); }
    else { R(px, py, 1, 5, A[b + 3]); R(px - 2, py + 5, 3, 1, A[b + 3]); R(px - 3, py + 3, 1, 2, A[b + 2]); if (c.meat) { R(px - 3, py + 5, 6, 8, '#5a0810'); R(px - 2, py + 6, 3, 5, '#8c1420'); R(px - 2, py + 6, 1, 2, '#c8141e'); R(px + 2, py + 8, 1, 3, '#3c0c18'); R(px - 1, py + 13, 1, 3, BONE); R(px + 1, py + 13, 1, 2, '#7a0c14'); } } }
  for (const s of F.drips) if (on(s.x) && s.t < 0.7) R(s.x - cx, s.y, 1, s.t < 0.3 ? 2 : 1, s.c);
  for (const d of F.drops) R(d.x - cx, d.y - 2, 1, 3, d.c);
  for (const w of F.wisps) { const fx = t => w.x + sin(t * w.s + w.p) * 46 + sin(t * w.s * 2.3 + w.p) * 9, fy = t => w.y + sin(t * w.s * 1.7 + w.p * 2) * 13; const wx = fx(time); if (!on(wx)) continue; const X = round(wx - cx), Y = round(fy(time)), pulse = 0.6 + 0.4 * sin(time * 3 + w.p);
    for (let q = 1; q < 5; q++) R(round(fx(time - q * 0.09) - cx), round(fy(time - q * 0.09)) + q, 1, 1, q < 3 ? AC.f[1] : AC.f[0]); R(X - 1, Y - 1, 3, 3, AC.f[1]); R(X, Y - 2, 1, 5, AC.f[1]); R(X, Y - 1, 1, 2, AC.f[2]); wglow(X, Y, 13, AC.rgb, 0.45 * pulse + 0.2); }
  for (const r of F.rats) { const X = round(r.x - cx), d = r.d, mv = r.p <= 0, B = (dx, dy, w, h, c) => R(d > 0 ? X + dx : X - dx - w + 1, GY + dy, w, h, c); B(-3, -3, 6, 3, A[2]); B(-2, -4, 4, 1, A[3]); B(-3, -4, 5, 1, A[4]); B(3, -3, 2, 2, A[3]); B(5, -2, 1, 1, A[5]); B(2, -5, 1, 1, A[4]); B(4, -3, 1, 1, '#ff5a4a'); for (let q = 0; q < 5; q++) B(-4 - q, -2 + round(sin(time * 14 + q) * (mv ? 0.9 : 0.4)), 1, 1, A[5]); if (mv) B(-2 + (floor(time * 18) % 2) * 3, -1, 1, 1, A[1]); }
  for (const c of F.crows) { if (c.st === 2 || !on(c.x)) continue; const X = round(c.x - cx), Y = round(c.y), f = c.f, K = '#07060c', B = (dx, dy, w, h, col) => R(f > 0 ? X + dx : X - dx - w + 1, Y + dy, w, h, col);
    if (c.st === 1) { const up = sin(time * (c.bat ? 26 : 17) + c.p) > 0 ? -1 : 1; B(-2, -1, 5, 2, K); B(3, -2, 2, 2, K); B(5, -1, 1, 1, c.bat ? K : BONED); B(-4, -1, 2, 1, K); R(X - 5, Y - 1 + up * 3, 3, 1, K); R(X - 3, Y - 1 + up * 2, 2, 1, K); R(X - 1, Y - 1 + up, 2, 1, K); R(X + 3, Y - 1 + up * 3, 3, 1, K); R(X + 2, Y - 1 + up * 2, 2, 1, K); B(-1, -1, 2, 1, A[5]); }
    else if (c.bat) { R(X - 1, Y, 3, 5, K); R(X - 2, Y + 1, 5, 3, K); R(X - 1, Y + 5, 1, 1, K); R(X + 1, Y + 5, 1, 1, K); R(X - 2, Y + 1, 1, 2, A[4]); if (sin(time * 0.9 + c.p) > 0.3) { R(X - 1, Y + 4, 1, 1, AC.f[1]); R(X + 1, Y + 4, 1, 1, AC.f[1]); } }
    else { const pk = hash(floor(time * 1.6 + c.p), c.hx) > 0.78 ? 2 : 0; B(-3, -5, 6, 3, K); B(-5, -4, 2, 1, K); B(-6, -3, 2, 1, K); B(2, -7 + pk, 3, 3, K); B(5, -6 + pk, 2, 1, BONED); B(3, -6 + pk, 1, 1, AC.f[1]); B(-2, -5, 3, 1, A[5]); R(X - 1, Y - 2, 1, 2, K); R(X + 1, Y - 2, 1, 2, K); } }
}
function drawFrontFx(cx) {
  const F = WF; if (!F || !T) return; const AC = T.ac;
  if (F.wisp) for (const m of F.mist) { const X = round(m.x - cx); if (X < -260 || X > W + 20) continue; g.globalAlpha = m.a * (0.75 + 0.25 * sin(time * 0.5 + m.y)); g.drawImage(F.wisp, X, round(m.y - 15 * m.s + sin(time * 0.4 + m.x * 0.01) * 3), 120 * m.s, 30 * m.s); } g.globalAlpha = 1;
  if (act !== 1) { g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 4; k++) { const x = (((k * 290 + 120 - cx * 0.85) % 1160) + 1160) % 1160 - 240, a = 0.03 + 0.022 * sin(time * 0.35 + k * 2.1), w = 22 + k * 7; if (a <= 0 || x > W + 120) continue; g.fillStyle = T.glowc + a + ')'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - 96, GY); g.lineTo(x - 26 - 96, GY); g.fill(); } g.globalCompositeOperation = 'source-over'; }
  const n = act === 1 ? 16 : 12;
  for (let k = 0; k < n; k++) { const sp = (act === 2 ? 6 : 16) + hash(k, 3) * 24, ph = hash(k, 4) * 6.28, x = round((((hash(k, 1) * 997 - cx * 0.9 + sin(time * 0.9 + ph) * 14) % 520) + 520) % 520 - 20), yy = (hash(k, 2) * 300 + time * sp) % 300 - 15, y = round(act === 1 ? 270 - yy : yy);
    if (act === 0) { const col = k % 3 === 0 ? '#e08a2a' : k % 3 === 1 ? '#8a5a1e' : '#c2561a', tw = floor(time * 5 + ph) % 3; if (tw === 0) R(x, y, 2, 1, col); else if (tw === 1) R(x, y, 1, 2, col); else { R(x, y, 1, 1, col); R(x + 1, y + 1, 1, 1, col); } }
    else if (act === 1) { if (sin(time * 6 + ph) > -0.4) R(x, y, 1, 1, k % 4 === 0 ? AC.f[1] : k % 2 ? '#ff7a3a' : '#ffd060'); }
    else if (sin(time * 2 + ph) > -0.2) R(x, y, 1, 1, k % 3 === 0 ? AC.f[1] : k % 3 === 1 ? '#96d0e6' : '#f0dcff'); }
  if (typeof lightning !== 'undefined' && lightning > 0 && T.sky === 'storm') { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(170,225,205,${min(1, lightning) * 0.16})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
}
