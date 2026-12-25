/* ASKFALL – an original side-view action game. All art is painted in code: every layer is
   drawn as light values and mapped onto a short colour ramp with ordered dithering. */
const cv = document.getElementById('c'), main = cv.getContext('2d'); let g = main;
const W = 480, H = 270, GY = 214, $ = id => document.getElementById(id);
const { sin, cos, abs, min, max, floor, round, PI, exp, sqrt, random, sign, hypot } = Math, clamp = (v, a, b) => max(a, min(b, v)), ease = u => u * u * (3 - 2 * u), rnd = (a, b) => a + random() * (b - a);
function fit() { const s = max(1, min(innerWidth / W, innerHeight / H)); const st = $('stage').style; st.width = cv.style.width = floor(W * s) + 'px'; st.height = cv.style.height = floor(H * s) + 'px'; }
addEventListener('resize', fit); fit();
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const hash = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
function vn(x, y) { const xi = floor(x), yi = floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) + (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v; }
const fbm = (x, y) => vn(x, y) * 0.55 + vn(x * 2.1, y * 2.1) * 0.3 + vn(x * 4.3, y * 4.3) * 0.15;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function paint(w, h, fn, ramp) {
  const c = mk(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data, R = ramp.map(hex), n = R.length - 1;
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { const v = fn(px, py); if (v < 0) continue; const q = R[clamp(floor(v * n + (BAYER[(px & 3) + (py & 3) * 4] / 16 - 0.5) * 0.95 + 0.5), 0, n)], i = (py * w + px) * 4; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; }
  x.putImageData(im, 0, 0); return c;
}
function line(c, x0, y0, x1, y1, col, w = 1) { x0 = round(x0); y0 = round(y0); x1 = round(x1); y1 = round(y1); const dx = abs(x1 - x0), dy = abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx - dy; c.fillStyle = col; for (let i = 0; i < 700; i++) { c.fillRect(x0, y0, w, w); if (x0 === x1 && y0 === y1) break; const e2 = e * 2; if (e2 > -dy) { e -= dy; x0 += sx; } if (e2 < dx) { e += dx; y0 += sy; } } }

/* ---------- sound ---------- */
let AC = null, master;
function audio() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.5; master.connect(AC.destination);
  for (const [f, v] of [[41, 0.16], [61.7, 0.07], [82.4, 0.04]]) { const o = AC.createOscillator(), a = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = f; const lp = AC.createBiquadFilter(); lp.frequency.value = 180; a.gain.value = v; o.connect(lp); lp.connect(a); a.connect(master); o.start(); } } catch (e) {} }
function tone(f0, f1, d, v, type = 'sine') { if (!AC) return; const o = AC.createOscillator(), a = AC.createGain(), t = AC.currentTime; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(max(1, f1), t + d); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(a); a.connect(master); o.start(t); o.stop(t + d); }
function noise(d, f, v, q = 1) { if (!AC) return; const n = floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = (random() * 2 - 1) * (1 - i / n) ** 2; const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = b; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; a.gain.value = v; s.connect(fl); fl.connect(a); a.connect(master); s.start(); }
const sfx = { swing: () => noise(0.16, 1400, 0.25, 0.7), hit: () => { noise(0.12, 500, 0.6); tone(180, 60, 0.12, 0.3, 'square'); }, kill: () => { noise(0.4, 300, 0.7); tone(120, 30, 0.4, 0.4, 'sawtooth'); }, clang: () => { tone(1400, 900, 0.18, 0.2, 'square'); noise(0.08, 3000, 0.3); },
  boom: () => { noise(0.7, 120, 1.0); tone(90, 25, 0.7, 0.6); }, bell: () => { for (const [f, v] of [[110, 0.35], [221, 0.2], [277, 0.12], [331, 0.1]]) tone(f, f * 0.99, 3.2, v); }, hurt: () => { tone(300, 80, 0.25, 0.4, 'sawtooth'); noise(0.2, 700, 0.4); }, bolt: () => tone(900, 300, 0.25, 0.2, 'triangle'), txt: () => tone(520 + random() * 80, 400, 0.03, 0.05, 'square') };

const vig = (() => { const c = mk(W, H), x = c.getContext('2d'), gr = x.createRadialGradient(W / 2, H * 0.52, 90, W / 2, H * 0.52, 300); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.8)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); return c; })();

/* ---------- state ---------- */
const keys = {}; let state = 'title', time = 0, last = 0, camX = 0, shake = 0, hs = 0, slow = 0, zoom = 1, flash = 0, lightning = 0, lock = null, zoneI = 0, waveI = 0, deadT = 0, npc = null, gateOpen = false;
let H0, heroes = [], twoP = false, props = [], fires = [], mists = [], beams = [], plats = [], traps = [], rocks = [], rockT = 4, soak = new Float32Array(1), ens = [], parts = [], bursts = [], arcs = [], gibs = [], shots = [], souls = [], dlgQ = [], dlgT = 0, dlgDone = null, cardNext = null, bossRef = null;
const rain = [], drift = [], bats = [];
for (let i = 0; i < 90; i++) rain.push({ x: random() * (W + 60), y: random() * H, l: 3 + floor(random() * 4), v: 260 + random() * 120 });
for (let i = 0; i < 44; i++) drift.push({ x: random() * W, y: random() * H, s: 6 + random() * 16, p: random() * 6 });
for (let i = 0; i < 5; i++) bats.push({ x: random() * W, y: 30 + random() * 70, v: 20 + random() * 30, p: random() * 6 });
const EDEF = { husk: { hp: 5, spd: 34, w: 12, h: 30, range: 26, wind: 0.38, st: 0.16, rec: 0.5, dmg: 10, reach: 30 }, lancer: { hp: 8, spd: 28, w: 12, h: 38, range: 54, wind: 0.5, st: 0.14, rec: 0.7, dmg: 14, reach: 60 },
  wraith: { hp: 4, spd: 40, w: 12, h: 34, range: 150, wind: 0.7, st: 0.1, rec: 1.3, dmg: 10, reach: 0, fly: 1 }, brute: { hp: 22, spd: 22, w: 20, h: 50, range: 40, wind: 0.75, st: 0.16, rec: 0.9, dmg: 22, reach: 50 }, boss: { hp: 110, spd: 30, w: 26, h: 78, range: 64, wind: 0.7, st: 0.2, rec: 0.9, dmg: 24, reach: 78 } };
const P1 = { atk: 'KeyJ', heavy: 'KeyK', roll: 'KeyL', cast: 'KeyU', burst: 'KeyI' };
const KM = [{ l: ['KeyA', 'ArrowLeft'], r: ['KeyD', 'ArrowRight'], jump: ['KeyW', 'Space', 'ArrowUp'], ...P1 }, { l: ['KeyA'], r: ['KeyD'], jump: ['KeyW', 'Space'], ...P1 }, { l: ['ArrowLeft'], r: ['ArrowRight'], jump: ['ArrowUp'], atk: 'Comma', heavy: 'Period', roll: 'Slash', cast: 'KeyM', burst: 'KeyN' }];
const mvOf = h => (h.km.r.some(k => keys[k]) ? 1 : 0) - (h.km.l.some(k => keys[k]) ? 1 : 0);
const alive = () => heroes.filter(x => x.st !== 'dead');
const near = o => { let b = heroes[0], d = 1e9; for (const x of heroes) if (x.st !== 'dead' && abs(x.x - o.x) < d) { d = abs(x.x - o.x); b = x; } return b; };
const camT = () => { const lv = alive(); return lv.length ? lv.reduce((a, x) => a + x.x, 0) / lv.length + (lv.length === 1 ? lv[0].face * 30 : 0) : heroes[0].x; };
const AFX = { eld: { n: 'ASKFURSTE', c: 'rgba(255,110,40,0.9)', p: '#ff7a3a' }, snabb: { n: 'STORMJAGARE', c: 'rgba(120,230,255,0.9)', p: '#9fe8ff' }, skold: { n: 'STENHUD', c: 'rgba(230,200,120,0.9)', p: '#e8d090' } };
const PDEF = { urn: { hp: 1, w: 6, h: 13 }, coffin: { hp: 3, w: 8, h: 36 }, statue: { hp: 6, w: 9, h: 50 }, pillar: { hp: 10, w: 8, h: 96 } };
function rubble(x, y0, y1, n, dir) { for (let i = 0; i < n; i++) gibs.push({ x: x + rnd(-5, 5), y: rnd(y1, y0), vx: dir * rnd(10, 150) + rnd(-60, 60), vy: -rnd(40, 260), rot: 0, vr: rnd(-14, 14), life: rnd(3, 6), stone: 1, hh: 1, sz: 2 + floor(random() * 3), c: T.ramp[5 + floor(random() * 2)], c2: T.ramp[8] }); }
function hitProp(p, d, dir, heavy) { p.hp -= d; p.sh = 0.18; noise(0.1, 700, 0.35); rubble(p.x, GY - 2, GY - p.h, 3 + (heavy ? 4 : 0), dir); sparks(p.x, GY - p.h * 0.5, 3, T.ramp[10]); shake = max(shake, 2); if (p.hp <= 0) breakProp(p, dir); }
function breakProp(p, dir) { p.dead = 1; const big = p.type === 'pillar' || p.type === 'statue'; rubble(p.x, GY - 2, GY - p.h, big ? 28 : 10, dir); dust(p.x, big ? 14 : 6); shake = max(shake, big ? 9 : 3); if (big) { sfx.boom(); hs = max(hs, 0.05); } else noise(0.25, 400, 0.5);
  for (let i = 0; i < (big ? 14 : 5); i++) { hc.fillStyle = T.ramp[4 + floor(random() * 3)]; hc.fillRect(round(p.x + rnd(-18, 18)), GY - 1 - floor(random() * 2), 2 + floor(random() * 3), 2); }
  if (!big) for (let i = 0; i < 2; i++) souls.push({ x: p.x, y: GY - p.h / 2, vx: rnd(-60, 60), vy: -rnd(40, 120), t: 0 });
  if (p.type === 'pillar') for (const e of ens) if (!e.dead && e.st !== 'spawn' && abs(e.x - p.x) < 40) damage(e, 5, sign(e.x - p.x) || 1, true);
  if (p.type === 'coffin' && lock && random() < 0.3) spawn('husk', p.x); }
function mkHero(i) { return { id: i, km: KM[twoP ? i + 1 : 0], x: 70 - i * 24, y: GY, vx: 0, vy: 0, face: 1, st: 'idle', t: 0, hp: 100, hpLag: 100, stam: 100, rage: 0, wrath: 0, mana: 100, inv: 0, combo: 0, buf: 0, did: false, sw: 0, ph: 0, stream: 0, onG: true }; }
function startAct(i, fresh) {
  buildAct(i); ens = []; parts = []; bursts = []; arcs = []; gibs = []; shots = []; souls = []; lock = null; zoneI = 0; waveI = 0; gateOpen = false; bossRef = null; $('boss').classList.add('hide');
  fires = []; { const old = heroes; heroes = []; for (let i = 0; i < (twoP ? 2 : 1); i++) { const n = mkHero(i); if (!fresh && old[i]) { n.hp = min(100, max(0, old[i].hp) + 40); n.rage = old[i].rage; } n.hpLag = n.hp; heroes.push(n); } H0 = heroes[0]; } camX = 0; state = 'play'; deadT = 0;
  npc = { x: 150, a: 0, leave: false }; banner(T.name, T.sub); sfx.bell(); setTimeout(() => say(T.talk, () => { npc.leave = true; }), 1500);
}
function banner(a, b) { const e = $('ban'); e.innerHTML = a + (b ? '<small>' + b + '</small>' : ''); e.style.opacity = 1; setTimeout(() => e.style.opacity = 0, 3200); }
function card(title, text, next) { state = 'card'; const c = $('card'); c.querySelector('h2').textContent = title; c.querySelector('p').textContent = text; c.classList.remove('hide'); c.style.opacity = 1; cardNext = next; }
function say(lines, done) { dlgQ = lines.slice(); dlgDone = done; dlgT = 0; $('dlg').classList.remove('hide'); showDlg(); }
function showDlg() { const d = $('dlg'); d.querySelector('b').textContent = dlgQ[0][0]; d.querySelector('span').textContent = ''; dlgT = 0; }
function advance() {
  if (state === 'title') { audio(); for (const id of ['title', 'sub', 'start', 'keys']) $(id).classList.add('hide'); card('ASKFALL', ACTS[0].card, () => startAct(0, true)); return; }
  if (state === 'card') { const c = $('card'), n = cardNext; cardNext = null; c.style.opacity = 0; setTimeout(() => c.classList.add('hide'), 900); if (n) n(); return; }
  if (dlgQ.length) { const full = dlgQ[0][1]; if (dlgT * 46 < full.length) { dlgT = 99; return; } dlgQ.shift(); if (dlgQ.length) showDlg(); else { $('dlg').classList.add('hide'); const f = dlgDone; dlgDone = null; if (f) f(); } return; }
  if (state === 'play' && !alive().length && deadT > 1.2) startAct(act, true);
}
addEventListener('keydown', e => { if (e.repeat) return; keys[e.code] = true; audio(); if (e.code === 'Enter') { if (state === 'title') twoP = false; advance(); } if (e.code === 'Digit2' && state === 'title') { twoP = true; advance(); } if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); press(e.code); });
addEventListener('keyup', e => keys[e.code] = false);
cv.addEventListener('pointerdown', () => { audio(); if (state !== 'play' || dlgQ.length || !alive().length) advance(); else press('KeyJ'); });
const part = (x, y, vx, vy, life, c, o = {}) => { if (parts.length < 1100) parts.push({ x, y, vx, vy, life, max: life, c, g: o.g ?? 0, s: o.s || 1, add: o.add || 0, stick: o.stick || 0, fall: o.fall || 0 }); };
function blood(x, y, dir, n, pw = 1) { for (let i = 0; i < n; i++) part(x, y, dir * rnd(20, 170) * pw + rnd(-50, 50), -rnd(20, 190) * pw, rnd(0.5, 1.3), random() < 0.5 ? '#a01018' : '#e02a2a', { g: 520, stick: 1, s: random() < 0.3 ? 2 : 1 }); }
function soakAt(x, a) { for (let px = max(0, round(x - 28)); px < min(L, x + 28); px++) { const k = 1 - abs(px - x) / 28; soak[px] += a * k * (0.5 + hash(px, 2)); const v = soak[px]; if (v < 0.25) continue; hc.fillStyle = '#ff3a3a'; hc.fillRect(px, GY, 1, 1); hc.fillStyle = '#c8141e'; hc.fillRect(px, GY + 1, 1, min(6, 1 + floor(v)));
    if (hash(px, 7) < 0.3) { const d = min(34, floor(v * 5 * (0.4 + hash(px, 8)))); hc.fillStyle = '#8a0e16'; hc.fillRect(px, GY + 2, 1, d); hc.fillStyle = '#e02a2a'; hc.fillRect(px, GY + 1 + d, 1, 2); } } }
function gore(x, y, n) { soakAt(x, n / 14); for (let i = 0; i < n; i++) { const px = round(x + rnd(-26, 26)), py = round(y - rnd(0, 46)); if (py >= GY || py < topEdge[clamp(px, 0, L - 1)]) continue; hc.fillStyle = random() < 0.5 ? '#7a0c14' : '#b01420'; hc.fillRect(px, py, 1 + (random() < 0.4), 1 + (random() < 0.3)); if (random() < 0.35) { hc.fillStyle = '#5a0810'; hc.fillRect(px, py + 1, 1, 2 + floor(random() * 10)); } }
  for (let i = 0; i < n / 2; i++) { hc.fillStyle = random() < 0.5 ? '#8a0e16' : '#c01a22'; hc.fillRect(round(x + rnd(-30, 30)), GY + floor(random() * 3), 2 + floor(random() * 6), 1); } }
function sparks(x, y, n, c = '#ffe6ae') { for (let i = 0; i < n; i++) { const a = random() * PI * 2, v = rnd(50, 220); part(x, y, cos(a) * v, sin(a) * v, rnd(0.15, 0.4), c, { add: 1, g: 200 }); } }
function dust(x, n) { for (let i = 0; i < n; i++) part(x + rnd(-6, 6), GY - 1, rnd(-50, 50), -rnd(5, 40), rnd(0.3, 0.7), T.ramp[4 + floor(random() * 2)], { s: 2 }); }
function star(x, y, r, col = 0) { bursts.push({ x, y, r, life: 0.5, max: 0.5, seed: random() * 9, col }); }
function setSt(s) { H0.st = s; H0.t = 0; H0.did = false; }
function press(code) {
  if (state !== 'play' || dlgQ.length) return; for (const hh of heroes) { H0 = hh; press1(code); } }
function heroHit(range, dmg, heavy) { const h = H0; let any = false; for (const e of ens) { if (e.dead || e.st === 'spawn' || e.hitId === h.sw) continue; const dx = (e.x - h.x) * h.face; if (dx > -12 - e.w && dx < range + e.w && abs((e.y - e.h / 2) - (h.y - 18)) < 34 + e.h / 2) { e.hitId = h.sw; any = true; damage(e, dmg * (h.wrath > 0 ? 2 : 1), h.face, heavy); } }
  for (const p of props) { if (p.dead || p.hitId === h.sw) continue; const dx = (p.x - h.x) * h.face; if (dx > -10 && dx < range + p.w && h.y > GY - p.h - 30) { p.hitId = h.sw; any = true; hitProp(p, dmg, h.face, heavy); } } return any; }
function damage(e, d, dir, heavy) {
  const D = EDEF[e.type], hx = e.x - dir * 3, hy = e.y - e.h * 0.55; if (e.elite === 'skold' && !heavy) { d *= 0.5; sparks(hx, hy, 6, '#e8d090'); }
  if (e.type === 'lancer' && !heavy && e.face === -dir && (e.st === 'walk' || e.st === 'rec')) { sparks(hx, hy, 10); sfx.clang(); e.vx = dir * 60; hs = max(hs, 0.05); H0.vx = -dir * 80; shake = max(shake, 2); return; }
  e.hp -= d; e.flash = 0.1; blood(hx, hy, dir, heavy ? 40 : 16); sparks(hx, hy, heavy ? 8 : 4); gore(e.x + dir * 14, e.y, heavy ? 12 : 5); hs = max(hs, heavy ? 0.11 : 0.05); shake = max(shake, heavy ? 7 : 3); sfx.hit();
  arcs.push({ cut: 1, x: hx, y: hy, a: rnd(-0.9, 0.9), life: 0.13, max: 0.13, len: heavy ? 30 : 18 });
  H0.rage = min(100, H0.rage + (heavy ? 9 : 5));
  if (e.type !== 'boss' && e.elite !== 'skold') { e.vx = dir * (heavy ? 210 : 90) / (e.type === 'brute' ? 3 : 1); if (heavy && !D.fly && e.type !== 'brute') e.vy = -150; if (e.type !== 'brute' || heavy) { e.st = 'hurt'; e.t = 0; } }
  if (e.hp <= 0) kill(e, dir);
}
function drawTo(e) { const c = mk(170, 170), x = c.getContext('2d'), old = g, f = e.flash; g = x; e.flash = 0; g.save(); g.translate(85, 140); drawEnemy(e, true); g.restore(); g = old; e.flash = f; return c; }
function kill(e, dir) {
  e.dead = true; sfx.kill(); const big = e.type === 'boss' || e.type === 'brute', cy = 140 - e.h * 0.5, ang = rnd(-0.75, 0.75), src = drawTo(e), tx = cos(ang) * 300, ty = sin(ang) * 300;
  for (const sd of [-1, 1]) { const c = mk(170, 170), x = c.getContext('2d'), nx = -sin(ang) * sd, ny = cos(ang) * sd; x.save(); x.beginPath(); x.moveTo(85 - tx, cy - ty); x.lineTo(85 + tx, cy + ty); x.lineTo(85 + tx + nx * 400, cy + ty + ny * 400); x.lineTo(85 - tx + nx * 400, cy - ty + ny * 400); x.closePath(); x.clip(); x.drawImage(src, 0, 0); x.restore();
    x.globalCompositeOperation = 'source-atop'; x.lineWidth = 3; x.strokeStyle = '#7a0c14'; x.beginPath(); x.moveTo(85 - tx, cy - ty); x.lineTo(85 + tx, cy + ty); x.stroke(); x.lineWidth = 1; x.strokeStyle = '#ff3a3a'; x.stroke();
    const k = e.h * 0.25; gibs.push({ cv: c, px: 85 + nx * k, py: cy + ny * k, flip: e.face, x: e.x, y: e.y - e.h * 0.5 + ny * k, vx: dir * rnd(40, 120) + nx * 40, vy: ny < 0 ? -rnd(220, 330) : -90, rot: 0, vr: rnd(-9, 9) * (ny < 0 ? 1 : 0.4), life: 9, bl: 1, hh: k }); }
  for (let i = 0; i < (big ? 16 : 6); i++) gibs.push({ x: e.x, y: e.y - e.h * rnd(0.2, 0.9), vx: dir * rnd(20, 200) + rnd(-70, 70), vy: -rnd(120, 340), rot: 0, vr: rnd(-18, 18), life: 7, bl: 1, bone: random() < 0.5, hh: 2 });
  blood(e.x, e.y - e.h / 2, dir, big ? 230 : 120, 1.35); star(e.x, e.y - e.h / 2, big ? 120 : 64, 2); mists.push({ x: e.x, life: 1.8, max: 1.8, r: big ? 80 : 48 }); soakAt(e.x, big ? 5 : 2.4); for (let i = 0; i < (big ? 40 : 18); i++) part(e.x + rnd(-10, 10), e.y - rnd(0, e.h), rnd(-40, 40), -rnd(10, 70), rnd(0.5, 1.4), random() < 0.3 ? '#ffd0d0' : '#ff2a4a', { add: 1, s: 2 + floor(random() * 2), g: -20 }); blood(e.x, e.y - e.h / 2, -dir, 24); gore(e.x, e.y, big ? 80 : 34); shake = max(shake, big ? 12 : 6); hs = max(hs, 0.09);
  for (let i = 0; i < (big ? 8 : 2); i++) souls.push({ x: e.x, y: e.y - e.h / 2, vx: rnd(-90, 90), vy: -rnd(40, 150), t: 0 });
  if (e.elite) { star(e.x, e.y - e.h / 2, 110, e.elite === 'eld' ? 1 : 0); flash = max(flash, 0.3); for (let i = 0; i < 8; i++) souls.push({ x: e.x, y: e.y - e.h / 2, vx: rnd(-90, 90), vy: -rnd(40, 150), t: 0 }); for (const x of heroes) x.rage = min(100, x.rage + 30); }
  const left = ens.filter(o => !o.dead).length;
  if (e.type === 'boss') { slow = 2.2; zoom = 1.25; flash = 0.9; sfx.boom(); star(e.x, e.y - 40, 190, 1); $('boss').classList.add('hide'); for (const o of ens) if (!o.dead) { o.dead = true; star(o.x, o.y - 14, 40); } setTimeout(ending, 3600); }
  else if (left === 0) { slow = 0.8; zoom = 1.14; }
}
function ending() { say([['KLOCKAREN', 'Det är över, edsvuren. Han bad om ljus, och du gav honom det till sist.'], ['KLOCKAREN', 'Slå klockan nu. Låt Askfall höra att någon ännu står.']], () => { sfx.bell(); setTimeout(() => sfx.bell(), 1500);
  card('ASKFALL', 'Klockan slog en sista gång. Över staden bleknade den röda ringen, och för första gången på hundra nätter föll regnet rent. Tack för att du spelade.', () => { state = 'title'; for (const id of ['title', 'sub', 'start', 'keys']) $(id).classList.remove('hide'); }); }); }
function hurtHero(d, dir) { const h = H0; if (h.inv > 0 || h.st === 'dead') return; h.hp -= d; h.inv = 0.7; h.vx = dir * 150; h.vy = -130; h.onG = false; shake = max(shake, 7); flash = max(flash, 0.25); hs = max(hs, 0.06); sfx.hurt(); blood(h.x, h.y - 20, dir, 14);
  if (h.hp <= 0) { h.hp = 0; setSt('dead'); if (alive().length) banner('', 'EN EDSVUREN FÖLL'); else { slow = 1.2; banner('DU FÖLL', 'ENTER FÖR ATT RESA DIG IGEN'); } } else setSt('hurt'); }
function spawn(type, x) { const D = EDEF[type]; const e = { type, x, y: D.fly ? GY - 34 : GY, vx: 0, vy: 0, face: x < H0.x ? 1 : -1, st: 'spawn', t: 0, hp: D.hp * (twoP ? 1.5 : 1), max: D.hp * (twoP ? 1.5 : 1), w: D.w, h: D.h, flash: 0, cd: rnd(0.2, 1.2), ph: random() * 6, atk: '' }; ens.push(e); for (let i = 0; i < 12; i++) part(x + rnd(-8, 8), GY, rnd(-30, 30), -rnd(30, 120), rnd(0.4, 0.9), T.ramp[6], { g: 300, s: 2 }); return e; }
function spawnWave() { const z = T.zones[zoneI], made = []; for (const [type, n] of z.w[waveI]) for (let i = 0; i < n; i++) { let x; do x = z.x + rnd(-210, 210); while (abs(x - H0.x) < 70); const e = spawn(type, x); made.push(e); if (type === 'boss') { e.x = z.x + 120; bossRef = e; } e.t = -i * 0.25; }
  if (!z.boss && waveI === z.w.length - 1 && (act > 0 || zoneI > 0)) { const e = made.find(m => m.type !== 'wraith') || made[0], k = ['eld', 'snabb', 'skold'][floor(random() * 3)]; e.elite = k; e.hp = e.max = e.max * 2.6; for (const m of made) if (m !== e && m.type === 'husk') m.pack = k; banner('', 'ELITFLOCK: ' + AFX[k].n); sfx.bell(); } }

/* ---------- update ---------- */
function update(dt) {
  for (const hh of heroes) { H0 = hh; updHero(dt); }
  if (!alive().length) deadT += dt; H0 = alive().sort((a, b) => b.x - a.x)[0] || heroes[0]; const h = H0;
  for (const p of props) if (p.sh > 0) p.sh -= dt; updWorld(dt); for (const b of beams) b.life -= dt; beams = beams.filter(b => b.life > 0); if (random() < dt * 40) { const px = floor(camX + random() * W); if (px >= 0 && px < L && soak[px] > 0.8) part(px, GY + 4 + random() * 12, 0, 10, 1, '#e02a2a', { g: 260, fall: 1 }); } for (const m of mists) m.life -= dt; mists = mists.filter(m => m.life > 0);
  for (const f of fires) { f.life -= dt; if (random() < dt * 14) part(f.x + rnd(-5, 5), GY - 4, rnd(-8, 8), -rnd(20, 50), 0.5, '#ffb04a', { add: 1 }); for (const x of heroes) if (x.st !== 'dead' && abs(x.x - f.x) < 9 && x.y > GY - 8) { H0 = x; hurtHero(6, -x.face); } } fires = fires.filter(f => f.life > 0);
  for (const tr of traps) { const hit = (r, yy, d) => { for (const x of heroes) if (x.st !== 'dead' && abs(x.x - tr.x) < r && x.y > GY - yy) { H0 = x; hurtHero(d, sign(x.x - tr.x) || 1); } };
    if (tr.type === 'thorn') { hit(9, 10, 10); continue; } tr.t -= dt;
    if (tr.ph === 0) { if (heroes.some(x => x.st !== 'dead' && abs(x.x - tr.x) < 34)) { tr.ph = 1; tr.t = 0.5; noise(0.3, 200, 0.3); } }
    else if (tr.ph === 1) { if (random() < dt * 30) part(tr.x + rnd(-8, 8), GY - 1, rnd(-20, 20), -rnd(10, 50), 0.3, T.ramp[8]); if (tr.t <= 0) { tr.ph = 2; tr.t = 0.9; sfx.clang(); shake = max(shake, 3); } }
    else if (tr.ph === 2) { hit(11, 20, 14); if (tr.t <= 0) { tr.ph = 3; tr.t = 1.6; } } else if (tr.t <= 0) tr.ph = 0; }
  rockT -= dt; if (rockT <= 0) { rockT = rnd(3.5, 7); const lv = alive(), t = lv[floor(random() * lv.length)]; if (t) rocks.push({ x: clamp(t.x + t.vx * 0.7 + rnd(-30, 30), 20, L - 20), y: -12, vy: 0, warn: 0.9 }); }
  for (const r of rocks) { if (r.warn > 0) { r.warn -= dt; if (random() < dt * 40) part(r.x + rnd(-5, 5), 0, 0, rnd(60, 150), 0.7, T.ramp[7], { fall: 1 }); continue; } r.vy += 700 * dt; r.y += r.vy * dt;
    for (const x of heroes) if (!r.dead && x.st !== 'dead' && abs(x.x - r.x) < 10 && r.y > x.y - 42 && r.y < x.y) { H0 = x; hurtHero(12, sign(x.x - r.x) || 1); r.dead = 1; rubble(r.x, r.y, r.y - 6, 8, 0); }
    if (!r.dead && r.y >= GY - 3) { r.dead = 1; rubble(r.x, GY - 2, GY - 10, 10, 0); dust(r.x, 8); shake = max(shake, 5); noise(0.3, 160, 0.7); for (const e of ens) if (!e.dead && e.st !== 'spawn' && abs(e.x - r.x) < 12) damage(e, 3, 1, true); } }
  rocks = rocks.filter(r => !r.dead); H0 = h;
  const z = T.zones[zoneI];
  if (z && !lock && h.x > z.x - 30 && h.st !== 'dead') { lock = [z.x - 236, z.x + 236]; waveI = 0; if (z.boss) { say([['GRAVVAKTEN', 'Broder... Du skulle ha stannat i askan.'], ['GRAVVAKTEN', 'Jag bad om ljus åt dem. Det här är ljuset jag fick.']], () => { spawnWave(); $('boss').textContent = 'GRAVVAKTEN'; $('boss').classList.remove('hide'); sfx.bell(); }); } else spawnWave(); }
  if (lock && !dlgQ.length && ens.length && ens.every(e => e.dead && e.t > 0.6)) { ens = []; if (++waveI < z.w.length) spawnWave(); else { lock = null; zoneI++; for (const x of heroes) if (x.st === 'dead' && alive().length) { x.x = alive()[0].x; x.y = GY; x.st = 'idle'; x.t = 0; x.hp = 40; x.inv = 2; star(x.x, GY - 20, 60); banner('', 'RES DIG, EDSVUREN'); } if (zoneI >= T.zones.length && !z.boss) { gateOpen = true; banner('VÄGEN ÄR FRI', 'GÅ VIDARE ÖSTERUT'); } } }
  if (gateOpen && h.x > L - 52 && state === 'play') { state = 'card'; const n = act + 1; card(ACTS[n].name, ACTS[n].card, () => startAct(n, false)); }
  if (npc) { npc.a += ((npc.leave ? 0 : 1) - npc.a) * min(1, dt * 2); if (npc.leave && npc.a < 0.02) npc = null; }
  // enemies
  for (const e of ens) {
    const D = EDEF[e.type]; e.t += dt; e.flash -= dt; if (e.dead) continue; const h = H0 = near(e), dx = h.x - e.x, ad = abs(dx), fast = (e.type === 'boss' && e.hp < e.max / 2 ? 1.35 : 1) * (e.elite === 'snabb' ? 1.6 : 1);
    if (e.elite || e.pack) { const k = e.elite || e.pack; if (random() < dt * 14) part(e.x + rnd(-e.w, e.w), e.y - rnd(0, e.h), rnd(-10, 10), -rnd(20, 50), 0.5, AFX[k].p, { add: 1 }); if (e.elite === 'eld' && e.st !== 'spawn') { e.ft = (e.ft || 0) - dt; if (e.ft <= 0) { e.ft = 0.6; fires.push({ x: e.x, life: 3 }); } } }
    switch (e.st) {
      case 'spawn': if (e.t > 0.7) { e.st = 'walk'; e.t = 0; } break;
      case 'walk': { e.face = dx > 0 ? 1 : -1; e.cd -= dt; let want = ad > D.range ? e.face : 0; if (e.type === 'lancer' && ad < 38) want = -e.face; if (D.fly) { want = ad > 170 ? e.face : ad < 100 ? -e.face : 0; e.y += ((GY - 40 + sin(time * 2 + e.ph) * 8) - e.y) * min(1, dt * 3); }
        e.vx += (want * D.spd * fast - e.vx) * min(1, dt * 6); if (ad < D.range + 8 && e.cd <= 0 && h.st !== 'dead') { e.st = 'wind'; e.t = 0; e.atk = e.type === 'boss' ? (ad > 120 ? 'leap' : random() < 0.5 ? 'slam' : 'sweep') : ''; if (e.type === 'boss' && e.hp < e.max / 2 && !e.called) { e.called = 1; spawn('husk', e.x - 90); spawn('husk', e.x + 90); banner('', 'RES ER, FÖRSAMLING'); } }
        if (e.type === 'boss' && ad > 150 && e.cd <= 0) { e.st = 'wind'; e.t = 0; e.atk = 'leap'; } break; }
      case 'wind': e.vx *= 1 - min(1, dt * 10); if (e.t > D.wind / fast) { e.st = 'strike'; e.t = 0; e.did = false; if (e.type === 'husk') e.vx = e.face * 190; if (e.type === 'lancer') e.vx = e.face * 150; if (e.atk === 'leap') { e.vy = -330; e.vx = clamp(dx * 1.6, -260, 260); } noise(0.14, 900, 0.15); } break;
      case 'strike':
        if (e.type === 'wraith') { if (!e.did) { e.did = true; const a = Math.atan2(h.y - 20 - (e.y - 18), dx); shots.push({ x: e.x + e.face * 8, y: e.y - 18, vx: cos(a) * 130, vy: sin(a) * 130, life: 3 }); sfx.bolt(); } }
        else if (e.atk === 'leap') { if (e.y >= GY && e.t > 0.15 && !e.did) { e.did = true; shake = 12; sfx.boom(); star(e.x, GY - 4, 80, 1); dust(e.x, 14); for (const p of props) if (!p.dead && abs(p.x - e.x) < 44) hitProp(p, 9, 1, true); for (const s of [-1, 1]) shots.push({ x: e.x, y: GY - 6, vx: s * 170, vy: 0, life: 1.1, wave: 1 }); if (abs(h.x - e.x) < 50 && h.y > GY - 20) hurtHero(D.dmg, sign(h.x - e.x) || 1); e.t = D.st; } else if (!e.did) e.t = min(e.t, D.st - 0.01); }
        else if (!e.did && e.t > D.st * 0.4) { e.did = true; if ((h.x - e.x) * e.face > -8 && ad < D.reach && h.y > e.y - e.h - 6) hurtHero(D.dmg, e.face);
          if (e.type === 'brute' || e.atk === 'slam') { shake = max(shake, 8); sfx.boom(); dust(e.x + e.face * 34, 10); star(e.x + e.face * 36, GY - 4, 46, 1); for (const p of props) if (!p.dead && abs(p.x - e.x - e.face * 34) < 30) hitProp(p, 9, e.face, true); shots.push({ x: e.x + e.face * 30, y: GY - 6, vx: e.face * 150, vy: 0, life: 0.9, wave: 1 }); if (e.atk === 'slam') shots.push({ x: e.x - e.face * 20, y: GY - 6, vx: -e.face * 150, vy: 0, life: 0.9, wave: 1 }); } }
        if (e.t > D.st) { e.st = 'rec'; e.t = 0; } break;
      case 'rec': e.vx *= 1 - min(1, dt * 8); if (e.t > D.rec / fast) { e.st = 'walk'; e.t = 0; e.cd = rnd(0.3, 1.1) / fast; } break;
      case 'hurt': e.vx *= 1 - min(1, dt * 6); if (e.t > 0.32) { e.st = 'walk'; e.t = 0; e.cd = max(e.cd, 0.3); } break;
    }
    if (!D.fly) { e.vy += 760 * dt; e.y += e.vy * dt; if (e.y >= GY) { e.y = GY; e.vy = 0; } }
    e.x = clamp(e.x + e.vx * dt, (lock ? lock[0] : 0) + 10, (lock ? lock[1] : L) - 10);
    if (e.st !== 'spawn' && h.st !== 'roll' && abs(dx) < 12 && abs(h.y - e.y) < 20 && !D.fly) h.x -= sign(dx || 1) * -30 * dt;
  }
  for (const s of shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (s.mine) { for (const p of props) if (!p.dead && s.life > 0 && abs(p.x - s.x) < p.w && s.y > GY - p.h) { s.life = 0; H0 = s.own || H0; hitProp(p, 3, sign(s.vx), false); star(s.x, s.y, 30); } for (const e of ens) if (s.life > 0 && !e.dead && e.st !== 'spawn' && abs(e.x - s.x) < e.w + 4 && s.y > e.y - e.h - 4 && s.y < e.y + 4) { s.life = 0; H0 = s.own || H0; H0.sw++; damage(e, 3, sign(s.vx), false); star(s.x, s.y, 34); break; } if (random() < 0.8) part(s.x, s.y + rnd(-2, 2), -s.vx * 0.1, rnd(-20, 20), 0.3, random() < 0.5 ? '#bff8ee' : '#3fd0c0', { add: 1 }); }
    else { for (const h of heroes) if (h.st !== 'dead' && abs(s.x - h.x) < 9 && (s.wave ? h.y > GY - 12 : abs(s.y - (h.y - 18)) < 18)) { H0 = h; hurtHero(s.wave ? 14 : 10, sign(s.vx) || 1); if (!s.wave) s.life = 0; } if (random() < 0.7) part(s.x, s.y + rnd(-3, 3), rnd(-20, 20), -rnd(10, 60), 0.35, s.wave ? T.ramp[10] : '#c880ff', { add: 1 }); }
    if (lock && (s.x < lock[0] || s.x > lock[1])) s.life = 0; }
  shots = shots.filter(s => s.life > 0);
  for (const q of gibs) { q.life -= dt; if (q.land) continue; q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; if (q.bl && random() < dt * 60) part(q.x, q.y, rnd(-30, 30), -rnd(0, 70), rnd(0.4, 0.9), random() < 0.5 ? '#a01018' : '#e02a2a', { g: 520, stick: 1 });
    if (q.y >= GY - q.hh) { q.y = GY - q.hh; if (q.bl) gore(q.x, GY - 2, q.cv ? 10 : 3); if (abs(q.vy) > 130) { q.vy *= -0.36; q.vx *= 0.55; q.vr *= 0.6; } else { q.land = 1; if (q.cv) { q.rot = (round(q.rot / PI - 0.5) + 0.5) * PI; q.y = GY - 5; } } } }
  gibs = gibs.filter(q => q.life > 0); if (gibs.length > 150) gibs.splice(0, gibs.length - 150);
  for (const s of souls) { const h = near(s); s.t += dt; if (s.t < 0.5) { s.vy += 200 * dt; s.x += s.vx * dt; s.y += s.vy * dt; } else { const dx = h.x - s.x, dy = h.y - 20 - s.y, d = hypot(dx, dy) || 1; s.x += dx / d * 260 * dt; s.y += dy / d * 260 * dt; if (d < 8) { s.dead = 1; h.hp = min(100, h.hp + 2); h.mana = min(100, h.mana + 6); tone(880, 1320, 0.1, 0.08); } } }
  souls = souls.filter(s => !s.dead);
  for (const p of parts) { if (p.stuck) { p.life -= dt; continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.y > GY && !p.fall) { if (p.stick) { p.stuck = 1; p.y = GY + floor(random() * 3); hc.fillStyle = p.c; hc.fillRect(round(p.x), p.y, 2, 1); p.life = 0; } else { p.y = GY; p.vy *= -0.3; p.vx *= 0.6; } } }
  parts = parts.filter(p => p.life > 0);
  for (const b of bursts) b.life -= dt; bursts = bursts.filter(b => b.life > 0); for (const a of arcs) a.life -= dt; arcs = arcs.filter(a => a.life > 0);
  for (const [lx, ly] of T.lights) if (random() < dt * 22) part(lx + rnd(-5, 5), ly - 22, rnd(-7, 7), -rnd(24, 58), rnd(0.6, 1.5), random() < 0.4 ? T.ramp[12] : T.ramp[10], { g: -12, add: 1 });
  const tx = clamp(camT() - W / 2, lock ? lock[0] : 0, (lock ? lock[1] : L) - W); camX += (tx - camX) * min(1, dt * 4); shake = max(0, shake - dt * 24); zoom += (1 - zoom) * min(1, dt * 3); flash = max(0, flash - dt * 2.2);
  if (T.sky === 'storm') { lightning = max(0, lightning - dt * 2.5); if (random() < dt * 0.14) { lightning = 1; noise(1.2, 90, 0.5); } }
  if (bossRef && !bossRef.dead) $('boss').style.opacity = 1;
}

/* ---------- drawing ---------- */
let WH = false;
let PM = null;
const PMAP = { '#1c1a26': '#6e6c7c', '#383646': '#a09eae', '#2e2c3c': '#b4b2c2', '#5e5c78': '#dedce8', '#a8a6c2': '#ffffff', '#34323f': '#9a98a8', '#807e98': '#e6e4f0', '#2c2a36': '#c4c2d0', '#4c4a62': '#d2d0dc', '#b8b6d0': '#ffffff', '#6a6880': '#f0d890', '#5a121c': '#e8e0c8', '#8e1e24': '#c8963c', '#8a5a44': '#c4c2d0', '#262431': '#8a8898', '#d02a36': '#fff0b0', '#8a1222': '#e8b84a', '#3a2416': '#c8963c', '#040306': '#3a2c10', '#0c0a12': '#8a8898' };
const R = (x, y, w, h, c) => { g.fillStyle = WH ? '#ffffff' : PM && PM[c] || c; g.fillRect(round(x), round(y), w, h); };
const LN = (x0, y0, x1, y1, c, w) => line(g, x0, y0, x1, y1, WH ? '#ffffff' : PM && PM[c] || c, w);
function tile(img, off, y) { const w = img.width; let x = -(((off % w) + w) % w); for (; x < W; x += w) g.drawImage(img, round(x), y); }
function glow(x, y, r, col, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
function flame(x, y, wd, c0, c1, c2) { for (let i = -wd; i <= wd; i++) { const hh = round((wd + 1 - abs(i)) * 2.1 + sin(time * 13 + i * 1.9 + x) * 2 + sin(time * 23 + i) * 1.5); if (hh > 0) { R(x + i, y - hh, 1, hh, c0); R(x + i, y - hh * 0.65, 1, round(hh * 0.65), c1); if (abs(i) < wd - 2) R(x + i, y - hh * 0.35, 1, round(hh * 0.35), c2); } } }
function cloak(x0, y0, n, len, stream, c0, c1, hem, taper = 1.7) { for (let i = 0; i < n; i++) { const top = y0 + round(i * (0.9 - stream * 0.55)), hh = max(2, round(len - i * (taper + stream * 0.2) - stream * len * 0.36 + sin(time * 7 - i * 0.9) * (1 + stream * 1.5))); R(x0 - i, top, 1, hh, i % 3 === 1 ? c1 : c0); R(x0 - i, top + hh - 1, 1, 1, hem); if (i % 4 === 3) R(x0 - i, top + hh, 1, 1 + (i % 2), c0); } }
function render() {
  const sx = shake ? round(rnd(-0.5, 0.5) * shake) : 0, sy = shake ? round(rnd(-0.5, 0.5) * shake) : 0, cx = round(camX) + sx, A = T.ramp, h = H0;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = A[0]; g.fillRect(0, 0, W, H);
  g.setTransform(zoom, 0, 0, zoom, round(W / 2 * (1 - zoom)), round((H * 0.7) * (1 - zoom)) + sy);
  if (sky) { g.drawImage(sky, 0, 0); if (T.sky === 'eclipse') { glow(318, 78, 110, 'rgba(255,60,30,0.7)', 0.3 + 0.1 * sin(time * 0.8)); glow(318, 78, 46, 'rgba(255,170,90,0.8)', 0.18 + 0.08 * sin(time * 2.3)); } else if (lightning > 0) { g.fillStyle = `rgba(220,240,230,${lightning * 0.5})`; g.fillRect(0, 0, W, H); }
    for (const b of bats) { b.x += 0.4; if (b.x > W + 20) b.x = -20; const fl = sin(time * 15 + b.p) > 0 ? 1 : -1; R(b.x, b.y, 2, 2, A[0]); R(b.x - 3, b.y - fl, 3, 1, A[0]); R(b.x + 2, b.y - fl, 3, 1, A[0]); }
    tile(far, camX * 0.15, 0); g.globalAlpha = 0.5; tile(fog, camX * 0.2 + time * 4, 150); g.globalAlpha = 1; tile(mid, camX * 0.5, 0); g.globalAlpha = 0.55; tile(fog, camX * 0.6 - time * 7, 165); g.globalAlpha = 1; }
  g.drawImage(hall, -cx, 0);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < T.wins.length; i++) { const wx = T.wins[i] - cx, fl = 0.5 + 0.25 * sin(time * 1.7 + i * 2.1) + 0.12 * sin(time * 7.3 + i); if (wx < -200 || wx > W + 80) continue;
    g.fillStyle = T.glowc + (0.055 * fl) + ')'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(wx - 20 + k * 6, 60); g.lineTo(wx + 20 - k * 4, 60); g.lineTo(wx + 110 - k * 14, GY); g.lineTo(wx + 14 + k * 12, GY); g.fill(); }
    g.globalCompositeOperation = 'source-over'; glow(wx, 120, 78, T.glowc + '0.75)', 0.2 * fl + 0.08); g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 7; k++) { const t = (time * 0.07 + hash(i, k)) % 1; g.fillStyle = `rgba(255,230,200,${0.5 * sin(t * PI)})`; g.fillRect(round(wx - 8 + hash(k, i) * 30 + t * 70), round(70 + t * 140 + sin(time + k) * 4), 1, 1); } }
  g.globalCompositeOperation = 'source-over';
  if (T.wins.length) for (let k = 0; k < T.wins.length - 1; k++) { const bx = (T.wins[k] + T.wins[k + 1]) / 2, x0 = bx - cx - 8; if (x0 < -30 || x0 > W + 30 || topEdge[floor(bx)] > 40) continue;
    if (k % 2 === 0) { R(x0 - 2, 60, 20, 2, A[1]); for (let i = 0; i < 16; i++) { const wv = sin(time * 2.4 - i * 0.55 + bx), len = 64 + round(hash(i, bx) * 12) - (i % 5 === 0 ? 9 : 0), y0 = 62 + round(wv * 1.2 * (i / 16)); R(x0 + i, y0, 1, len, wv > 0.4 ? '#8e1e24' : wv > -0.4 ? '#6c1622' : '#3c0c18'); if (i === 0 || i === 15) R(x0 + i, y0, 1, len, '#26080f'); if (abs(i - 7.5) < 4) { const dy = 4 - floor(abs(i - 7.5)); R(x0 + i, y0 + 26 - dy, 1, dy * 2, '#d8b060'); } } }
    else { const len = 60 + (k * 37) % 40, sw = sin(time * 1.1 + bx) * 5; let px = x0, py = 0; for (let y = 0; y < len; y += 3) { px = bx - cx + sw * (y / len) ** 1.5; py = y; R(px, y, 1, 2, (y / 3 | 0) % 2 ? A[5] : A[1]); } R(px - 3, py + 2, 7, 2, A[1]); R(px - 2, py + 4, 5, 5, A[3]); R(px - 1, py + 5, 3, 3, sin(time * 9 + bx) > 0 ? A[11] : A[10]); R(px - 3, py + 9, 7, 1, A[1]); glow(px, py + 6, 16, T.glowc + '0.9)', 0.4); } }
  for (const [lx, ly] of T.lights) { flame(lx - cx, ly - 1, 6, A[9], A[10], A[12]); glow(lx - cx, ly - 6, 62 + sin(time * 11 + lx) * 5, T.glowc + '0.6)', 0.5); }
  { const gx = L - 46 - cx; if (gx < W + 40) { if (gateOpen) { for (let i = -14; i <= 14; i += 2) { const hh = round(40 + sin(time * 6 + i) * 14); R(gx + i, GY - hh, 2, hh, i % 4 ? A[9] : A[11]); } glow(gx, GY - 34, 60, T.glowc + '0.9)', 0.6 + 0.2 * sin(time * 5)); } else for (let i = -15; i <= 15; i += 5) R(gx + i, GY - 66, 2, 66, A[2]); } }
  if (lock) for (const bx of lock) { const x = bx - cx; for (let y = 0; y < GY; y += 3) { const a = sin(time * 6 + y * 0.3 + bx); R(x + round(a * 2), y, 2, 2, a > 0.3 ? A[10] : A[6]); } glow(x, 120, 30, T.glowc + '0.8)', 0.25); }
  drawBackFx(cx);
  for (const q of plats) { const x0 = round(q.x - q.w / 2 - cx), k = wallLight(q.x, q.y) > 0.8 ? 1 : 0; if (x0 > W || x0 + q.w < 0) continue; for (const sx of [x0 + 3, x0 + q.w - 4]) for (let y = (time * 0 | 0); y < q.y; y += 3) R(sx, y, 1, 2, (y / 3 | 0) % 2 ? A[4 + k] : A[1]);
    R(x0, q.y, q.w, 6, A[4 + k]); R(x0, q.y, q.w, 1, A[8 + k]); R(x0, q.y + 1, q.w, 1, A[6 + k]); R(x0, q.y + 5, q.w, 1, A[1]); for (let i = 0; i < q.w; i += 9) { R(x0 + i, q.y + 2, 1, 3, A[2]); R(x0 + i + 3, q.y + 6, 3, 2 + ((i * 7) % 3), A[2]); } R(x0 - 1, q.y + 1, 1, 4, A[2]); R(x0 + q.w, q.y + 1, 1, 4, A[2]); }
  for (const tr of traps) { const X = round(tr.x - cx); if (X < -20 || X > W + 20) continue;
    if (tr.type === 'thorn') { for (let i = -8; i <= 8; i += 2) { const hh = 5 + floor(hash(i, tr.x) * 8); LN(X + i, GY, X + i + round((hash(tr.x, i) - 0.5) * 5), GY - hh, A[1], 2); R(X + i + round((hash(tr.x, i) - 0.5) * 5), GY - hh - 1, 1, 2, '#c8141e'); } continue; }
    const up = tr.ph === 2 ? round(16 * min(1, (0.9 - tr.t) * 14)) : tr.ph === 1 ? 2 + (floor(time * 30) % 2) : tr.ph === 3 ? round(16 * clamp(tr.t - 1.3, 0, 0.3) / 0.3) : 0;
    for (let i = -9; i <= 9; i += 4) { R(X + i - 1, GY, 3, 1, A[0]); if (up > 0) { R(X + i, GY - up, 1, up, '#c8d0e8'); R(X + i - 1, GY - up + 3, 1, max(0, up - 3), '#6a6880'); if (up > 8) R(X + i, GY - up, 1, 3, '#e02a2a'); } } }
  for (const p of props) drawProp(p, cx);
  drawNpc();
  const dg = landed => { for (const q of gibs) { if (!!q.land !== landed) continue; const x = round(q.x - cx); if (x < -90 || x > W + 90) continue; g.save(); g.globalAlpha = min(1, q.life); g.translate(x, round(q.y)); if (q.flip < 0) g.scale(-1, 1); g.rotate(q.rot); if (q.cv) g.drawImage(q.cv, -q.px, -q.py); else if (q.stone) { R(-q.sz / 2, -q.sz / 2, q.sz, q.sz, q.c); R(-q.sz / 2, -q.sz / 2, q.sz, 1, q.c2); } else { R(-2, -2, 5, 3, '#7a1420'); R(-1, -3, 3, 1, '#e02a2a'); if (q.bone) { R(2, -1, 4, 1, '#d8d0b8'); R(5, -2, 1, 3, '#d8d0b8'); } } g.restore(); } g.globalAlpha = 1; };
  dg(true); for (const e of ens) if (!e.dead) drawEnemy(e);
  for (const e of ens) if (!e.dead && e.st !== 'spawn' && e.type !== 'boss') { const o = { husk: [5, 29, 'rgba(255,60,40,0.9)'], lancer: [3, 37, 'rgba(255,70,50,0.9)'], wraith: [3, 27, 'rgba(200,110,255,0.9)'], brute: [7, 46, 'rgba(255,210,120,0.9)'] }[e.type]; glow(round(e.x - cx) + e.face * o[0], e.y - o[1], 7, o[2], 0.55); }
  if (state !== 'title') for (const hh of heroes) { H0 = hh; drawHero(); }
  dg(false);
  g.save(); g.translate(-cx, 0);
  for (const r of rocks) { if (r.warn > 0) { R(r.x - 4, GY, 8, 1, 'rgba(0,0,0,0.5)'); continue; } R(r.x - 5, r.y - 6, 10, 8, T.ramp[5]); R(r.x - 4, r.y - 7, 7, 1, T.ramp[8]); R(r.x - 5, r.y - 6, 2, 8, T.ramp[7]); R(r.x + 2, r.y - 2, 3, 4, T.ramp[2]); R(r.x - 6, GY, 12, 1, 'rgba(0,0,0,0.5)'); }
  for (const b of beams) { const u = min(1, b.life / 0.5); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,215,110,${u * 0.6})`; g.fillRect(round(b.x) - 7 - round(u * 4), 0, 14 + round(u * 8), GY); g.fillStyle = `rgba(255,255,255,${u})`; g.fillRect(round(b.x) - 2, 0, 4, GY); g.globalCompositeOperation = 'source-over'; glow(b.x, GY - 4, 40, 'rgba(255,220,120,0.9)', u); }
  for (const m of mists) { const u = m.life / m.max; glow(m.x, GY - 12, m.r, 'rgba(255,40,80,0.9)', u * 0.6); glow(m.x, GY - 8, m.r * 0.45, 'rgba(255,220,230,0.9)', u * u * 0.7); }
  for (const f of fires) flame(f.x, GY, 5, '#c8280e', '#ff7a3a', '#ffe6ae');
  g.font = '8px monospace'; g.textAlign = 'center'; for (const e of ens) if (!e.dead && e.elite && e.st !== 'spawn') { const y = round(e.y - e.h - 12), n = AFX[e.elite].n; g.fillStyle = '#000'; g.fillText(n, round(e.x) + 1, y + 1); g.fillStyle = AFX[e.elite].p; g.fillText(n, round(e.x), y); R(e.x - 14, y + 2, 28, 3, '#050308'); R(e.x - 13, y + 3, round(26 * max(0, e.hp / e.max)), 1, AFX[e.elite].p); }
  for (const s of shots) { if (s.holy && s.wave) { for (let i = -5; i <= 5; i++) { const hh = round((6 - abs(i)) * 3.4 + sin(time * 30 + i) * 3); R(s.x + i * 2, GY - hh, 2, hh, i % 2 ? '#ffd060' : '#fff8dc'); } glow(s.x, GY - 8, 26, 'rgba(255,220,120,0.9)', 0.8); } else if (s.holy) { R(s.x - 1, s.y - 5, 3, 11, '#fff8dc'); R(s.x - 5, s.y - 2, 11, 3, '#fff8dc'); R(s.x, s.y - 6, 1, 13, '#ffd060'); glow(s.x, s.y, 18, 'rgba(255,220,120,0.9)', 0.9); } else if (s.wave) { for (let i = -5; i <= 5; i++) { const hh = round((6 - abs(i)) * 3 + sin(time * 30 + i) * 3); R(s.x + i * 2, GY - hh, 2, hh, i % 2 ? A[10] : A[12]); } glow(s.x, GY - 8, 22, T.glowc + '0.9)', 0.7); } else { R(s.x - 2, s.y - 2, 5, 5, s.mine ? '#3fd0c0' : '#c880ff'); R(s.x - 1, s.y - 1, 3, 3, '#ffffff'); glow(s.x, s.y, 14, s.mine ? 'rgba(90,230,220,0.9)' : 'rgba(200,110,255,0.9)', 0.8); } }
  for (const s of souls) { R(s.x - 1, s.y - 1, 3, 3, '#e8fff8'); glow(s.x, s.y, 9, 'rgba(110,230,210,0.8)', 0.7); }
  g.globalCompositeOperation = 'lighter';
  for (const a of arcs) { const u = 1 - a.life / a.max; if (a.cut) { g.globalAlpha = 1 - u; const l = a.len * (0.5 + u); line(g, a.x - cos(a.a) * l, a.y - sin(a.a) * l, a.x + cos(a.a) * l, a.y + sin(a.a) * l, '#ffffff', u < 0.4 ? 2 : 1); continue; }
    const head = min(1, u * 2.4), tail = max(0, u * 2.4 - 1.1), ox = a.o.x, oy = a.o.y - 26, col = a.o.wrath > 0 ? '#ff5a2a' : a.o.id ? '#ffd060' : '#3fd0c0'; g.globalAlpha = min(1, (1 - u) * 1.7);
    for (let k = tail; k < head; k += 1.5 / (abs(a.a1 - a.a0) * a.r)) { const an = a.a0 + (a.a1 - a.a0) * k, th = 1 + (k - tail) / (head - tail + 0.001) * (a.wide ? 13 : 8); for (let r = a.r - th; r <= a.r; r += 1.5) { g.fillStyle = r > a.r - 2.5 ? '#ffffff' : col; g.fillRect(round(ox + cos(an) * a.f * r), round(oy + sin(an) * r), 2, 2); } } }
  for (const b of bursts) { const u = 1 - b.life / b.max, n = 30, c1 = b.col === 3 ? '#ffe08a' : b.col === 2 ? '#ff2a4a' : b.col ? '#ff5a2a' : '#3fd0c0', c2 = b.col === 3 ? '#c8963c' : b.col ? '#8c1420' : '#1a7a8a';
    for (let i = 0; i < n; i++) { const a = -PI * (i + 0.5) / n + sin(b.seed + i * 3.7) * 0.07, len = b.r * (0.3 + 0.7 * hash(i, floor(b.seed * 9))) * (0.25 + 0.75 * min(1, u * 3)), r0 = len * u * 0.55; g.globalAlpha = (1 - u) ** 1.5;
      line(g, b.x + cos(a) * r0, b.y + sin(a) * r0 * 0.9, b.x + cos(a) * len, b.y + sin(a) * len * 0.9, i % 3 ? c1 : c2, i % 4 === 0 ? 2 : 1); if (i % 2) line(g, b.x + cos(a) * r0, b.y + sin(a) * r0 * 0.9, b.x + cos(a) * len * 0.6, b.y + sin(a) * len * 0.54, '#ffffff', 1); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; glow(b.x, b.y, 30 + b.r * 0.8 * u, b.col === 3 ? 'rgba(255,220,120,0.9)' : b.col === 2 ? 'rgba(255,40,80,0.9)' : b.col ? 'rgba(255,90,40,0.9)' : 'rgba(90,230,220,0.9)', (1 - u) * 0.85); g.globalCompositeOperation = 'lighter'; }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  for (const p of parts) { g.globalAlpha = min(1, p.life / p.max * 2.5); if (p.add) g.globalCompositeOperation = 'lighter'; g.fillStyle = p.c; g.fillRect(round(p.x), round(p.y), p.s, p.s); g.globalCompositeOperation = 'source-over'; }
  g.globalAlpha = 1; g.restore();
  drawFrontFx(cx);
  g.globalAlpha = 0.45; tile(fog, camX * 1.1 + time * 11, 172); g.globalAlpha = 1; tile(fore, camX * 1.6 + 60, 0);
  for (const e of drift) { const x = (((e.x - camX * 0.8 + sin(time + e.p) * 9) % W) + W) % W, y = act === 1 ? H - ((e.y + time * e.s) % H) : (e.y + time * e.s * 1.4) % H; R(x, y, e.s > 14 ? 2 : 1, 1, e.s > 12 ? T.drift : A[8]); }
  if (T.rain) { g.fillStyle = T.rain; for (const r of rain) { r.y += r.v / 60; r.x -= r.v * 0.22 / 60; if (r.y > H) { r.y = -8; r.x = random() * (W + 60); } g.fillRect(round(r.x), round(r.y), 1, r.l); g.fillRect(round(r.x) - 1, round(r.y) + r.l, 1, 2); } }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(vig, 0, 0);
  if (heroes.some(x => x.hp < 35 && x.st !== 'dead')) { g.fillStyle = `rgba(160,10,16,${0.12 + 0.08 * sin(time * 6)})`; g.fillRect(0, 0, W, H); }
  if (flash > 0) { g.fillStyle = `rgba(255,255,255,${min(1, flash)})`; g.fillRect(0, 0, W, H); }
  if (state === 'play') { // hud
    const bar = (x, y, w, v, c, hi, lag) => { R(x - 1, y - 1, w + 2, 6, '#050308'); R(x, y, w, 4, '#1a0a10'); if (lag) R(x, y, round(w * lag), 4, '#e8d8c8'); R(x, y, round(w * clamp(v, 0, 1)), 4, c); R(x, y, round(w * clamp(v, 0, 1)), 1, hi); for (let i = 13; i < w; i += 13) R(x + i, y, 1, 4, 'rgba(0,0,0,0.4)'); R(x - 2, y - 2, 2, 8, '#c8963c'); R(x + w, y - 2, 2, 8, '#c8963c'); R(x - 2, y - 2, 2, 1, '#ffe6a0'); R(x + w, y - 2, 2, 1, '#ffe6a0'); };
    for (const h of heroes) { const ox = h.id ? W - 136 : 8, wr = h.wrath > 0;
      if (!h.id) for (let i = 0; i < 16; i++) { const a = i / 15 * 1.57, l = 24 + hash(i, 4) * 44; line(g, 0, 0, cos(a) * l, sin(a) * l, i % 3 ? '#5a0810' : '#9a1018'); if (i) for (const q of [0.35, 0.6, 0.85]) line(g, cos(a) * l * q, sin(a) * l * q, cos(a - 0.105) * l * q * 0.94, sin(a - 0.105) * l * q * 0.94, '#7a0c14'); }
      R(ox - 1, 5, 20, 20, '#050308'); R(ox, 6, 18, 18, wr ? '#ff7a3a' : '#b01420'); R(ox + 1, 7, 16, 16, wr ? '#7a1408' : h.id ? '#5a4410' : '#3a0610'); R(ox - 1, 5, 20, 1, '#c8963c'); R(ox - 1, 24, 20, 1, '#c8963c'); for (let i = 0; i < 4; i++) R(ox + 2 + i * 5, 25, 1, 2 + round((sin(time * 1.5 + i * 2) + 1) * 2), '#c8141e'); line(g, ox + 5, 19, ox + 14, 9, '#e6eaf4', 2); line(g, ox + 3, 16, ox + 8, 21, '#c8963c'); R(ox + 3, 20, 2, 2, '#c8963c');
      bar(ox + 23, 8, 104, h.hp / 100, '#c8141e', '#ff5a4a', h.hpLag / 100); bar(ox + 23, 15, 84, h.mana / 100, '#2a3ac8', '#8a9aff'); bar(ox + 23, 22, 48, h.stam / 100, '#b8a050', '#f0e0a0'); bar(ox + 77, 22, 50, h.rage / 100, h.rage >= 100 && floor(time * 6) % 2 ? '#ffffff' : '#3fd0c0', '#bff8ee'); }
    if (bossRef && !bossRef.dead) { const w = 200, x = W / 2 - w / 2; R(x - 2, 31, w + 4, 8, '#050308'); R(x, 33, w, 4, '#1a0a10'); R(x, 33, round(w * max(0, bossRef.hp / bossRef.max)), 4, '#b01420'); R(x, 33, round(w * max(0, bossRef.hp / bossRef.max)), 1, '#ff5a4a'); R(x - 4, 30, 2, 10, '#c8963c'); R(x + w + 2, 30, 2, 10, '#c8963c'); }
  }
}
function frame(now) {
  let dt = min(0.05, (now - last) / 1000 || 0); last = now; time += dt;
  if (dlgQ.length) { const full = dlgQ[0][1], n0 = floor(dlgT * 46); dlgT += dt; const n1 = min(full.length, floor(dlgT * 46)); if (n1 !== min(full.length, n0)) { $('dlg').querySelector('span').textContent = full.slice(0, n1); if (n1 % 3 === 0) sfx.txt(); } }
  if (T) { if (state === 'play' && !dlgQ.length) { if (hs > 0) hs -= dt; else { if (slow > 0) { slow -= dt; dt *= 0.3; } update(dt); } } render(); }
  else { main.fillStyle = '#000'; main.fillRect(0, 0, W, H); }
  requestAnimationFrame(frame);
}
