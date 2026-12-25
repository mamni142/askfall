/* ---------- the three acts ---------- */
const RED = ['#040206', '#090308', '#10050b', '#19070f', '#260914', '#380c19', '#4f101e', '#6c1622', '#8e1e24', '#b83226', '#e2602a', '#ffae5c', '#ffe6ae'];
const MOOR = ['#030406', '#06090c', '#0a1013', '#10191c', '#172427', '#203234', '#2c4444', '#3b5a56', '#50736a', '#6f9180', '#9cb49c', '#cfdcbc', '#f2f4dc'];
const BLUE = ['#020308', '#04060e', '#070b18', '#0b1224', '#101b34', '#172848', '#203a62', '#2c5282', '#3f74a6', '#5fa0c8', '#96d0e6', '#d0f0fa', '#f4fdff'];
const ACTS = [
  { name: 'ASKHEDEN', sub: 'AKT I', len: 1700, amb: 0.62, ramp: MOOR, sky: 'storm', wins: [], lights: [[300, 196, 44, 0.8], [900, 196, 44, 0.8], [1480, 196, 44, 0.8]], rim: '#8fb4a0', fogc: ['#1c2c2e', '#2a4040', '#3a5450'], rain: 'rgba(190,220,210,0.35)', drift: '#c22a2a', ruin: 1, glowc: 'rgba(120,200,170,',
    zones: [{ x: 540, w: [[['husk', 3]], [['husk', 4]]] }, { x: 1180, w: [[['husk', 3], ['wraith', 1]], [['lancer', 1], ['husk', 3]]] }],
    talk: [['KLOCKAREN', 'Du kom för sent, edsvuren. Askfall har redan brunnit.'], ['KLOCKAREN', 'Men klockan i katedralen har inte slagit sitt sista slag. Någon håller den tyst.'], ['KLOCKAREN', 'Gå österut över heden. De som reser sig ur askan minns inte längre vad de var.']],
    card: 'Solen dog över Askfall. Under den röda ringen reste sig de döda, och klockorna tystnade. Du svor en gång att skydda staden. Nu återstår bara eden, och svärdet.' },
  { name: 'DEN RÖDA KATEDRALEN', sub: 'AKT II', len: 1900, ramp: RED, sky: 'eclipse', wins: [140, 350, 560, 770, 980, 1190, 1400, 1610], lights: [[452, 196, 46, 0.9], [868, 196, 40, 0.8], [1290, 196, 46, 0.9], [1720, 196, 40, 0.8]], rim: '#b83226', fogc: ['#2a0c14', '#3c1018', '#52141c'], rain: 'rgba(200,120,130,0.3)', drift: '#ffae5c', ruinFrom: 1500, glowc: 'rgba(255,60,30,',
    zones: [{ x: 520, w: [[['lancer', 2]], [['husk', 3], ['wraith', 2]]] }, { x: 1060, w: [[['brute', 1]], [['lancer', 2], ['wraith', 2]]] }, { x: 1560, w: [[['brute', 1], ['husk', 4]]] }],
    talk: [['KLOCKAREN', 'Här bad de om ljus när solen slocknade. Något annat svarade.'], ['KLOCKAREN', 'Din bror stod längst fram. Han bad högst av dem alla.']],
    card: 'Glaset i katedralen glöder ännu, fast ingen sol lyser genom det. Under valven vandrar de som en gång var församlingen.' },
  { name: 'KRYPTAN UNDER KLOCKAN', sub: 'AKT III', len: 1300, amb: 0.4, ramp: BLUE, sky: 'none', wins: [150, 360, 570, 780, 990, 1200], lights: [[260, 196, 44, 0.8], [680, 196, 44, 0.8], [1100, 196, 44, 0.8]], rim: '#5fa0c8', fogc: ['#0e1a30', '#16284a', '#203a62'], rain: null, drift: '#96d0e6', glowc: 'rgba(80,170,255,',
    zones: [{ x: 430, w: [[['wraith', 3]], [['lancer', 2], ['husk', 3]]] }, { x: 990, boss: 1, w: [[['boss', 1]]] }],
    talk: [['KLOCKAREN', 'Här nere vaktar han graven han själv grävde åt staden.'], ['KLOCKAREN', 'Jag kan inte följa dig längre. Slå klockan åt mig när det är över.']],
    card: 'Under klocktornet finns en trappa som ingen präst talade om. Kylan där nere kommer inte från stenen.' }];
let T = null, L = 0, act = 0, sky, far, mid, hall, hc, fore, fog, topEdge;
const SPR = 74, BASE = 172;
const inWin = (dx, y, grow = 0) => { const a = abs(dx), hw = 23 + grow; if (y > BASE + grow || a > hw) return false; if (y >= SPR) return true; return (a + hw) ** 2 + (SPR - y) ** 2 <= (2 * hw) ** 2; };
function wallLight(x, y) { let l = T.amb || 0.3; for (const cx of T.wins) { const dx = max(0, abs(x - cx) - 23); if (dx > 150) continue; const dy = y < 40 ? 40 - y : y > BASE ? (y - BASE) * 0.55 : 0; l += exp(-hypot(dx, dy) / 34) * 1.05; } for (const [lx, ly, r, s] of T.lights) { if (abs(x - lx) > 200) continue; l += exp(-hypot(x - lx, (y - ly) * 1.2) / r) * s; } return l * (0.45 + 0.55 * min(1, y / 70)); }
function buildAct(i) {
  act = i; T = ACTS[i]; L = T.len; const A = T.ramp, EX = 318, EY = 78, ER = 30;
  sky = T.sky === 'none' ? null : paint(W, H, (x, y) => {
    if (T.sky === 'storm') { const d = hypot(x - 340, y - 64); return clamp(0.3 + 0.34 * (y / 215) + (fbm(x * 0.012 + 3, y * 0.05) - 0.5) * 0.5 + (fbm(x * 0.05, y * 0.12 + 9) - 0.5) * 0.14 + exp(-d / 40) * 0.42 + (d < 13 ? 0.3 : 0), 0, 0.95); }
    const d = hypot(x - EX, y - EY), a = Math.atan2(y - EY, x - EX); if (d < ER - 1) return 0;
    return clamp(0.05 + 0.34 * (y / 215) ** 2.2 + (fbm(x * 0.012 + 3, y * 0.07) - 0.5) * 0.22 * (0.3 + y / 200) + exp(-(d - ER) / 4) * 0.95 + exp(-(d - ER) / 22) * 0.5 * (0.75 + 0.25 * sin(a * 9 + sin(a * 3) * 2) + 0.2 * sin(a * 23)) + exp(-(d - ER) / 70) * 0.22, 0, 1); }, A);
  { const w = 560, ht = new Float32Array(w).fill(H), lit = [];
    for (let k = 0; k < 26; k++) { const cx = hash(k, 1 + i) * w, tw = 5 + hash(k, 2) * 14, th = 40 + hash(k, 3 + i) * 95, roof = 10 + hash(k, 4) * 26; for (let x = floor(cx - tw); x <= cx + tw; x++) { const q = abs(x - cx) / tw, xi = ((x % w) + w) % w; ht[xi] = min(ht[xi], 208 - th - (1 - q) * roof * (q < 0.25 ? 1.8 : 1)); } if (hash(k, 5) < 0.7) lit.push([floor(cx), 208 - th + 8 + floor(hash(k, 6) * 30)]); }
    for (let x = 0; x < w; x++) ht[x] = min(ht[x], 176 + fbm(x * 0.03, 9) * 22);
    far = paint(w, H, (x, y) => y < ht[x] ? -1 : clamp(0.12 + (y - 60) / 150 * 0.3 + (hash(x, y) - 0.5) * 0.05, 0, 0.5), A); const c2 = far.getContext('2d'); for (const [lx, ly] of lit) { c2.fillStyle = A[11]; c2.fillRect(lx, ly, 1, 2); } }
  { const w = 720, solid = new Uint8Array(w * H), set = (px, py) => { if (px >= 0 && px < w && py >= 0 && py < H) solid[py * w + px] = 1; }, rect = (x0, y0, ww, hh) => { for (let yy = y0; yy < y0 + hh; yy++) for (let xx = x0; xx < x0 + ww; xx++) set(xx, yy); };
    for (let k = 0; k < 9; k++) { const cx = 30 + k * 84 + floor(hash(k, 11 + i) * 20), top = 70 + floor(hash(k, 12 + i) * 70), pw = 9 + floor(hash(k, 13) * 5); if (i === 0 && k % 3) continue;
      rect(cx - pw / 2 | 0, top, pw, 215 - top); rect((cx - pw / 2 | 0) - 2, top - 3, pw + 4, 4); rect((cx - pw / 2 | 0) - 3, 196, pw + 6, 20); if (hash(k, 14) < 0.7) for (let a = 0; a < 1.2; a += 0.012) for (let t = 0; t < 5; t++) set(round(cx + 42 - cos(a) * (42 + t)), round(top + 30 - sin(a) * (42 + t) * 0.9)); }
    const br = (px, py, a, len, wd) => { const ex = px + cos(a) * len, ey = py + sin(a) * len; for (let t = 0; t <= len; t++) for (let k = 0; k < wd; k++) set(round(px + cos(a) * t) + k, round(py + sin(a) * t)); if (len > 5) { br(ex, ey, a - 0.25 - hash(px, py) * 0.6, len * 0.72, max(1, wd - 1)); br(ex, ey, a + 0.2 + hash(py, px) * 0.6, len * 0.7, max(1, wd - 1)); } };
    for (let k = 0; k < (i === 0 ? 9 : 3); k++) br(40 + hash(k, 31 + i) * 640, 215, -1.57 + (hash(k, 32) - 0.5) * 0.5, 26 + hash(k, 33) * 26, 3 + (k % 3));
    for (let xx = 0; xx < w; xx++) rect(xx, 204 + floor(fbm(xx * 0.05, 4) * 8), 1, 20);
    mid = paint(w, H, (px, py) => solid[py * w + px] ? clamp(0.04 + (py - 70) / 150 * 0.22 + (fbm(px * 0.2, py * 0.2) - 0.5) * 0.1 + (solid[py * w + px - 1] ? 0 : 0.14), 0, 0.5) : -1, A); }
  topEdge = new Float32Array(L);
  for (let x = 0; x < L; x++) { let k = T.ruin ? 1 - clamp((fbm(x * 0.007, 5) - 0.42) * 5, 0, 1) * 0.86 : T.ruinFrom ? clamp((x - T.ruinFrom) / 330, 0, 1) ** 1.3 * 0.72 : 0; topEdge[x] = k <= 0 ? -5 : min(GY, floor((k * 208 + (fbm(x * 0.05, 2) - 0.5) * 50 * k) / 12) * 12 + (hash(floor(x / 9), 5) < 0.5 ? 0 : 6)); }
  const cracks = new Uint8Array(L * H);
  for (let k = 0; k < L / 20; k++) { let x = hash(k, 40) * L, y = hash(k, 41) * 205, a = hash(k, 42) * 6; for (let t = 0; t < 14 + hash(k, 43) * 30; t++) { a += (hash(k, t) - 0.5) * 1.3; x += cos(a); y += sin(a) * 0.9 + 0.3; if (x > 1 && x < L - 1 && y > 0 && y < H) cracks[floor(y) * L + floor(x)] = 1; } }
  const PILS = []; for (let x = 35; x < L; x += 210) PILS.push(x + (T.wins.length ? 0 : floor(hash(x, 8) * 60)));
  hall = paint(L, H, (x, y) => {
    if (y >= GY) { let l = T.amb || 0.26; for (const cx of T.wins) l += exp(-abs(x - cx - 25) / 48) * 0.75; for (const [lx, , r, s] of T.lights) l += exp(-abs(x - lx) / r) * s; const yy = y - GY;
      if (yy < 2) return clamp((0.55 + (hash(x, 7) - 0.5) * 0.2) * l + (x % 31 === 0 ? -0.2 : 0), 0, 0.72); if (yy < 5) return clamp(0.3 * l + (hash(x, y) - 0.5) * 0.06, 0, 1); if (yy < 7) return 0.03;
      const fl = (x + 12) % 24, fy = yy - 9;
      if (fy >= 0 && fy < 16) { const a = abs(fl - 12); if (a < 7 && fy > 2 + max(0, 6 - (7 - a) * 2.4)) return 0.02 + (a === 6 ? 0.12 * l : 0); return clamp((0.36 + (hash(floor((x + 12) / 24), 3) - 0.5) * 0.1 + (fy === 0 ? 0.14 : 0) + (hash(x, y) - 0.5) * 0.08) * l * 0.8, 0, 1); }
      const row = floor(yy / 9), ox = (row % 2) * 11, lx2 = (x + ox) % 22, ly2 = yy % 9; if (lx2 === 0 || ly2 === 0) return 0.03;
      return clamp((0.24 + hash(row, floor((x + ox) / 22)) * 0.12 + (ly2 === 1 ? 0.07 : 0) + (hash(x, y) - 0.5) * 0.07) * l * (1 - yy / 90), 0, 1); }
    if (y < topEdge[x]) return -1;
    const l = wallLight(x, y); let wi = -1, wdx = 0; for (let k = 0; k < T.wins.length; k++) if (abs(x - T.wins[k]) < 34) { wi = k; wdx = x - T.wins[k]; }
    if (wi >= 0 && inWin(wdx, y)) { const a = abs(wdx), rd = hypot(wdx, y - (SPR - 6));
      if (a < 1.5 && y > SPR + 8 || abs(rd - 10) < 1.3 && y < SPR + 6 || abs(y - 124) < 1.5 || abs(a - 11.5) < 1 && y > SPR + 8 && y < 124 || !inWin(wdx, y, -2)) return 0.07 + (inWin(wdx - 1, y - 1, -2) ? 0 : 0.1);
      const cellx = floor((wdx + 40) / 6), celly = floor((y + (cellx % 2) * 4) / 8); if ((wdx + 40) % 6 < 1 || (y + (cellx % 2) * 4) % 8 < 1) return 0.2;
      return clamp(0.66 + hash(cellx + wi * 9, celly) * 0.3 + (rd < 9 ? 0.12 : 0) - (y - SPR) / 400, 0, 1); }
    if (wi >= 0 && inWin(wdx, y, 6)) return clamp((0.52 + (inWin(wdx, y, 5) ? 0 : 0.2) + (hash(x, y) - 0.5) * 0.08) * min(1.5, l), 0, 0.68);
    if (wi >= 0 && y > BASE + 6 && y < BASE + 11 && abs(wdx) < 31) return clamp((y === BASE + 7 ? 0.7 : 0.42) * min(1.4, l), 0, 0.66);
    for (const px of PILS) { const d = x - px; if (abs(d) < 17) { const cap = y > 44 && y < 58, base = y > 196, hw = cap ? 16 - (58 - y) * 0.2 : base ? 13 + (y - 196) * 0.2 : 10;
      if (abs(d) <= hw) { const k = d / hw, ring = (y % 38) < 2 || (cap && y < 47) || (base && (y === 197 || y === 204)), side = wallLight(x + (k > 0 ? 26 : -26), y) - l;
        return clamp((0.3 + 0.34 * sqrt(1 - k * k) + abs(k) ** 3 * max(0, side) * 1.6 + (ring ? -0.14 : 0) + (floor((d + 20) / 4) % 2 ? 0.03 : -0.03) + (hash(x, y) - 0.5) * 0.07) * min(1.45, l + 0.1), 0, 0.72); } } }
    const row = floor(y / 12), ox = (row % 2) * 14 + floor(hash(row, 1) * 8), col = floor((x + ox) / 28), lx = (x + ox) % 28, ly = y % 12;
    if (cracks[y * L + x]) return 0.04; if (lx === 0 || ly === 0) return 0.06 * l;
    let v = 0.25 + hash(row, col) * 0.15 + (ly === 1 ? 0.09 : 0) + (lx === 1 ? 0.05 : 0) - (ly === 11 ? 0.07 : 0) - (lx === 27 ? 0.05 : 0) + (hash(x, y) - 0.5) * 0.09 + (fbm(x * 0.07, y * 0.07) - 0.5) * 0.2;
    if (y > BASE + 10 && wi >= 0) v *= 0.72 + 0.28 * vn(x * 0.5, 3); if (y - topEdge[x] < 3) v += 0.15;
    return clamp(v * l, 0, 0.62); }, A);
  hc = hall.getContext('2d'); const c = hc, R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  for (let k = 0; k < L / 6; k++) { const x = floor(hash(k, 60 + i) * L), h = 2 + floor(hash(k, 61) * (i === 0 ? 9 : 5)), lit = wallLight(x, GY) > 0.75; for (let q = 0; q < 3; q++) line(c, x + q, GY, x + q + (q - 1) * 2, GY - h + abs(q - 1), lit ? (q ? A[7] : A[5]) : (q ? A[4] : A[3])); }
  for (let k = 0; k < L / 20; k++) { const x = floor(hash(k, 70 + i) * L), y = GY - 3 - floor(hash(k, 71) * 4); R(x, y + 1, 1, GY - y - 1, A[4]); R(x - 1, y, 3, 1, '#c22a2a'); R(x, y - 1, 1, 3, '#c22a2a'); R(x, y, 1, 1, '#ffb060'); }
  const skull = (x, y) => { R(x, y, 5, 4, '#b8b09a'); R(x + 1, y - 1, 3, 1, '#d8d0b8'); R(x + 1, y + 4, 3, 1, '#8a8474'); R(x + 1, y + 1, 1, 2, '#12080c'); R(x + 3, y + 1, 1, 2, '#12080c'); };
  for (let k = 0; k < L / 110; k++) { const x = 60 + floor(hash(k, 80 + i) * (L - 120)); skull(x, GY - 5); if (hash(x, 1) < 0.6) { skull(x + 7, GY - 4); R(x - 6, GY - 2, 6, 1, '#b8b09a'); R(x - 7, GY - 3, 1, 3, '#d8d0b8'); } }
  for (let x = 12; x < L; x += 24) if (hash(x, 9) < 0.55) skull(x - 2, GY + 15);
  for (let k = 0; k < L / 150; k++) { const x = 80 + floor(hash(k, 90 + i) * (L - 200)), w = 9 + floor(hash(k, 91) * 6), h = 14 + floor(hash(k, 92) * (i === 0 ? 22 : 11)), lean = round((hash(k, 93) - 0.5) * 6);
    for (let y = 0; y < h; y++) { const xx = x + round(lean * (h - y) / h), yy = GY - h + y, top = y < 3 ? 3 - y : 0; R(xx + top, yy, w - top * 2, 1, A[3]); R(xx + w - 2 - top, yy, 2, 1, A[6]); R(xx + top, yy, 1, 1, A[1]); } R(x + round(lean * 0.5) + (w >> 1), GY - h + 5, 1, 6, A[0]); R(x + round(lean * 0.5) + (w >> 1) - 2, GY - h + 7, 5, 1, A[0]); }
  for (const [bx] of T.lights) { line(c, bx - 6, GY, bx, GY - 14, A[0]); line(c, bx + 6, GY, bx, GY - 14, A[0]); R(bx, GY - 16, 1, 16, A[0]); R(bx - 7, GY - 19, 15, 3, A[1]); R(bx - 7, GY - 19, 15, 1, A[7]); R(bx - 5, GY - 16, 11, 1, A[9]); }
  { const gx = L - 46; for (let y = 0; y < 76; y++) { const hw = y < 20 ? round(sqrt(400 - (20 - y) ** 2) * 0.9) : 18; R(gx - hw - 4, GY - 76 + y, hw * 2 + 8, 1, A[5]); R(gx - hw, GY - 76 + y, hw * 2, 1, A[0]); R(gx - hw - 4, GY - 76 + y, 1, 1, A[8]); } }
  { const w = 1400; fore = mk(w, H); const x = fore.getContext('2d'), K = '#020104', R2 = (a, b, ww, hh, col = K) => { x.fillStyle = col; x.fillRect(a, b, ww, hh); };
    const br = (px, py, a, len, wd, d = 0) => { const ex = px + cos(a) * len, ey = py + sin(a) * len; line(x, px, py, ex, ey, K, wd); if (len > 6) { br(ex, ey, a - 0.2 - hash(px + d, py) * 0.6, len * 0.74, max(1, wd - 1), d + 1); br(ex, ey, a + 0.25 + hash(py, px + d) * 0.6, len * 0.7, max(1, wd - 1), d + 1); } };
    for (const [tx, lean] of [[70, 0.25], [700, -0.2], [1250, 0.2]]) { for (let y = 0; y < H; y++) { const ww = 22 + (y / H) * 14 + sin(y * 0.11) * 3, ox = tx + sin(y * 0.03) * 8 + (H - y) * lean * 0.3; R2(round(ox - ww / 2), y, round(ww), 1); if (y % 3 === 0) R2(round(ox + ww / 2 - 2), y, 1, 2, A[2]); } if (i < 2) { br(tx + 20, 80, -0.5, 46, 6); br(tx - 10, 50, -2.3, 40, 5); br(tx + 14, 20, -0.2, 52, 5); } }
    for (let fx = 0; fx < w; fx += 7) if ((fx > 250 && fx < 560) || (fx > 860 && fx < 1120)) { const hh = 26 + (fx % 21 === 0 ? 8 : 0); R2(fx, H - hh, 2, hh); R2(fx - 1, H - hh - 2, 4, 2); R2(fx, H - hh - 5, 2, 3); R2(fx + 1, H - hh - 6, 1, 1, A[5]); }
    for (const [a, b] of [[250, 560], [860, 1120]]) { R2(a, H - 20, b - a, 2); R2(a, H - 8, b - a, 3); }
    for (let fx = 0; fx < w; fx++) R2(fx, H - 5 - floor(fbm(fx * 0.08, 1 + i) * 7), 1, 14); }
  soak = new Float32Array(L); mists = []; beams = []; plats = []; traps = []; rocks = []; rockT = 5;
  for (let x = 300; x < L - 200; x += rnd(150, 230)) { plats.push({ x: round(x), y: GY - 44, w: 46 + floor(random() * 30) }); if (random() < 0.55) plats.push({ x: round(x + rnd(50, 80)), y: GY - 86, w: 40 }); }
  for (let x = 380; x < L - 160; x += rnd(200, 330)) traps.push({ x: round(x), type: random() < 0.35 ? 'thorn' : 'spike', ph: 0, t: 0 });
  props = []; for (let x = 230; x < L - 120; x += rnd(70, 130)) { if (T.lights.some(l => abs(l[0] - x) < 26)) continue; const r = random(), type = r < 0.4 ? 'urn' : r < 0.62 ? 'coffin' : r < 0.85 ? 'statue' : 'pillar', P = PDEF[type]; props.push({ x: round(x), type, hp: P.hp, max: P.hp, w: P.w, h: P.h }); }
  fog = paint(512, 90, (x, y) => { const v = fbm(x * 0.03, y * 0.09) * 0.6 + fbm((512 - x) * 0.03, y * 0.09 + 7) * 0.6 * (x / 512) + fbm(x * 0.03 + 16, y * 0.09) * 0.6 * (1 - x / 512) - 0.62; return v * (1 - abs(y - 45) / 45) > 0.03 ? 0.5 : -1; }, T.fogc);
}
function drawProp(p, cx) { const X = round(p.x - cx) + (p.sh > 0 ? round(rnd(-1.5, 1.5)) : 0); if (X < -30 || X > W + 30) return; const A = T.ramp, k = wallLight(p.x, GY - 12) > 0.75 ? 1 : 0, c0 = A[3 + k], c1 = A[5 + k], c2 = A[7 + k], jag = i => floor(hash(i, p.x) * 7);
  if (p.type === 'urn') { if (p.dead) { R(X - 4, GY - 2, 3, 2, c1); R(X + 1, GY - 3, 3, 3, c0); R(X - 1, GY - 1, 2, 1, c2); return; } R(X - 3, GY - 2, 6, 2, c0); R(X - 4, GY - 9, 8, 7, c1); R(X + 2, GY - 9, 2, 7, c2); R(X - 4, GY - 9, 1, 7, c0); R(X - 2, GY - 12, 4, 3, c0); R(X - 3, GY - 13, 6, 1, c2); R(X - 4, GY - 6, 8, 1, '#c8963c'); }
  else if (p.type === 'coffin') { if (p.dead) { for (let i = -7; i < 7; i++) R(X + i, GY - 3 - jag(i), 1, 3 + jag(i), i % 3 ? c0 : c1); return; } for (let y = 0; y < 36; y++) { const w = round(y < 9 ? 8 + y * 0.7 : 14 - (y - 9) * 0.15), x0 = X - (w >> 1); R(x0, GY - 36 + y, w, 1, c0); R(x0 + w - 2, GY - 36 + y, 2, 1, c1); R(x0, GY - 36 + y, 1, 1, c2); } R(X - 1, GY - 30, 2, 14, c2); R(X - 4, GY - 26, 8, 2, c2); }
  else if (p.type === 'statue') { R(X - 9, GY - 8, 18, 8, c0); R(X - 9, GY - 8, 18, 1, c2); R(X + 6, GY - 7, 3, 7, c1); if (p.dead) { for (let i = -5; i < 5; i++) R(X + i, GY - 9 - jag(i), 1, 1 + jag(i), c1); return; }
    for (let y = 0; y < 30; y++) { const w = round(y < 6 ? 7 : 8 + y * 0.2), x0 = X - (w >> 1); R(x0, GY - 38 + y, w, 1, y % 5 === 4 ? c0 : c1); R(x0 + w - 2, GY - 38 + y, 2, 1, c2); R(x0, GY - 38 + y, 1, 1, c0); } R(X - 3, GY - 46, 6, 8, c1); R(X + 1, GY - 46, 2, 8, c2); R(X - 4, GY - 47, 8, 2, c0); R(X - 1, GY - 43, 3, 3, A[0]); R(X + 5, GY - 54, 1, 46, c2); R(X + 3, GY - 56, 5, 2, c2); R(X + 5, GY - 59, 1, 3, c2); }
  else { R(X - 9, GY - 6, 18, 6, c0); R(X - 9, GY - 6, 18, 1, c2); if (p.dead) { for (let i = -6; i < 6; i++) { const hh = 6 + jag(i) * 2; R(X + i, GY - 6 - hh, 1, hh, i > 2 ? c2 : c1); } return; }
    for (let y = 6; y < 92; y++) { R(X - 6, GY - y, 12, 1, y % 23 < 2 ? c0 : c1); R(X + 3, GY - y, 3, 1, c2); R(X - 6, GY - y, 1, 1, c0); R(X - 2, GY - y, 1, 1, c0); } R(X - 9, GY - 96, 18, 4, c0); R(X - 9, GY - 96, 18, 1, c2); R(X - 8, GY - 92, 16, 2, c1); }
  if (p.hp < p.max) for (let i = 0; i < (p.max - p.hp) * 3; i++) R(X + (hash(i, p.x) - 0.5) * p.w * 1.3, GY - 6 - hash(p.x, i) * (p.h - 10), 1, 2 + (i % 3), A[1]); }

/* hooks called by game.js: updWorld once per update, drawBackFx behind characters, drawFrontFx in front (screen x = world x - cx) */
function updWorld(dt) {}
function drawBackFx(cx) {}
function drawFrontFx(cx) {}
