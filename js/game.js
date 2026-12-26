/* ASKFALL – an original side-view action game. All art is painted in code: every layer is
   drawn as light values and mapped onto a short colour ramp with ordered dithering. */
const cv = document.getElementById('c'), main = cv.getContext('2d'); let g = main;
/* hi-res backing store (for the 3D warrior, js/hero3d.js reads cv.width / 640). The game still draws in 640x360 units: the one screen context
   multiplies every absolute transform by HIRES_NOW, so each game pixel is a block of HIRES_NOW x HIRES_NOW identical canvas pixels and only what
   asks for finer detail gets it. HIRES is the wish (F3 steps 3, 2, 1; saved as 'askfall.hires'; 1 = the canvas stays 640x360 as before),
   HIRES_NOW what the canvas has right now (hiresWant: 1 outside play, without a 3D warrior, or in a window under 2x), HIRES_FORCE a test override. */
var HIRES = 3, HIRES_NOW = 1, HIRES_FORCE = 0, HIRES_LAB = '', HIRES_LABT = 0, HIRES_LO = null, HIRES_LAY = null;
try { const v = parseInt(localStorage.getItem('askfall.hires'), 10); if (v >= 1 && v <= 4) HIRES = v; } catch (e) { }
{ const st = main.setTransform.bind(main), gt = main.getTransform ? main.getTransform.bind(main) : null;
  main.setTransform = function (a, b, c, d, e, f) { const s = HIRES_NOW; if (!arguments.length) return st(s, 0, 0, s, 0, 0); if (a && typeof a === 'object') return st(a.a * s, a.b * s, a.c * s, a.d * s, a.e * s, a.f * s); return st(a * s, b * s, c * s, d * s, e * s, f * s); };
  main.resetTransform = function () { const s = HIRES_NOW; st(s, 0, 0, s, 0, 0); };
  if (gt) main.getTransform = function () { const m = gt(), s = HIRES_NOW; if (s !== 1) { m.a /= s; m.b /= s; m.c /= s; m.d /= s; m.e /= s; m.f /= s; } return m; }; }
function hiresApply(n) { n = n >= 1 && n <= 4 ? n | 0 : 1; if (n === HIRES_NOW && cv.width === 640 * n) return; const keep = ['font', 'textAlign', 'textBaseline', 'lineWidth', 'lineCap', 'lineJoin', 'fillStyle', 'strokeStyle'].map(k => [k, main[k]]);
  HIRES_NOW = n; cv.width = 640 * n; cv.height = 360 * n; for (const q of keep) try { main[q[0]] = q[1]; } catch (e) { } main.setTransform(1, 0, 0, 1, 0, 0); main.imageSmoothingEnabled = false; cutC.width = 320 * n; cutC.height = 180 * n; }
function hiresWant() { if (HIRES_FORCE) return HIRES_FORCE; if (HIRES < 2 || (state !== 'play' && !(typeof uihdWant === 'function' && uihdWant())) || (!(window.B3D_WANT && B3D_WANT()) && (!window.W3D || !heroes.some(h => h && (!h.id || h.id === 1))))) return 1; const k = typeof FIN !== 'undefined' && FIN ? FIN.k | 0 : 0; if (k < 2) return 1;
  let n = Math.min(HIRES, k); while (n > 1 && k % n) n--; return n > 1 ? n : Math.min(HIRES, k); } /* a whole divisor of the display multiple, so his pixels are even too (1440p: 2, 4K: 3) */
addEventListener('keydown', e => { if (e && e.code === 'F3' && !e.repeat) { if (e.preventDefault) e.preventDefault(); HIRES = HIRES > 1 ? HIRES - 1 : 3; try { localStorage.setItem('askfall.hires', String(HIRES)); } catch (x) { } HIRES_LAB = HIRES > 1 ? 'SKÄRPA ' + HIRES + 'X' : 'SKÄRPA AV'; HIRES_LABT = performance.now() + 1200; } }, true);
const W = 640, H = 360, GY = 214, VY = 76, HW = H - VY, LKW = 320, LKB = 236, $ = id => document.getElementById(id);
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
let AC = null, master, ambG = null, ambN = [], ambI = -1;
function audio() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.5;
  const cmp = AC.createDynamicsCompressor(); { const C = window.CMPSET || [-14, 10, 5, 0.003, 0.14]; cmp.threshold.value = C[0]; cmp.knee.value = C[1]; cmp.ratio.value = C[2]; cmp.attack.value = C[3]; cmp.release.value = C[4]; } master.connect(cmp); cmp.connect(AC.destination); // a gentler squeeze than the default (-24 dB, 12:1), which flattened a light hit down to the level of the music
  const dl = AC.createDelay(0.5), fb = AC.createGain(), wet = AC.createGain(), lp = AC.createBiquadFilter(); dl.delayTime.value = 0.19; fb.gain.value = 0.34; wet.gain.value = 0.22; lp.frequency.value = 1600; master.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(AC.destination);
  amb(T ? act : 1); } catch (e) {} }
/* a dark pad per act: detuned low voices through a slowly breathing filter, plus filtered wind */
const AMB = [{ f: [[36.7, 0.15, 'sawtooth'], [55, 0.07, 'sawtooth'], [73.4, 0.05, 'triangle'], [110.2, 0.02, 'sine']], cut: 170, wind: 0.05 },
  { f: [[55, 0.13, 'sawtooth'], [82.4, 0.07, 'sawtooth'], [110, 0.045, 'square'], [130.8, 0.035, 'sawtooth'], [164.8, 0.025, 'triangle'], [220.6, 0.012, 'sine']], cut: 420, wind: 0.015 },
  { f: [[32.7, 0.17, 'sawtooth'], [49, 0.08, 'sawtooth'], [65.4, 0.05, 'triangle'], [77.8, 0.03, 'sine'], [622, 0.004, 'sine'], [627, 0.004, 'sine']], cut: 150, wind: 0.03 }];
function amb(i) { if (!AC || ambI === i) return; ambI = i; try { const t = AC.currentTime;
  if (ambG) { const og = ambG, on = ambN; og.gain.cancelScheduledValues(t); og.gain.setValueAtTime(og.gain.value, t); og.gain.linearRampToValueAtTime(0, t + 2.5); setTimeout(() => { for (const n of on) try { n.stop(); } catch (e) {} try { og.disconnect(); } catch (e) {} }, 2900); }
  const A = AMB[i] || AMB[0], gn = AC.createGain(), lp = AC.createBiquadFilter(); ambG = gn; ambN = []; gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(1, t + 3); lp.type = 'lowpass'; lp.frequency.value = A.cut; lp.Q.value = 0.7; lp.connect(gn); gn.connect(master);
  const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = 0.11; lg.gain.value = A.cut * 0.35; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(); ambN.push(lfo);
  for (const [f, v, ty] of A.f) for (const det of [-5, 6]) { const o = AC.createOscillator(), a = AC.createGain(); o.type = ty; o.frequency.value = f; o.detune.value = det; a.gain.value = v * 0.6; o.connect(a); a.connect(f > 400 ? gn : lp); o.start(); ambN.push(o); }
  const n = AC.sampleRate * 2, b = AC.createBuffer(1, n, AC.sampleRate), ch = b.getChannelData(0); let v = 0; for (let k = 0; k < n; k++) { v = v * 0.98 + (random() * 2 - 1) * 0.02; ch[k] = v * 6 * min(1, k / 2000, (n - k) / 2000); }
  const s = AC.createBufferSource(), bp = AC.createBiquadFilter(), a = AC.createGain(), l2 = AC.createOscillator(), l2g = AC.createGain(); s.buffer = b; s.loop = true; bp.type = 'bandpass'; bp.frequency.value = 320; bp.Q.value = 0.6; a.gain.value = A.wind; l2.frequency.value = 0.07; l2g.gain.value = A.wind * 0.7; l2.connect(l2g); l2g.connect(a.gain); s.connect(bp); bp.connect(a); a.connect(gn); s.start(); l2.start(); ambN.push(s, l2); } catch (e) {} }
function tone(f0, f1, d, v, type = 'sine', dl = 0) { if (!AC) return; const o = AC.createOscillator(), a = AC.createGain(), t = AC.currentTime + dl; o.type = type; o.frequency.setValueAtTime(max(1, f0), t); o.frequency.exponentialRampToValueAtTime(max(1, f1), t + d); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(a); a.connect(master); o.start(t); o.stop(t + d + 0.02); }
function noise(d, f, v, q = 1, dl = 0, f1 = 0) { if (!AC) return; const n = floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), ch = b.getChannelData(0), t = AC.currentTime + dl; for (let i = 0; i < n; i++) ch[i] = (random() * 2 - 1) * (1 - i / n) ** 2; const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = b; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + d); fl.Q.value = q; a.gain.value = v; s.connect(fl); fl.connect(a); a.connect(master); s.start(t); }
const sT = {}, thr = (k, gap) => { if (!AC) return true; const t = AC.currentTime; if (t - (sT[k] || -9) < gap) return true; sT[k] = t; return false; };
const sfx = { swing: () => { noise(0.17, 900, 0.22, 0.8, 0, 2600); noise(0.09, 3200, 0.08, 2, 0.03); },
  hit: () => { if (thr('hit', 0.03)) return; noise(0.1, 420, 0.6, 0.9); noise(0.05, 2600, 0.22, 1.5); tone(170, 50, 0.13, 0.32, 'square'); tone(90, 40, 0.1, 0.3); },
  heavy: () => { if (thr('hvy', 0.05)) return; noise(0.22, 160, 0.7, 0.8, 0, 60); tone(70, 30, 0.25, 0.5); tone(2200, 700, 0.09, 0.07, 'sawtooth'); },
  squelch: () => { if (thr('sq', 0.05)) return; noise(0.16, 700, 0.35, 3, 0, 160); noise(0.09, 1500, 0.14, 5, 0.04, 500); tone(140, 70, 0.08, 0.12, 'sine', 0.02); },
  kill: () => { if (thr('kill', 0.04)) return; noise(0.45, 260, 0.7, 0.8, 0, 90); noise(0.22, 900, 0.3, 4, 0.03, 200); noise(0.14, 1800, 0.15, 6, 0.1, 500); tone(130, 28, 0.42, 0.4, 'sawtooth'); tone(60, 30, 0.3, 0.35); },
  clang: () => { if (thr('clang', 0.04)) return; for (const [f, v] of [[1420, 0.16], [2130, 0.09], [3170, 0.06]]) tone(f, f * 0.97, 0.22, v, 'square'); noise(0.07, 3400, 0.3, 2); },
  boom: () => { if (thr('boom', 0.05)) return; noise(0.8, 110, 1.0, 0.7, 0, 50); noise(0.25, 900, 0.3); tone(95, 22, 0.75, 0.6); tone(48, 24, 0.9, 0.5, 'triangle'); },
  bell: () => { for (const [m, v, d] of [[0.5, 0.2, 4], [1, 0.32, 3.6], [2, 0.18, 2.8], [2.4, 0.1, 2.2], [3, 0.09, 1.8], [4.2, 0.05, 1.2], [5.4, 0.03, 0.8]]) { tone(110 * m, 110 * m * 0.995, d, v); tone(110 * m * 1.004, 110 * m, d, v * 0.5); } noise(0.05, 2400, 0.25, 2); },
  thunder: () => { if (thr('thu', 0.3)) return; noise(1.6, 80, 0.7, 0.6, 0, 40); noise(0.2, 1800, 0.35, 0.8); noise(1.1, 150, 0.4, 0.8, 0.25, 60); tone(60, 28, 1.2, 0.35, 'triangle', 0.05); },
  hurt: () => { tone(300, 80, 0.25, 0.4, 'sawtooth'); noise(0.2, 700, 0.4); tone(110, 50, 0.2, 0.3, 'square'); },
  bolt: () => { tone(900, 300, 0.25, 0.2, 'triangle'); tone(1350, 420, 0.2, 0.08); noise(0.12, 2600, 0.1, 3); },
  txt: () => tone(520 + random() * 80, 400, 0.03, 0.05, 'square'),
  roar: () => { tone(110, 45, 1.1, 0.5, 'sawtooth'); tone(83, 38, 1.2, 0.4, 'square'); noise(1.0, 300, 0.5, 0.7, 0, 120); },
  holy: () => { if (thr('holy', 0.1)) return; [440, 554, 659, 880].forEach((f, i) => tone(f, f * 1.002, 1.2, 0.08, 'sine', i * 0.05)); noise(0.5, 5000, 0.08, 1); },
  lvl: () => { [220, 277, 330, 440, 554, 660].forEach((f, i) => { tone(f, f, 0.5, 0.14, 'triangle', i * 0.08); tone(f * 2, f * 2, 0.4, 0.05, 'sine', i * 0.08); }); tone(110, 110, 1.6, 0.25, 'sine', 0.4); noise(0.9, 4000, 0.1, 1, 0.45); },
  ui: () => tone(660, 620, 0.04, 0.08, 'square'), ok: () => { tone(520, 780, 0.09, 0.12, 'triangle'); tone(1040, 1560, 0.12, 0.06, 'sine', 0.05); }, no: () => tone(160, 110, 0.1, 0.12, 'square') };

const vig = (() => { const c = mk(W, H), x = c.getContext('2d'), gr = x.createRadialGradient(W / 2, H * 0.52, 90, W / 2, H * 0.52, 300); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.8)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); return c; })();

/* ---------- state ---------- */
const keys = {}; let state = 'title', time = 0, last = 0, camX = 0, shake = 0, hs = 0, slow = 0, zoom = 1, flash = 0, lightning = 0, lock = null, zoneI = 0, waveI = 0, deadT = 0, npc = null, gateOpen = false;
let H0, heroes = [], twoP = false, props = [], fires = [], mists = [], beams = [], plats = [], traps = [], rocks = [], rockT = 4, soak = new Float32Array(1), soakD = new Uint8Array(1), ens = [], parts = [], bursts = [], arcs = [], gibs = [], shots = [], souls = [], dlgQ = [], dlgT = 0, dlgDone = null, cardNext = null, bossRef = null;
const rain = [], drift = [], bats = [];
for (let i = 0; i < 90; i++) rain.push({ x: random() * (W + 60), y: random() * H - VY, l: 3 + floor(random() * 4), v: 260 + random() * 120 });
for (let i = 0; i < 44; i++) drift.push({ x: random() * W, y: random() * H, s: 6 + random() * 16, p: random() * 6 });
for (let i = 0; i < 5; i++) bats.push({ x: random() * W, y: 30 + random() * 70, v: 20 + random() * 30, p: random() * 6 });
const EDEF = { husk: { hp: 5, spd: 34, w: 12, h: 30, range: 26, wind: 0.38, st: 0.16, rec: 0.5, dmg: 10, reach: 30 }, lancer: { hp: 8, spd: 28, w: 12, h: 38, range: 54, wind: 0.5, st: 0.14, rec: 0.7, dmg: 14, reach: 60 },
  wraith: { hp: 4, spd: 40, w: 12, h: 34, range: 150, wind: 0.7, st: 0.1, rec: 1.3, dmg: 10, reach: 0, fly: 1 }, brute: { hp: 22, spd: 22, w: 20, h: 50, range: 40, wind: 0.75, st: 0.16, rec: 0.9, dmg: 22, reach: 50 }, boss: { hp: 110, spd: 30, w: 26, h: 78, range: 64, wind: 0.7, st: 0.2, rec: 0.9, dmg: 24, reach: 78 } };
const P1 = { atk: 'KeyJ', heavy: 'KeyK', roll: 'KeyL', cast: 'KeyU', burst: 'KeyI', sk1: 'KeyO', sk2: 'KeyP' };
const KM = [{ l: ['KeyA', 'ArrowLeft'], r: ['KeyD', 'ArrowRight'], jump: ['KeyW', 'Space', 'ArrowUp'], ...P1 }, { l: ['KeyA'], r: ['KeyD'], jump: ['KeyW', 'Space'], ...P1 }, { l: ['ArrowLeft'], r: ['ArrowRight'], jump: ['ArrowUp'], atk: 'Comma', heavy: 'Period', roll: 'Slash', cast: 'KeyM', burst: 'KeyN', sk1: 'KeyB', sk2: 'KeyV' }];
/* effect and feel state owned by game.js */
let talkTm = 0, endTm = 0, cardTm = 0, errN = 0, flashRT = 0;
let fxRings = [], fxNums = [], hazards = [], holyZ = [], bloodPools = [], kickX = 0, kickY = 0, chromaT = 0, finT = 0, cineT = 0, hurtT = 0, lbar = 0, bossDie = 0, bossDT = 0, bossDX = 0, bossLag = 1, beatT = 0, charUI = null, banT = 0, critF = false;
const RED3 = ['#a01018', '#e02a2a', '#7a0c14'], BLD = { wraith: ['#5a2aa8', '#c880ff', '#2a1050'] }, XPV = { husk: 10, lancer: 18, wraith: 14, brute: 40, boss: 300 };

/* ---------- progression: experience, attributes, talents ---------- */
const ATTR = [['str', 'STYRKA', 'närstridsskada +6%'], ['dex', 'SMIDIGHET', 'fart, huggtakt, rullning'], ['vit', 'LIVSKRAFT', 'maximal hälsa +12'], ['ene', 'ENERGI', 'mana +12, återhämtning']];
const TREQ = [1, 3, 5], SKILLS = [['virvel', 'fall'], ['kast', 'vigd']];
const TAL = [
  [{ n: 'SLAKTAREN', t: [['blod', 'Blodtörst', 'Varje träff med klingan läker dig en aning.'], ['virvel', 'Virvelhugg', 'NY FÖRMÅGA [{1}]: snurra med klingan och skär allt omkring dig. Kostar uthållighet.', 1], ['bodel', 'Bödelshugg', 'Tunga hugg avrättar sårade fiender. De sprängs och skadar flocken omkring.']] },
    { n: 'JÄGAREN', t: [['steg', 'Lätta steg', 'Du rör dig snabbare och rullningen kostar mindre uthållighet.'], ['fall', 'Fallhugg', 'NY FÖRMÅGA [{2}]: kasta dig fram genom luften och slå ner med en chockvåg. Kostar mana.', 1], ['skarp', 'Skarpsinne', 'Var fjärde träff i snitt blir kritisk och gör dubbel skada.']] },
    { n: 'ASKBLODET', t: [['hunger', 'Runhunger', 'Runmätaren fylls betydligt snabbare av dina träffar.'], ['glod', 'Glödbult', 'Runbulten gör mer än dubbel skada och sprängs mot det den träffar.'], ['vrede', 'Askvrede', 'Runstötens vrede varar längre, och varje dråp under vreden läker dig.']] }],
  [{ n: 'DOMEN', t: [['tyngd', 'Helig tyngd', 'Dina tunga slag gör en tredjedel mer skada.'], ['kast', 'Kastad hammare', 'NY FÖRMÅGA [{1}]: slunga hammaren genom fienderna. Den vänder och kommer tillbaka. Kostar mana.', 1], ['dom', 'Domslut', 'Den som faller för ett tungt slag träffas av en ljuspelare som bränner flocken.']] },
    { n: 'VÄRNET', t: [['hud', 'Järntro', 'Du tar en fjärdedel mindre skada av allt.'], ['varn', 'Skyddsruna', 'En runa fångar ett slag helt och hållet. Den laddas om på tolv sekunder.'], ['torn', 'Vedergällning', 'När du blir träffad slår ljuset tillbaka mot alla fiender intill dig.']] },
    { n: 'LJUSET', t: [['nad', 'Nåd', 'Själar du samlar läker tre gånger så mycket.'], ['vigd', 'Vigd mark', 'NY FÖRMÅGA [{2}]: helga marken. Den läker edsvurna och bränner de döda. Kostar mana.', 1], ['gryn', 'Gryning', 'Den heliga stöten slår två gånger: en andra våg av ljuspelare faller.']] }]];
const mkProg = () => ({ lvl: 1, xp: 0, ap: 0, tp: 0, str: 0, dex: 0, vit: 0, ene: 0, tal: {} });
let PROG = [mkProg(), mkProg()];
const xpNeed = l => 50 + l * 30, has = (h, k) => !!(h && h.pg && h.pg.tal[k]);
function applyStats(h) { const p = h.pg; h.dmgM = 1 + p.str * 0.06; h.spdM = 1 + p.dex * 0.02 + (p.tal.steg ? 0.12 : 0); h.atkM = 1 + p.dex * 0.03; h.rollM = max(0.4, 1 - p.dex * 0.04 - (p.tal.steg ? 0.3 : 0)); h.mhp = (h.id ? 100 : 130) + p.vit * 12 + (p.lvl - 1) * 4; h.mmana = 100 + p.ene * 12; h.regM = 1 + p.ene * 0.1; h.lvl = p.lvl; if (h.hp > h.mhp) h.hp = h.mhp; if (h.hpLag > h.mhp) h.hpLag = h.mhp; }
function gainXp(v) { for (const h of heroes) { const p = h.pg; if (!p) continue; p.xp += v; h.xpPop = 0.6; while (p.xp >= xpNeed(p.lvl)) { p.xp -= xpNeed(p.lvl); p.lvl++; p.ap += 3; if (Object.keys(p.tal).length + p.tp < 9) p.tp++; levelUp(h); } } }
function levelUp(h) { applyStats(h); h.lvlT = 2.4; if (h.st === 'dead') return; h.hp = h.mhp; h.mana = h.mmana; h.stam = 100; h.inv = max(h.inv, 1.2);
  star(h.x, h.y - 20, 60, 3); shockRing(h.x, h.y - 1, 130, 3, 0.6); flash = max(flash, 0.12); shake = max(shake, 6); sfx.lvl();
  for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, v = 80 + (i * 53) % 110; part(h.x, h.y - 20, cos(a) * v, sin(a) * v - 60, 0.7 + (i % 4) * 0.15, i % 2 ? '#ffe9a8' : '#ffc040', { add: 1, g: -40, tr: 1 }); }
  for (const e of ens) if (!e.dead && e.type !== 'boss' && abs(e.x - h.x) < 80) { e.vx = (sign(e.x - h.x) || 1) * 200; if (e.st !== 'spawn') { e.st = 'hurt'; e.t = 0; } }
  dmgNum(h.x, h.y - 58, 'NIVÅ ' + h.pg.lvl, '#ffe08a', 1); }
/* active talents: slot 0 and 1 per class, on the sk1 / sk2 keys */
function useSkill(h, slot) { const k = SKILLS[h.id] && SKILLS[h.id][slot]; if (!k || !has(h, k) || !(h.st === 'idle' || h.st === 'run')) return;
  if (k === 'virvel') { if (h.stam < 30) return sfx.no(); h.stam -= 30; setSt('skill'); h.skill = k; h.skT = 0; }
  else if (k === 'fall') { if (h.mana < 25) return sfx.no(); h.mana -= 25; setSt('skill'); h.skill = k; h.vy = -360; h.vx = h.face * 230; h.onG = false; h.jumps = 2; h.inv = max(h.inv, 0.35); sfx.swing(); dust(h.x, 6); }
  else if (k === 'kast') { if (h.mana < 25) return sfx.no(); h.mana -= 25; setSt('cast'); h.did = true; shots.push({ x: h.x + h.face * 14, y: h.y - 24, vx: h.face * 300, vy: 0, life: 2.4, mine: 1, own: h, ham: 1, t: 0, hit: new Set() }); sfx.swing(); tone(300, 520, 0.2, 0.15, 'triangle'); }
  else if (k === 'vigd') { if (h.mana < 40) return sfx.no(); h.mana -= 40; setSt('cast'); h.did = true; if (holyZ.length > 3) holyZ.shift(); holyZ.push({ x: h.x, y: h.y, life: 7, max: 7, r: 52, own: h, tk: 0.55 }); sfx.holy(); star(h.x, h.y - 4, 60, 3); shockRing(h.x, h.y - 2, 60, 3, 0.55); kickY += 3; shake = max(shake, 4); gmarks.push({ x: h.x + h.face * 9, y: h.y, life: 1.6, max: 1.6, c: 3 }); } }
function updSkill(h, dt) { if (h.st !== 'skill') return; const mv = mvOf(h), c = h.wrath > 0 ? 1 : 0;
  if (h.skill === 'virvel') { const V = VIRV, spin = h.t >= V.coil && h.t < V.end, th = spinAng(h.t), bx = h.x + cos(th) * (h.sf || h.face) * 50, col = c ? '#ff7a3a' : '#e03464';
    h.vx += (mv * (spin ? 110 : 30) - h.vx) * min(1, dt * 10);
    if (spin) { h.skT -= dt; if (h.skT <= 0) { const last = h.t > V.end - 0.13; h.skT = 0.11; h.sw++; const f = h.face; for (const s of [1, -1]) { h.face = s; heroHit(50, last ? 2.6 : 2.2, false, last ? { hs: 0.05, sk: 5, kx: 3, kb: 250, up: 130, rg: 5, cut: -0.3, stag: 1 } : { hs: 0.012, sk: 1.5, kx: 1, kb: -45, up: 0, rg: 5, cut: 0.15 }); } h.face = f; sfx.swing(); }
      if (h.onG) { if (random() < dt * 60) part(bx, h.y - 1, -sin(th) * (h.sf || h.face) * rnd(60, 150), -rnd(10, 60), rnd(0.3, 0.6), T.ramp[4 + floor(random() * 3)], { s: 2, g: 200 }); if (sin(th) > 0.93 && random() < dt * 90) sparksDir(bx, h.y - 2, cos(th) > 0 ? 1 : -1, 2, col); }
      if (random() < dt * 50) part(bx, h.y - 28 + sin(th) * 7, -sin(th) * (h.sf || h.face) * 30, -rnd(20, 70), rnd(0.25, 0.5), random() < 0.5 ? col : c ? '#ffd27a' : '#8a3ac8', { add: 1, g: -30 }); }
    else if (h.t >= V.end && !h.did) { h.did = true; h.face = h.sf || h.face; shockRing(h.x, h.y - 1, 84, c, 0.4); shockRing(h.x, h.y - 16, 46, c, 0.3, 1); dust(h.x + h.face * 10, 9); dust(h.x - h.face * 8, 5); shake = max(shake, 5); kickX += h.face * 3; sfx.heavy(); capeKick(h, h.face * 7, -5); }
    if (h.t > V.d) { if (mv) h.face = mv; setSt('idle'); } }
  else if (h.skill === 'fall') { if (random() < dt * 70) part(h.x + rnd(-5, 5), h.y - rnd(8, 30), -h.vx * 0.2, rnd(-20, 20), 0.35, c ? '#ff7a3a' : '#9ff0e0', { add: 1, tr: 1 });
    if (h.onG && h.t > 0.12) { h.sw++; const f = h.face; for (const s of [1, -1]) { h.face = s; heroHit(62, 7, true, { hs: 0.15, sk: 11, kx: 0, kb: 240, up: 210, rg: 9, cut: 1.3, stag: 1 }); } h.face = f; h.vx *= 0.15; for (let i = 1; i <= 4; i++) for (const s of [1, -1]) gmarks.push({ x: h.x + s * i * 15, y: h.y, life: 1.2, max: 1.2, c, sp: 30 - i * 4, dl: i * 0.045 }); if (gmarks.length > 40) gmarks.splice(0, gmarks.length - 40); capeKick(h, 0, -8); star(h.x, h.y - 4, 90, c); shockRing(h.x, h.y - 1, 90, c, 0.45); quake(h.x, 0.9); shake = max(shake, 11); kickY += 5; flash = max(flash, 0.08); chromaT = max(chromaT, 0.05); sfx.boom(); dust(h.x, 16); arcs.push({ o: h, f: h.face, a0: -3.0, a1: 1.45, r: 56, life: 0.26, max: 0.26, wide: 1 });
      rubble(h.x, GY - 1, GY - 6, 4, 0); setSt('idle'); }
    else if (h.t > 1.6) setSt('idle'); } }
/* the ultimate's picture is drawn whole by js/hero.js: from here only its sound, its weight and the world's answer */
function burstFx(h) { sfx.thunder(); kickY += 6; quake(h.x, 0.8); if (h.id) { sfx.holy(); if (has(h, 'gryn')) h.gry = 0.55; } }
function heavyFx(h) { const ix = h.x + h.face * 40, c = h.id ? 3 : 0, lv = h.cl || 0; shockRing(ix, h.y - 1, 70 + lv * 22, c, 0.45); kickY += lv * 2; kickX += h.face * 4; kickY += 4; chromaT = max(chromaT, 0.05); sfx.heavy(); if (h.y >= GY - 2) { quake(ix, 0.45 + lv * 0.25); fxCrack(ix); rubble(ix, GY - 1, GY - 5, 2 + lv, h.face); }
  if (h.wrath > 0) fxMark(h.id ? 'p' : 'w', ix, h.y - 2, -PI / 2, 26, c, 5); }
const mvOf = h => (h.km.r.some(k => keys[k]) ? 1 : 0) - (h.km.l.some(k => keys[k]) ? 1 : 0);
const alive = () => heroes.filter(x => x.st !== 'dead');
const near = o => { let b = heroes[0], d = 1e9; for (const x of heroes) if (x.st !== 'dead' && abs(x.x - o.x) < d) { d = abs(x.x - o.x); b = x; } return b; };
const camT = () => { const lv = alive(); return lv.length ? lv.reduce((a, x) => a + x.x, 0) / lv.length + (lv.length === 1 ? camLA : 0) : heroes[0].x; };
let camLA = 30, goT = 0, goIdle = 0; // camLA: the camera's look-ahead, eased and only moved while the hero actually runs; goT: seconds the "onward" arrows stay up
const AFX = { eld: { n: 'ASKFURSTE', c: 'rgba(255,110,40,0.9)', p: '#ff7a3a' }, snabb: { n: 'STORMJAGARE', c: 'rgba(120,230,255,0.9)', p: '#9fe8ff' }, skold: { n: 'STENHUD', c: 'rgba(230,200,120,0.9)', p: '#e8d090' } };
const PDEF = { urn: { hp: 1, w: 6, h: 13 }, coffin: { hp: 3, w: 8, h: 36 }, statue: { hp: 6, w: 9, h: 50 }, pillar: { hp: 10, w: 8, h: 96 } };
function rubble(x, y0, y1, n, dir) { for (let i = 0; i < n; i++) gibs.push({ x: x + rnd(-5, 5), y: rnd(y1, y0), vx: dir * rnd(10, 150) + rnd(-60, 60), vy: -rnd(40, 260), rot: 0, vr: rnd(-14, 14), life: rnd(3, 6), stone: 1, hh: 1, sz: 3 + (i % 3), c: T.ramp[5 + (i & 1)], c2: T.ramp[8], c3: T.ramp[3] }); }
function hitProp(p, d, dir, heavy) { p.hp -= d; p.sh = 0.18; noise(0.1, 700, 0.35); rubble(p.x, GY - 2, GY - p.h, 3 + (heavy ? 4 : 0), dir); sparks(p.x, GY - p.h * 0.5, 3, T.ramp[10]); shake = max(shake, 2); if (p.hp <= 0) breakProp(p, dir); }
function breakProp(p, dir) { p.dead = 1; const big = p.type === 'pillar' || p.type === 'statue'; rubble(p.x, GY - 2, GY - p.h, big ? 28 : 10, dir); dust(p.x, big ? 14 : 6); shake = max(shake, big ? 9 : 3); if (big) { sfx.boom(); quake(p.x, 0.6); } else noise(0.25, 400, 0.5);
  for (let i = 0; i < (big ? 14 : 5); i++) { hc.fillStyle = T.ramp[4 + floor(random() * 3)]; hc.fillRect(round(p.x + rnd(-18, 18)), GY - 1 - floor(random() * 2), 2 + floor(random() * 3), 2); }
  if (!big) for (let i = 0; i < 2; i++) souls.push({ x: p.x, y: GY - p.h / 2, vx: rnd(-60, 60), vy: -rnd(40, 120), t: 0 });
  if (p.type === 'pillar') for (const e of ens) if (!e.dead && e.st !== 'spawn' && abs(e.x - p.x) < 40) damage(e, 5, sign(e.x - p.x) || 1, true);
  if (p.type === 'coffin' && lock && random() < 0.3) spawn('husk', p.x); }
function mkHero(i) { const h = { id: i, km: KM[twoP ? i + 1 : 0], x: 70 - i * 24, y: GY, vx: 0, vy: 0, face: 1, st: 'idle', t: 0, hp: 100, hpLag: 100, stam: 100, rage: 0, wrath: 0, mana: 100, inv: 0, combo: 0, buf: 0, did: false, sw: 0, ph: 0, stream: 0, onG: true,
  pg: PROG[i] || (PROG[i] = mkProg()), chain: 0, chainT: 0, chainPop: 0, wardT: 0, skT: 0, skill: '', xpPop: 0, lvlT: 0, gry: 0, wrathMax: 0 }; applyStats(h); h.hp = h.hpLag = h.mhp; h.mana = h.mmana; return h; }
function startAct(i, fresh, again) {
  const retry = !!again && !!T && i === act || !!fresh && state === 'play' && !!T && i === act && heroes.length > 0 && !alive().length, ck = retry ? ckZ : 0; ckZ = ck; banQ = null;
  clearTimeout(talkTm); clearTimeout(endTm); dlgQ = []; dlgDone = null; $('dlg').classList.add('hide'); hs = slow = shake = flash = 0; zoom = 1;
  buildAct(i); if (T) T._bossDone = false; ens = []; parts = []; bursts = []; arcs = []; gibs = []; shots = []; souls = []; lock = null; zoneI = 0; waveI = 0; gateOpen = false; bossRef = null; $('boss').classList.add('hide');
  fxRings = []; fxNums = []; gmarks = []; ufx = []; fxQ = []; sheets = []; drips = []; crkN = 0; poolN = 0; soakD = new Uint8Array(L + 2); hazards = []; holyZ = []; bloodPools = []; finT = cineT = hurtT = bossDie = chromaT = kickX = kickY = 0; charUI = null; bossLag = 1;
  fires = []; { const old = heroes; heroes = []; for (let i = 0; i < (twoP ? 2 : 1); i++) { const n = mkHero(i); applyStats(n); n.hp = n.mhp; /* the class is only known once the hero select wrapper has set n.id: work the stats out again so max health matches the class */ if (!fresh && old[i]) { n.hp = min(n.mhp, max(0, old[i].hp) + 40); n.rage = old[i].rage; } n.hpLag = n.hp; heroes.push(n); } H0 = heroes[0]; if (heroes[1] && abs(heroes[1].x - heroes[0].x) < 20) heroes[1].x = heroes[0].x + 26; } camX = 0; state = 'play'; deadT = 0;
  if (ck > 0 && T.zones && T.zones[ck - 1]) { /* rise where the last cleared fight was: the zones before it stay cleared, the one ahead (or the boss door) is still to come */ const zx = T.zones[ck - 1].x; zoneI = min(ck, T.zones.length); if (zoneI >= T.zones.length) gateOpen = true; heroes.forEach((n, k) => { n.x = zx - 14 + k * 28; n.y = GY; n.inv = 1.5; }); camX = clamp(zx - W / 2, 0, max(0, L - W)); }
  npc = { x: ck > 0 && T.zones[ck - 1] ? T.zones[ck - 1].x - 70 : 150, a: 0, leave: false }; if (!retry) { banner(T.name, T.sub); sfx.bell(); } amb(i); talkTm = setTimeout(() => { if (state === 'play' && alive().length) say(T.talk, () => { if (npc) npc.leave = true; }); }, 1500);
}
function banner(a, b) { if (dlgQ.length || state === 'card' || charUI) { banQ = [a, b]; return; } const e = $('ban'), s = e.style; e.innerHTML = a + (b ? '<small>' + b + '</small>' : ''); s.transition = 'none'; s.letterSpacing = '.95em'; s.filter = 'blur(5px)'; s.opacity = 0; s.textShadow = '0 0 22px #a0100c,0 0 4px #000,0 2px 0 #000'; void e.offsetWidth;
  s.transition = 'opacity .7s, letter-spacing 3.4s cubic-bezier(.1,.7,.2,1), filter .9s'; s.letterSpacing = '.4em'; s.filter = 'none'; s.opacity = 1; clearTimeout(banT); banT = setTimeout(() => { s.opacity = 0; }, 3200); }
function card(title, text, next) { state = 'card'; const c = $('card'); c.querySelector('h2').textContent = title; c.querySelector('p').textContent = text; clearTimeout(cardTm); c.classList.remove('hide'); c.style.opacity = 1; cardNext = next; cardT0 = performance.now(); }
function say(lines, done) { if (allDead()) return; if (lines && lines.length) { const be = $('ban'); if (be) { be.style.transition = 'none'; be.style.opacity = 0; be.innerHTML = ''; } } charUI = null; dlgQ = lines.slice(); dlgDone = done; dlgT = 0; $('dlg').classList.remove('hide'); showDlg(); }
/* no dialogue may open or stay open while every hero lies dead: the death state wins, and Enter then means rise */
const allDead = () => state === 'play' && heroes.length > 0 && !alive().length;
function dlgDrop() { if (!dlgQ.length && !dlgDone) return; dlgQ = []; dlgDone = null; const d = $('dlg'); if (d) d.classList.add('hide'); }
function showDlg() { const d = $('dlg'); d.querySelector('b').textContent = dlgQ[0][0]; d.querySelector('span').textContent = ''; dlgT = 0; }
function advance() {
  if (state === 'title') { audio(); PROG = [mkProg(), mkProg()]; for (const id of ['title', 'sub', 'start', 'keys']) $(id).classList.add('hide'); card('ASKFALL', ACTS[0].card, () => startAct(0, true)); return; }
  if (state === 'card' && performance.now() - cardT0 < 700) return; /* a key meant for the fight must not throw the card away */
  if (state === 'card' && typeof WHD_READY === 'function' && !WHD_READY()) return; /* the hi-res world behind the card is still being built */
  if (state === 'card' && typeof E3D_READY === 'function' && !E3D_READY() && performance.now() - cardT0 < 6000) return; /* the first wave's smooth enemies are still being baked */
  if (state === 'card') { const c = $('card'), n = cardNext; cardNext = null; c.style.opacity = 0; clearTimeout(cardTm); cardTm = setTimeout(() => c.classList.add('hide'), 900); if (n) n(); return; }
  if (allDead()) { dlgDrop(); if (deadT > 1.2) startAct(act, true, true); return; }
  if (dlgQ.length) { const full = dlgQ[0][1]; if (dlgT * 46 < full.length) { dlgT = 99; $('dlg').querySelector('span').textContent = full; return; } /* a skipped line is written out whole at once */ dlgQ.shift(); if (dlgQ.length) showDlg(); else { $('dlg').classList.add('hide'); const f = dlgDone; dlgDone = null; if (f) f(); } return; }
  if (state === 'play' && !alive().length && deadT > 1.2) startAct(act, true, true);
}
addEventListener('keydown', e => { if (['Space', 'ArrowUp', 'ArrowDown', 'Tab', 'Backspace'].includes(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; audio();
  if (charUI) { charKey(e.code); return; }
  if ((e.code === 'Tab' || e.code === 'Backspace') && state === 'play' && !dlgQ.length && alive().length) { const i = e.code === 'Backspace' && twoP ? 1 : 0; if (heroes[i]) { charUI = { p: i, c: 0, r: 0 }; sfx.ui(); for (const k in keys) keys[k] = false; } return; }
  if (e.code === 'Enter') { if (state === 'title') twoP = false; advance(); } if (e.code === 'Digit2' && state === 'title') { twoP = true; advance(); } press(e.code); });
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
cv.addEventListener('pointerdown', () => { audio(); if (charUI) return; if (state !== 'play' || dlgQ.length || !alive().length) advance(); else press('KeyJ'); });
$('keys').innerHTML += '<br>O / P förmågor ur talangträdet &nbsp;·&nbsp; TAB egenskaper och talanger &nbsp;·&nbsp; Spelare 2: B / V och backsteg';
/* particles: g gravity, s size, add additive, stick paints the floor, wl seconds until it splats on the wall behind, tr streak, a alpha, dr drag */
const part = (x, y, vx, vy, life, c, o = {}) => { if (parts.length < 1300) parts.push({ x, y, vx, vy, life, max: life, c, g: o.g ?? 0, s: o.s || 1, add: o.add || 0, stick: o.stick || 0, fall: o.fall || 0, wl: o.wl || 0, tr: o.tr || 0, a: o.a || 1, dr: o.dr || 0, dc: o.dc, cl: o.cl || 0 }); };
function blood(x, y, dir, n, pw = 1, B = RED3) { const a = dir > 0 ? -0.55 : dir < 0 ? PI + 0.55 : -PI / 2; spurt(x, y, a, min(26, n * 0.45), pw, B); if (n >= 30) { fxSheet(x, y, a, 20, B); spurt(x, y, a - (dir < 0 ? -0.5 : 0.5), min(12, n * 0.15), pw * 0.8, B); } }
function soakAt(x, a) { for (let px = max(0, round(x - 28)); px < min(L, x + 28); px++) { const k = 1 - abs(px - x) / 28; soak[px] += a * k * (0.5 + hash(px, 2)); const v = soak[px]; if (v < 0.25) continue; hc.fillStyle = '#ff3a3a'; hc.fillRect(px, GY, 1, 1); hc.fillStyle = '#c8141e'; hc.fillRect(px, GY + 1, 1, min(2, 1 + floor(v)));
    if (hash(px, 7) < 0.3 && !(soakD[px] > 0)) { const d = min(12, floor(v * 5 * (0.4 + hash(px, 8)))); if (d > 2) { soakD[px] = d; dripAdd(px, GY + 2, d); } } } }
function gore(x, y, n) { soakAt(x, n / 14); for (let i = 0; i < n; i++) { const px = round(x + rnd(-26, 26)), py = round(y - rnd(0, 46)); if (py >= GY || py < topEdge[clamp(px, 0, L - 1)]) continue; hc.fillStyle = random() < 0.5 ? '#7a0c14' : '#b01420'; hc.fillRect(px, py, 1 + (random() < 0.4), 1 + (random() < 0.3)); if (random() < 0.35) dripAdd(px, py + 1, min(GY - py - 1, 2 + floor(random() * 10)), '#5a0810', '#b01420'); }
  for (let i = 0; i < n / 2; i++) { hc.fillStyle = random() < 0.5 ? '#8a0e16' : '#c01a22'; hc.fillRect(round(x + rnd(-30, 30)), GY + floor(random() * 3), 2 + floor(random() * 6), 1); } }
function sparks(x, y, n, c = '#ffe6ae') { for (let i = 0; i < n; i++) { const a = random() * PI * 2, v = rnd(50, 220); part(x, y, cos(a) * v, sin(a) * v, rnd(0.15, 0.4), i % 3 ? c : '#ffffff', { add: 1, g: 200, tr: 1 }); } }
function sparksDir(x, y, dir, n, c = '#ffe6ae') { for (let i = 0; i < n; i++) { const a = rnd(-0.9, 0.5), v = rnd(90, 320); part(x, y, dir * cos(a) * v, sin(a) * v, rnd(0.12, 0.35), i % 3 ? c : '#ffffff', { add: 1, g: 260, tr: 1 }); } }
/* blood as a drawn spurt: a tight fan thrown along one direction with graded speed, so it leaves as one arc, stretches, breaks into drops and falls.
   Nothing random: the same blow always throws the same shape. Amount follows BLOODQ (1 full, 0.5 reduced, 0 off; set by the settings panel). */
function spurt(x, y, a, n, pw, B = RED3) { const q = typeof BLOODQ === 'number' ? BLOODQ : 1; n = round(n * q); for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 1, an = a + (t - 0.5) * 0.24 + [0.03, -0.025, 0.012][i % 3], v = (140 + 200 * t) * pw; part(x, y, cos(an) * v, sin(an) * v - 50 * pw, 0.55 + 0.5 * t, i % 3 ? B[1] : B[0], { g: 520, stick: 1, s: i % 4 === 0 ? 2 : 1, cl: i % 3 === 1 ? 1 : 0, tr: i % 3 === 1 ? 0 : 1, wl: i % 6 === 0 ? 0.2 : 0, dc: B[2] }); } }
function dust(x, n) { for (let i = 0; i < n; i++) part(x + rnd(-6, 6), GY - 1, rnd(-50, 50), -rnd(5, 40), rnd(0.3, 0.7), T.ramp[4 + floor(random() * 2)], { s: 2 }); for (let i = 0; i < n / 3; i++) part(x + rnd(-8, 8), GY - 3, rnd(-28, 28), -rnd(4, 18), rnd(0.6, 1.1), T.ramp[5], { s: 3, a: 0.45, dr: 1.5 }); }
/* ---------- the impact kit: every mark is a drawn shape of five frames, each held three game frames. Nothing here is random. ----------
   star(): a burst of the given tone (3 = the paladin's gold cross flare, anything else = rising flame tongues); one per place and moment.
   shockRing(): one ring per place and moment, eight broken segments that open. impact(): one small mark. All local and visual. */
const FXW = [['#16041f', '#5a1470', '#e02a6a', '#ffb0d0'], ['#2a0804', '#c8280e', '#ff7a3a', '#ffe6ae'], ['#1a0408', '#5a0810', '#b01420', '#ff5a4a'], ['#3a2408', '#c88a1c', '#ffd870', '#fff6d0']];
let fxQ = [], sheets = [], drips = [], hitMelee = false, killHold = 0, crkN = 0, poolN = 0;
const netG = () => typeof netGuest === 'function' && netGuest();
/* the world answers a heavy blow (js/world.js wQuake: cracks, shaken cages, falling ice). It changes the world, so never on an online guest. */
function quake(x, p) { if (typeof wQuake === 'function' && !netG() && state === 'play') try { wQuake(x, p); } catch (e) { } }
function star(x, y, r, col = 0) { if (!(r > 0)) return; for (const b of bursts) if (!b.k && b.max - b.life < 0.07 && abs(b.x - x) < 26 && abs(b.y - y) < 26) { if (r > b.r) { b.r = r; b.col = col; } return; } if (bursts.length > 40) bursts.shift(); bursts.push({ x, y, r, life: 0.5, max: 0.5, seed: 0, col }); if (y > GY - 9 && r >= 46 && T && state === 'play') { fxCrack(x); rubble(x, GY - 1, GY - 6, r > 100 ? 5 : 3, 0); } }
function fxMark(k, x, y, a, sz, col, n) { for (const b of bursts) if (b.k === k && b.max - b.life < 0.05 && abs(b.x - x) < 12 && abs(b.y - y) < 12) { if (sz > b.sz) { b.sz = sz; b.r = sz * 2.5; b.a = a; } return; } if (bursts.length > 40) bursts.shift(); bursts.push({ x, y, r: sz * 2.5, sz, k, a, n, life: 0.3, max: 0.3, seed: 0, col }); }
function fxSheet(x, y, a, sz, B) { if (typeof BLOODQ === 'number' && BLOODQ <= 0) return; if (sheets.length > 16) sheets.shift(); sheets.push({ x, y, r: 0, sz: round(sz * (typeof BLOODQ === 'number' && BLOODQ < 1 ? 0.7 : 1)), k: 'b', a, n: 3, sp: 0.45, C: [fxDark(B[2]), B[2], B[0], B[1]], life: 0.3, max: 0.3 }); }
function shockRing(x, y, r, col = 0, life = 0.42, flat = 0.28) { for (const q of fxRings) if (q.max - q.life < 0.1 && abs(q.x - x) < 44 && abs(q.y - y) < 30) { if (r > q.r) { q.r = r; q.col = col; q.flat = flat; if (life > q.max) { q.life += life - q.max; q.max = life; } } return; } if (fxRings.length < 24) fxRings.push({ x, y, r, col, life, max: life, flat }); }
function impact(x, y, r, col = 0) { fxMark(col === 3 ? 'p' : 'w', x, y, -PI / 2, clamp(round(r * 0.8), 8, 26), col); }
/* effects that must wait until a stop has let go (the hit moment itself shows only the cut line): plain records, played by update() */
function fxDo(f, a) { if (f === 'mark') fxMark(a[0], a[1], a[2], a[3], a[4], a[5], a[6]); else if (f === 'spurt') spurt(a[0], a[1], a[2], a[3], a[4], a[5]); else if (f === 'sheet') fxSheet(a[0], a[1], a[2], a[3], a[4]); else if (f === 'sparks') sparksDir(a[0], a[1], a[2], a[3]); else if (f === 'ring') shockRing(a[0], a[1], a[2], a[3], a[4]); else if (f === 'gore') gore(a[0], a[1], a[2]); else if (f === 'soak') soakAt(a[0], a[1]); else if (f === 'pool') { if (bloodPools.length < 30 && poolN++ < 70) bloodPools.push({ x: a[0], w: 0, tw: a[1], t: 0 }); }
  else if (f === 'souls') { for (let i = 0; i < a[2]; i++) souls.push({ x: a[0], y: a[1], vx: (i % 2 ? 1 : -1) * (30 + i * 17 % 60), vy: -(50 + i * 29 % 100), t: 0 }); } else if (f === 'drip') dripAdd(a[0], a[1], a[2], a[3], a[4]);
  else if (f === 'embers') { for (let i = 0; i < a[3]; i++) part(a[0], a[1], a[2] * (30 + i * 27 % 130), -(30 + i * 41 % 130), 0.35 + (i % 3) * 0.12, i % 2 ? '#e02a6a' : '#ffb0d0', { add: 1, g: 120, tr: 1 }); } }
function fxLater(dl, f, a) { if (!(dl > 0.001)) fxDo(f, a); else if (fxQ.length < 160) fxQ.push({ dl, f, a }); }
/* a crack baked into the floor where something heavy struck it */
function fxCrack(x) { x = round(x); if (!T || typeof hc === 'undefined' || !hc || x < 8 || x > L - 8 || crkN++ > 60) return; const m = x & 1 ? -1 : 1; hc.fillStyle = T.ramp[1]; for (const [dx, dy, w, h] of [[0, 0, 1, 3], [-1, 2, 1, 2], [-2, 4, 1, 2], [1, 1, 2, 1], [3, 2, 1, 2], [4, 4, 2, 1], [-3, 0, 2, 1], [-5, 1, 2, 1], [-6, 2, 1, 1], [5, 0, 2, 1]]) hc.fillRect(x + (m > 0 ? dx : -dx - w + 1), GY + dy, w, h); hc.fillStyle = T.ramp[7]; hc.fillRect(x + m, GY, 1, 1); hc.fillRect(x - 2 * m, GY + 1, 1, 1); }
/* a drip that grows: one pixel at a time down a wall or the face of the ground, a bright bead leading */
function dripAdd(x, y, len, c, hcol) { len = min(14, round(len), GY + 4 - round(y)); /* blood lies on the floor edge and soaks at most three rows into it */ if (len < 2 || drips.length > 90) return; drips.push({ x: round(x), y: round(y), len, n: 0, t: 0, c: c || '#8a0e16', h: hcol || '#e02a2a' }); }
function poolDraw(bp, dry) { const w = round(bp.w), x0 = round(bp.x - w / 2), C = dry ? ['#30050a', '#4a0810', '#6a0c14'] : ['#5a0810', '#b01420', '#ff5a4a']; if (w < 2) return; hc.fillStyle = C[0]; hc.fillRect(x0, GY, w, 1); if (w > 6) hc.fillRect(x0 + 2, GY + 1, w - 4, 1); hc.fillStyle = C[1]; hc.fillRect(x0 + 1, GY, w - 2, 1); if (w > 8) { hc.fillStyle = C[2]; hc.fillRect(x0 + (w >> 2), GY, max(2, w >> 3), 1); } }
/* damage numbers. A hit's number is born beyond the victim on the far side from the attacker, flies out along the blow and stops;
   hits on the same enemy within 0.6 s add into that one number, which pops again (local and visual; js/hud.js draws them) */
const numOf = new WeakMap();
function hitNum(e, d, dir, crit, heavy) { const v = max(1, round(d * 10)), c = crit ? '#ffe08a' : heavy ? '#ffffff' : '#e8d8c8', big = !!(crit || heavy); let n = numOf.get(e);
  if (n && n.life > 0 && time - n.t1 < 0.6 && fxNums.indexOf(n) >= 0) { n.sum += v; n.v = String(n.sum); n._s = undefined; if (big) n.big = true; if (crit) n.c = c; n.max = n.big ? 0.65 : 0.4; n.life = n.max; n.t1 = time; n.vx = (dir || 0) * 40; n.vy = -30; return; }
  if (fxNums.length > 40) fxNums.shift(); n = { x: e.x + (dir || 0) * (e.w + 10), y: e.y - e.h * 0.8, vx: (dir || 0) * 150, vy: -60, v: String(v), sum: v, c, big, life: big ? 0.65 : 0.4, max: big ? 0.65 : 0.4, fly: 1, t1: time }; fxNums.push(n); numOf.set(e, n); }
let numT = -9, numX = 0, numN = 0;
function dmgNum(x, y, v, c, big) { if (fxNums.length > 40) fxNums.shift(); if (time - numT < 0.12 && abs(x - numX) < 30) y -= ++numN * 12; else numN = 0; numT = time; numX = x; /* numbers born together are stacked upward, not printed on top of each other */ fxNums.push({ x: x + rnd(-5, 5), y, vx: rnd(-14, 14), vy: big ? -70 : -48, v, c, big, life: big ? 1 : 0.75, max: big ? 1 : 0.75 }); }
function quakeAt(x, r) { for (const q of heroes) if (q.st !== 'dead' && q.y < GY - 20 && q.onG && abs(q.x - x) < r) { q.drop = 0.45; q.onG = false; q.vy = -150; q.vx += (sign(q.x - x) || 1) * 70; for (let i = 0; i < 8; i++) part(q.x + rnd(-14, 14), q.y + 2, rnd(-30, 30), rnd(10, 60), rnd(0.4, 0.8), T.ramp[6], { g: 400, s: 2 }); } }
function setSt(s) { const h = H0; h.st = s; h.t = 0; h.did = false; h.rel = null; h.hv = ''; h.hitOk = 0; if (s !== 'heavy') h.cl = 0; if (s === 'hurt' || s === 'dead') h.guard = 0; }
function press(code) {
  if (state !== 'play' || dlgQ.length || charUI) return;
  for (const hh of heroes) pressHero(hh, code, false); }
/* one press on one hero. A press the hero's state refuses (mid-swing, staggered, in the air, a skill still running) is remembered in hh.qk for QBUF seconds
   and played by update() the moment it is allowed, so no input is dropped. Returns true when the press took effect. */
const QBUF = 0.18;
function pressHero(hh, code, re) { H0 = hh; const km = hh.km, free = hh.st === 'idle' || hh.st === 'run'; if (hh.st === 'dead') return false;
  const sk = code === km.sk1 ? 0 : code === km.sk2 ? 1 : -1, act = sk >= 0 || code === km.atk || code === km.heavy || code === km.roll || code === km.cast || code === km.burst || km.jump.includes(code);
  const keep = () => { if (!re && act) { hh.qk = code; hh.qT = QBUF; } return false; };
  if (hh.hsT > 0) return keep(); /* a press made during his own hit stop is kept and played when it lets go */
  if (sk >= 0) { const k = SKILLS[hh.id] && SKILLS[hh.id][sk]; if (!k || !has(hh, k)) return false; if (!free) return keep(); useSkill(hh, sk); hh.qT = 0; return true; }
  if (hh.st === 'skill') return keep();
  /* a heavy that is still charging may be abandoned with a roll (the stamina already paid for it is lost) */
  if (code === km.roll && hh.st === 'heavy' && hh.rel == null && hh.t > 0.1 && hh.onG && hh.stam >= 22) setSt('idle');
  /* coyote time: for a tenth of a second after walking off an edge a jump still counts as taken from the ground */
  const coy = km.jump.includes(code) && free && !hh.onG && !hh.jumps && (hh.air || 0) < 0.1 && hh.vy >= 0 && !(hh.drop > 0); if (coy) hh.onG = true;
  const s0 = hh.stam, st0 = hh.st, sw0 = hh.sw, vy0 = hh.vy, j0 = hh.jumps; press1(code); if (coy && hh.vy >= 0) hh.onG = false; if (hh.st === 'roll' && st0 !== 'roll' && s0 > hh.stam) hh.stam = min(100, hh.stam + (s0 - hh.stam) * (1 - (hh.rollM || 1)));
  const took = hh.st !== st0 || hh.sw !== sw0 || hh.vy !== vy0 || hh.jumps !== j0 || hh.st === 'atk' && hh.buf > 0 && (code === km.atk || code === km.heavy);
  if (took) { if (act) hh.qT = 0; return true; } return keep(); }
/* M: the strike's own feel (hs hit-stop, sk shake, kx kick, kb knockback, up launch, rg rune gain, cut slash angle, stag) */
let hitM = null;
function heroHit(range, dmg, heavy, M) { const h = H0, wr = h.wrath > 0; let any = false; for (const e of ens) { if (e.dead || e.st === 'spawn' || e.hitId === h.sw) continue; const dx = (e.x - h.x) * h.face; if (dx > -12 - e.w && dx < range + e.w && abs((e.y - e.h / 2) - (h.y - 18)) < 34 + e.h / 2) { e.hitId = h.sw; any = true;
      let d = dmg * (h.dmgM || 1) * (wr ? (h.id ? 1.5 : 2) : 1), crit = false; if (heavy && has(h, 'tyngd')) d *= 1.35; if (has(h, 'skarp') && random() < 0.25) { d *= 2; crit = true; } if (heavy && has(h, 'bodel') && e.type !== 'boss' && e.hp - d < e.max * 0.25) { d = max(d, e.hp + 1); crit = true; }
      critF = crit; hitM = M || null; hitMelee = true; damage(e, d, h.face, heavy); hitM = null; hitMelee = false; if (has(h, 'blod') && h.st !== 'dead') h.hp = min(h.mhp, h.hp + 1); } }
  for (const p of props) { if (p.dead || p.hitId === h.sw) continue; const dx = (p.x - h.x) * h.face; if (dx > -10 && dx < range + p.w && h.y > GY - p.h - 30) { p.hitId = h.sw; any = true; hitProp(p, dmg, h.face, heavy); } } return any; }
function damage(e, d, dir, heavy) {
  const D = EDEF[e.type], hx = e.x - dir * 3, hy = e.y - e.h * 0.55, h = H0, crit = critF, B = BLD[e.type] || RED3, wr = h.wrath > 0, hc2 = h.id ? 3 : 0, M = hitM, melee = hitMelee; critF = false; hitM = null; hitMelee = false; if (e.dead) return;
  if (e.inv > 0) { sparks(hx, hy, 4, '#ffffff'); return; }
  if (e.elite === 'skold' && !heavy) { d *= 0.5; sparks(hx, hy, 6, '#e8d090'); }
  if (e.type === 'lancer' && !heavy && e.face === -dir && (e.st === 'walk' || e.st === 'rec')) { sparks(hx, hy, 12); impact(hx, hy, 12, 3); sfx.clang(); e.vx = dir * 60; if (melee) h.hsT = max(h.hsT || 0, 0.05); h.vx = -dir * 80; shake = max(shake, 2); kickX -= dir * 2; dmgNum(hx, hy - 12, 'PARERAD', '#b8b6d0'); return; }
  /* THE HIT MOMENT. While the stop holds, nothing is drawn in front of the victim but the cut line; when it lets go: one impact mark in the
     striker's own shape, blood from the cut along the blow, and on a heavy blow one ring and a few sparks. Never a star, never two rings.
     The stop belongs to the two who met (h.hsT on the striker if he struck by hand, e.hsT on a victim that staggers): the rest of the world goes on. */
  const quiet = !dir && !heavy; let stop = quiet ? 0 : (M ? max(M.hs, crit ? 0.09 : 0) : heavy ? 0.12 : crit ? 0.09 : 0.055) + (wr && !(M && M.hs < 0.03) ? 0.025 : 0), tier = heavy ? 2 : crit || M && M.fin ? 1 : 0, pz = e.pz != null && abs(time - e.pz) < 0.05 && e.st !== 'hurt';
  const cutA = M && M.cut != null ? (dir > 0 ? M.cut : PI - M.cut) : (dir > 0 ? 0 : PI) + dir * [-0.55, 0.4, -0.15][(h.sw || 0) % 3], sa = cos(cutA) * dir < 0 ? cutA + PI : cutA;
  e.hp -= d; e.flash = heavy ? 0.09 : 0.06; e.hitN = (e.hitN | 0) + 1; e.hitF = max(heavy ? 0.14 : 0.07, stop + 0.03); e.hitD = dir; e.hitW = heavy ? (wr || crit ? 3 : 2) : crit ? 2 : 1; /* plain data for the creature drawing: impact frame and held pose */
  e.cutA = cutA; e.blunt = h.id === 1 ? 1 : 0; killHold = 0; const q0 = fxQ.length;
  if (pz) stop = min(stop, 0.03);
  if (!quiet) { const big = stop >= 0.03 && !pz;
    arcs.push({ cut: 1, own: e, x: hx, y: hy, a: cutA, hold: stop, life: stop + (heavy ? 0.12 : 0.08), max: stop + (heavy ? 0.12 : 0.08), len: M ? 14 + M.sk * 2.6 : heavy ? 34 : 18, uc: h.id ? '#c88a1c' : '#e02a6a' });
    fxLater(stop, 'mark', [h.id ? 'p' : 'w', hx, hy, sa, big ? [10, 18, 26][tier] : 8, hc2]);
    fxLater(stop, 'spurt', [hx, hy, sa, (heavy ? 12 : big ? 5 : 2) * (wr ? 1.3 : 1), heavy ? 1.1 : 0.8, B]);
    if (heavy && !pz) { fxLater(stop, 'sparks', [hx, hy, dir, 4]); if (e.y >= GY - 2) fxLater(stop, 'ring', [e.x, GY - 1, 30, hc2, 0.36]); chromaT = max(chromaT, 0.1); if (melee && ufx.length < 40) ufx.push({ k: 'spd', x: hx, y: hy, d: dir, c: hc2, life: 0.17, max: 0.17 }); }
    if (!BLD[e.type] && big) fxLater(stop, 'gore', [e.x + dir * 14, e.y, heavy ? 8 : 3]);
    if (wr && big) fxLater(stop, 'embers', [hx, hy, dir, 4]);
    if (melee && big) h.hsT = max(h.hsT || 0, stop); killHold = big ? stop : 0; }
  shake = max(shake, quiet ? 0 : (M ? M.sk : heavy ? 7 : 3) + (wr ? 2 : 0)); kickX += dir * (M ? M.kx : heavy ? 5 : 2) * (wr ? 1.5 : 1); if (heavy) kickY += wr ? 3 : 2;
  if (!quiet) { sfx.hit(); if (heavy || crit) sfx.heavy(); if ((e.hitN & 1) === 0) sfx.squelch(); }
  hitNum(e, d, dir, crit, heavy);
  h.chain = (h.chain || 0) + 1; h.chainT = 2.8; h.chainPop = 1; h.rage = min(100, h.rage + (M && M.rg != null ? M.rg : heavy ? 9 : 5) * (has(h, 'hunger') ? 1.6 : 1));
  if (e.type !== 'boss' && e.elite !== 'skold') { const up = M ? M.up || 0 : heavy ? 150 : 0; e.vx = dir * (M ? M.kb : heavy ? 210 : 90) / (e.type === 'brute' ? 3 : 1); if (up > 0 && !D.fly && e.type !== 'brute') e.vy = -up; if (e.type !== 'brute' || heavy || M && M.stag) { e.st = 'hurt'; e.t = 0; if (killHold > 0) e.hsT = max(e.hsT || 0, killHold); /* the struck one is held in its pose for the stop, then thrown */ }
    /* a body sent flying takes the ones behind it along: walkers close behind a hard knockback are shoved and staggered for a moment (no damage, wind-ups are not interrupted) */
    const kb = abs(e.vx); if (kb >= 150 && e.type !== 'brute') for (const o of ens) { if (o === e || o.dead || o.st !== 'walk' && o.st !== 'mv' || o.inv > 0 || o.elite || o.boss || o.open !== undefined || o.max > 1e6 || o.type === 'boss' || o.type === 'brute' || !EDEF[o.type] || !!EDEF[o.type].fly !== !!D.fly) continue; const ddx = (o.x - e.x) * dir; if (ddx > 0 && ddx < 30 && abs(o.y - e.y) < 20) { o.vx = dir * kb * 0.6; o.st = 'hurt'; o.t = 0; o.flash = 0.06; dust(o.x, 2); } } }
  if (e.type === 'boss' && e.hp > 0) { const ph = e.hp <= e.max * 0.33 ? 3 : e.hp <= e.max * 0.66 ? 2 : 1; if (ph > (e.phase || 1)) { camPunch(e.x, e.y - e.h * 0.5, 1); e.phase = ph; e.st = 'wind'; e.t = 0; e.atk = 'roar'; e.inv = 1; e.vx = 0; } }
  if (e.elite === 'snabb' && e.hp > 0 && random() < 0.35) e.blink = 1;
  if (wr && heavy && h.id && !wrB) { wrB = true; beams.push({ x: e.x, life: 0.45, max: 0.45 }); star(e.x, GY - 6, 70, 3); shockRing(e.x, GY - 1, 50, 3, 0.35); sfx.holy(); for (const o of ens) if (o !== e && !o.dead && o.st !== 'spawn' && abs(o.x - e.x) < 46) damage(o, 3 * (h.dmgM || 1), sign(o.x - e.x) || 1, false); H0 = h; wrB = false; }
  if (e.hp <= 0) { fxQ.length = min(fxQ.length, q0); /* a killing blow shows only the kill: its own mark and spurt are dropped */ killMelee = melee; kill(e, dir, heavy); killMelee = false; }
}
let killMelee = false, lockTo = 0, lockOf = null;
/* the body cut goes through one function so it can be replayed elsewhere: cutBody(e, dir, heavy) is kill()'s picture without a striker's stop */
function cutBody(e, dir, heavy) { killMelee = false; return kill(e, dir, heavy); }
let wrB = false, gmarks = [], ufx = [];
/* comfort settings another file may set (the interface team's menu): BLOODQ 1 full, 0.5 reduced, 0 off; SHAKEQ 1 full, 0.4 reduced shake, kick and flash. Local and visual only. */
let BLOODQ = 1, SHAKEQ = 1;
/* the cut-in: for 10 to 14 frames the play field is shown at exactly twice its size (whole pixels, nearest neighbour) between the one who struck and the one
   who fell, with the letterbox. Local and visual only: camPunch(x, y, power) is the one way in (power 1 = 10 frames, 2 = 14), so it can be replayed on a guest. */
const CUT = { t0: -9, d: 0, x: 0, y: 0, ky: null }, cutC = mk(W >> 1, H >> 1), cutX = cutC.getContext('2d');
function camPunch(x, y, power) { if (time - CUT.t0 < 0.7 || !(x === x) || !(y === y) || typeof SHAKEQ === 'number' && SHAKEQ < 1) return; CUT.t0 = time; CUT.d = (power >= 2 ? 14 : 10) / 60 + 0.004; CUT.x = x; CUT.y = y; }
/* the one place game time is scaled: 0 while a stop holds the picture, 0.3 in slow motion, else 1 */
function timeScale() { return hs > 0 ? 0 : slow > 0 ? 0.3 : 1; }
/* ckZ: the checkpoint, the index of the first zone not yet cleared in this act (plain number, part of the game state). banQ: a banner waiting for dialogue to end. */
let ckZ = 0, banQ = null, cardT0 = 0; // ufx: only the speed lines behind a heavy blow now (js/hero.js draws the ultimates' big shapes itself); the list stays because other files name it
function drawTo(e) { const c = mk(170, 170), x = c.getContext('2d'), old = g, f = e.flash; g = x; e.flash = 0; try { g.save(); g.translate(85, 140); drawEnemy(e, true); g.restore(); } finally { g = old; e.flash = f; } return c; }
function mkGib(kind, e, dir, o) { gibs.push(Object.assign({ kind, sk: e.type, x: e.x + rnd(-4, 4), y: e.y - e.h * rnd(0.3, 0.9), vx: dir * rnd(20, 190) + rnd(-70, 70), vy: -rnd(140, 340), rot: rnd(0, 6), vr: rnd(-18, 18), life: 8, bl: 1, hh: 2, bc: BLD[e.type] || RED3, dl: gibDl }, o)); }
let gibDl = 0;
function kill(e, dir, heavy) {
  /* THE KILL. Frames of the stop: the body as it stood, un-flashed, one clean cut line, the pieces one pixel apart, then three. Then the blood
     leaves from the cut only, along the cut; drips grow on the ground; no star and no ring on an ordinary kill. */
  e.dead = true; e.hsT = 0; sfx.kill(); const h = H0, boss = e.type === 'boss', big = boss || e.type === 'brute', ecto = e.type === 'wraith', B = BLD[e.type] || RED3, ex = !!e.elite || boss, ang = e.cutA != null ? e.cutA : dir > 0 ? -0.5 : PI + 0.5, CB = typeof enmCutBody === 'function' ? enmCutBody(e) : null, CI = typeof enmCut === 'function' ? enmCut(e) : null, src = CB ? CB.cv : drawTo(e), SW = src.width, SH = src.height, fx0 = CB ? CB.ox : 85, fy0 = CB ? CB.oy : 140, fc = CB ? 1 : e.face, solid = !(CI ? CI.kind === 'ecto' : ecto), wet = CI ? CI.kind === 'flesh' : !ecto, blunt = !!e.blunt && solid, my = e.y - e.h / 2, xp = XPV[e.type] * (e.elite ? 3 : 1), KD = ex ? 0.05 : heavy ? 0.13 : 0.1, CY = e.y - fy0 + round(fy0 - (CI && CI.h || e.h) * (CI && CI.at && CI.at[0] || 0.5)), UC = h.id ? '#c88a1c' : '#e02a6a'; gibDl = KD; if (!blunt && solid) arcs = arcs.filter(a => !(a.cut && a.own === e)); else for (const a of arcs) if (a.cut && a.own === e) { a.hold = KD; a.life = a.max = KD + 0.1; }
  const bh = CI && CI.h || e.h, cy = round(fy0 - bh * (CI && CI.at && CI.at[0] || 0.5)); /* the cut goes through the height this kind of body splits best at */
  let cid = null; if (!blunt && solid) { try { cid = src.getContext('2d').getImageData(0, 0, SW, SH); } catch (x) { cid = null; } if (!cid || !cid.data || cid.data.length < SW * SH * 4 || typeof ImageData !== 'function') cid = null; }
  if (blunt && heavy && !ex && !EDEF[e.type].fly) { /* crushed: the hammer drives the body flat into the ground, where it stays */
    const c = mk(SW, SH), x = c.getContext('2d'), hh = fy0 - round(bh) - 8; x.imageSmoothingEnabled = false; for (let y = fy0, o = 0; y > hh; y -= 2, o++) { const sp = 3 + (o < 3 ? 2 - o : 0) + (o % 3 === 0 ? 1 : 0); /* half height, burst open down the middle: each half pushed outwards, widest at the ground */ x.drawImage(src, 0, y - 1, fx0, 1, -sp, fy0 - 1 - o, fx0, 1); x.drawImage(src, fx0, y - 1, SW - fx0, 1, fx0 + sp, fy0 - 1 - o, SW - fx0, 1); x.fillStyle = o === 0 ? (CI && CI.flesh || B)[0] : o % 2 ? (CI && CI.flesh || B)[1] : (CI && CI.flesh || B)[0]; const gw = max(0, sp - 1 - (o >> 1)); x.fillRect(fx0 - gw, fy0 - 1 - o, gw * 2, 1); } x.globalCompositeOperation = 'source-atop'; x.fillStyle = B[0]; for (let i = 0; i < 9; i++) x.fillRect(fx0 - 25 + ((i * 37) % 50), fy0 - 1 - ((i * 5) % max(2, round(bh / 3))), 2 + i % 3, 1);
    quake(e.x, 0.5); gibs.push({ cv: c, px: fx0, py: fy0, flip: fc, x: e.x, y: GY, vx: 0, vy: 0, rot: 0, vr: 0, life: 10, bl: 0, bc: B, hh: 0, land: 1, flat: 1 }); shockRing(e.x, GY - 1, 46, 3, 0.4); fxCrack(e.x); spurt(e.x, GY - 3, -0.25, 10, 0.9, CI && CI.blood || B); spurt(e.x, GY - 3, PI + 0.25, 10, 0.9, CI && CI.blood || B); dust(e.x - 10, 6); dust(e.x + 10, 6); rubble(e.x, GY - 2, GY - 10, 4, 0); kickY += 3; }
  else if (!solid) { /* a shade has no body to cut: it goes to rags below */ }
  else if (blunt || !cid) { /* thrown: the whole body leaves the ground in one piece, turns over in quarter steps and lands in a heap */
    gibs.push({ cv: src, px: fx0, py: round(fy0 - bh * 0.5), flip: fc, x: e.x, y: e.y - bh * 0.5, vx: dir * (heavy ? 300 : 210), vy: heavy ? -300 : -230, rot: 0, vr: dir * fc * 7, life: 10, bl: 1, bc: B, hh: 6, lw: 6, bnc: 0.28, dl: KD, dl0: KD, ox: 0, oy: 0 }); }
  else { /* cut: two pieces along the line of the blow (three on a heavy blow), each with a drawn cut face; the upper one slides off along the cut */
    const dxl = cos(ang) * fc, dyl = sin(ang), d = cid.data, offs = heavy || ex ? [-bh * 0.14, bh * 0.14] : [0], n = offs.length + 1, FL = CI && CI.flesh || ['#5a0810', '#b01420', '#e02a2a'], rim = hex(FL[2]), core = hex(FL[0]), bone = CI && CI.bone ? hex(CI.bone) : null, out = [], st = [];
    for (let i = 0; i < n; i++) { out.push(new ImageData(SW, SH)); st.push([0, 0, 0, SW, -1]); }
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const p = (y * SW + x) * 4; if (d[p + 3] < 128) continue; const sd = (x - fx0) * -dyl + (y - cy) * dxl, al = (x - fx0) * dxl + (y - cy) * dyl; let k = 0, m = 99; for (const o of offs) { if (sd > o) k++; m = min(m, abs(sd - o)); } const o2 = out[k].data, tw = max(7, bh * 0.26), c = abs(al) > tw ? null : m < 1.1 ? rim : m < 2.7 ? (bone && abs(al) < 2.5 ? bone : core) : null; /* the cut face is painted on the trunk only, not along a weapon that happens to lie on the line */ o2[p] = c ? c[0] : d[p]; o2[p + 1] = c ? c[1] : d[p + 1]; o2[p + 2] = c ? c[2] : d[p + 2]; o2[p + 3] = 255; const q = st[k]; q[0] += x; q[1] += y; q[2]++; if (x < q[3]) q[3] = x; if (x > q[4]) q[4] = x; }
    const up = dxl > 0 ? -1 : 1; /* which side of the line is the upper one, in the canvas of a figure that faces right */ let sdn = dyl < 0 ? -1 : 1; if (abs(dyl) < 0.05) sdn = 1; const lx = cos(ang) * sdn, ly = abs(sin(ang));
    for (let i = 0; i < n; i++) { const q = st[i]; if (q[2] < 6) continue; const c = mk(SW, SH); c.getContext('2d', { willReadFrequently: true }).putImageData(out[i], 0, 0); const px = round(q[0] / q[2]), py = round(q[1] / q[2]), top = up < 0 ? i === 0 : i === n - 1, rank = up < 0 ? i : n - 1 - i, lw = max(3, min(9, (q[4] - q[3]) >> 1));
      gibs.push({ cv: c, px, py, flip: fc, x: e.x + (px - fx0) * fc, y: e.y - fy0 + py, vx: top ? lx * 95 + dir * 50 : dir * (rank === n - 1 ? 24 : 70), vy: top ? -70 + ly * 60 : rank === n - 1 ? -30 : -150, rot: 0, vr: (top ? dir * 5 : rank === n - 1 ? dir * 2.2 : -dir * 6) * fc, life: 10, bl: wet ? 1 : 0, ecto, bc: CI && CI.blood || B, hh: lw, lw, gey: rank === n - 1 && wet ? (ex ? 1 : heavy ? 0.6 : 0.35) : 0, dl: KD, dl0: KD, ox: -dyl * fc * (i - (n - 1) / 2), oy: dxl * (i - (n - 1) / 2) }); }
    arcs.push({ cut: 1, x: e.x, y: CY, a: ang, hold: KD + (ex ? 0.15 : 0), life: KD + (ex ? 0.3 : 0.12), max: KD + (ex ? 0.3 : 0.12), len: ex ? 60 : max(22, bh * 0.8), uc: UC }); }
  /* severed parts: every kind of enemy comes apart differently */
  if (!solid || ecto) { for (let i = 0; i < 9; i++) mkGib('rag', e, dir, { gr: 0.22, vy: -rnd(40, 200), life: 5, bl: 0 }); mkGib('mask', e, dir, { vy: -rnd(240, 340), bnc: 0.5, hh: 3, bl: 0 }); }
  else if (!big) { /* the body itself is the remains now: only two scraps fly with it */ if (wet) for (let i = 0; i < 2; i++) mkGib('meat', e, dir, { bone: i === 0 }); }
  else { mkGib('head', e, dir, { y: e.y - e.h + 4, vx: dir * rnd(30, 150), vy: -rnd(270, 400) * (heavy ? 1.15 : 1), bnc: 0.55, hh: boss ? 6 : big ? 4 : 3, life: 11, sc: boss ? 2 : big ? 1.4 : 1 });
    for (let i = 0; i < (big ? 4 : 2); i++) mkGib('limb', e, dir, { len: round(6 + e.h * 0.14), bnc: 0.3 });
    for (let i = 0; i < (big ? 7 : 3); i++) mkGib('rib', e, dir, { bl: 0, bnc: 0.45, life: 6 });
    for (let i = 0; i < (big ? 12 : 5); i++) mkGib('meat', e, dir, { bone: random() < 0.5 }); }
  if (e.type === 'husk') mkGib('scy', e, dir, { bl: 0, bnc: 0.4 }); else if (e.type === 'lancer') { mkGib('spear', e, dir, { bl: 0, vr: rnd(-8, 8) }); mkGib('plate', e, dir, { bl: 0, bnc: 0.45, sc: 1.4 }); }
  else if (big) { for (let i = 0; i < (boss ? 6 : 3); i++) mkGib('plate', e, dir, { bl: 0, bnc: 0.45 }); if (boss) mkGib('crown', e, dir, { bl: 0, y: e.y - e.h, vy: -420, vx: dir * 30, bnc: 0.6, life: 14 }); }
  { const sa = cos(ang) * dir < 0 ? ang + PI : ang, BB = CI && CI.blood || B, sp = CI && CI.spill != null ? CI.spill : 1;
    if (!solid) { fxLater(KD, 'mark', [h.id ? 'p' : 'w', e.x, my, -PI / 2, h.id ? 16 : 22, h.id ? 3 : 0, 5]); fxLater(KD, 'spurt', [e.x, my, sa, 10, 1, B]); }
    else if (blunt) { fxLater(KD, 'spurt', [e.x, my, dir > 0 ? -0.45 : PI + 0.45, 12 * sp, 1, BB]); fxLater(KD, 'spurt', [e.x, e.y - 4, dir > 0 ? -0.15 : PI + 0.15, 6 * sp, 0.8, BB]); if (wet) fxLater(KD, 'sheet', [e.x, my, dir > 0 ? -0.45 : PI + 0.45, 16, BB]); }
    else { /* from the cut, along the cut: one sheet, clots behind it, a short answer the other way; a heavy blow also throws one jet straight up from the stump */
      if (wet) fxLater(KD, 'sheet', [e.x, CY, sa, big ? 30 : heavy ? 26 : 20, BB]); fxLater(KD, 'spurt', [e.x, CY, sa, (big ? 22 : 14) * sp, 1.15, BB]); fxLater(KD + 0.04, 'spurt', [e.x, CY, sa + PI, 4 * sp, 0.6, BB]); if (heavy || big) fxLater(KD + 0.06, 'spurt', [e.x, CY, -PI / 2, (big ? 12 : 7) * sp, 1.05, BB]); }
    if (big) { fxLater(KD, 'ring', [e.x, GY - 1, 60, 2, 0.5]); fxLater(KD, 'mark', ['w', e.x, my, -PI / 2, 26, 2, 5]); }
    if (!ecto) { if (big) mists.push({ x: e.x, life: 1.8, max: 1.8, r: 80 }); fxLater(KD, 'soak', [e.x, big ? 5 : 2.4]); if (wet) { fxLater(KD, 'gore', [e.x, e.y, big ? 30 : 8]); for (let i = 0; i < (big ? 5 : 3); i++) fxLater(KD + 0.15 + i * 0.12, 'drip', [e.x + [-7, 5, -2, 11, -12][i], GY + 1, [9, 12, 6, 10, 7][i]]); } fxLater(KD + 0.2, 'pool', [e.x + dir * 8, big ? 44 : 18 + (round(e.x) % 11)]); sfx.squelch(); } }
  if (!solid) for (let i = 0; i < 8; i++) part(e.x + (i * 5 % 21) - 10, e.y - (i * 13 % e.h), (i % 2 ? 1 : -1) * (10 + i * 4), -(10 + i * 8), 0.6 + (i % 3) * 0.3, i % 3 ? '#c880ff' : '#ffffff', { add: 1, s: 2, g: -20 });
  shake = max(shake, big ? 12 : 6); kickX += dir * (big ? 8 : 4); if (killMelee || ex) h.hsT = max(h.hsT || 0, KD);
  fxLater(KD + 0.1, 'souls', [e.x, my, (big ? 8 : 2) + (e.elite ? 8 : 0)]);
  if (e.elite) { fxLater(KD + 0.05, 'mark', ['w', e.x, my, -PI / 2, 30, e.elite === 'eld' ? 1 : 0, 5]); flash = max(flash, 0.3); for (const x of heroes) x.rage = min(100, x.rage + 30); if (e.elite === 'eld') for (let k = -3; k <= 3; k++) fires.push({ x: e.x + k * 13, life: 2 + random() }); }
  /* execution: elites and the boss die on a long freeze with a crossed cut */
  if (ex) { hs = max(hs, 0.15); finT = 1; chromaT = max(chromaT, 0.45); sfx.thunder(); slow = max(slow, 0.7); camPunch((h.x + e.x) / 2, (h.y - 20 + my) / 2, 2); }
  if (heavy && !boss && (has(h, 'bodel') || has(h, 'dom'))) { star(e.x, GY - 6, 90, h.id ? 3 : 0); shockRing(e.x, GY - 1, 64, h.id ? 3 : 0); sfx.boom(); for (const o of ens) if (!o.dead && o.st !== 'spawn' && abs(o.x - e.x) < 58) damage(o, 4 * (h.dmgM || 1), sign(o.x - e.x) || 1, false); }
  if (h.wrath > 0 && h.st !== 'dead') h.hp = min(h.mhp, h.hp + (h.id ? 0 : 3) + (has(h, 'vrede') ? 6 : 0));
  for (const x of heroes) x.xpGain = xp; gainXp(xp); /* the experience shows on the HUD bar (h.xpPop, h.xpGain), not as text in the field */
  const left = ens.filter(o => !o.dead).length;
  if (boss) { slow = 2.4; flash = 0.9; sfx.boom(); sfx.roar(); star(e.x, e.y - 40, 190, 1); $('boss').classList.add('hide'); for (const o of ens) if (!o.dead) { o.dead = true; star(o.x, o.y - 14, 40); } bossDie = 1.3; bossDT = 0; bossDX = e.x; hazards = []; fires = []; shots = shots.filter(s => s.mine); for (const x of heroes) if (x.st !== 'dead') x.inv = max(x.inv, 6); clearTimeout(endTm); endTm = setTimeout(bossDone, 3600); }
  else if (left === 0) { slow = max(slow, 0.9); { const zz = T.zones[zoneI]; if (!zz || !zz.w || waveI >= zz.w.length - 1) camPunch((h.x + e.x) / 2, (h.y - 20 + my) / 2, 1); } finT = max(finT, 0.8); tone(70, 30, 0.9, 0.4); noise(0.5, 200, 0.3, 0.6, 0, 60); }
}
function ending() { if (state !== 'play') return; charUI = null; say([['KLOCKAREN', 'Det är över, edsvuren. Han bad om ljus, och du gav honom det till sist.'], ['KLOCKAREN', 'Slå klockan nu. Låt Askfall höra att någon ännu står.']], () => { sfx.bell(); setTimeout(() => sfx.bell(), 1500);
  card('ASKFALL', 'Klockan slog en sista gång. Över staden bleknade den röda ringen, och för första gången på hundra nätter föll regnet rent. Tack för att du spelade.', () => { state = 'title'; parts = []; gibs = []; bursts = []; arcs = []; souls = []; fxRings = []; fxNums = []; shots = []; fxQ = []; sheets = []; ufx = []; for (const id of ['title', 'sub', 'start', 'keys']) $(id).classList.remove('hide'); }); }); }
function hurtHero(d, dir) { const h = H0; if (h.inv > 0 || h.st === 'dead') return; h.hsT = 0;
  if (h.guard > 0 && dir === -h.face) { h.guard = 0; h.inv = max(h.inv, 0.3); sfx.clang(); sparksDir(h.x + h.face * 12, h.y - 24, h.face, 10, '#ffe9a8'); impact(h.x + h.face * 12, h.y - 24, 14, 3); shake = max(shake, 3); kickX += dir * 3; h.vx = dir * 40; h.rage = min(100, h.rage + 4); h.blk = 0.3; dmgNum(h.x, h.y - 44, 'BLOCKERAD', '#ffe08a', 1); return; } // the shield bash guards its front
  if (has(h, 'varn') && h.wardT <= 0) { h.wardT = 12; h.inv = 0.6; sfx.clang(); sfx.holy(); star(h.x, h.y - 20, 56, 3); shockRing(h.x, h.y - 20, 34, 3, 0.4, 1); dmgNum(h.x, h.y - 44, 'SKYDDAD', '#ffe08a', 1); return; }
  if (has(h, 'hud')) d *= 0.75; if (h.wrath > 0 && h.id) d *= 0.6; if (!h.id && (h.st === 'atk' || h.st === 'heavy' || h.st === 'skill')) d *= 0.6; /* the warrior has no shield: he trades blows, so a hit taken in the middle of his own swing bites less */
  h.hp -= d; h.chain = 0; h.inv = 0.7; h.vx = dir * 150; h.vy = -130; h.onG = false; shake = max(shake, 7); kickX += dir * 6; hurtT = 1; flash = max(flash, 0.1); chromaT = max(chromaT, 0.22); sfx.hurt(); spurt(h.x, h.y - 22, dir > 0 ? -0.4 : PI + 0.4, 8, 0.9); impact(h.x, h.y - 22, 14, 2); dmgNum(h.x, h.y - 44, String(round(d)), '#ff5a4a', 1);
  if (has(h, 'torn')) { star(h.x, h.y - 20, 60, 3); for (const e of ens) if (!e.dead && e.st !== 'spawn' && abs(e.x - h.x) < 46) damage(e, 3, sign(e.x - h.x) || 1, false); H0 = h; }
  if (h.hp <= 0) { h.hp = 0; h.wrath = 0; setSt('dead'); blood(h.x, h.y - 20, dir, 60, 1.3); finT = max(finT, 0.8); tone(80, 30, 1.2, 0.4, 'sawtooth'); if (alive().length) banner('', 'EN EDSVUREN FÖLL'); else { slow = 1.2; banQ = null; dlgDrop(); clearTimeout(talkTm); { const be = $('ban'); if (be) { be.style.transition = 'none'; be.style.opacity = 0; be.innerHTML = ''; } } } } else { setSt('hurt'); h.hurtAt = time; h.t = 0.03; /* js/hero.js paints the struck hero white while his state clock is under 0.06: started at 0.03 and never frozen by a stop, that is two frames, not eight */ } }
function spawn(type, x) { const D = EDEF[type]; if (lock) x = clamp(x, lock[0] + 10, lock[1] - 10); const e = { type, x, y: D.fly ? GY - 34 : GY, vx: 0, vy: 0, face: x < H0.x ? 1 : -1, st: 'spawn', t: 0, hp: D.hp * (twoP ? 1.5 : 1), max: D.hp * (twoP ? 1.5 : 1), w: D.w, h: D.h, flash: 0, cd: rnd(0.2, 1.2), ph: random() * 6, atk: '',
    slot: ens.length % 2 ? 1 : -1, sp: rnd(1.5, 4), inv: 0, phase: 1, upT: 0, flee: 0, rt: rnd(0, 1) }; ens.push(e);
  for (let i = 0; i < 12; i++) part(x + rnd(-8, 8), GY, rnd(-30, 30), -rnd(30, 120), rnd(0.4, 0.9), T.ramp[6], { g: 300, s: 2 }); shockRing(x, GY - 1, 22, type === 'wraith' ? 0 : 2, 0.5); return e; }
function spawnWave() { const z = T.zones[zoneI], made = []; for (const [type, n] of z.w[waveI]) for (let i = 0; i < n; i++) { let x, tries = 0; do x = z.x + rnd(-LKW + 30, LKW - 30); while (abs(x - H0.x) < 70 && ++tries < 40); const e = spawn(type, x); made.push(e); e.t = -i * 0.25;
      if (type === 'boss') { e.x = z.x + 120; bossRef = e; bossLag = 1; e.t = -1.5; e.cd = 1; cineT = 2.6; zoom = 1.06; sfx.thunder(); sfx.roar(); lightning = 1; flash = max(flash, 0.5); shake = max(shake, 10); star(e.x, GY - 4, 160, 1); for (const k of [0.5, 0.8, 1.1]) shockRing(e.x, GY - 1, 220, 1, k); banner(bossName(), T.boss && T.boss.sub || 'DEN SOM BAD OM LJUS'); } }
  if (!z.boss && waveI === z.w.length - 1 && (act > 0 || zoneI > 0)) { const e = made.find(m => m.type !== 'wraith') || made[0], k = ['eld', 'snabb', 'skold'][floor(random() * 3)]; e.elite = k; e.hp = e.max = e.max * 2.6; for (const m of made) if (m !== e && m.type === 'husk') m.pack = k; banner('', 'ELITFLOCK: ' + AFX[k].n); sfx.bell(); } }
function bossRoar(e) { const ph = e.phase, c = ph > 2 ? 2 : 1; sfx.roar(); sfx.thunder(); shake = max(shake, 14); flash = max(flash, 0.5); chromaT = max(chromaT, 0.5); star(e.x, e.y - 40, 170, c); for (const k of [0.4, 0.6, 0.85]) shockRing(e.x, GY - 1, 240, c, k);
  for (const x of heroes) if (x.st !== 'dead') { x.vx = (sign(x.x - e.x) || 1) * 260; x.vy = -160; x.onG = false; x.drop = 0.4; }
  for (const s of [-1, 1]) shots.push({ x: e.x, y: GY - 6, vx: s * 190, vy: 0, life: 1.2, wave: 1 });
  if (ph === 2) { spawn('husk', e.x - 90); spawn('husk', e.x + 90); banner('', 'RES ER, FÖRSAMLING'); }
  else { spawn('wraith', e.x - 120); spawn('wraith', e.x + 120); banner('', 'LJUSET JAG FICK SKALL BRÄNNA ER'); if (lock) for (let x = lock[0] + 40; x < lock[1]; x += 70) hazards.push({ x: x + rnd(-10, 10), t: 0.9 + abs(x - e.x) / 300, life: 0.5 }); }
  $('boss').textContent = bossName() + (ph === 2 ? ' · VREDGAD' : ' · BRINNANDE'); }
const bossName = () => T && T.boss && T.boss.name || 'GRAVVAKTEN';
// a boss is down: the last act ends the game, any other plays the boss's closing words and opens the way east. T._bossDone keeps it from running twice
function bossDone() { if (!T || T._bossDone) return; T._bossDone = true; if (typeof ACTS === 'undefined' || act >= ACTS.length - 1) return ending(); if (state !== 'play') return; const open = () => { gateOpen = true; banner('VÄGEN ÄR FRI', 'GÅ VIDARE ÖSTERUT'); }; if (T.boss && T.boss.after) say(T.boss.after, open); else open(); }

/* ---------- update ---------- */
function update(dt) {
  if (CUT.ky != null) { kickY = CUT.ky; CUT.ky = null; }
  if (lock && lock === lockOf && lock[0] < lockTo) lock[0] = min(lockTo, lock[0] + 240 * dt);
  const rdt = slow > 0 ? dt / 0.3 : dt; /* stops and holds are counted in real time, also inside slow motion */
  for (const hh of heroes) { H0 = hh; if (hh.hsT > 0) { if (hh.st === 'dead') hh.hsT = 0; else { const h0 = hh.hsT; updHero(rdt); if (hh.hsT === h0) hh.hsT = max(0, h0 - rdt); continue; } } /* held in his pose by his own blow: his clock and motion wait, the world does not. js/hero.js updHero counts hsT down and returns early; if it does not, it is counted here */ const snap = heroes.map(x => x.hp), m0 = hh.mana, w0 = hh.wrath;
    if (hh.qT > 0) { hh.qT -= dt; if (hh.st === 'dead') hh.qT = 0; else pressHero(hh, hh.qk, true); H0 = hh; }
    if ((hh.st === 'atk' || hh.st === 'heavy') && hh.atkM > 1) hh.t += dt * (hh.atkM - 1);
    updHero(dt); H0 = hh; hh.air = hh.onG ? 0 : (hh.air || 0) + dt;
    /* attribute effects that hero.js does not know about are applied around its update */
    if (hh.st === 'burst') heroes.forEach((x, i) => { if (x.hp === 100 && snap[i] !== 100 && x.mhp > 100) x.hp = min(x.mhp, snap[i] + 30); });
    if (hh.mana >= m0 || hh.mana === 100) hh.mana = min(hh.mmana, max(hh.mana, m0 + 9 * hh.regM * dt));
    if ((hh.st === 'idle' || hh.st === 'run') && hh.spdM > 1) hh.x = clamp(hh.x + hh.vx * dt * (hh.spdM - 1), lock ? lock[0] + 12 : 14, lock ? lock[1] - 12 : L - 14);
    if (hh.st === 'burst') { if (hh.did && !hh.bfx) { hh.bfx = 1; hh.wrath = hh.wrathMax = max(hh.wrath, 7 + (has(hh, 'vrede') ? 5 : 0)); burstFx(hh); slow = max(slow, 0.35); } } else hh.bfx = 0;
    if (!(hh.wrath > 0)) { hh.wrath = 0; hh.wrathMax = 0; }
    if (hh.st === 'heavy') { if (hh.did && !hh.hfx) { hh.hfx = 1; heavyFx(hh); } } else hh.hfx = 0;
    updSkill(hh, dt);
    if (hh.gry > 0) { hh.gry -= dt; if (hh.gry <= 0) { sfx.holy(); shake = max(shake, 8); for (const e of ens) if (!e.dead && e.st !== 'spawn' && abs(e.x - hh.x) < 210) { fxMark('p', e.x, e.y - e.h * 0.5, 0, 20, 3); damage(e, 5 * hh.dmgM, sign(e.x - hh.x) || 1, true); } } }
    if (hh.chainT > 0) { hh.chainT -= dt; if (hh.chainT <= 0) hh.chain = 0; } hh.chainPop = max(0, hh.chainPop - dt * 5); hh.wardT = max(0, hh.wardT - dt); hh.lvlT = max(0, hh.lvlT - dt); hh.xpPop = max(0, hh.xpPop - dt);
    if (hh.lvlT > 0 && hh.st !== 'dead' && random() < dt * 40) part(hh.x + rnd(-10, 10), hh.y - rnd(0, 40), rnd(-8, 8), -rnd(30, 90), rnd(0.4, 0.9), random() < 0.5 ? '#ffe9a8' : '#ffc040', { add: 1 });
  }
  if (!alive().length) deadT += dt; else if (banQ && !dlgQ.length && !charUI && state === 'play') { const q = banQ; banQ = null; banner(q[0], q[1]); } H0 = alive().sort((a, b) => b.x - a.x)[0] || heroes[0]; const h = H0;
  for (const p of props) if (p.sh > 0) p.sh -= dt; updWorld(dt); for (const b of beams) b.life -= dt; beams = beams.filter(b => b.life > 0); if (random() < dt * 40) { const px = floor(camX + random() * W); if (px >= 0 && px < L && soak[px] > 0.8) part(px, GY + 4 + random() * 12, 0, 10, 1, '#e02a2a', { g: 260, fall: 1 }); } for (const m of mists) m.life -= dt; mists = mists.filter(m => m.life > 0);
  for (const f of fires) { f.life -= dt; if (random() < dt * 14) part(f.x + rnd(-5, 5), GY - 4, rnd(-8, 8), -rnd(20, 50), 0.5, '#ffb04a', { add: 1 }); for (const x of heroes) if (x.st !== 'dead' && abs(x.x - f.x) < 9 && x.y > GY - 8) { H0 = x; hurtHero(6, -x.face); } } fires = fires.filter(f => f.life > 0);
  /* No floor traps and no loose stones anywhere in the game (the player asked for them gone: they only irritate). js/world.js still lays out
     trap spots while it builds an act, and its prop placement reads them, so the list is emptied here once the act is built; both lists stay
     as empty arrays because the online snapshot names them. */
  if (traps.length) traps = []; if (rocks.length) rocks = []; H0 = h;
  if (!lock && zoneI > ckZ) ckZ = zoneI; /* the checkpoint follows the cleared zones (zoneI is shared online, so this holds on both machines) */
  const z = T.zones[zoneI];
  if (z && !lock && h.x > z.x - 30 && h.st !== 'dead') { { const lk = z.boss || z.climb ? LKB : LKW; let lo = z.x - lk; for (const x of heroes) if (x.st !== 'dead') lo = min(lo, x.x - 12); lock = [lo, z.x + lk]; lockTo = z.x - lk; lockOf = lock; /* a hero still outside is not thrown in: the left wall starts behind him and closes at 240 px/s */ } waveI = 0; if (z.boss) { say(T.boss && T.boss.intro || [['GRAVVAKTEN', 'Broder... Du skulle ha stannat i askan.'], ['GRAVVAKTEN', 'Jag bad om ljus åt dem. Det här är ljuset jag fick.']], () => { spawnWave(); $('boss').textContent = bossName(); $('boss').classList.remove('hide'); sfx.bell(); }); } else spawnWave(); }
  if (lock && !dlgQ.length && ens.length && ens.every(e => e.dead && e.t > 0.6)) { ens = []; if (++waveI < z.w.length) spawnWave(); else { lock = null; zoneI++; goT = 5; for (const x of heroes) if (x.st === 'dead' && alive().length) { x.x = alive()[0].x; x.y = GY; x.st = 'idle'; x.t = 0; x.hp = 40; x.inv = 2; star(x.x, GY - 20, 60); banner('', 'RES DIG, EDSVUREN'); } if (zoneI >= T.zones.length && !z.boss) { gateOpen = true; banner('VÄGEN ÄR FRI', 'GÅ VIDARE ÖSTERUT'); } } }
  if (gateOpen && h.x > L - 52 && state === 'play') { state = 'card'; const n = act + 1; card(ACTS[n].name, ACTS[n].card, () => startAct(n, false)); }
  if (npc) { npc.a += ((npc.leave ? 0 : 1) - npc.a) * min(1, dt * 2); if (npc.leave && npc.a < 0.02) npc = null; }
  // enemies: only atkMax of the pack may wind up at once; the others circle, flank or back off, and each kind has an answer to a hero on a platform
  let atkN = 0; for (const e of ens) if (!e.dead && e.type !== 'boss' && (e.st === 'wind' || e.st === 'strike')) atkN++;
  const atkMax = twoP ? 3 : 2;
  for (const e of ens) {
    const D = EDEF[e.type]; e.flash -= dt; if (e.hitF > 0) e.hitF = max(0, e.hitF - dt); if (e.hsT > 0 && !e.dead) { e.hsT -= rdt; continue; } e.t += dt; if (e.dead) continue; if (e.inv > 0) e.inv -= dt;
    const h = H0 = near(e), dx = h.x - e.x, ad = abs(dx), boss = e.type === 'boss', ph = e.phase || 1, fast = (boss ? [1, 1.15, 1.4][ph - 1] : 1) * (e.elite === 'snabb' ? 1.6 : 1), begin = a => { e.st = 'wind'; e.t = 0; e.atk = a; if (!boss) atkN++; };
    if (e.elite || e.pack) { const k = e.elite || e.pack; if (random() < dt * 14) part(e.x + rnd(-e.w, e.w), e.y - rnd(0, e.h), rnd(-10, 10), -rnd(20, 50), 0.5, AFX[k].p, { add: 1 }); if (e.elite === 'eld' && e.st !== 'spawn') { e.ft = (e.ft || 0) - dt; if (e.ft <= 0) { e.ft = 0.6; fires.push({ x: e.x, life: 3 }); } } }
    if (boss && ph > 1 && random() < dt * (ph > 2 ? 30 : 12)) part(e.x + rnd(-e.w, e.w), e.y - rnd(0, e.h), rnd(-14, 14), -rnd(20, 70), 0.6, ph > 2 ? '#ff5a2a' : T.ramp[10], { add: 1 });
    switch (e.st) {
      case 'spawn': if (e.t > 0.7) { e.st = 'walk'; e.t = 0; } break;
      case 'walk': { e.face = dx > 0 ? 1 : -1; e.cd -= dt; e.sp -= dt; e.upT = h.y < GY - 30 ? (e.upT || 0) + dt : 0; let want = 0, k = 1;
        if (D.fly) { want = ad > 170 ? e.face : ad < 100 ? -e.face : 0; e.y += (min(GY - 40, h.y - 26) + sin(time * 2 + e.ph) * 8 - e.y) * min(1, dt * 3); }
        else if (boss) want = ad > D.range ? e.face : 0;
        else { e.rt -= dt; if (!(e.rt > 0)) { e.rt = rnd(0.8, 1.6); let l = 0, r = 0; for (const o of ens) if (!o.dead && o !== e && !EDEF[o.type].fly && o.type !== 'boss') { if (o.x < h.x) l++; else r++; } const mine = e.x < h.x ? -1 : 1; e.slot = (mine < 0 ? l - r : r - l) >= 1 && random() < 0.6 ? -mine : mine; }
          const hold = atkN >= atkMax && e.cd <= 0.3, ddx = h.x + (e.slot || 1) * (hold ? D.range + 24 + (e.ph % 1) * 20 : D.range - 6) - e.x; want = abs(ddx) > 5 ? sign(ddx) : 0; if ((e.x < h.x ? -1 : 1) !== e.slot) k = 1.5;
          if (e.type === 'lancer' && ad < 38) want = -e.face; if (e.flee > 0) { e.flee -= dt; want = -e.face; k = 1.3; } }
        e.vx += (want * D.spd * fast * k - e.vx) * min(1, dt * 6);
        if (e.cd <= 0 && h.st !== 'dead') {
          if (boss) { let a = ''; if (e.upT > 0.5 || (ph > 1 && e.sp <= 0 && ad > 40)) { a = 'pillars'; e.sp = ph > 2 ? 3.2 : 5.5; e.upT = 0; } else if (ad > 120) a = 'leap'; else if (ad < D.range + 8) a = random() < 0.5 ? 'slam' : 'sweep'; if (a) begin(a); }
          else if (atkN < atkMax) {
            if (ad < D.range + 8 && (D.fly || abs(h.y - e.y) < 34)) begin(e.type === 'wraith' && (e.elite || random() < 0.3) ? 'volley' : '');
            else if (e.sp <= 0) { e.sp = rnd(2.2, 4.5);
              if (e.type === 'husk') { if (ad < 125 && (e.upT > 0.4 || (ad > 54 && random() < 0.5))) begin('pounce'); }
              else if (e.type === 'lancer') { if (ad > 66 && ad < 240 && (e.upT > 0.4 || random() < 0.5)) begin('throw'); }
              else if (e.type === 'brute') { if (e.upT > 0.5 && ad < 160) begin('quake'); else if (ad > 80 && ad < 230 && !e.upT) begin('charge'); } } } }
        break; }
      case 'wind': { e.vx *= 1 - min(1, dt * 10); const a = e.atk; if (a === 'roar') e.inv = 0.3;
        if (a && a !== 'slam' && a !== 'sweep' && random() < dt * 40) part(e.x + rnd(-e.w, e.w), e.y - rnd(0, e.h), rnd(-20, 20), -rnd(20, 80), 0.4, a === 'pillars' || a === 'roar' ? T.ramp[11] : '#ffd0a0', { add: 1 });
        if (e.t > (a === 'roar' ? 0.8 : a === 'pillars' ? 0.6 : D.wind / fast)) { e.st = 'strike'; e.t = 0; e.did = false;
          if (!a && e.type === 'husk') e.vx = e.face * 190; if (!a && e.type === 'lancer') e.vx = e.face * 150;
          if (a === 'leap') { e.vy = -330; e.vx = clamp(dx * 1.6, -260, 260); }
          if (a === 'pounce') { const hgt = max(26, e.y - (h.y - 16) + 20); e.vy = -sqrt(2 * 760 * hgt); e.vx = clamp(dx / (-e.vy / 760 * 1.6), -250, 250); e.face = dx > 0 ? 1 : -1; }
          noise(0.14, 900, 0.15); } break; }
      case 'strike': { const a = e.atk; let end = e.t > D.st;
        if (e.type === 'wraith') { if (!e.did) { e.did = true; const an = Math.atan2(h.y - 20 - (e.y - 18), dx); for (const o of a === 'volley' ? [-0.28, 0, 0.28] : [0]) shots.push({ x: e.x + e.face * 8, y: e.y - 18, vx: cos(an + o) * 130, vy: sin(an + o) * 130, life: 3 }); sfx.bolt(); } }
        else if (a === 'leap') { end = false; if (e.y >= GY && e.t > 0.15) { end = true; shake = 12; kickY += 6; sfx.boom(); star(e.x, GY - 4, 80, 1); shockRing(e.x, GY - 1, 110, 1, 0.5); dust(e.x, 14); quake(e.x, 1); quakeAt(e.x, 170); for (const p of props) if (!p.dead && abs(p.x - e.x) < 44) hitProp(p, 9, 1, true); for (const s of [-1, 1]) shots.push({ x: e.x, y: GY - 6, vx: s * 170, vy: 0, life: 1.1, wave: 1 }); if (abs(h.x - e.x) < 50 && h.y > GY - 20) hurtHero(D.dmg, sign(h.x - e.x) || 1);
            if (ph > 2 && !e.re) { e.re = 1; e.st = 'wind'; e.t = D.wind * 0.45; e.atk = 'leap'; break; } e.re = 0; } }
        else if (a === 'pounce') { end = false; if (!e.did && e.t > 0.08 && abs(h.x - e.x) < 15 && abs(h.y - 18 - (e.y - 14)) < 24) { e.did = true; hurtHero(D.dmg, sign(e.vx) || e.face); } if (random() < dt * 50) part(e.x, e.y - 14, 0, 0, 0.25, '#ff5a4a', { add: 1 }); if (e.y >= GY && e.t > 0.15) { end = true; dust(e.x, 5); e.vx *= 0.3; } }
        else if (a === 'charge') { end = e.t > 0.62; e.vx = e.face * 250 * fast; if (random() < dt * 40) dust(e.x - e.face * 10, 1); if (!e.did && ad < 22 && abs(h.y - e.y) < 30) { e.did = true; hurtHero(D.dmg, e.face); kickX += e.face * 5; } for (const p of props) if (!p.dead && abs(p.x - e.x) < 12) hitProp(p, 99, e.face, true); if (end) { shake = max(shake, 5); dust(e.x, 8); } }
        else if (a === 'throw') { if (!e.did && e.t > D.st * 0.4) { e.did = true; const sx0 = e.x + e.face * 10, sy0 = e.y - 26, tt = clamp(ad / 260, 0.35, 0.9); shots.push({ x: sx0, y: sy0, vx: dx / tt, vy: (h.y - 18 - sy0) / tt - 210 * tt, g: 420, life: 2.5, spear: 1 }); noise(0.16, 1200, 0.25, 0.8, 0, 2400); } }
        else if (a === 'pillars') { end = e.t > 0.5; if (!e.did) { e.did = true; sfx.bolt(); tone(200, 60, 0.6, 0.3, 'sawtooth'); for (const x of heroes) if (x.st !== 'dead') { hazards.push({ x: x.x + x.vx * 0.35, t: 0.8, life: 0.5 }); if (ph > 1) for (const o of [-56, 56]) hazards.push({ x: x.x + o, t: 1.05, life: 0.5 }); } } }
        else if (a === 'roar') { end = e.t > 0.6; if (!e.did) { e.did = true; bossRoar(e); } }
        else if (!e.did && e.t > D.st * 0.4) { e.did = true; if ((h.x - e.x) * e.face > -8 && ad < D.reach && h.y > e.y - e.h - 6) { hurtHero(D.dmg, e.face); kickX += e.face * 3; }
          if (e.type === 'brute' || a === 'slam') { shake = max(shake, 8); kickY += 4; sfx.boom(); dust(e.x + e.face * 34, 10); star(e.x + e.face * 36, GY - 4, 46, 1); shockRing(e.x + e.face * 36, GY - 1, 60, 1); quake(e.x + e.face * 36, 0.7); for (const p of props) if (!p.dead && abs(p.x - e.x - e.face * 34) < 30) hitProp(p, 9, e.face, true); shots.push({ x: e.x + e.face * 30, y: GY - 6, vx: e.face * 150, vy: 0, life: 0.9, wave: 1 }); if (a === 'slam') shots.push({ x: e.x - e.face * 20, y: GY - 6, vx: -e.face * 150, vy: 0, life: 0.9, wave: 1 }); if (a === 'quake' || a === 'slam') quakeAt(e.x + e.face * 30, 190); }
          else if (a === 'sweep' && ph > 1) shots.push({ x: e.x + e.face * 30, y: GY - 6, vx: e.face * 210, vy: 0, life: 0.8, wave: 1 });
          if (e.elite === 'skold' && e.type !== 'brute') shots.push({ x: e.x + e.face * 20, y: GY - 6, vx: e.face * 130, vy: 0, life: 0.6, wave: 1 }); }
        if (end) { e.st = 'rec'; e.t = 0; } break; }
      case 'rec': e.vx *= 1 - min(1, dt * 8); if (e.t > D.rec / fast) { e.st = 'walk'; e.t = 0; e.cd = rnd(0.3, 1.1) / fast; if (e.type === 'husk' && !e.elite && e.hp < e.max * 0.4 && random() < 0.6) e.flee = rnd(0.5, 1); if (boss && ph > 2) e.cd *= 0.5; } break;
      case 'hurt': e.vx *= 1 - min(1, dt * 6);
        if (e.blink && e.t > 0.18) { e.blink = 0; for (let i = 0; i < 14; i++) part(e.x + rnd(-6, 6), e.y - rnd(0, e.h), rnd(-20, 20), -rnd(0, 40), 0.4, '#9fe8ff', { add: 1 }); e.x = h.x - h.face * 34; e.vx = 0; e.st = 'walk'; e.t = 0; e.cd = 0.2; star(e.x, e.y - 14, 30, 0); tone(1200, 400, 0.12, 0.1, 'triangle'); }
        else if (e.t > 0.32 && (D.fly || e.y >= GY - 1 || e.t > 1.5)) { e.st = 'walk'; e.t = 0; e.cd = max(e.cd, 0.3); } break; // a launched enemy stays staggered until it lands
    }
    if (!D.fly) { e.vy += 760 * dt; e.y += e.vy * dt; if (e.y >= GY) { e.y = GY; e.vy = 0; } }
    e.x = clamp(e.x + e.vx * dt, (lock ? lock[0] : 0) + 10, (lock ? lock[1] : L) - 10);
    if (e.st !== 'spawn' && h.st !== 'roll' && abs(dx) < 12 && abs(h.y - e.y) < 20 && !D.fly) h.x -= sign(dx || 1) * -30 * dt;
  }
  if (bossRef) bossLag += (max(0, bossRef.hp / bossRef.max) - bossLag) * min(1, dt * 2.5);
  /* spirit pillars: a mark on the floor, then a column that reaches every height */
  for (const hz of hazards) { if (hz.t > 0) { hz.t -= dt; if (random() < dt * 50) part(hz.x + rnd(-7, 7), GY - 1, rnd(-6, 6), -rnd(30, 110), 0.5, T.ramp[11], { add: 1 }); if (hz.t <= 0) { noise(0.3, 300, 0.5, 0.8, 0, 1800); tone(140, 50, 0.3, 0.3, 'sawtooth'); shake = max(shake, 5); shockRing(hz.x, GY - 1, 36, 1, 0.35); } continue; }
    hz.life -= dt; if (hz.life > 0.2) for (const x of heroes) if (x.st !== 'dead' && abs(x.x - hz.x) < 11) { H0 = x; hurtHero(16, sign(x.x - hz.x) || 1); } }
  hazards = hazards.filter(hz => hz.life > 0);
  for (const zn of holyZ) { zn.life -= dt; zn.tk -= dt; if (random() < dt * 30) part(zn.x + rnd(-zn.r, zn.r), zn.y - 1, rnd(-4, 4), -rnd(20, 60), rnd(0.6, 1.2), random() < 0.5 ? '#ffe9a8' : '#ffc040', { add: 1, g: -10 });
    if (zn.tk <= 0) { zn.tk = 0.5; for (const x of heroes) if (x.st !== 'dead' && abs(x.x - zn.x) < zn.r && abs(x.y - zn.y) < 40) x.hp = min(x.mhp, x.hp + 3); for (const e of ens) if (!e.dead && e.st !== 'spawn' && abs(e.x - zn.x) < zn.r && abs(e.y - zn.y) < 50) { H0 = zn.own; damage(e, 1.2 * (zn.own.dmgM || 1), 0, false); } } }
  holyZ = holyZ.filter(zn => zn.life > 0);
  for (const s of shots) { if (s.g) s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (s.ham) { const o = s.own; s.t += dt; if (s.t > 0.42 && !s.back) { s.back = 1; s.hit = new Set(); } if (s.back) { const ddx = o.x - s.x, ddy = o.y - 24 - s.y, d = hypot(ddx, ddy) || 1; s.vx += (ddx / d * 360 - s.vx) * min(1, dt * 8); s.vy += (ddy / d * 360 - s.vy) * min(1, dt * 8); if (d < 14 || o.st === 'dead') { s.life = 0; tone(700, 500, 0.06, 0.1, 'square'); } }
      for (const e of ens) if (!e.dead && e.st !== 'spawn' && !s.hit.has(e) && abs(e.x - s.x) < e.w + 8 && s.y > e.y - e.h - 6 && s.y < e.y + 6) { s.hit.add(e); H0 = o; hitM = { hs: 0.07, sk: 5, kx: 3, kb: s.back ? 60 : 190, up: 90, rg: 6, cut: 0 }; damage(e, 4 * (o.dmgM || 1), sign(s.vx) || 1, true); hitM = null; shockRing(s.x, s.y, 26, 3, 0.2, 1); }
      for (const p of props) if (!p.dead && !s.hit.has(p) && abs(p.x - s.x) < p.w + 4 && s.y > GY - p.h) { s.hit.add(p); hitProp(p, 4, sign(s.vx) || 1, true); }
      if (random() < 0.9) part(s.x + rnd(-3, 3), s.y + rnd(-3, 3), -s.vx * 0.1, rnd(-20, 20), 0.35, random() < 0.5 ? '#ffe9a8' : '#ffc040', { add: 1 }); if (lock && !s.back && (s.x < lock[0] + 6 || s.x > lock[1] - 6)) { s.back = 1; s.hit = new Set(); } continue; }
    if (s.pw) { const o = s.own || H0, tr = abs(s.x - s.x0), fall = 1 - 0.62 * min(1, tr / s.rng), sg = sign(s.vx) || 1; s.vx *= 1 - min(1, dt * 0.9);
      for (const e of ens) if (!e.dead && e.st !== 'spawn' && !s.hit.has(e) && abs(e.x - s.x) < e.w + 9 && e.y > s.y - 40 && e.y - e.h < s.y + 8) { s.hit.add(e); H0 = o; hitM = { hs: 0.05 + 0.05 * fall, sk: 3 + 4 * fall, kx: 3, kb: 110 + 150 * fall, up: 120 + 120 * fall, rg: 4, cut: -0.5 }; damage(e, s.dmg * fall * (o.dmgM || 1) * (o.wrath > 0 ? 1.5 : 1) * (has(o, 'tyngd') ? 1.35 : 1), sg, true); hitM = null; }
      for (const p of props) if (!p.dead && !s.hit.has(p) && abs(p.x - s.x) < p.w + 6 && s.y > GY - p.h - 20) { s.hit.add(p); hitProp(p, 3, sg, true); }
      if (floor(tr / 24) > (s.pn || 0)) { s.pn = floor(tr / 24); const px = s.x - sg * 12; gmarks.push({ x: px, y: s.y + 6, life: 1.4, max: 1.4, c: 3, sp: 16 + 22 * fall }); if (gmarks.length > 40) gmarks.shift(); shake = max(shake, 2.5); for (let i = 0; i < 4; i++) part(px + rnd(-5, 5), s.y + 4, rnd(-50, 50) + sg * 40, -rnd(90, 230), rnd(0.4, 0.8), i % 2 ? T.ramp[6] : '#ffe9a8', { g: 620, s: i % 2 ? 2 : 1, add: i % 2 ? 0 : 1 }); }
      if (random() < 0.9) part(s.x + rnd(-4, 4), s.y - rnd(0, 26) * fall, -s.vx * 0.15, -rnd(10, 60), 0.3, random() < 0.5 ? '#ffffff' : '#ffd060', { add: 1 });
      if (lock && (s.x < lock[0] + 4 || s.x > lock[1] - 4)) s.life = 0; continue; }
    if (s.mine) { const o = s.own || H0, gl = has(o, 'glod'), bd = 3 * (gl ? 2.5 : 1); for (const p of props) if (!p.dead && s.life > 0 && abs(p.x - s.x) < p.w && s.y > GY - p.h) { s.life = 0; H0 = o; hitProp(p, 3, sign(s.vx), false); star(s.x, s.y, 30); }
      for (const e of ens) if (s.life > 0 && !e.dead && e.st !== 'spawn' && abs(e.x - s.x) < e.w + 4 && s.y > e.y - e.h - 4 && s.y < e.y + 4) { s.life = 0; H0 = o; H0.sw++; damage(e, bd, sign(s.vx), false); star(s.x, s.y, gl ? 60 : 34, s.holy ? 3 : gl ? 1 : 0); impact(s.x, s.y, 16, s.holy ? 3 : 0); if (gl) { shockRing(s.x, s.y, 30, 1, 0.3, 1); for (const e2 of ens) if (e2 !== e && !e2.dead && e2.st !== 'spawn' && abs(e2.x - s.x) < 34) damage(e2, 2, sign(e2.x - s.x) || 1, false); } break; }
      if (random() < 0.8) part(s.x, s.y + rnd(-2, 2), -s.vx * 0.1, rnd(-20, 20), 0.3, random() < 0.5 ? '#bff8ee' : '#3fd0c0', { add: 1 }); }
    else { for (const x of heroes) if (s.life > 0 && x.st !== 'dead' && abs(s.x - x.x) < 9 && (s.wave ? x.y > GY - 12 : abs(s.y - (x.y - 18)) < 18)) { H0 = x; hurtHero(s.wave ? 14 : s.spear ? 12 : 10, sign(s.vx) || 1); if (!s.wave) s.life = 0; }
      if (s.spear) { if (s.y >= GY - 1) { s.life = 0; sparks(s.x, GY - 2, 4); dust(s.x, 2); noise(0.06, 2000, 0.15, 2); } }
      else if (random() < 0.7) part(s.x, s.y + rnd(-3, 3), rnd(-20, 20), -rnd(10, 60), 0.35, s.wave ? T.ramp[10] : '#c880ff', { add: 1 }); }
    if (lock && (s.x < lock[0] || s.x > lock[1])) s.life = 0; }
  shots = shots.filter(s => s.life > 0);
  for (const q of gibs) { q.life -= dt; const bc = q.bc || RED3; if (q.dl > 0) { q.dl -= rdt; continue; }
    if (q.gey > 0) { q.gey -= dt; q.gk = (q.gk | 0) + 1; if (q.gk % 2 === 0) { const k = q.gk >> 1; part(q.x, q.y - 3, [-30, 12, 34, -8, 22, -20][k % 6], -(150 + (k * 37) % 110) * min(1, q.gey + 0.4), 0.6 + (k % 3) * 0.15, bc[k % 2], { g: 620, stick: 1, cl: k % 2, tr: k % 2 ? 0 : 1, s: k % 4 === 0 ? 2 : 1, dc: bc[2] }); } } /* the stump pumps: one clot every other frame, in a fixed order */
    if (q.land) continue; q.vy += 700 * (q.gr || 1) * dt; if (q.gr) { q.vx += sin(time * 6 + q.rot) * 60 * dt; q.vx *= 1 - min(1, dt); q.vy = min(q.vy, 40); } q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt;
    if (q.bl && random() < dt * 60) part(q.x, q.y, rnd(-30, 30), -rnd(0, 70), rnd(0.4, 0.9), bc[random() < 0.5 ? 0 : 1], { g: 520, stick: 1 });
    if (q.y >= GY - q.hh) { q.y = GY - q.hh; if (q.bl && !q.ecto) gore(q.x, GY - 2, q.cv ? 10 : 3);
      if (abs(q.vy) > 130) { q.vy *= -(q.bnc || 0.36); q.vx *= 0.55; q.vr *= 0.6; if (q.kind === 'head') { sfx.squelch(); blood(q.x, GY - 3, sign(q.vx), 8, 0.6, bc); } else if (q.kind === 'plate' || q.kind === 'spear') noise(0.05, 2600, 0.08, 3); }
      else { q.land = 1; if (q.cv) { q.rot = (round(q.rot / PI - 0.5) + 0.5) * PI; q.y = GY - (q.lw || 5); } else if (q.kind === 'spear' || q.kind === 'limb' || q.kind === 'scy') q.rot = round(q.rot / PI) * PI; } } }
  gibs = gibs.filter(q => q.life > 0); if (gibs.length > 150) gibs.splice(0, gibs.length - 150);
  /* pools spread in steps, stay, and dry to a dark stain; drips grow a pixel at a time; effects held back by a stop are let go */
  for (const bp of bloodPools) { if (bp.w < bp.tw) { bp.w = min(bp.tw, bp.w + dt * 14); poolDraw(bp, 0); } else { bp.t = (bp.t || 0) + dt; if (bp.t > 9) { bp.dry = 1; poolDraw(bp, 1); } } } if (bloodPools.some(bp => bp.dry)) bloodPools = bloodPools.filter(bp => !bp.dry);
  for (const d of drips) { d.t += dt; const n = min(d.len, floor(d.t / 0.045)); while (d.n < n) { hc.fillStyle = d.c; hc.fillRect(d.x, d.y + d.n, 1, 1); d.n++; hc.fillStyle = d.h; hc.fillRect(d.x, d.y + min(d.n, d.len - 1), 1, 1); } } if (drips.length && drips[0].n >= drips[0].len || drips.length > 60) drips = drips.filter(d => d.n < d.len);
  if (fxQ.length) { let any = false; for (const q of fxQ) { q.dl -= rdt; if (q.dl <= 0) { any = true; try { fxDo(q.f, q.a); } catch (e) { } } } if (any) fxQ = fxQ.filter(q => q.dl > 0); }
  for (const b of sheets) b.life -= dt; if (sheets.length && sheets[0].life <= 0) sheets = sheets.filter(b => b.life > 0);
  for (const s of souls) { const sh = near(s); s.t += dt; if (s.t < 0.5) { s.vy += 200 * dt; s.x += s.vx * dt; s.y += s.vy * dt; } else { const ddx = sh.x - s.x, ddy = sh.y - 20 - s.y, d = hypot(ddx, ddy) || 1; s.x += ddx / d * 260 * dt; s.y += ddy / d * 260 * dt; if (random() < dt * 30) part(s.x, s.y, 0, 0, 0.3, '#6ee6d2', { add: 1 }); if (d < 8) { s.dead = 1; if (sh.st !== 'dead') sh.hp = min(sh.mhp, sh.hp + (has(sh, 'nad') ? 6 : 2)); sh.mana = min(sh.mmana, sh.mana + 6); tone(880, 1320, 0.1, 0.08); } } }
  souls = souls.filter(s => !s.dead);
  for (const p of parts) { if (p.stuck) { p.life -= dt; continue; } p.vy += p.g * dt; if (p.dr) { const k = 1 - min(1, p.dr * dt); p.vx *= k; p.vy *= k; } p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (p.wl > 0) { p.wl -= dt; if (p.wl <= 0) { const px = round(p.x), py = round(p.y); if (py < GY - 1 && py > 4 && px >= 0 && px < L && py >= topEdge[px]) { hc.fillStyle = p.c; hc.fillRect(px, py, 1 + (random() < 0.4), 1 + (random() < 0.4)); if (random() < 0.4) { hc.fillStyle = p.dc || '#5a0810'; hc.fillRect(px, py + 1, 1, 2 + floor(random() * 9)); } p.life = 0; continue; } } }
    if (p.y > GY && !p.fall) { if (p.stick) { p.stuck = 1; p.y = GY + floor(random() * 3); hc.fillStyle = p.c; hc.fillRect(round(p.x), p.y, 2, 1); p.life = 0; } else { p.y = GY; p.vy *= -0.3; p.vx *= 0.6; } } }
  parts = parts.filter(p => p.life > 0);
  for (const b of bursts) b.life -= dt; bursts = bursts.filter(b => b.life > 0); for (const a of arcs) a.life -= a.cut ? rdt : dt; arcs = arcs.filter(a => a.life > 0);
  for (const r of fxRings) r.life -= dt; fxRings = fxRings.filter(r => r.life > 0); for (const m of gmarks) m.life -= dt; gmarks = gmarks.filter(m => m.life > 0); for (const q of ufx) q.life -= dt; ufx = ufx.filter(q => q.life > 0); for (const x of heroes) if (x.st === 'burst' && x.t > 0.3) cineT = max(cineT, 0.15); for (const n of fxNums) { n.life -= dt; n.x += n.vx * dt; n.y += n.vy * dt; if (n.fly) { const k = 1 - min(1, dt * 12); n.vx *= k; n.vy *= k; } else n.vy += 90 * dt; } fxNums = fxNums.filter(n => n.life > 0);
  for (const [lx, ly] of T.lights) if (random() < dt * 22) part(lx + rnd(-5, 5), ly - 22, rnd(-7, 7), -rnd(24, 58), rnd(0.6, 1.5), random() < 0.4 ? T.ramp[12] : T.ramp[10], { g: -12, add: 1 });
  if (bossDie > 0) { bossDie -= dt; bossDT -= dt; if (bossDT <= 0) { bossDT = 0.07; const bx = bossDX + rnd(-40, 40), by = GY - rnd(0, 80); star(bx, by, rnd(40, 90), random() < 0.5 ? 1 : 2); blood(bx, by, rnd(-1, 1), 30, 1.4); beams.push({ x: bossDX + rnd(-90, 90), life: 0.4, max: 0.4, c: 1 }); shake = max(shake, 8); if (random() < 0.4) sfx.boom(); }
    if (bossDie <= 0) { flash = 1; sfx.bell(); shockRing(bossDX, GY - 1, 220, 1, 0.9); chromaT = max(chromaT, 0.6); } }
  if (heroes.some(x => x.st !== 'dead' && x.hp < x.mhp * 0.35)) { beatT -= dt; if (beatT <= 0) { beatT = 0.85; tone(58, 40, 0.12, 0.4); tone(52, 38, 0.12, 0.28, 'sine', 0.17); } }
  else if (heroes.some(x => x.st !== 'dead' && x.wrath > 0)) { beatT -= dt; if (beatT <= 0) { beatT = 1.15; tone(46, 30, 0.2, 0.5); tone(40, 28, 0.22, 0.36, 'sine', 0.24); } }
  { const lv = alive(); if (lv.length === 1) { const q = lv[0]; if (abs(q.vx) > 50 && sign(q.vx) === q.face) camLA += (q.face * 30 - camLA) * min(1, dt * 2.5); } // turning on the spot no longer swings the picture
    if (lock || dlgQ.length || !lv.length) { goT = 0; goIdle = 0; } else { goT = max(0, goT - dt); if (lv.every(q => abs(q.vx) < 20) && !ens.some(e => !e.dead)) { goIdle += dt; if (goIdle > 8) { goIdle = 0; goT = 3; } } else goIdle = 0; } }
  const tx = lock && lock[1] - lock[0] < W ? clamp((lock[0] + lock[1] - W) / 2, 0, L - W) : clamp(camT() - W / 2, lock ? lock[0] : 0, (lock ? lock[1] : L) - W); camX += (tx - camX) * min(1, dt * 4); shake = max(0, shake - dt * 24); zoom += ((cineT > 0 ? 1.1 : 1) - zoom) * min(1, dt * 3); flash = max(0, flash - dt * 2.2);
  kickX = clamp(kickX, -9, 9); kickY = clamp(kickY, -9, 9); kickX -= kickX * min(1, dt * 13); kickY -= kickY * min(1, dt * 13); hurtT = max(0, hurtT - dt * 2.4); finT = max(0, finT - dt * 1.6); cineT = max(0, cineT - dt);
  if (T.sky === 'storm') { lightning = max(0, lightning - dt * 2.5); if (random() < dt * 0.14) { lightning = 1; sfx.thunder(); } } else if (cineT > 0 || bossDie > 0) lightning = max(0, lightning - dt * 2.5);
  if (bossRef && !bossRef.dead) $('boss').style.opacity = cineT > 1.2 ? 0 : 1;
}

/* ---------- drawing ---------- */
let WH = false;
let PM = null;
const PMAP = { '#1c1a26': '#6e6c7c', '#383646': '#a09eae', '#2e2c3c': '#b4b2c2', '#5e5c78': '#dedce8', '#a8a6c2': '#ffffff', '#34323f': '#9a98a8', '#807e98': '#e6e4f0', '#2c2a36': '#c4c2d0', '#4c4a62': '#d2d0dc', '#b8b6d0': '#ffffff', '#6a6880': '#f0d890', '#5a121c': '#e8e0c8', '#8e1e24': '#c8963c', '#8a5a44': '#c4c2d0', '#262431': '#8a8898', '#d02a36': '#fff0b0', '#8a1222': '#e8b84a', '#3a2416': '#c8963c', '#040306': '#3a2c10', '#0c0a12': '#8a8898' };
const R = (x, y, w, h, c) => { g.fillStyle = WH ? '#ffffff' : PM && PM[c] || c; g.fillRect(round(x), round(y), w, h); };
const LN = (x0, y0, x1, y1, c, w) => line(g, x0, y0, x1, y1, WH ? '#ffffff' : PM && PM[c] || c, w);
function tile(img, off, y) { const w = img.width; let x = -(((off % w) + w) % w); for (; x < W; x += w) g.drawImage(img, round(x), y); }
function glow(x, y, r, col, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
function flame(x, y, wd, c0, c1, c2) { if (typeof fxhdFlame === 'function' && fxhdFlame(x, y, wd, c0, c1, c2)) return; for (let i = -wd; i <= wd; i++) { const hh = round((wd + 1 - abs(i)) * 2.1 + sin(time * 13 + i * 1.9 + x) * 2 + sin(time * 23 + i) * 1.5); if (hh > 0) { R(x + i, y - hh, 1, hh, c0); R(x + i, y - hh * 0.65, 1, round(hh * 0.65), c1); if (abs(i) < wd - 2) R(x + i, y - hh * 0.35, 1, round(hh * 0.35), c2); } } }
function cloak(x0, y0, n, len, stream, c0, c1, hem, taper = 1.7) { for (let i = 0; i < n; i++) { const top = y0 + round(i * (0.9 - stream * 0.55)), hh = max(2, round(len - i * (taper + stream * 0.2) - stream * len * 0.36 + sin(time * 7 - i * 0.9) * (1 + stream * 1.5))); R(x0 - i, top, 1, hh, i % 3 === 1 ? c1 : c0); R(x0 - i, top + hh - 1, 1, 1, hem); if (i % 4 === 3) R(x0 - i, top + hh, 1, 1 + (i % 2), c0); } }
/* ---------- shared effect primitives ----------
   Each one is a drawn shape that changes form as it ages (never a fade of opacity) and cools from a white core through its
   own three tones (FXT). They are global functions so they can be redrawn: all are called by render() inside translate(-cx, 0). */
const FXT = [['#5a1470', '#e02a6a', '#ffb0d0'], ['#c8280e', '#ff7a3a', '#ffe6ae'], ['#5a0810', '#b01420', '#ff5a4a'], ['#c88a1c', '#ffd870', '#fff6d0']], fxDk = new Map();
const fxDark = c => { let d = fxDk.get(c); if (!d) { if (c[0] !== '#' || c.length !== 7) d = c; else { const q = hex(c); d = '#' + q.map((v, i) => ('0' + round(v * (i ? 0.42 : 0.55)).toString(16)).slice(-2)).join(''); } fxDk.set(c, d); } return d; };
/* a dashed pixel line: on px drawn, off px skipped (shards and breaking strokes) */
function fxDash(x0, y0, x1, y1, col, w, on, off) { const d = hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / d, uy = (y1 - y0) / d; g.fillStyle = col; for (let s = 0; s < d; s += on + off) for (let k = s; k < min(d, s + on); k++) g.fillRect(round(x0 + ux * k), round(y0 + uy * k), w, w); }
function drawArcs() { if (typeof fxhdArcs === 'function' && fxhdArcs()) return;
  for (const a of arcs) { const u = 1 - a.life / a.max;
    if (a.cut) { /* the cut left in the air: one clean white stroke two pixels thick over an under-edge in the striker's colour; it holds while the stop holds, then thins and breaks into dashes */
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; const age = a.max - a.life, st = age < (a.hold || a.max * 0.3) ? 0 : u < 0.8 ? 1 : 2, l = a.len * (0.6 + 0.4 * min(1, age / 0.03)), ca = cos(a.a), sa = sin(a.a), x0 = a.x - ca * l, y0 = a.y - sa * l, x1 = a.x + ca * l, y1 = a.y + sa * l, uc = a.uc || '#b01420';
      if (st === 0) { line(g, x0, y0 + 2, x1, y1 + 2, '#12040a', 2); line(g, x0, y0 + 1, x1, y1 + 1, uc, 2); line(g, x0, y0, x1, y1, '#ffffff', 2); }
      else if (st === 1) { line(g, x0, y0 + 1, x1, y1 + 1, uc, 1); line(g, a.x - ca * l * 0.7, a.y - sa * l * 0.7, a.x + ca * l * 0.7, a.y + sa * l * 0.7, '#ffffff', 1); }
      else fxDash(x0, y0, x1, y1, uc, 1, 3, 3);
      g.globalCompositeOperation = 'lighter'; continue; }
    /* weapon trail: a shaded crescent, white on the cutting edge, thick behind the head and tapering to the tail */
    const o = a.o, ox = o.x, oy = o.y - 26, C = FXC[o.wrath > 0 ? 1 : o.id ? 3 : 0], head = min(1, u * 2.3), tail = max(0, u * 2.3 - 0.95), A0 = a.a1 < a.a0 && a.a0 > 1.1 ? 1.1 : a.a0, span = a.a1 - A0, fy = o.y >= GY - 1 || o.onG ? o.y : 1e9, /* a rising cut starts at the ground, not under it, and no part of a crescent is drawn below its owner's feet */ TH = a.wide ? 16 : 10, step = 1.4 / (abs(span) * a.r), fade = min(1, (1 - u) * 1.9); g.globalAlpha = fade;
    for (let k = tail; k < head; k += step) { const q = (k - tail) / (head - tail + 0.001), an = A0 + span * k, th = 1 + TH * q ** 0.8 * (q > 0.9 ? 1 - (q - 0.9) * 5 : 1), ca = cos(an) * a.f, sa = sin(an);
      for (let r = a.r - th; r <= a.r; r += 1.4) { const rr = (a.r - r) / th; if (rr > 0.45 && hash(floor(k * 97), floor(r)) > q * 1.5) continue; const py = round(oy + sa * r); if (py + 1 > fy) continue; g.fillStyle = rr < 0.16 ? '#ffffff' : rr < 0.42 ? C[0] : rr < 0.75 ? C[1] : C[2]; g.fillRect(round(ox + ca * r), py, 2, 2); }
      if (q > 0.55 && oy + sa * (a.r + 2) < fy) { g.fillStyle = C[0]; g.fillRect(round(ox + ca * (a.r + 2)), round(oy + sa * (a.r + 2)), 1, 1); } }
    if (u < 0.45) { const an = A0 + span * head, X = round(ox + cos(an) * a.f * a.r), Y = round(oy + sin(an) * a.r); if (Y + 4 < fy) { g.fillStyle = '#ffffff'; g.fillRect(X - 4, Y, 9, 1); g.fillRect(X, Y - 4, 1, 9); } } }
}
/* tongues: each [x, y, angle, length, half-width, bend (-1 rises, 1 sags), from, to, seed]: tapered, ragged, drawn layer by layer
   (dark under-shape, body, hot middle, core) so that one outline holds the whole fan together */
function fxTongues(T2, C) { for (let Ly = 0; Ly < 4; Ly++) { g.fillStyle = C[Ly]; const k = [1, 1, 0.55, 0.25][Ly], cut = [1, 1, 0.8, 0.5][Ly]; for (const t of T2) { const ca = cos(t[2]), sa = sin(t[2]), len = t[3];
      for (let sI = floor(len * t[6]); sI < len * t[7]; sI++) { const q = sI / len; if (q > cut) break; const hw = t[4] * (1 - q) ** 0.75 * k, sd = sI + t[8], jag = (sd % 5 < 2 ? 1 : 0) - (sd % 7 === 0 ? 1 : 0), r = Ly === 0 ? round(hw) + 1 : round(hw - 0.3); if (r < 0) continue;
        g.fillRect(round(t[0] + ca * sI - sa * jag) - r, round(t[1] + sa * sI + ca * jag + t[5] * q * q * len * 0.35) - r, r * 2 + 1, r * 2 + 1); } } } }
const fxTip = (t, q) => [round(t[0] + cos(t[2]) * t[3] * q), round(t[1] + sin(t[2]) * t[3] * q + t[5] * q * q * t[3] * 0.35)];
/* the warrior's mark (and every flame-shaped burst): tongues leaning with the cut. Frame 0 short and thick with a white root, 1 full length,
   2 thinner with the tips broken off as embers, 3 only the middles and the embers, 4 embers alone. Blood sheets use the same build, sagging. */
function fxFlame(x, y, a, S, n, C, fr, bend, sp) { const T2 = [], OFF = [0, -0.42, 0.4, -0.8, 0.78], LEN = [1, 0.72, 0.84, 0.5, 0.58], w = max(1.6, S * 0.15), P = [[0, 0.5, 1.3], [0, 1, 1], [0.1, 0.72, 0.8], [0.35, 0.62, 0.5]][fr];
  for (let i = 0; i < n; i++) T2.push([x, y, a + OFF[i] * (sp || 1), S * LEN[i], w * (P ? P[2] : 1) * (i ? 0.85 : 1), bend, P ? P[0] : 0, P ? P[1] : 0, i * 3]);
  if (P) fxTongues(T2, C);
  if (fr < 2 && bend < 0) { g.fillStyle = '#ffffff'; g.fillRect(round(x) - 1, round(y) - 1, 2, 2); }
  if (fr >= 2) for (let i = 0; i < n; i++) { if (fr === 4 && i % 2) continue; const p = fxTip(T2[i], fr === 2 ? 0.92 : fr === 3 ? 1.06 : 1.2); g.fillStyle = C[0]; g.fillRect(p[0] - 1, p[1] - 1, 4, 4); g.fillStyle = fr === 4 ? C[1] : C[2]; g.fillRect(p[0], p[1], 2, 2); if (fr === 3) { const p2 = fxTip(T2[i], 0.8); g.fillStyle = C[1]; g.fillRect(p2[0], p2[1], 2, 2); } } }
function fxRingSeg(X, Y, rx, ry, th, frac, col, rot) { const n = clamp(round(rx * 7), 16, 1400); g.fillStyle = col; for (let i = 0; i < n; i++) { const u = i / n * 8 + (rot || 0), f = u - floor(u); if (f > frac) continue; const an = i / n * PI * 2, c = cos(an), sn = sin(an); for (let t = 0; t < th; t++) g.fillRect(round(X + c * (rx + t)), round(Y + sn * (ry + t * ry / rx)), 1, 1); } }
/* the paladin's mark (and every holy burst): a straight gold cross, arms three pixels thick, one broken ring that opens, four short rays on the diagonals */
function fxCross(x, y, S, fr) { const X = round(x), Y = round(y), O = '#3a2408', G0 = '#c88a1c', G1 = '#ffd870', G2 = '#fff6d0', F = (a, b, w, h, c) => { if (w > 0 && h > 0) { g.fillStyle = c; g.fillRect(a, b, w, h); } },
    arm = (r0, r1, th, c) => { const o = th >> 1, l = r1 - r0 + 1; F(X + r0, Y - o, l, th, c); F(X - r1, Y - o, l, th, c); F(X - o, Y + r0, th, l, c); F(X - o, Y - r1, th, l, c); },
    diag = (d0, d1, c) => { for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for (let k = round(d0); k <= d1; k++) { F(X + sx * k - (sx < 0 ? 1 : 0), Y + sy * k + 1, 2, 1, O); F(X + sx * k - (sx < 0 ? 1 : 0), Y + sy * k, 2, 1, c); } },
    ring = (r, th, frac, c) => { const rot = 1 - (1 - frac) / 2; fxRingSeg(X, Y + 1, r, r, th, frac, O, rot); fxRingSeg(X, Y, r, r, th, frac, c, rot); };
  if (fr === 0) { const l = round(S * 0.5); arm(0, l + 1, 5, O); arm(0, l, 3, G2); for (let k = -3; k <= 3; k++) F(X - (3 - abs(k)), Y + k, (3 - abs(k)) * 2 + 1, 1, '#ffffff'); }
  else if (fr === 1) { arm(0, S + 1, 5, O); arm(0, S, 3, G1); arm(0, round(S * 0.7), 1, '#ffffff'); diag(S * 0.25, S * 0.5, G1); F(X - 1, Y - 1, 3, 3, '#ffffff'); }
  else if (fr === 2) { const r0 = round(S * 0.35); arm(r0 - 1, S + 1, 5, O); arm(r0, S, 3, G0); arm(r0, S, 1, G1); ring(S * 0.55, 3, 0.7, G1); diag(S * 0.45, S * 0.7, G0); }
  else if (fr === 3) { arm(round(S * 0.75) - 1, S + 3, 3, O); arm(round(S * 0.75), S + 2, 1, G0); ring(S * 0.85, 2, 0.45, G0); }
  else { ring(S, 1, 0.2, G0); for (const [sx, sy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) F(X + sx * (S + 3) - 1, Y + sy * (S + 3) - 1, 2, 2, G0); } }
function drawBursts() { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  for (const L2 of [sheets, bursts]) for (const b of L2) { const fr = floor((b.max - b.life) / 0.05); if (fr > 4 || fr < 0) continue; const S = b.sz || clamp(round(b.r * 0.4), 8, 40);
    if (b.k === 'p' || !b.k && b.col === 3) fxCross(b.x, b.y, S, fr); else fxFlame(b.x, b.y, b.a != null ? b.a : -PI / 2, S, b.n || (S > 22 ? 5 : S > 14 ? 4 : 3), b.C || FXW[b.col] || FXW[0], fr, b.k === 'b' ? 1 : -1, b.sp); }
  g.globalCompositeOperation = 'lighter'; }
/* a shock ring: eight broken segments that open, three pixels thick and white-hot when born, then two in its own tone, then thin dark arcs that shorten */
function drawRings() { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  for (const r of fxRings) { const u = 1 - r.life / r.max, rad = max(3, r.r * (1 - (1 - u) ** 2.6)), c = FXT[r.col] || FXT[0], st = u < 0.2 ? 0 : u < 0.55 ? 1 : 2, X = round(r.x), Y = round(r.y), th = 3 - st, frac = st === 0 ? 0.86 : st === 1 ? 0.68 : max(0.1, 0.6 - (u - 0.55) * 1.2), ry = max(1, rad * r.flat), rot = 1.5 - (1 - frac) / 2;
    if (st < 2) fxRingSeg(X, Y + 1, rad, ry, th, frac, fxDark(c[0]), rot); fxRingSeg(X, Y, rad, ry, th, frac, st === 0 ? '#ffffff' : st === 1 ? c[2] : c[1], rot); } }
/* particles. Sparks and embers (add) are born white, burn in their own colour and die dark and small; streaks (tr) are a bright
   head on a darker tail laid along the flight; smoke and dust puffs (a < 1) are a checker-dithered clump, not a veil; everything
   else is a hard square that shrinks instead of fading. */
function drawParts() {
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  for (const p of parts) { const q = p.life / p.max, x = round(p.x), y = round(p.y), dk = p.dc || fxDark(p.c), col = p.add ? (q > 0.8 ? '#ffffff' : q > 0.3 ? p.c : dk) : q > 0.25 ? p.c : dk; let s = p.s;
    if (p.a < 1) { /* a puff: a round clump, then the clump opens into a checker, then two or three dark specks drift apart */ const k = q > 0.6 ? 0 : q > 0.3 ? 1 : 2, w = max(2, s) + (k ? 1 : 0), o = w >> 1; g.fillStyle = k === 2 ? dk : p.c;
      if (k === 0) { if (w < 3) g.fillRect(x - o, y - o, w, w); else { g.fillRect(x - o + 1, y - o, w - 2, w); g.fillRect(x - o, y - o + 1, w, w - 2); g.fillStyle = dk; g.fillRect(x - o + 1, y - o + w - 1, w - 2, 1); } }
      else if (k === 1) { for (let j = 0; j < w; j++) for (let i = (j & 1); i < w; i += 2) if (!((i === 0 || i === w - 1) && (j === 0 || j === w - 1))) g.fillRect(x - o + i, y - o + j, 1, 1); g.fillRect(x - o + 1, y - o, 1, 1); }
      else { g.fillRect(x - o, y - o + 1, 1, 1); g.fillRect(x - o + w - 1, y - o, 1, 1); if (w > 3) g.fillRect(x, y - o + w - 1, 1, 1); } continue; }
    if (q < 0.2 && s > 1) s--;
    if (p.cl) { /* a clot: three pixels laid along its flight, dark at the tail */ const hz = abs(p.vx) > abs(p.vy), fw = hz ? (p.vx > 0 ? 1 : -1) : (p.vy > 0 ? 1 : -1); g.fillStyle = col; g.fillRect(hz ? x - 1 : x, hz ? y : y - 1, hz ? 3 : 1, hz ? 1 : 3); g.fillStyle = dk; g.fillRect(hz ? x - fw : x, hz ? y : y - fw, 1, 1); continue; }
    if (p.tr) { const vl = hypot(p.vx, p.vy) || 1, n = min(5, 2 + floor(vl / 60)), ux = p.vx / vl, uy = p.vy / vl; g.fillStyle = dk; for (let k = n - 1; k >= 2; k--) g.fillRect(round(p.x - ux * k * 1.4), round(p.y - uy * k * 1.4), 1, 1); g.fillStyle = p.add && q <= 0.8 && q > 0.3 ? p.c : col; g.fillRect(round(p.x - ux * 1.4), round(p.y - uy * 1.4), s, s); g.fillStyle = p.add && q > 0.3 ? '#ffffff' : col; g.fillRect(x, y, s, s); }
    else { g.fillStyle = col; g.fillRect(x, y, s, s); if (s > 1 && q > 0.25) { g.fillStyle = dk; g.fillRect(x + s - 1, y + s - 1, 1, 1); } } }
}
function render() {
  if (CUT.ky != null) { kickY = CUT.ky; CUT.ky = null; }
  if (typeof SHAKEQ === 'number' && SHAKEQ < 1) { if (flash > 0.12) flash = 0.12; chromaT = 0; } /* reduced shake and flash, a local comfort setting */
  zoom = 1; // the picture is never scaled by a fraction: a 1.1x push-in turns whole pixels into uneven, half-blurred ones. Punch comes from hit-stop, kick, shake and the letterbox instead
  const sq = typeof SHAKEQ === 'number' ? SHAKEQ : 1, sx = (shake ? round(rnd(-0.5, 0.5) * shake * sq) : 0) + round(kickX * sq), sy = (shake ? round(rnd(-0.5, 0.5) * shake * sq) : 0) + round(kickY * sq), cx = round(camX) + sx, A = T.ramp, h = H0;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = A[0]; g.fillRect(0, 0, W, H);
  g.setTransform(zoom, 0, 0, zoom, round(W / 2 * (1 - zoom)), round((H * 0.7) * (1 - zoom)) + sy + VY);
  if (sky) { g.drawImage(sky, 0, -VY); if (T.sky === 'eclipse') { glow(318, 78, 110, 'rgba(255,60,30,0.7)', 0.3 + 0.1 * sin(time * 0.8)); glow(318, 78, 46, 'rgba(255,170,90,0.8)', 0.18 + 0.08 * sin(time * 2.3)); } else if (lightning > 0) { g.fillStyle = `rgba(220,240,230,${lightning * 0.5})`; g.fillRect(0, -VY, W, H); }
    for (const b of bats) { b.x += 0.4; if (b.x > W + 20) b.x = -20; const fl = sin(time * 15 + b.p) > 0 ? 1 : -1; R(b.x, b.y, 2, 2, A[0]); R(b.x - 3, b.y - fl, 3, 1, A[0]); R(b.x + 2, b.y - fl, 3, 1, A[0]); }
    tile(far, camX * 0.15, -VY); tile(mid, camX * 0.5, -VY); if (typeof fxBetween === 'function') fxBetween(cx); }
  g.drawImage(hall, -cx, -VY);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < T.wins.length; i++) { const wx = T.wins[i] - cx, fl = 0.5 + 0.25 * sin(time * 1.7 + i * 2.1) + 0.12 * sin(time * 7.3 + i); if (wx < -200 || wx > W + 80) continue;
    { const hi = HIRES_NOW > 1 && g === main, og = g, ox = floor(wx) - 22; /* hi-res: the slanted shafts are filled at game-pixel size on a small canvas and added from there, so their edges stay as coarse as before */ if (hi) { const c = HIRES_LAY || (HIRES_LAY = mk(136, GY - 58)); g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 136, GY - 58); g.globalCompositeOperation = 'lighter'; g.setTransform(1, 0, 0, 1, -ox, -60); }
    g.fillStyle = T.glowc + (0.055 * fl) + ')'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(wx - 20 + k * 6, 60); g.lineTo(wx + 20 - k * 4, 60); g.lineTo(wx + 110 - k * 14, GY); g.lineTo(wx + 14 + k * 12, GY); g.fill(); } if (hi) { g = og; g.drawImage(HIRES_LAY, ox, 60); } }
    g.globalCompositeOperation = 'source-over'; glow(wx, 120, 78, T.glowc + '0.75)', 0.2 * fl + 0.08); g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 7; k++) { const t = (time * 0.07 + hash(i, k)) % 1; g.fillStyle = `rgba(255,230,200,${0.5 * sin(t * PI)})`; g.fillRect(round(wx - 8 + hash(k, i) * 30 + t * 70), round(70 + t * 140 + sin(time + k) * 4), 1, 1); } }
  g.globalCompositeOperation = 'source-over';
  if (T.wins.length) for (let k = 0; k < T.wins.length - 1; k++) { const bx = (T.wins[k] + T.wins[k + 1]) / 2, x0 = bx - cx - 8; if (x0 < -30 || x0 > W + 30 || topEdge[floor(bx)] > 40) continue;
    if (k % 2 === 0) { R(x0 - 2, 60, 20, 2, A[1]); for (let i = 0; i < 16; i++) { const wv = sin(time * 2.4 - i * 0.55 + bx), len = 64 + round(hash(i, bx) * 12) - (i % 5 === 0 ? 9 : 0), y0 = 62 + round(wv * 1.2 * (i / 16)); R(x0 + i, y0, 1, len, wv > 0.4 ? '#8e1e24' : wv > -0.4 ? '#6c1622' : '#3c0c18'); if (i === 0 || i === 15) R(x0 + i, y0, 1, len, '#26080f'); if (abs(i - 7.5) < 4) { const dy = 4 - floor(abs(i - 7.5)); R(x0 + i, y0 + 26 - dy, 1, dy * 2, '#d8b060'); } } }
    else { const len = 60 + (k * 37) % 40, sw = sin(time * 1.1 + bx) * 5; let px = x0, py = 0; for (let y = -78; y < 0; y += 3) R(bx - cx, y, 1, 2, (y / 3 | 0) % 2 ? A[5] : A[1]); for (let y = 0; y < len; y += 3) { px = bx - cx + sw * (y / len) ** 1.5; py = y; R(px, y, 1, 2, (y / 3 | 0) % 2 ? A[5] : A[1]); } R(px - 3, py + 2, 7, 2, A[1]); R(px - 2, py + 4, 5, 5, A[3]); R(px - 1, py + 5, 3, 3, sin(time * 9 + bx) > 0 ? A[11] : A[10]); R(px - 3, py + 9, 7, 1, A[1]); glow(px, py + 6, 16, T.glowc + '0.9)', 0.4); } }
  for (const [lx, ly] of T.lights) { flame(lx - cx, ly - 1, 6, A[9], A[10], A[12]); glow(lx - cx, ly - 6, 62 + sin(time * 11 + lx) * 5, T.glowc + '0.6)', 0.5); }
  { const gx = L - 46 - cx; if (gx < W + 40) { if (gateOpen) { for (let i = -14; i <= 14; i += 2) { const hh = round(40 + sin(time * 6 + i) * 14); R(gx + i, GY - hh, 2, hh, i % 4 ? A[9] : A[11]); } glow(gx, GY - 34, 60, T.glowc + '0.9)', 0.6 + 0.2 * sin(time * 5)); } else for (let i = -15; i <= 15; i += 5) R(gx + i, GY - 66, 2, 66, A[2]); } }
  if (lock) for (const bx of lock) { const x = bx - cx; if (!(typeof fxhdLock === 'function' && fxhdLock(x, bx, A[6], A[10]))) for (let y = -78; y < GY; y += 3) { const a = sin(time * 6 + y * 0.3 + bx); R(x + round(a * 2), y, 2, 2, a > 0.3 ? A[10] : A[6]); } glow(x, 120, 30, T.glowc + '0.8)', 0.25); }
  drawBackFx(cx);
  for (const q of plats) { const x0 = round(q.x - q.w / 2 - cx), k = wallLight(q.x, q.y) > 0.8 ? 1 : 0; if (x0 > W || x0 + q.w < 0) continue; for (const sx of [x0 + 3, x0 + q.w - 4]) for (let y = (time * 0 | 0); y < q.y; y += 3) R(sx, y, 1, 2, (y / 3 | 0) % 2 ? A[4 + k] : A[1]);
    R(x0, q.y, q.w, 6, A[4 + k]); R(x0, q.y, q.w, 1, A[8 + k]); R(x0, q.y + 1, q.w, 1, A[6 + k]); R(x0, q.y + 5, q.w, 1, A[1]); for (let i = 0; i < q.w; i += 9) { R(x0 + i, q.y + 2, 1, 3, A[2]); R(x0 + i + 3, q.y + 6, 3, 2 + ((i * 7) % 3), A[2]); } R(x0 - 1, q.y + 1, 1, 4, A[2]); R(x0 + q.w, q.y + 1, 1, 4, A[2]); }
  for (const p of props) drawProp(p, cx);
  drawNpc();
  const dg = landed => { for (const q of gibs) { if (!!q.land !== landed) continue; const x = round(q.x - cx); if (x < -90 || x > W + 90 || q.dl > 0 && !q.cv) continue; const hk = q.dl > 0 ? (q.dl > q.dl0 * 0.5 ? 1 : 3) : 0; const tx = x + round((q.ox || 0) * hk), ty = round(q.y) + round((q.oy || 0) * hk), lo = HIRES_NOW > 1 && g === main && !q.cv && !q.stone && !(typeof fxhd === 'function' && fxhd()); /* hi-res: a freely turned piece is drawn at game-pixel size on a small canvas first, so it is not finer than the rest */ if (lo) { const c = HIRES_LO || (HIRES_LO = mk(96, 96)); g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 96, 96); g.save(); g.translate(48, 48); } else { g.save(); g.globalAlpha = min(1, q.life); g.translate(tx, ty); } if (q.flip < 0) g.scale(-1, 1); g.rotate(q.cv || q.stone ? round(q.rot / (PI / 2)) * (PI / 2) : q.rot); if (q.sc) g.scale(q.sc, q.sc); const k = q.kind;
      if (q.cv) g.drawImage(q.cv, -q.px, -q.py); else if (q.stone && typeof fxhdStone === 'function' && fxhdStone(q)) { } else if (q.stone) { const z = q.sz, o = -(z >> 1); R(o, o, z, z, q.c); R(o, o, z, 1, q.c2); R(o, o + z - 1, z, 1, q.c3 || q.c); R(o + z - 1, o + 1, 1, z - 1, q.c3 || q.c); if (z > 3) R(o + 1, o + 1, 1, 1, q.c2); }
      else if (k === 'head') { R(-3, -4, 7, 6, '#b8b09a'); R(-3, -4, 7, 1, '#d8d0b8'); R(-2, 2, 5, 2, '#8a8474'); R(-1, -2, 2, 2, '#12080c'); R(2, -2, 1, 2, '#12080c'); R(-1, 3, 1, 1, '#12080c'); R(1, 3, 1, 1, '#12080c'); R(-2, 4, 4, 2, '#7a1420'); R(-1, 5, 2, 1, '#e02a2a');
        if (q.sk === 'lancer') { R(-4, -6, 1, 3, '#d8d0b8'); R(4, -6, 1, 3, '#d8d0b8'); R(-5, -7, 1, 2, '#d8d0b8'); R(5, -7, 1, 2, '#d8d0b8'); } else if (q.sk === 'brute') { R(-4, -5, 9, 2, '#3d3b4c'); R(-4, -5, 9, 1, '#807e98'); } else if (q.sk === 'boss') { R(-4, -6, 9, 2, '#c8963c'); R(-4, -8, 1, 2, '#ffe6a0'); R(0, -9, 1, 3, '#ffe6a0'); R(4, -8, 1, 2, '#ffe6a0'); R(-1, -2, 1, 1, '#ff5a2a'); } else R(-1, -2, 1, 1, '#ff3a2a'); }
      else if (k === 'limb') { const l = q.len || 8; R(-l / 2, -1, l, 3, '#2a2228'); R(-l / 2, -1, l, 1, '#4a3c44'); R(l / 2 - 1, -2, 2, 5, '#d8d0b8'); R(-l / 2 - 1, -1, 2, 3, '#b01420'); R(-l / 2 - 2, 0, 1, 1, '#e02a2a'); }
      else if (k === 'rib') { R(-3, -1, 6, 1, '#d8d0b8'); R(-3, 0, 1, 2, '#d8d0b8'); R(2, 0, 1, 2, '#b8b09a'); }
      else if (k === 'rag') { R(-3, -2, 6, 4, '#3a2a5c'); R(-3, -2, 6, 1, '#6a4aa0'); R(-2, 2, 2, 2, '#2a1c48'); R(1, 2, 1, 3, '#2a1c48'); }
      else if (k === 'mask') { R(-3, -4, 7, 7, '#e8e4d8'); R(-3, -4, 7, 1, '#ffffff'); R(-2, -1, 2, 3, '#14121c'); R(1, -1, 2, 3, '#14121c'); R(0, -4, 1, 3, '#8a7ab8'); R(-1, 3, 3, 1, '#b8b09a'); }
      else if (k === 'scy') { for (let i = 0; i < 9; i++) R(i * 2 - 8, -round(sin(i / 8 * PI) * 4), 2, 2, i > 6 ? '#ffffff' : '#d8d0b8'); R(-10, 0, 3, 3, '#3a2e34'); }
      else if (k === 'spear') { R(-12, 0, 20, 1, '#5a4630'); R(8, -1, 5, 3, '#e6eaf4'); R(13, 0, 2, 1, '#ffffff'); R(-13, -1, 2, 3, '#7a1420'); }
      else if (k === 'plate') { R(-4, -3, 8, 6, '#3d3b4c'); R(-4, -3, 8, 1, '#807e98'); R(-4, -3, 1, 6, '#6a6880'); R(2, 1, 2, 2, '#1c1a26'); }
      else if (k === 'crown') { R(-6, 0, 12, 3, '#c8963c'); R(-6, 0, 12, 1, '#ffe6a0'); R(-6, -3, 2, 3, '#c8963c'); R(-1, -5, 2, 5, '#ffe6a0'); R(4, -3, 2, 3, '#c8963c'); R(-1, 1, 2, 1, '#d02a36'); }
      else { R(-2, -2, 5, 3, '#7a1420'); R(-1, -3, 3, 1, '#e02a2a'); if (q.bone) { R(2, -1, 4, 1, '#d8d0b8'); R(5, -2, 1, 3, '#d8d0b8'); } } g.restore(); if (lo) { g = main; g.globalAlpha = min(1, q.life); g.drawImage(HIRES_LO, tx - 48, ty - 48); } } g.globalAlpha = 1; };
  if (typeof fxGround === 'function') fxGround(cx);
  dg(true); for (const e of ens) if (!e.dead) drawEnemy(e);
  for (const e of ens) if (!e.dead && e.st !== 'spawn' && e.type !== 'boss') { const o = { husk: [5, 29, 'rgba(255,60,40,0.9)'], lancer: [3, 37, 'rgba(255,70,50,0.9)'], wraith: [3, 27, 'rgba(200,110,255,0.9)'], brute: [7, 46, 'rgba(255,210,120,0.9)'] }[e.type]; glow(round(e.x - cx) + e.face * o[0], e.y - o[1], 7, o[2], 0.55); }
  if (state !== 'title') for (const hh of heroes) { H0 = hh; drawHero(); }
  dg(false);
  g.save(); g.translate(-cx, 0);
  /* attack tells: a glint at the head just before an enemy strikes */
  for (const e of ens) if (!e.dead && e.st === 'wind') { const D = EDEF[e.type], left = (e.atk === 'roar' ? 0.8 : e.atk === 'pillars' ? 0.6 : D.wind) - e.t; if (left < 0.22 && left > 0) { const r = round(2 + (0.22 - left) * 40), X = round(e.x + e.face * 4), Y = round(e.y - e.h + 6); g.globalCompositeOperation = 'lighter'; g.fillStyle = e.atk ? '#ffb04a' : '#ffffff'; g.fillRect(X - r, Y, r * 2 + 1, 1); g.fillRect(X, Y - r, 1, r * 2 + 1); g.fillRect(X - 1, Y - 1, 3, 3); g.globalCompositeOperation = 'source-over'; } }
  for (const m of gmarks) { if (typeof fxhdGmark === 'function' && fxhdGmark(m)) continue; const u = m.life / m.max, X = round(m.x), Y = round(m.y), c = FXC[m.c] || FXC[0], sd = floor(m.x); g.globalAlpha = min(1, u * 1.6); for (let i = 0; i < 5; i++) { const dx = round((hash(sd, i) - 0.5) * 22), ln = 2 + floor(hash(i, sd) * 5); R(X + dx, Y + (i & 1), ln, 1, u > 0.6 ? '#ffffff' : c[0]); R(X + dx + (i % 2 ? ln : -1), Y + 1 + (i & 1), 1, 1 + (i % 3), c[1]); } g.globalAlpha = 1;
    if (m.sp) { /* where a wave has passed the ground answers once: a lick of the striker's flame, or a short gold cross, each a different height */ const fr = floor((m.max - m.life - (m.dl || 0)) / 0.05), sz = clamp(round(m.sp * 0.45), 6, 22); if (fr >= 0 && fr < 5) { g.globalAlpha = 1; if (m.c === 3) fxCross(X, Y - sz, sz, fr); else fxFlame(X, Y - 1, -PI / 2 + (sd % 2 ? 0.12 : -0.12), sz * 1.3, 2, FXW[m.c] || FXW[0], fr, -1, 0.7); } } }
  for (const zn of holyZ) { if (typeof fxhdHoly === 'function' && fxhdHoly(zn)) continue; const age = zn.max - zn.life, u = min(1, zn.life), X = round(zn.x), Y = round(zn.y), k = ease(min(1, age / 0.25)), rx = zn.r * k, ry = round(zn.r * 0.2), ig = (age - 0.15) / 0.5 * 12, pu = zn.tk > 0.38 && age > 0.8 ? 1 : 0; g.globalCompositeOperation = 'lighter'; g.globalAlpha = u * (0.72 + 0.28 * pu);
    for (let dy = -ry; dy <= ry; dy++) { const hw = round(rx * sqrt(1 - (dy / (ry + 0.5)) ** 2)), nw = round(rx * sqrt(max(0, 1 - ((abs(dy) + 1) / (ry + 0.5)) ** 2))), w = max(1, hw - nw + 1); if (abs(dy) === ry) R(X - hw, Y + dy, hw * 2 + 1, 1, '#c88a1c'); else { R(X - hw, Y + dy, w, 1, '#c88a1c'); R(X + hw - w + 1, Y + dy, w, 1, '#c88a1c'); } }
    for (let i = 0; i < 12 && i < ig; i++) { const a = i / 12 * PI * 2 - PI / 2 + time * 0.25, px = round(X + cos(a) * rx * 0.82), py = round(Y + sin(a) * ry * 0.82), fr = ig - i; R(px - 1, py, 3, 1, '#fff6d0'); R(px, py - 1, 1, 3, '#ffd870');
      if (fr < 2.4) { const hh = round(26 * sin(fr / 2.4 * PI) ** 0.7); for (let j = 0; j < hh; j += 4) { const w = j < hh * 0.4 ? 5 : j < hh * 0.75 ? 3 : 1; R(px - (w >> 1), py - j - 4, w, 4, '#e8a020'); if (w > 2) R(px - (w >> 1) + 1, py - j - 4, w - 2, 4, '#ffffff'); } }
      else if (pu || (i + floor(time * 3)) % 4 === 0) R(px, py - 4 - ((floor(time * 10) + i) % 3) - pu * 3, 1, 3 + pu * 3, '#ffe690'); }
    if (ig > 12) for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 - time * 0.4; for (const q of [0.22, 0.42, 0.6]) R(round(X + cos(a) * rx * q) - 1, round(Y + sin(a) * ry * q), 3, 1, '#ffe08a'); }
    R(X - 2, Y, 5, 1, '#ffffff'); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; glow(X, Y - 4, zn.r, 'rgba(255,215,110,0.8)', u * k * (0.2 + 0.12 * pu + 0.05 * sin(time * 4))); }
  for (const hz of hazards) { const X = round(hz.x); g.globalCompositeOperation = 'lighter';
    if (hz.t > 0) { const u = clamp(1 - hz.t / 0.9, 0, 1), r = round(4 + u * 8); g.fillStyle = T.glowc + (0.4 + 0.5 * u) + ')'; g.fillRect(X - r, GY - 1, r * 2, 2); if (floor(time * 30) % 2) g.fillRect(X, GY - round(u * 60), 1, round(u * 60)); g.globalCompositeOperation = 'source-over'; glow(X, GY - 2, 10 + u * 14, T.glowc + '0.9)', 0.3 + u * 0.5); }
    else { const u = clamp(hz.life / 0.5, 0, 1), w = round(3 + 9 * u); g.fillStyle = T.glowc + (0.55 * u) + ')'; g.fillRect(X - w - 3, -VY, w * 2 + 6, GY + VY); g.fillStyle = T.glowc + u + ')'; g.fillRect(X - w, -VY, w * 2, GY + VY); g.fillStyle = `rgba(255,255,255,${u})`; g.fillRect(X - (w >> 1), -VY, w, GY + VY);
      for (let i = -5; i <= 5; i++) { const hh = round((6 - abs(i)) * 4 * u + sin(time * 40 + i) * 3); if (hh > 0) g.fillRect(X + i * 3, GY - hh, 3, hh); } g.globalCompositeOperation = 'source-over'; glow(X, GY - 6, 46, T.glowc + '0.9)', u); glow(X, 90, 60, T.glowc + '0.9)', u * 0.5); }
    g.globalCompositeOperation = 'source-over'; }
  { let dm = 0; for (const x of heroes) if (x.st === 'burst' && typeof ULT !== 'undefined') { const E = ULT[x.id ? 1 : 0].end; dm = max(dm, x.t < 0.42 ? 0 : x.t < 0.5 ? 1 : x.t < E - 0.42 ? 2 : x.t < E - 0.3 ? 1 : 0); } if (dm) { g.globalAlpha = dm > 1 ? 0.45 : 0.3; g.fillStyle = '#03020a'; g.fillRect(round(camX) - 40, -40 - VY, W + 80, H + 80); g.globalAlpha = 1; } }
  for (const q of ufx) { const a = q.max - q.life, X = round(q.x);
    if (q.k === 'spd') { if (typeof fxhdSpd === 'function' && fxhdSpd(q, a)) continue; /* speed lines behind a heavy blow: a fixed fan of hard streaks that shorten from the tail in three steps (visual only) */ const stp = a < 0.05 ? 0 : a < 0.11 ? 1 : 2, Y = round(q.y), C = FXT[q.c] || FXT[0]; for (let i = 0; i < 9; i++) { const oy = [-30, -22, -15, -9, -3, 4, 10, 18, 27][i], len = [46, 70, 38, 84, 110, 76, 44, 64, 34][i] >> stp, gap = [16, 10, 22, 12, 8, 14, 20, 11, 24][i] + stp * 10, x0 = q.d > 0 ? X - gap - len : X + gap; if (stp === 2 && i % 2) continue; R(x0, Y + oy, len, i === 4 || i === 3 ? 2 : 1, stp === 0 ? '#ffffff' : stp === 1 ? C[2] : C[1]); if (stp < 2) R(q.d > 0 ? x0 + len - 6 : x0, Y + oy, 6, i === 4 || i === 3 ? 2 : 1, '#ffffff'); } continue; } }
  for (const b of beams) { const u = clamp(b.life / (b.max || 0.5), 0, 1), X = round(b.x), c = b.c === 1 ? '255,90,40' : b.c === 2 ? '90,230,220' : '255,215,110', w = round(2 + 12 * u * u), fl = 0.75 + 0.25 * sin(time * 60 + b.x); g.globalCompositeOperation = 'lighter';
    for (const [k, a] of [[2.6, 0.1], [1.6, 0.22], [1, 0.5]]) { g.fillStyle = `rgba(${c},${a * u * fl})`; g.fillRect(X - round(w * k), -VY, round(w * k) * 2, GY + VY); }
    g.fillStyle = `rgba(255,255,255,${min(1, u * 1.4)})`; g.fillRect(X - max(1, w >> 2), 0, max(2, w >> 1), GY);
    for (let i = 0; i < 10; i++) { const yy = (hash(i, floor(b.x)) * GY + time * 320 * (0.5 + hash(i, 3))) % GY; g.fillRect(X + round((hash(i, 7) - 0.5) * w * 3.4), round(GY - yy), 1, 3 + (i % 3)); }
    g.fillStyle = `rgba(${c},${u})`; for (let i = -6; i <= 6; i++) { const hh = round((7 - abs(i)) * 3 * u + sin(time * 40 + i) * 2); if (hh > 0) g.fillRect(X + i * 3, GY - hh, 3, hh); }
    g.globalCompositeOperation = 'source-over'; glow(X, GY - 4, 30 + 40 * u, `rgba(${c},0.9)`, u); glow(X, 70, 54, `rgba(${c},0.9)`, u * 0.4); }
  for (const m of mists) { const u = m.life / m.max; glow(m.x, GY - 12, m.r, 'rgba(255,40,80,0.9)', u * 0.6); glow(m.x, GY - 8, m.r * 0.45, 'rgba(255,220,230,0.9)', u * u * 0.7); }
  for (const f of fires) flame(f.x, GY, 5, '#c8280e', '#ff7a3a', '#ffe6ae');
  for (const e of ens) if (!e.dead && e.elite && e.st !== 'spawn') { const y = round(e.y - e.h - 12), n = AFX[e.elite].n; if (typeof hfText === 'function' && typeof HF3 !== 'undefined') hfText(HF3, n, round(e.x), y - 6, AFX[e.elite].p, 1, 1); R(e.x - 15, y + 1, 30, 5, '#050308'); R(e.x - 14, y + 2, 28, 3, '#1a0a10'); R(e.x - 14, y + 2, round(28 * max(0, e.hp / e.max)), 3, AFX[e.elite].p); R(e.x - 14, y + 2, round(28 * max(0, e.hp / e.max)), 1, '#ffffff'); R(e.x - 16, y, 1, 7, '#c8963c'); R(e.x + 15, y, 1, 7, '#c8963c'); }
  for (const s of shots) { if (s.wbolt) continue; if (!s.ham && typeof fxhdShot === 'function' && fxhdShot(s)) continue; if (s.ham) { const d = sign(s.vx || 1), a = time * 20 * d; g.globalCompositeOperation = 'lighter'; for (let i = typeof fxhdHam === 'function' && fxhdHam(s) ? 0 : 7; i > 0; i--) { const b = a - i * 0.3 * d, z = i < 4 ? 5 : 3; g.globalAlpha = 0.62 - i * 0.07; for (const q of [1, -1]) { const x = round(s.x - s.vx * i * 0.006 + cos(b) * 9 * q - sin(b) * 11 * q), y = round(s.y + sin(b) * 9 * q + cos(b) * 11 * q); R(x - (z >> 1), y - (z >> 1), z, z, i < 3 ? '#fff6d0' : i < 5 ? '#ffd060' : '#c88a1c'); } } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; if (!(typeof fxhdHamDraw === 'function' && fxhdHamDraw(s, a))) hammer(s.x - cos(a) * 9, s.y - sin(a) * 9, a, 20, false, 1, 0, 0); }
    else if (s.spear) { const v = hypot(s.vx, s.vy) || 1, ux = s.vx / v, uy = s.vy / v; line(g, s.x - ux * 14, s.y - uy * 14, s.x, s.y, '#5a4630', 1); line(g, s.x, s.y, s.x + ux * 6, s.y + uy * 6, '#e6eaf4', 2); R(s.x + ux * 6, s.y + uy * 6, 1, 1, '#ffffff'); glow(s.x + ux * 4, s.y + uy * 4, 7, 'rgba(255,70,50,0.9)', 0.5); }
    else if (s.pw) { const sg = sign(s.vx) || 1, fall = 1 - 0.62 * min(1, abs(s.x - s.x0) / s.rng), hh = round(16 + 30 * fall), X = round(s.x), Y = round(s.y) + 6, fl = floor(time * 20) & 1; glow(X, Y - hh * 0.4, 18 + 12 * fall, 'rgba(255,220,120,0.9)', 0.22 + 0.2 * fall);
      for (let r = 0; r < hh; r += 2) { const q = r / hh, bow = round(sin(q * PI * 0.85 + 0.2) * (7 + 8 * fall)), w = round((1 - q) * (8 + 6 * fall)) + 3; R(X + sg * bow - (sg > 0 ? w + 1 : -1) - 1, Y - r - 2, w + 3, 2, '#5a3a0c'); R(X + sg * bow - (sg > 0 ? w : 0), Y - r - 2, w, 2, q < 0.5 ? '#e8a020' : '#c88a1c'); R(X + sg * bow - (sg > 0 ? (w >> 1) : 0), Y - r - 2, (w >> 1) + 1, 2, '#ffe690'); R(X + sg * (bow + 1) - (sg > 0 ? 3 : 0), Y - r - 2, 3 + (q < 0.3 ? 1 : 0), 2, '#ffffff'); }
      for (let i = 1; i < 5; i++) { const tx = X - sg * i * (6 + fl), th = round(hh * (0.55 - i * 0.1) + ((i + floor(time * 14)) % 3)); if (th > 0) { R(tx, Y - th, 2, th, i < 2 ? '#ffe690' : '#c8963c'); R(tx, Y - th - 2, 1, 2, '#ffffff'); } }
      R(sg > 0 ? X - 30 : X, Y - 1, 30, 1, '#ffe690'); }
    else if (s.dk) { const sg = sign(s.vx) || 1; g.globalCompositeOperation = 'lighter'; for (let r = 0; r < 30; r += 2) { const q = r / 30, bow = round(sin(q * PI * 0.8 + 0.3) * 9), w = round((1 - q) * 12) + 2; R(s.x + sg * bow - (sg > 0 ? w : 0), GY - r - 2, w, 2, q < 0.5 ? '#8a1650' : '#5a1470'); R(s.x + sg * bow - (sg > 0 ? 3 : 0), GY - r - 2, 3, 2, '#ff6aa0'); R(s.x + sg * (bow + 1) - (sg > 0 ? 1 : 0), GY - r - 2, 1, 2, '#ffffff'); } g.globalCompositeOperation = 'source-over'; glow(s.x, GY - 12, 26, 'rgba(255,60,140,0.9)', 0.7); }
    else if (s.holy && s.wave) { for (let i = -5; i <= 5; i++) { const hh = round((6 - abs(i)) * 3.4 + sin(time * 30 + i) * 3); R(s.x + i * 2, GY - hh, 2, hh, i % 2 ? '#ffd060' : '#fff8dc'); } glow(s.x, GY - 8, 26, 'rgba(255,220,120,0.9)', 0.8); } else if (s.holy) { R(s.x - 1, s.y - 5, 3, 11, '#fff8dc'); R(s.x - 5, s.y - 2, 11, 3, '#fff8dc'); R(s.x, s.y - 6, 1, 13, '#ffd060'); glow(s.x, s.y, 18, 'rgba(255,220,120,0.9)', 0.9); } else if (s.wave) { for (let i = -5; i <= 5; i++) { const hh = round((6 - abs(i)) * 3 + sin(time * 30 + i) * 3); R(s.x + i * 2, GY - hh, 2, hh, i % 2 ? A[10] : A[12]); } glow(s.x, GY - 8, 22, T.glowc + '0.9)', 0.7); } else { R(s.x - 2, s.y - 2, 5, 5, s.mine ? '#3fd0c0' : '#c880ff'); R(s.x - 1, s.y - 1, 3, 3, '#ffffff'); R(s.x - sign(s.vx) * 4, s.y - 1, 3, 3, s.mine ? '#1a7a8a' : '#6a3ab8'); glow(s.x, s.y, 14, s.mine ? 'rgba(90,230,220,0.9)' : 'rgba(200,110,255,0.9)', 0.8); } }
  for (const s of souls) { if (typeof fxhdSoul === 'function' && fxhdSoul(s)) continue; R(s.x - 1, s.y - 1, 3, 3, '#e8fff8'); glow(s.x, s.y, 9, 'rgba(110,230,210,0.8)', 0.7); }
  for (const hh of heroes) if (hh.st !== 'dead' && has(hh, 'varn') && hh.wardT <= 0) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const a = time * 2.2 + i * 2.094, px = round(hh.x + cos(a) * 14), py = round(hh.y - 22 + sin(a) * 5); g.fillStyle = '#ffe08a'; g.fillRect(px - 1, py - 2, 3, 4); g.fillStyle = '#ffffff'; g.fillRect(px, py - 1, 1, 2); } g.globalCompositeOperation = 'source-over'; }
  g.globalCompositeOperation = 'lighter';
  drawArcs(); drawBursts(); drawRings();
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  drawParts();
  g.globalAlpha = 1; g.textAlign = 'center';
  for (const n of fxNums) { const u = n.life / n.max, pop = n.big ? max(0, u - 0.8) * 5 : 0; g.font = n.big ? 'bold 10px monospace' : 'bold 8px monospace'; g.globalAlpha = min(1, u * 3); const X = round(n.x), Y = round(n.y - pop * 4); g.fillStyle = '#050308'; g.fillText(n.v, X + 1, Y + 1); g.fillText(n.v, X - 1, Y); g.fillStyle = pop > 0.5 ? '#ffffff' : n.c; g.fillText(n.v, X, Y); }
  g.globalAlpha = 1; g.restore();
  drawFrontFx(cx);
  tile(fore, camX * 1.6 + 60, -VY);
  for (const e of drift) { const x = (((e.x - camX * 0.8 + sin(time + e.p) * 9) % W) + W) % W, y = (T && T.key ? T.key === 'cathedral' : act === 1) ? H - ((e.y + time * e.s) % H) : (e.y + time * e.s * 1.4) % H; if (typeof fxhdDrift === 'function' && fxhdDrift(e, x, y)) continue; R(x, y - VY, e.s > 14 ? 2 : 1, 1, e.s > 12 ? T.drift : A[8]); }
  if (T.rain && !(typeof fxhdRain === 'function' && fxhdRain())) { g.fillStyle = T.rain; for (const r of rain) { r.y += r.v / 60; r.x -= r.v * 0.22 / 60; if (r.y > GY - r.l) { /* a drop ends on the floor line, with a one-frame splash on its edge; it never falls through the earth */ g.fillRect(round(r.x) - 1, GY - 1, 3, 1); g.fillRect(round(r.x), GY - 2, 1, 1); r.y = -VY - 8 - (round(r.x) * 7) % 40; r.x = random() * (W + 60); continue; } g.fillRect(round(r.x), round(r.y), 1, r.l); g.fillRect(round(r.x) - 1, round(r.y) + r.l, 1, 2); } }
  if (state === 'title') { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 46; i++) { const t = (time * (0.03 + hash(i, 1) * 0.05) + hash(i, 2)) % 1, x = (hash(i, 3) * W + sin(time * 0.7 + i) * 14 + t * 30) % W; g.fillStyle = i % 3 ? '#ff7a3a' : '#ffd27a'; g.globalAlpha = sin(t * PI) * 0.9; g.fillRect(round(x), round(H - t * H * 1.1), i % 5 ? 1 : 2, i % 5 ? 1 : 2); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  /* screen pass: bloom on the bright pixels, a colour grade per act, vignettes, flashes, colour split on big hits, cinema bars */
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (g === main) { const n = HIRES_NOW; if (sy > 0) g.drawImage(cv, 0, sy * n, W * n, n, 0, 0, W, sy); else if (sy < 0) g.drawImage(cv, 0, (H + sy - 1) * n, W * n, n, 0, H + sy, W, -sy); } // a shaken picture never shows an empty strip: the edge row is carried out to the border
  const cutOn = time - CUT.t0 < CUT.d && state === 'play' && g === main && !charUI;
  if (cutOn) { const fx = clamp(round(CUT.x - cx) - (W >> 2), 0, W >> 1), fy = clamp(round(CUT.y + VY + sy) - (H >> 2) - 20, 0, H >> 1); cutX.globalCompositeOperation = 'copy'; { const n = HIRES_NOW; cutX.drawImage(cv, fx * n, fy * n, (W >> 1) * n, (H >> 1) * n, 0, 0, cutC.width, cutC.height); } g.imageSmoothingEnabled = false; g.drawImage(cutC, 0, 0, cutC.width, cutC.height, 0, 0, W, H); }
  bloomPass();
  g.globalCompositeOperation = 'overlay'; g.fillStyle = T && T.grade || GRADE[act] || GRADE[0]; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.drawImage(vig, 0, 0);
  if (heroes.some(x => x.hp < (x.mhp || 100) * 0.35 && x.st !== 'dead') && state === 'play') { g.globalAlpha = 0.4 + 0.2 * sin(time * 6); g.drawImage(vigR, 0, 0); }
  if (state === 'play' && heroes.some(x => x.wrath > 0 && x.st !== 'dead')) { const wl = min(1, max(...heroes.map(x => x.st !== 'dead' ? x.wrath : 0))); g.globalAlpha = wl * (0.3 + 0.16 * sin(time * 5.4)); g.drawImage(vigR, 0, 0); }
  if (hurtT > 0) { g.globalAlpha = min(1, hurtT); g.drawImage(vigR, 0, 0); } if (finT > 0) { g.globalAlpha = min(1, finT) * 0.75; g.drawImage(vig, 0, 0); g.globalAlpha = min(1, finT) * 0.35; g.drawImage(vigR, 0, 0); } g.globalAlpha = 1;
  { const fd = clamp(time - flashRT, 0, 0.05); flashRT = time; if (hs > 0 && state === 'play' && !dlgQ.length && !charUI) for (const e of ens) if (e.flash > 0) e.flash = max(0, e.flash - fd); if (hs > 0) flash = max(0, flash - fd * 2.2); else if (slow > 0) flash = max(0, flash - fd * 1.54); } // the flash fades in real time, also through hit-stop and slow motion
   if (flash > 0) { g.fillStyle = `rgba(255,255,255,${(flash < 0.3 ? flash : 0.3 + (min(1, flash) - 0.3) * 0.35).toFixed(3)})`; g.fillRect(0, 0, W, H); }
  if (chromaT > 0.15) chromaT = 0.15; if (chromaT > 0.02) chromaPass(1); // colour fringing stays a one-pixel flicker of a few frames, never a smear
  if (lbar > 0.02 || cutOn) { const hh = cutOn ? 30 : round(22 * ease(clamp(lbar, 0, 1))); g.fillStyle = '#000'; g.fillRect(0, 0, W, hh); g.fillRect(0, H - hh, W, hh); g.fillStyle = '#5a1420'; g.fillRect(0, hh, W, 1); g.fillRect(0, H - hh - 1, W, 1); }
  if (state === 'play' && goT > 0 && !lock && !dlgQ.length && lbar < 0.5 && !charUI) { // the way is open: three marching arrows at the right edge
    const y = 112, lit = floor(time * 5) % 3, on = goT > 0.6 || floor(time * 10) % 2; if (on) for (let k = 0; k < 3; k++) { const x0 = W - 46 + k * 10; for (const [ox, oy, c] of [[1, 1, '#0a0408'], [0, 0, k === lit ? '#ffffff' : '#ffe6a0']]) { g.fillStyle = c; for (let i = 0; i < 5; i++) { g.fillRect(x0 + i + ox, y + i + oy, 3, 1); g.fillRect(x0 + i + ox, y + 8 - i + oy, 3, 1); } } }
    if (on && typeof hfText === 'function' && typeof HF5 !== 'undefined') hfText(HF5, 'VIDARE', W - 31, y + 14, '#ffe6a0', 1, 1); }
  if (state === 'play') { if (lbar < 0.5 && !dlgQ.length && !cutOn) drawHud(); if (charUI) drawChar(); }
  if (state === 'play' && heroes.length && !alive().length && deadT > 0.25) { /* the death state: the picture sinks into red in three hard steps and the words stay until Enter */ const k = deadT < 0.5 ? 0.3 : deadT < 0.8 ? 0.44 : 0.52, my = 96; g.globalCompositeOperation = 'multiply'; g.globalAlpha = k; g.fillStyle = '#a03a40'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (deadT > 0.8 && typeof hfText === 'function' && typeof HF5 !== 'undefined') { const d = deadT < 0.86 ? 2 : deadT < 0.92 ? 1 : 0, rw = min(110, round((deadT - 0.8) * 600)); hfText(HF5, 'DU FÖLL', W >> 1, my, '#e02a2a', 1, 0, d, 3); g.fillStyle = '#050308'; g.fillRect((W >> 1) - rw - 1, my + 27, rw * 2 + 2, 3); g.fillStyle = '#b01420'; g.fillRect((W >> 1) - rw, my + 28, rw * 2, 1); g.fillStyle = '#050308'; g.fillRect((W >> 1) - 3, my + 26, 7, 5); g.fillStyle = '#c8963c'; g.fillRect((W >> 1) - 2, my + 27, 5, 3);
      if (deadT > 1.2) hfText(HF5, ckZ > 0 ? 'ENTER  RES DIG VID SENASTE STRIDEN' : 'ENTER  RES DIG IGEN', W >> 1, my + 38, floor(time * 2.5) % 2 ? '#ffe6a0' : '#c8963c', 1, 0); } }
  if (cutOn) { CUT.ky = kickY; kickY = 1e5; } /* js/hud.js draws the damage numbers after this at the unscaled places: pushed off the picture for these frames, put back at the top of the next update or render */
}
const FXC = [['#ff5a9a', '#a8163c', '#3a0a3c'], ['#ff7a3a', '#c8280e', '#5a0c08'], ['#ff2a4a', '#8c1420', '#3a060c'], ['#ffd060', '#c8963c', '#5a4410']];
const GRADE = ['rgba(40,96,84,0.2)', 'rgba(150,24,10,0.16)', 'rgba(24,56,150,0.22)'], RANKS = [[5, 'RÅ', '#b8b09a'], [10, 'GRYM', '#e0a040'], [18, 'BLODIG', '#e02a2a'], [28, 'SKONINGSLÖS', '#ff5a2a'], [40, 'DÖDSÄNGEL', '#ffffff']];
const vigR = (() => { const c = mk(W, H), x = c.getContext('2d'), gr = x.createRadialGradient(W / 2, H * 0.5, 70, W / 2, H * 0.5, 290); gr.addColorStop(0, 'rgba(160,0,10,0)'); gr.addColorStop(0.6, 'rgba(160,0,10,0.25)'); gr.addColorStop(1, 'rgba(200,10,16,0.85)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); return c; })();
const blA = mk(120, 68), blX = blA.getContext('2d'), chA = mk(W, H), chX = chA.getContext('2d'), chB = mk(W, H), chY = chB.getContext('2d');
function bloomPass() { blX.globalCompositeOperation = 'copy'; blX.drawImage(cv, 0, 0, 120, 68); blX.globalCompositeOperation = 'multiply'; blX.drawImage(blA, 0, 0); blX.drawImage(blA, 0, 0); main.globalCompositeOperation = 'lighter'; main.globalAlpha = 0.5; main.imageSmoothingEnabled = true; main.drawImage(blA, 0, 0, W, H); main.globalAlpha = 1; main.globalCompositeOperation = 'source-over'; }
function chromaPass(k) { chX.globalCompositeOperation = 'copy'; chX.drawImage(cv, 0, 0); chX.globalCompositeOperation = 'multiply'; chX.fillStyle = '#ff0000'; chX.fillRect(0, 0, W, H); chY.globalCompositeOperation = 'copy'; chY.drawImage(cv, 0, 0); chY.globalCompositeOperation = 'multiply'; chY.fillStyle = '#00ffff'; chY.fillRect(0, 0, W, H);
  main.globalCompositeOperation = 'source-over'; main.fillStyle = '#000'; main.fillRect(0, 0, W, H); main.globalCompositeOperation = 'lighter'; main.drawImage(chA, -k, 0); main.drawImage(chB, k, 0); main.globalCompositeOperation = 'source-over'; }

/* ---------- HUD: a carved status frame per hero, mirrored for the second player ---------- */
function hudDisc(B, cx, cy, r, f) { for (let dy = -r; dy <= r; dy++) { const w = floor(sqrt(r * r - dy * dy) + 0.5); B(cx - w, cy + dy, w * 2 + 1, 1, f(dy)); } }
function drawHud() {
  for (const h of heroes) { const m = (h.slot ?? h.id) === 1, p = h.pg || PROG[0], wr = h.wrath > 0, dead = h.st === 'dead', mhp = h.mhp || 100, hp = clamp(h.hp / mhp, 0, 1), fw = round(100 * hp), lw = round(100 * clamp(h.hpLag / mhp, 0, 1)), low = hp < 0.35 && !dead,
      B = (x, y, w, hh, c) => { if (w <= 0 || hh <= 0) return; g.fillStyle = c; g.fillRect(m ? W - x - w : x, y, w, hh); }, TX = x => m ? W - x : x;
    /* bone and iron housing */
    B(23, 4, 115, 12, '#050308'); B(24, 5, 113, 1, '#d8d0b8'); B(24, 6, 113, 1, '#8a8474'); B(24, 13, 113, 1, '#4a3c44'); B(24, 14, 113, 1, '#1c1a26');
    for (let i = 0; i < 5; i++) { B(30 + i * 24, 4, 3, 1, '#d8d0b8'); B(31 + i * 24, 3, 1, 1, '#ffffff'); B(30 + i * 24, 15, 3, 1, '#4a3c44'); }
    B(27, 7, 102, 6, '#14060a');
    /* health as blood behind glass: shaded rows, a meniscus that wobbles, a drifting glint, bubbles, and a pale lag of the damage just taken */
    const HC = ['#ff8a7a', '#e02a2a', '#c8141e', '#b01420', '#8a0e16', '#5a0810'];
    if (lw > fw) { B(28 + fw, 7, lw - fw, 6, '#e8c8b8'); B(28 + fw, 10, lw - fw, 3, '#b89888'); }
    for (let r = 0; r < 6; r++) B(28, 7 + r, clamp(fw + (fw < 100 && fw > 2 ? round(sin(time * 5 + r * 1.1) * 1.2) : 0), 0, 100), 1, low && floor(time * 6) % 2 && r < 2 ? '#ffffff' : HC[r]);
    if (fw > 8) { const gx = floor((time * 46) % 150) - 20; for (let k = 0; k < 5; k++) { const x = gx + k; if (x > 0 && x < fw - 1) B(28 + x, 8 + (k > 2 ? 1 : 0), 1, 1, '#ffd0c8'); } for (let i = 0; i < 3; i++) B(28 + floor((i * 37 + time * (5 + i * 2)) % fw), 12 - floor((time * 3 + i * 1.3) % 5), 1, 1, '#ff6a5a'); }
    for (let i = 20; i < 100; i += 20) B(28 + i, 7, 1, 6, 'rgba(0,0,0,0.3)'); B(28, 7, 100, 1, 'rgba(255,255,255,0.14)');
    if (low) B(28 + max(0, fw - 1), 13, 1, 1 + floor((time * 5) % 4), '#c8141e');
    B(129, 5, 3, 10, '#8a8474'); B(129, 5, 3, 1, '#d8d0b8'); B(132, 7, 2, 6, '#b8b09a'); B(134, 9, 2, 2, '#d8d0b8'); B(136, 9, 1, 2, '#ffffff');
    /* mana and stamina as thin inset bars, skill pips, experience */
    const mw = round(76 * clamp(h.mana / (h.mmana || 100), 0, 1)), sw = round(52 * clamp(h.stam / 100, 0, 1)), xw = round(80 * clamp(p.xp / xpNeed(p.lvl), 0, 1)), SK = SKILLS[h.id] || [];
    B(27, 16, 82, 5, '#050308'); B(28, 16, 80, 1, '#5a5868'); B(29, 17, 76, 3, '#0a0c20'); B(29, 17, mw, 1, '#9ab0ff'); B(29, 18, mw, 1, '#3a52e0'); B(29, 19, mw, 1, '#1c2a90'); if (mw > 4) B(29 + floor((time * 30) % mw), 17, 2, 1, '#ffffff'); B(105, 17, 3, 3, '#8a8474');
    B(27, 21, 56, 4, '#050308'); B(29, 22, 52, 2, '#1a160a'); B(29, 22, sw, 1, '#f0e0a0'); B(29, 23, sw, 1, '#b8a050'); B(81, 22, 2, 2, '#8a8474');
    for (let i = 0; i < 2; i++) if (has(h, SK[i])) { const ok = SK[i] === 'virvel' ? h.stam >= 30 : h.mana >= (SK[i] === 'vigd' ? 40 : 25); B(86 + i * 9, 21, 7, 5, '#050308'); B(87 + i * 9, 22, 5, 3, ok ? (h.id ? '#ffd060' : '#5fe8d0') : '#2a2a34'); if (ok) B(88 + i * 9, 22, 2, 1, '#ffffff'); }
    B(27, 26, 84, 3, '#050308'); B(29, 27, 80, 1, '#2a1c0a'); B(29, 27, xw, 1, h.xpPop > 0 ? '#ffffff' : '#c8963c'); if (xw > 0) B(28 + xw, 27, 1, 1, '#ffe6a0');
    /* rune gem: fills from the bottom and flares when full */
    const rg = clamp(h.rage / 100, 0, 1), full = h.rage >= 100, GC = h.id ? ['#fff8dc', '#ffd060', '#c8963c'] : ['#bff8ee', '#3fd0c0', '#1a7a8a'];
    for (let dy = -7; dy <= 7; dy++) { const w = 7 - abs(dy); B(120 - w, 22 + dy, w * 2 + 1, 1, dy < -2 ? '#ffe6a0' : dy < 3 ? '#c8963c' : '#7a5a20'); }
    for (let dy = -5; dy <= 5; dy++) { const w = 5 - abs(dy), lit = rg > 0 && (5 - dy) / 10 <= rg + 0.001; B(120 - w, 22 + dy, w * 2 + 1, 1, lit ? (full && floor(time * 8) % 2 ? '#ffffff' : GC[1]) : '#0a1418'); if (lit && w > 1) { B(120 - w, 22 + dy, 1, 1, GC[0]); B(120 + w, 22 + dy, 1, 1, GC[2]); } }
    if (full) { glow(TX(120.5), 22, 16 + sin(time * 8) * 3, h.id ? 'rgba(255,220,120,0.9)' : 'rgba(90,230,220,0.9)', 0.8); const r = 8 + round((sin(time * 10) + 1) * 2); B(120 - r, 22, r * 2 + 1, 1, '#ffffff'); B(120, 22 - r, 1, r * 2 + 1, '#ffffff'); }
    /* medallion with the class emblem and the level on a plaque */
    if (low || wr) glow(TX(13.5), 14, 22, wr ? 'rgba(255,110,40,0.9)' : 'rgba(255,30,30,0.9)', 0.45 + 0.25 * sin(time * 7));
    hudDisc(B, 13, 14, 13, () => '#050308'); hudDisc(B, 13, 14, 12, dy => dy < -5 ? '#ffe6a0' : dy < 4 ? '#c8963c' : '#7a5a20'); hudDisc(B, 13, 14, 10, dy => dy < 0 ? '#3a2a10' : '#1c1408');
    hudDisc(B, 13, 14, 9, dy => wr ? (dy < 0 ? '#c8280e' : '#7a1408') : h.id ? (dy < 0 ? '#6a5a20' : '#3a3210') : dy < 0 ? '#5a0a16' : '#30050c');
    B(12, 1, 3, 2, '#ffffff'); B(12, 26, 3, 2, '#7a5a20'); B(0, 13, 2, 3, '#ffe6a0'); B(25, 13, 2, 3, '#c8963c');
    if (h.id) { B(12, 6, 3, 15, '#fff8dc'); B(8, 9, 11, 3, '#fff8dc'); B(13, 6, 1, 15, '#ffd060'); B(8, 10, 11, 1, '#ffd060'); B(11, 20, 5, 2, '#c8963c'); }
    else { for (let k = 2; k < 12; k++) { B(8 + k, 19 - k, 2, 1, k > 9 ? '#ffffff' : '#e6eaf4'); B(8 + k, 20 - k, 1, 1, '#6a6880'); } B(9, 14, 2, 2, '#c8963c'); B(12, 17, 2, 2, '#c8963c'); B(7, 20, 2, 2, '#c8963c'); B(10, 16, 2, 2, '#ffe6a0'); }
    if (wr) for (let i = -3; i <= 3; i++) { const fh = 2 + round((sin(time * 12 + i * 1.7) + 1) * 2.5); B(13 + i * 3, 3 - fh + abs(i), 2, fh, i % 2 ? '#ff7a3a' : '#ffd27a'); }
    if (dead) hudDisc(B, 13, 14, 12, () => 'rgba(0,0,0,0.6)');
    B(5, 24, 17, 9, '#050308'); B(6, 24, 15, 1, '#c8963c'); B(6, 32, 15, 1, '#7a5a20'); B(5, 25, 1, 7, '#c8963c'); B(21, 25, 1, 7, '#7a5a20');
    g.font = 'bold 8px monospace'; g.textAlign = 'center'; g.fillStyle = h.lvlT > 0 && floor(time * 10) % 2 ? '#ffffff' : '#ffe6a0'; g.fillText(String(p.lvl), TX(13.5), 31);
    g.textAlign = m ? 'right' : 'left'; g.font = '8px monospace';
    if ((p.ap || p.tp) && !dead && floor(time * 2.5) % 2) { const s = (twoP && m ? 'BACKSTEG' : 'TAB') + ': NYA POÄNG'; g.fillStyle = '#050308'; g.fillText(s, TX(28) + 1, 38); g.fillStyle = '#ffd060'; g.fillText(s, TX(28), 37); }
    /* hit chain and style rank */
    if (h.chain >= 3 && h.chainT > 0) { const rk = RANKS.filter(r => h.chain >= r[0]).pop(), pop = round(h.chainPop * 3), s = h.chain + ' TRÄFFAR'; g.font = 'bold 10px monospace'; g.fillStyle = '#050308'; g.fillText(s, TX(8) + 1, 52 - pop); g.fillStyle = h.chainPop > 0.5 ? '#ffffff' : '#e8d8c8'; g.fillText(s, TX(8), 51 - pop);
      if (rk) { g.fillStyle = '#050308'; g.fillText(rk[1], TX(8) + 1, 63); g.fillStyle = rk[2]; g.fillText(rk[1], TX(8), 62); } B(8, 65, round(60 * h.chainT / 2.8), 1, rk ? rk[2] : '#8a8474'); }
  }
  if (bossRef && !bossRef.dead && cineT < 1.2) { const w = 220, ph = bossRef.phase || 1, x = W / 2 - w / 2 + (bossRef.flash > 0 ? round(rnd(-1, 1)) : 0), fw = round(w * clamp(bossRef.hp / bossRef.max, 0, 1)), C = ph > 2 ? ['#ffb04a', '#ff5a2a', '#c8280e', '#7a1408'] : ph > 1 ? ['#ff8a6a', '#e02a2a', '#a01018', '#5a0810'] : ['#ff5a4a', '#b01420', '#8a0e16', '#4a0610'];
    R(x - 4, 30, w + 8, 10, '#050308'); R(x - 3, 31, w + 6, 1, '#d8d0b8'); R(x - 3, 38, w + 6, 1, '#4a3c44'); R(x, 32, w, 6, '#14060a'); R(x, 32, round(w * clamp(bossLag, 0, 1)), 6, '#e8c8b8'); R(x, 32, fw, 1, C[0]); R(x, 33, fw, 2, C[1]); R(x, 35, fw, 2, C[2]); R(x, 37, fw, 1, C[3]);
    if (fw > 10) R(x + floor((time * 60) % fw), 33, 3, 1, '#ffd0c8'); for (const q of [0.33, 0.66]) { R(x + round(w * q), 31, 1, 8, '#050308'); R(x + round(w * q) - 1, 30, 3, 1, '#c8963c'); R(x + round(w * q) - 1, 39, 3, 1, '#c8963c'); }
    for (const sd of [0, 1]) { const ex = sd ? x + w + 3 : x - 8; R(ex, 29, 5, 12, '#8a8474'); R(ex, 29, 5, 1, '#d8d0b8'); R(ex + 1, 33, 1, 2, '#12080c'); R(ex + 3, 33, 1, 2, '#12080c'); R(ex + 1, 37, 3, 1, '#12080c'); R(ex + 2, 26, 1, 3, '#c8963c'); R(ex + 1, 27, 3, 1, '#c8963c'); } }
}

/* ---------- character screen: attributes and the talent tree ---------- */
function wrapTxt(s, n) { const out = []; let ln = ''; for (const w of s.split(' ')) { if ((ln + ' ' + w).length > n && ln) { out.push(ln); ln = w; } else ln = ln ? ln + ' ' + w : w; } if (ln) out.push(ln); return out; }
function runeGlyph(x, y, seed, c) { const P = i => [x - 6 + (i % 3) * 6, y - 7 + floor(i / 3) * 7]; let a = floor(hash(seed, 1) * 9); for (let k = 0; k < 4; k++) { let b = floor(hash(seed, k + 2) * 9); if (b === a) b = (a + 4) % 9; const p0 = P(a), p1 = P(b); line(g, p0[0], p0[1], p1[0], p1[1], c, k === 0 ? 2 : 1); a = b; } }
function canLearn(h, c, r) { const p = h.pg, br = TAL[h.id][c].t; return !p.tal[br[r][0]] && p.tp > 0 && p.lvl >= TREQ[r] && (r === 0 || !!p.tal[br[r - 1][0]]); }
function charKey(code) { const s = charUI, h = heroes[s.p]; if (!h || code === 'Tab' || code === 'Backspace' || code === 'Escape') { charUI = null; sfx.ui(); return; }
  const km = h.km, p = h.pg, p2 = twoP && (h.slot ?? h.id) === 1, dn = p2 ? code === 'ArrowDown' : code === 'KeyS' || (!twoP && code === 'ArrowDown');
  if (code === km.atk || code === 'Enter') {
    if (s.c === 0) { if (p.ap > 0) { const k = ATTR[s.r][0]; p[k]++; p.ap--; applyStats(h); if (h.st !== 'dead') { if (k === 'vit') h.hp = min(h.mhp, h.hp + 12); if (k === 'ene') h.mana = min(h.mmana, h.mana + 12); } sfx.ok(); } else sfx.no(); }
    else if (canLearn(h, s.c - 1, s.r)) { p.tal[TAL[h.id][s.c - 1].t[s.r][0]] = 1; p.tp--; applyStats(h); sfx.ok(); sfx.holy(); s.pop = 1; } else sfx.no(); return; }
  const lr = km.l.includes(code) || km.r.includes(code); if (km.l.includes(code)) s.c = (s.c + 3) % 4; else if (km.r.includes(code)) s.c = (s.c + 1) % 4; else if (code !== 'Space' && km.jump.includes(code)) s.r--; else if (dn) s.r++; else return;
  const n = s.c === 0 ? 4 : 3; s.r = lr ? clamp(s.r, 0, n - 1) : (s.r + n) % n; sfx.ui(); }
function drawChar() { const s = charUI, h = heroes[s.p]; if (!h) { charUI = null; return; } const p = h.pg, TR = TAL[h.id], gold = '#c8963c', key = k => (h.km[k] || '').replace('Key', ''), T8 = '8px monospace', B8 = 'bold 8px monospace';
  const F = (x, y, w, hh, c) => { g.fillStyle = c; g.fillRect(x, y, w, hh); }, box = (x, y, w, hh, bg) => { F(x, y, w, hh, bg); F(x, y, w, 1, gold); F(x, y + hh - 1, w, 1, '#7a5a20'); F(x, y, 1, hh, gold); F(x + w - 1, y, 1, hh, '#7a5a20'); }, txt = (t, x, y, c, f = T8, al = 'left') => { g.font = f; g.textAlign = al; g.fillStyle = '#000'; g.fillText(t, x + 1, y + 1); g.fillStyle = c; g.fillText(t, x, y); };
  F(0, 0, W, H, 'rgba(4,2,6,0.88)'); box(14, 8, 452, 254, '#0a0608'); F(17, 11, 446, 1, '#5a1420'); F(17, 258, 446, 1, '#5a1420'); F(17, 11, 1, 248, '#5a1420'); F(462, 11, 1, 248, '#5a1420');
  for (const [cx, cy] of [[14, 8], [465, 8], [14, 261], [465, 261]]) for (let d = -3; d <= 3; d++) F(cx - (3 - abs(d)), cy + d, (3 - abs(d)) * 2 + 1, 1, d < 0 ? '#ffe6a0' : gold);
  txt((h.id ? 'PALADIN' : 'KRIGARE') + '  ·  NIVÅ ' + p.lvl, 26, 26, '#ffe6a0', 'bold 10px monospace'); txt('ERFARENHET ' + floor(p.xp) + ' / ' + xpNeed(p.lvl), 454, 25, '#b8a878', T8, 'right');
  F(26, 30, 428, 4, '#050308'); F(27, 31, 426, 2, '#2a1c0a'); F(27, 31, round(426 * clamp(p.xp / xpNeed(p.lvl), 0, 1)), 2, gold); F(27, 31, round(426 * clamp(p.xp / xpNeed(p.lvl), 0, 1)), 1, '#ffe6a0');
  /* attributes */
  box(24, 40, 156, 150, '#0e0a10'); txt('EGENSKAPER', 32, 53, '#d8281e', B8); txt('POÄNG ' + p.ap, 172, 53, p.ap ? '#ffd060' : '#7a6066', B8, 'right');
  ATTR.forEach((a, i) => { const y = 60 + i * 24, sel = s.c === 0 && s.r === i; if (sel) { F(27, y, 150, 22, '#2a0a12'); F(27, y, 2, 22, '#ffd060'); } txt(a[1], 34, y + 10, sel ? '#ffffff' : '#e8d8c8', B8); txt(String(p[a[0]]), 160, y + 10, '#ffe6a0', B8, 'right'); if (p.ap > 0) txt('+', 171, y + 10, sel && floor(time * 4) % 2 ? '#ffffff' : '#ffd060', B8, 'right'); txt(a[2], 34, y + 19, '#8a7a70'); });
  txt('Hälsa ' + round(h.mhp) + '   Mana ' + round(h.mmana), 32, 166, '#b8a878'); txt('Skada +' + round((h.dmgM - 1) * 100) + '%   Fart +' + round((h.spdM - 1) * 100) + '%', 32, 176, '#b8a878'); txt('Huggtakt +' + round((h.atkM - 1) * 100) + '%', 32, 186, '#b8a878');
  /* talent tree: three branches, three tiers */
  box(186, 40, 270, 150, '#0e0a10'); txt('TALANGER', 194, 53, '#d8281e', B8); txt('POÄNG ' + p.tp, 448, 53, p.tp ? '#ffd060' : '#7a6066', B8, 'right');
  let selT = null;
  TR.forEach((br, c) => { const cx = 232 + c * 90; txt(br.n, cx, 64, '#b8a878', T8, 'center');
    br.t.forEach((tl, r) => { const y = 70 + r * 38, own = !!p.tal[tl[0]], av = canLearn(h, c, r), sel = s.c === c + 1 && s.r === r; if (sel) selT = [tl, own, av, r, r ? br.t[r - 1][1] : ''];
      if (r < 2) F(cx, y + 24, 1, 14, p.tal[tl[0]] ? gold : '#3a2e34');
      F(cx - 12, y, 25, 25, own ? '#ffe6a0' : av ? (floor(time * 3) % 2 ? '#c8963c' : '#8a7a50') : '#2a2228'); F(cx - 11, y + 1, 23, 23, own ? (h.id ? '#4a3a10' : '#4a0814') : '#0e0a10'); if (own) F(cx - 11, y + 1, 23, 1, h.id ? '#8a7a30' : '#8e1e24');
      runeGlyph(cx, y + 13, c * 3 + r + h.id * 9 + 1, own ? (h.id ? '#fff8dc' : '#ff8a7a') : av ? '#b8a878' : '#4a3c44'); if (tl[3]) { F(cx + 8, y + 2, 3, 3, own ? '#ffffff' : '#8a8474'); F(cx + 9, y + 1, 1, 5, own ? '#ffffff' : '#8a8474'); F(cx + 7, y + 3, 5, 1, own ? '#ffffff' : '#8a8474'); }
      if (own && s.pop > 0 && sel) glow(cx, y + 12, 30, 'rgba(255,220,120,0.9)', s.pop);
      if (sel) { const o = 14 + round(abs(sin(time * 5)) * 2); for (const [ax, ay] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { F(cx + ax * o - (ax > 0 ? 4 : 0), y + 12 + ay * o, 5, 1, '#ffffff'); F(cx + ax * o, y + 12 + ay * o - (ay > 0 ? 4 : 0), 1, 5, '#ffffff'); } }
      txt(tl[1], cx, y + 34, own ? '#ffe6a0' : av ? '#e8d8c8' : '#6a5a60', T8, 'center'); }); });
  if (s.pop > 0) s.pop = max(0, s.pop - 0.03);
  /* description of the selection */
  box(24, 196, 432, 48, '#0e0a10');
  if (s.c === 0) { const a = ATTR[s.r]; txt(a[1], 32, 209, '#ffe6a0', B8); txt(p.ap ? 'TRYCK HUGG FÖR ATT LÄGGA EN POÄNG' : 'INGA POÄNG ATT LÄGGA', 448, 209, p.ap ? '#ffd060' : '#7a6066', T8, 'right'); txt(['Styrka ökar all skada du gör med vapnet, sex procent per poäng.', 'Smidighet ger snabbare steg och hugg, och rullningen kostar mindre uthållighet.', 'Livskraft höjer din maximala hälsa med tolv per poäng.', 'Energi höjer din maximala mana med tolv och låter den återvända snabbare.'][s.r], 32, 222, '#c8b4a8'); }
  else if (selT) { const [tl, own, av, r, prev] = selT; txt(tl[1].toUpperCase(), 32, 209, '#ffe6a0', B8); txt(own ? 'UPPLÅST' : av ? 'TRYCK HUGG FÖR ATT LÄRA' : p.lvl < TREQ[r] ? 'KRÄVER NIVÅ ' + TREQ[r] : r && !p.tal[TR[s.c - 1].t[r - 1][0]] ? 'KRÄVER ' + prev.toUpperCase() : 'INGA TALANGPOÄNG', 448, 209, own ? '#5fe8d0' : av ? '#ffd060' : '#b05050', T8, 'right');
    wrapTxt(tl[2].replace('{1}', key('sk1')).replace('{2}', key('sk2')), 84).forEach((ln, i) => txt(ln, 32, 222 + i * 10, '#c8b4a8')); }
  txt('RÖRELSETANGENTER: FLYTTA   ·   HUGG: VÄLJ   ·   ' + (twoP && (h.slot ?? h.id) ? 'BACKSTEG' : 'TAB') + ': STÄNG', W / 2, 255, '#7a6066', T8, 'center'); g.textAlign = 'left'; }
function frame(now) {
  let dt = min(0.05, (now - last) / 1000 || 0); last = now; time += dt; const rdt = dt;
  if (T && allDead()) dlgDrop();
  if (dlgQ.length) { const full = dlgQ[0][1], n0 = floor(dlgT * 46); dlgT += dt; const n1 = min(full.length, floor(dlgT * 46)); if (n1 !== min(full.length, n0)) { $('dlg').querySelector('span').textContent = full.slice(0, n1); if (n1 % 3 === 0) sfx.txt(); } }
  lbar += (((cineT > 0 || finT > 0.2 || bossDie > 0) && state === 'play' ? 1 : 0) - lbar) * min(1, rdt * 7); chromaT = max(0, chromaT - rdt);
  if (state === 'title') { const f = 0.75 + 0.25 * sin(time * 2.3) + (random() < 0.04 ? -0.3 : 0); $('title').style.textShadow = `0 0 ${round(22 + 18 * f)}px rgba(200,24,16,${(0.6 + 0.4 * f).toFixed(2)}),0 0 5px #ff5a2a,0 3px 0 #2a0406`; }
  if (T) { if (state === 'play' && !dlgQ.length && !charUI) { if (hs > 0) hs -= dt; else { const ts = timeScale(); if (slow > 0) slow -= dt; dt *= ts; try { update(dt); } catch (e) { if (errN++ < 20) console.error(e); } } } else if (state === 'title' && L > W + 400) camX = (L - W) / 2 + sin(time * 0.06) * min(260, (L - W) / 2 - 20); try { render(); } catch (e) { g = main; if (errN++ < 20) console.error(e); } }
  else { main.fillStyle = '#000'; main.fillRect(0, 0, W, H); }
  requestAnimationFrame(frame);
}
