/* Askfall: hero select before the game starts, and the heavy gothic light pass over the levels. */
const STONE = ['#030206', '#07050c', '#0c0912', '#120e1a', '#1a1422', '#231a2c', '#2e2236', '#3a2c42', '#48384e', '#5a485e', '#70606e', '#8c7c86', '#b0a2a6'];
const SEL = { bg: null, pick: [0, 1], ready: [false, false], dh: [], just: false, t0: 0, NX: [150, 330] };
const CLS = [
  { name: 'KRIGAREN', kind: 'Tvåhandssvärd · vrede', text: 'En ärrad svärdsman som bär ett svärd större än han själv. Tunga hugg, lång räckvidd, och en vrede som sätter klingan i brand.', st: [9, 6, 7, 3], col: '255,60,40' },
  { name: 'PALADINEN', kind: 'Hammare och sköld · helig kraft', text: 'En edsvuren riddare av ljuset. Krossar med stridshammaren, stöter med skölden och helar sin vapenbroder med helig eld.', st: [6, 4, 8, 8], col: '255,205,110' }];
function buildSel() {
  const inN = (x, y, grow) => { for (const cx of SEL.NX) { const d = abs(x - cx), r = 50 + grow; if (y > 160 || d > r) continue; if (y >= 78 || d * d + (78 - y) ** 2 < r * r) return cx; } return 0; };
  SEL.bg = paint(W, H, (x, y) => {
    if (y >= 160) { const k = (y - 160); let v = 0.26 + k / 500 - (k % 14 === 0 ? 0.07 : 0) - ((x + k * 2) % 46 === 0 ? 0.05 : 0); for (const cx of SEL.NX) v += exp(-abs(x - cx) / 46) * 0.2 * exp(-k / 40); return clamp(v + (hash(x, y) - 0.5) * 0.04, 0, 1); }
    const n = inN(x, y, 0); if (n) { if (!inN(x, y, -3)) return 0.5; return clamp(0.03 + exp(-hypot(x - n, (y - 74) * 0.7) / 44) * 0.42 + (hash(x, y) - 0.5) * 0.03, 0, 1); }
    if (inN(x, y, 4)) return 0.05;
    const row = floor(y / 11), bx = (x + (row % 2) * 11) % 22, mort = y % 11 === 0 || bx === 0; let v = mort ? 0.06 : 0.15 + hash(floor((x + (row % 2) * 11) / 22), row) * 0.07 + (y % 11 === 1 ? 0.05 : 0) + (fbm(x * 0.03, y * 0.03) - 0.5) * 0.1;
    return clamp(v * (0.7 + y / 160 * 0.9) + 0.03, 0, 1); }, STONE);
  const c = SEL.bg.getContext('2d'); for (const cx of SEL.NX) { c.fillStyle = '#2e2236'; c.fillRect(cx - 40, 158, 80, 4); c.fillStyle = '#48384e'; c.fillRect(cx - 40, 158, 80, 1); c.fillStyle = '#1a1422'; c.fillRect(cx - 46, 162, 92, 5); c.fillStyle = '#3a2c42'; c.fillRect(cx - 46, 162, 92, 1); }
  for (let i = 0; i < 2; i++) { const h = mkHero0(0); h.id = i; h.km = { l: [], r: [], jump: [] }; h.face = i ? -1 : 1; h.x = -4000 - i * 400; h.y = GY; SEL.dh.push(h); }
}
function selDom() { const two = twoP; for (let i = 0; i < 2; i++) { const who = []; if (SEL.pick[0] === i) who.push((two ? 'SPELARE 1' : 'DITT VAL') + (two && SEL.ready[0] ? ' · REDO' : '')); if (two && SEL.pick[1] === i) who.push('SPELARE 2' + (SEL.ready[1] ? ' · REDO' : '')); const p = $('pn' + i); p.querySelector('em').textContent = who.join('   ') || '\u00a0'; p.classList.toggle('on', who.length > 0); }
  $('selk').innerHTML = two ? 'SPELARE 1: A / D väljer · J klar &nbsp;&nbsp;&nbsp; SPELARE 2: pilar väljer · , klar &nbsp;&nbsp;&nbsp; ESC tillbaka' : 'A / D eller pilar väljer &nbsp;·&nbsp; ENTER börjar &nbsp;·&nbsp; ESC tillbaka'; }
function selOpen() { if (!SEL.bg) buildSel(); state = 'select'; SEL.just = true; SEL.t0 = time; SEL.ready = [false, false]; if (!twoP) SEL.pick[1] = 1 - SEL.pick[0]; for (const id of ['sub', 'start', 'keys']) $(id).classList.add('hide'); $('sel').classList.remove('hide'); selDom(); }
function selGo() { $('sel').classList.add('hide'); state = 'title'; advance0(); flash = 0.5; }
function selKey(code) {
  if (code === 'Escape' || code === 'Backspace') { $('sel').classList.add('hide'); for (const id of ['sub', 'start', 'keys']) $(id).classList.remove('hide'); state = 'title'; return; }
  const tick = () => { try { noise(0.04, 900, 0.1); } catch (e) { } };
  if (!twoP) { if (['KeyA', 'ArrowLeft'].includes(code)) { SEL.pick[0] = 0; tick(); } else if (['KeyD', 'ArrowRight'].includes(code)) { SEL.pick[0] = 1; tick(); } else if (['Enter', 'KeyJ', 'Space'].includes(code)) return selGo(); }
  else { if (!SEL.ready[0]) { if (code === 'KeyA') { SEL.pick[0] = 0; tick(); } if (code === 'KeyD') { SEL.pick[0] = 1; tick(); } } if (!SEL.ready[1]) { if (code === 'ArrowLeft') { SEL.pick[1] = 0; tick(); } if (code === 'ArrowRight') { SEL.pick[1] = 1; tick(); } }
    if (code === 'KeyJ') SEL.ready[0] = !SEL.ready[0]; if (code === 'Comma') SEL.ready[1] = !SEL.ready[1]; if (code === 'Enter') SEL.ready = [true, true]; if (SEL.ready[0] && SEL.ready[1]) return selGo(); }
  selDom();
}
function drawSel() {
  const t = time; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(SEL.bg, 0, 0);
  const on = i => SEL.pick[0] === i || (twoP && SEL.pick[1] === i);
  for (let i = 0; i < 2; i++) { const cx = SEL.NX[i], C = CLS[i].col, s = on(i), pu = 0.5 + 0.5 * sin(t * 2.4 + i);
    glow(cx, 88, 100, `rgba(${C},0.9)`, s ? 0.5 + 0.15 * pu : 0.12);
    if (s) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(${C},${0.07 + 0.03 * pu})`; g.beginPath(); g.moveTo(cx - 14, 0); g.lineTo(cx + 14, 0); g.lineTo(cx + 46, 160); g.lineTo(cx - 46, 160); g.fill(); g.globalCompositeOperation = 'source-over';
      for (let k = 0; k < 14; k++) { const u = (t * 0.35 + hash(k, i + 3)) % 1; R(cx + (hash(k, i + 9) - 0.5) * 80 + sin(t * 2 + k) * 4, 158 - u * 130, 1, 1 + (k % 2), `rgba(${C},${1 - u})`); } } }
  // the heroes themselves, drawn large with the game's own art
  const keepH = H0, keepC = camX;
  for (let i = 0; i < 2; i++) { const h = SEL.dh[i], cx = SEL.NX[i]; H0 = h; h.inv = 0; h.hp = 100; h.st = 'idle'; h.vx = 0; h.vy = 0; h.y = GY; h.onG = true; h.x = -4000 - i * 400; camX = h.x - 60;
    try { updHero(1 / 60); } catch (e) { h.t += 1 / 60; }
    h.st = 'idle'; h.y = GY; h.x = -4000 - i * 400; h.face = i ? -1 : 1; const X = round(h.x - camX);
    g.save(); g.translate(cx - X * 2.3, 160 - GY * 2.3); g.scale(2.3, 2.3); try { drawHero(); } catch (e) { } g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (!on(i)) { g.fillStyle = 'rgba(3,2,6,0.42)'; g.fillRect(cx - 90, 0, 162, H); } }
  H0 = keepH; camX = keepC;
  // braziers
  for (const bx of [240, 22, 458]) { const by = 132, fl = 0.7 + 0.3 * sin(t * 13 + bx) * sin(t * 7.3); R(bx - 1, by + 6, 3, 24, '#1a1422'); R(bx - 5, by + 28, 11, 3, '#231a2c'); R(bx - 7, by, 15, 6, '#2e2236'); R(bx - 7, by, 15, 1, '#70606e');
    for (let k = 0; k < 18; k++) { const u = (t * 1.3 + hash(k, bx)) % 1, x = bx + sin(t * 6 + k * 1.7) * 5 * (1 - u) + (hash(k, 7) - 0.5) * 6 * (1 - u), s = u < 0.3 ? 4 : u < 0.6 ? 3 : u < 0.85 ? 2 : 1; R(x - s / 2, by - u * 30 - s, s, s, u < 0.25 ? '#ffe8b4' : u < 0.5 ? '#ffae5c' : u < 0.75 ? '#f0602c' : '#a81c28'); }
    glow(bx, by - 8, 70, 'rgba(255,120,50,0.9)', 0.3 * fl); glow(bx, by - 8, 20, 'rgba(255,220,150,0.9)', 0.5 * fl); }
  g.globalAlpha = 0.6; g.drawImage(vig, 0, 0); g.globalAlpha = 1; const fi = clamp(1 - (t - SEL.t0) / 0.5, 0, 1); if (fi > 0) { g.fillStyle = `rgba(0,0,0,${fi})`; g.fillRect(0, 0, W, H); }
}
/* ---------- heavy gothic light: a darkness layer with holes burnt by every light source ---------- */
const LITE = { cv: null, x: null, top: null };
function lightPass(cx) {
  if (!T) return; if (!LITE.cv) { LITE.cv = mk(W / 2, H / 2); LITE.x = LITE.cv.getContext('2d'); LITE.top = mk(1, H); const tc = LITE.top.getContext('2d'), gr = tc.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(2,1,6,0.42)'); gr.addColorStop(0.3, 'rgba(2,1,6,0.08)'); gr.addColorStop(0.78, 'rgba(2,1,6,0)'); gr.addColorStop(1, 'rgba(2,1,6,0.38)'); tc.fillStyle = gr; tc.fillRect(0, 0, 1, H); }
  const x = LITE.x, dark = act === 0 ? 0.3 : act === 1 ? 0.42 : 0.46; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W / 2, H / 2); x.fillStyle = `rgba(3,1,8,${dark})`; x.fillRect(0, 0, W / 2, H / 2); x.globalCompositeOperation = 'destination-out';
  const hole = (wx, y, r, a) => { const X = (wx - cx) / 2; if (X < -r || X > W / 2 + r) return; const gr = x.createRadialGradient(X, y / 2, 0, X, y / 2, r / 2); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.5, `rgba(0,0,0,${a * 0.55})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(X - r / 2, y / 2 - r / 2, r, r); };
  const fk = k => 0.86 + 0.14 * sin(time * 9 + k * 3.7) * sin(time * 5.1 + k);
  ACC.forEach((a, k) => hole(a[0], a[1], a[2] * 3.2 * fk(k), min(1, a[3] * 1.15)));
  (T.lights || []).forEach((a, k) => hole(a[0], a[1] - 10, a[2] * 2.6 * fk(k + 40), 0.9));
  for (const wx of T.wins) { hole(wx, 110, 150, 0.8); hole(wx - 40, GY, 120, 0.55); }
  for (const f of fires) hole(f.x, (f.y ?? GY) - 8, 90 * fk(f.x), 0.9);
  for (const h of heroes) if (h.st !== 'dead') hole(h.x, h.y - 20, h.wrath > 0 ? 170 : h.id ? 150 : 120, h.wrath > 0 || h.id ? 0.95 : 0.85);
  for (const s of shots) hole(s.x, s.y, 60, 0.8); for (const e of ens) if (e.elite || e.pack || e.type === 'boss') hole(e.x, e.y - 20, 80, 0.5); if (flash > 0 || lightning > 0) { x.fillStyle = `rgba(0,0,0,${min(1, max(flash, lightning) * 1.5)})`; x.fillRect(0, 0, W / 2, H / 2); }
  g.imageSmoothingEnabled = false; g.drawImage(LITE.cv, 0, 0, W, H); g.drawImage(LITE.top, 0, 0, W, H);
  // warm bloom on the sources and slanting shafts from the windows
  ACC.forEach((a, k) => { const X = a[0] - cx; if (X > -80 && X < W + 80) glow(X, a[1], a[2] * 1.6, T.glowc ? T.glowc + '0.9)' : 'rgba(255,170,80,0.9)', 0.16 * a[3] * fk(k)); });
  g.globalCompositeOperation = 'lighter'; for (const wx of T.wins) { const X = wx - cx; if (X < -160 || X > W + 160) continue; const a = 0.06 + 0.025 * sin(time * 0.6 + wx); g.fillStyle = (T.glowc || 'rgba(255,90,60,') + a + ')'; g.beginPath(); g.moveTo(X - 20, 46); g.lineTo(X + 20, 46); g.lineTo(X - 30, GY); g.lineTo(X - 110, GY); g.fill(); } g.globalCompositeOperation = 'source-over';
}
/* ---------- hooks ---------- */
const mkHero0 = mkHero, advance0 = advance;
mkHero = function (i) { const h = mkHero0(i); h.slot = i; h.id = SEL.pick[i] ?? i; return h; };
advance = function () { if (state === 'title') return selOpen(); if (state === 'select') { if (SEL.just) return; if (SEL.px != null) { const i = SEL.px < 0.5 ? 0 : 1; SEL.px = null; if (SEL.pick[0] !== i && !SEL.ready[0]) { SEL.pick[0] = i; selDom(); return; } } if (!twoP) selGo(); return; } advance0(); };
addEventListener('pointerdown', e => { SEL.px = e.target === cv ? e.offsetX / cv.clientWidth : null; }, true);
addEventListener('keydown', e => { if (e.repeat || state !== 'select') return; if (SEL.just) { SEL.just = false; return; } selKey(e.code); });
addEventListener('pointerup', () => { SEL.just = false; });
{ const r0 = render; render = function () { if (state === 'select') drawSel(); else r0(); }; }
{ const f0 = drawFrontFx; drawFrontFx = function (cx) { f0(cx); lightPass(cx); }; }
/* ---------- character screen: attributes and talent tree as a crisp gothic panel over the game ---------- */
const CH = { sig: '', on: false };
const TICO = { blod: '♥', virvel: '❂', bodel: '☠', steg: '➶', fall: '⚔', skarp: '✦', hunger: '☾', glod: '✹', vrede: '♨', tyngd: '⚒', kast: '⚔', dom: '☩', hud: '⛨', varn: '❖', torn: '✴', nad: '✚', vigd: '☼', gryn: '☀' };
function charHtml(s, h) {
  const p = h.pg, cls = h.id ? 1 : 0, p2 = twoP && (h.slot ?? h.id) === 1, need = xpNeed(p.lvl), sk = p2 ? ['B', 'V'] : ['O', 'P'], pct = v => (v >= 0 ? '+' : '') + round(v * 100) + '%';
  let a = ''; ATTR.forEach((A, r) => { a += `<div class="at${s.c === 0 && s.r === r ? ' cur' : ''}" data-c="0" data-r="${r}"><b>${A[1]}</b><i>${A[2]}</i><em>${p[A[0]]}</em>${p.ap > 0 ? '<u>+</u>' : ''}</div>`; });
  let tr = '', tip = ['', '', ''];
  TAL[cls].forEach((B, c) => { tr += `<div class="br"><h5>${B.n}</h5>`; B.t.forEach((t, r) => { const own = !!p.tal[t[0]], av = canLearn(h, c, r), cur = s.c === c + 1 && s.r === r; if (cur) tip = [t[1], t[2].replace('{1}', sk[0]).replace('{2}', sk[1]), own ? 'INLÄRD' : av ? 'TRYCK HUGG FÖR ATT LÄRA' : p.lvl < TREQ[r] ? 'KRÄVER NIVÅ ' + TREQ[r] : r > 0 && !p.tal[B.t[r - 1][0]] ? 'KRÄVER ' + B.t[r - 1][1].toUpperCase() : 'INGA TALANGPOÄNG'];
      tr += (r ? `<div class="ln${p.tal[B.t[r - 1][0]] ? ' on' : ''}"></div>` : '') + `<div class="nd${own ? ' own' : av ? ' av' : ''}${cur ? ' cur' : ''}${t[3] ? ' act' : ''}" data-c="${c + 1}" data-r="${r}"><span data-c="${c + 1}" data-r="${r}">${TICO[t[0]] || '✦'}</span><small>${TREQ[r]}</small></div><div class="nm${own ? ' own' : ''}">${t[1]}</div>`; }); tr += '</div>'; });
  if (s.c === 0) { const long = ['Styrka ökar all skada du gör med vapnet, sex procent per poäng.', 'Smidighet gör dig snabbare, ökar huggtakten och gör rullningen billigare.', 'Livskraft ger tolv mer i maximal hälsa per poäng.', 'Energi ger tolv mer mana per poäng och snabbare återhämtning.']; tip = [ATTR[s.r][1], long[s.r], p.ap > 0 ? 'TRYCK HUGG FÖR ATT LÄGGA EN POÄNG' : 'INGA POÄNG ATT LÄGGA']; }
  return `<div class="fr"><i class="co a"></i><i class="co b"></i><i class="co c"></i><i class="co d"></i>
<a class="x" data-x="1">✕</a><i class="sk">☠</i><header><h2>${cls ? 'Paladinen' : 'Krigaren'}</h2><div class="lv"><span>NIVÅ</span><b>${p.lvl}</b></div><div class="xp"><label>ERFARENHET ${floor(p.xp)} / ${need}</label><div><s style="width:${clamp(p.xp / need * 100, 0, 100)}%"></s></div></div></header>
<section class="l"><h4>EGENSKAPER<span class="${p.ap > 0 ? 'has' : ''}">${p.ap} POÄNG</span></h4>${a}
<dl><dt>Hälsa</dt><dd>${round(h.mhp)}</dd><dt>Mana</dt><dd>${round(h.mmana)}</dd><dt>Skada</dt><dd>${pct(h.dmgM - 1)}</dd><dt>Fart</dt><dd>${pct(h.spdM - 1)}</dd><dt>Huggtakt</dt><dd>${pct(h.atkM - 1)}</dd><dt>Återhämtning</dt><dd>${pct(h.regM - 1)}</dd></dl><div class="emb">${cls ? '☩' : '⚔'}</div></section>
<section class="r"><h4>TALANGER<span class="${p.tp > 0 ? 'has' : ''}">${p.tp} POÄNG</span></h4><div class="tree">${tr}</div></section>
<footer><b>${tip[0]}</b><em>${tip[2]}</em><p>${tip[1]}</p></footer>
<div class="hint">${p2 ? 'PILAR' : 'W A S D'} FLYTTAR &nbsp;·&nbsp; KLICKA, ${p2 ? ',' : 'J'} ELLER ENTER VÄLJER &nbsp;·&nbsp; ${p2 ? 'BACKSTEG' : 'TAB'} STÄNGER</div></div>`;
}
drawChar = function () { const s = charUI, h = heroes[s.p]; if (!h) { charUI = null; return; } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(2,1,4,0.78)'; g.fillRect(0, 0, W, H);
  const sig = JSON.stringify([s.p, s.c, s.r, h.pg, h.id]); if (sig !== CH.sig) { CH.sig = sig; chrDeco(); $('chrin').innerHTML = charHtml(s, h); } if (!CH.on) { CH.on = true; $('chr').classList.remove('hide'); } };
{ const r1 = render; render = function () { r1(); if (CH.on && (!charUI || state !== 'play')) { CH.on = false; $('chr').classList.add('hide'); } }; }
/* ---------- full-resolution light layer: smooth bloom and vignette drawn at the screen's own pixel density ---------- */
const HI = { cv: null, x: null, w: 0, h: 0 };
function hiPass() {
  if (!HI.cv) { HI.cv = document.createElement('canvas'); HI.cv.id = 'hi'; cv.after(HI.cv); HI.x = HI.cv.getContext('2d'); }
  const d = min(window.devicePixelRatio || 1, 2, 2560 / max(1, cv.clientWidth)), w = round(cv.clientWidth * d), h = round(cv.clientHeight * d); if (!w || !h) return; if (w !== HI.w || h !== HI.h) { HI.w = HI.cv.width = w; HI.h = HI.cv.height = h; }
  const x = HI.x, k = w / W; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); if (state !== 'play' || !T) return;
  const cx = camX; x.globalCompositeOperation = 'lighter';
  const gl = (wx, y, r, rgb, a) => { const X = (wx - cx) * k, Y = y * k, R2 = r * k; if (X < -R2 || X > w + R2 || a <= 0) return; const gr = x.createRadialGradient(X, Y, 0, X, Y, R2); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.4, `rgba(${rgb},${a * 0.35})`); gr.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = gr; x.fillRect(X - R2, Y - R2, R2 * 2, R2 * 2); };
  const ac = (T.glowc || 'rgba(255,170,80,').replace('rgba(', '').replace(/,\s*$/, ''), fk = i => 0.85 + 0.15 * sin(time * 8 + i * 3.1) * sin(time * 4.7 + i);
  ACC.forEach((a, i) => gl(a[0], a[1], a[2] * 2.2, ac, 0.22 * a[3] * fk(i)));
  (T.lights || []).forEach((a, i) => gl(a[0], a[1] - 12, a[2] * 2, ac, 0.2 * fk(i + 30)));
  for (const wx of T.wins) gl(wx, 108, 110, ac, 0.1);
  for (const f of fires) gl(f.x, (f.y ?? GY) - 10, 70, '255,140,60', 0.3 * fk(f.x));
  for (const h of heroes) { if (h.st === 'dead') continue; if (h.wrath > 0) gl(h.x, h.y - 24, 90, '255,90,40', 0.32); else if (h.id) gl(h.x, h.y - 26, 70, '255,215,130', 0.2 + 0.05 * sin(time * 3)); }
  for (const s of shots) gl(s.x, s.y, 44, '255,230,190', 0.4);
  for (const e of ens) if (e.elite || e.type === 'boss') gl(e.x, e.y - 22, 60, '255,70,50', 0.16);
  hiAtmos(x, k, w, h, cx, ac);
  x.globalCompositeOperation = 'source-over'; const vg = x.createRadialGradient(w / 2, h * 0.52, h * 0.42, w / 2, h * 0.52, h * 1.05); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)'); x.fillStyle = vg; x.fillRect(0, 0, w, h);
  hiNums(x, k, cx);
}
let REMH = 0;
{ const r2 = render; render = function () { r2(); const ch = cv.clientHeight; if (ch && ch !== REMH) { REMH = ch; document.documentElement.style.fontSize = ch / 100 + 'px'; } try { hiPass(); } catch (e) { } }; }

/* ---------- character screen: blood decoration, mouse control and click effects ---------- */
function chrDeco() { const d = $('chrdeco'); if (d.childElementCount) return; let h = '';
  for (let i = 0; i < 18; i++) h += `<i class="drip" style="left:${(3 + hash(i, 61) * 94).toFixed(1)}%;--h:${(2 + hash(i, 62) * 9).toFixed(1)}rem;--d:${(5 + hash(i, 63) * 9).toFixed(1)}s;animation-delay:-${(hash(i, 64) * 9).toFixed(1)}s;width:${(0.3 + hash(i, 65) * 0.5).toFixed(2)}rem"></i>`;
  for (const [cx, cy, n, sp] of [[4, 96, 26, 9], [97, 92, 22, 8], [96, 6, 14, 6], [38, 99, 16, 7], [2, 40, 10, 4], [70, 1, 12, 5]]) for (let i = 0; i < n; i++) { const a = hash(i, cx) * 6.28, r = hash(i, cy) ** 1.6 * sp, sz = 0.3 + hash(i, cx + cy) ** 3 * 3.2; h += `<i class="spl" style="left:${(cx + cos(a) * r).toFixed(1)}%;top:${(cy + sin(a) * r * 1.6).toFixed(1)}%;width:${sz.toFixed(2)}rem;height:${(sz * (0.7 + hash(i, 9) * 0.6)).toFixed(2)}rem"></i>`; }
  d.innerHTML = h; }
function bloodBurst(x, y, n, gold) { const f = $('chrfx'); let h = `<i class="ring${gold ? ' g' : ''}" style="left:${x}px;top:${y}px"></i>`; for (let i = 0; i < n; i++) { const a = random() * 6.28, r = (2 + random() * (gold ? 16 : 9)), sz = 0.3 + random() * 0.9; h += `<i class="bl${gold && i % 3 === 0 ? ' g' : ''}" style="left:${x}px;top:${y}px;width:${sz}rem;height:${sz}rem;--dx:${(cos(a) * r).toFixed(1)}rem;--dy:${(sin(a) * r * 0.8 + 3 + random() * 6).toFixed(1)}rem"></i>`; }
  const w = document.createElement('div'); w.innerHTML = h; f.appendChild(w); setTimeout(() => w.remove(), 900); }
{ const C = $('chr'), tgt = e => e.target.closest && e.target.closest('[data-c],[data-x]');
  C.addEventListener('mousemove', e => { const t = tgt(e); if (!t || !charUI || t.dataset.x) return; const c = +t.dataset.c, r = +t.dataset.r; if (charUI.c !== c || charUI.r !== r) { charUI.c = c; charUI.r = r; } });
  C.addEventListener('pointerdown', e => { if (!charUI) return; const t = tgt(e), b = C.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; e.preventDefault(); if (!t) { bloodBurst(x, y, 5, false); return; }
    if (t.dataset.x) { charKey('Tab'); return; } const h = heroes[charUI.p]; if (!h) return; charUI.c = +t.dataset.c; charUI.r = +t.dataset.r; const before = JSON.stringify(h.pg); charKey('Enter'); const ok = JSON.stringify(h.pg) !== before;
    if (ok) { bloodBurst(x, y, charUI.c ? 34 : 16, !!charUI.c); if (charUI.c) { C.classList.remove('fl'); void C.offsetWidth; C.classList.add('fl'); } } else { C.classList.remove('shk'); void C.offsetWidth; C.classList.add('shk'); bloodBurst(x, y, 4, false); } }); }

/* ---------- full-resolution atmosphere: light shafts, drifting ground fog, depth-of-field motes, fine rain, film grain ---------- */
const ATM = { fog: null, grain: null };
function hiAtmos(x, k, w, h, cx, ac) {
  if (!ATM.fog) { ATM.fog = mk(256, 64); const c = ATM.fog.getContext('2d'), im = c.createImageData(256, 64); for (let yy = 0; yy < 64; yy++) for (let xx = 0; xx < 256; xx++) { const u = xx / 256, n = fbm(xx * 0.035, yy * 0.09) * (1 - u) + fbm((xx - 256) * 0.035, yy * 0.09) * u, a = clamp((n - 0.36) * 2.4, 0, 1) * sin(yy / 64 * PI) ** 1.5, i = (yy * 256 + xx) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 255; } c.putImageData(im, 0, 0);
    ATM.grain = mk(192, 192); const gc = ATM.grain.getContext('2d'), gi = gc.createImageData(192, 192); for (let i = 0; i < gi.data.length; i += 4) { const v = random() < 0.5 ? 0 : 255; gi.data[i] = gi.data[i + 1] = gi.data[i + 2] = v; gi.data[i + 3] = random() * 26; } gc.putImageData(gi, 0, 0); }
  const t = time; x.globalCompositeOperation = 'lighter';
  // slanting shafts of light
  const shaft = (X, top, wd, a) => { if (a <= 0 || X < -200 || X > W + 260) return; const gr = x.createLinearGradient(0, top * k, 0, GY * k); gr.addColorStop(0, `rgba(${ac},${a})`); gr.addColorStop(1, `rgba(${ac},0)`); x.fillStyle = gr; x.beginPath(); x.moveTo((X - wd / 2) * k, top * k); x.lineTo((X + wd / 2) * k, top * k); x.lineTo((X - 70 + wd) * k, GY * k); x.lineTo((X - 70 - wd) * k, GY * k); x.fill(); };
  if (T.wins.length) for (const wx of T.wins) shaft(wx - cx, 50, 34, 0.09 + 0.03 * sin(t * 0.7 + wx)); else for (let i = 0; i < 5; i++) shaft((((i * 173 + 60 - cx * 0.5) % 760) + 760) % 760 - 140, 0, 16 + i * 5, 0.035 + 0.025 * sin(t * 0.4 + i * 1.9));
  // ground fog in two drifting sheets
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  for (const [sp, y0, hh, a, par] of [[7, 170, 56, 0.13, 0.7], [-11, 194, 72, 0.18, 1.15]]) { const tw = 420 * k, off = (((t * sp - cx * par) * k) % tw + tw) % tw; x.globalAlpha = a; for (let X = off - tw; X < w; X += tw) x.drawImage(ATM.fog, X, y0 * k, tw + 1, hh * k); } x.globalAlpha = 1;
  // out-of-focus motes close to the lens
  for (let i = 0; i < 16; i++) { const r = (3 + hash(i, 71) * 8) * k, X = ((((hash(i, 72) * 900 + t * (4 + hash(i, 73) * 9) - cx * 1.4) % 700) + 700) % 700 - 110) * k, Y = ((hash(i, 74) * 300 - t * (3 + hash(i, 75) * 7)) % 300 + 300) % 300 * k - 15 * k, a = 0.035 + 0.045 * (0.5 + 0.5 * sin(t * 1.3 + i)); const gr = x.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, `rgba(${ac},${a})`); gr.addColorStop(0.7, `rgba(${ac},${a * 0.8})`); gr.addColorStop(1, `rgba(${ac},0)`); x.fillStyle = gr; x.fillRect(X - r, Y - r, r * 2, r * 2); }
  // fine rain in three depths, with splashes on the ground
  if (T.rain) { x.lineCap = 'round'; for (let L2 = 0; L2 < 3; L2++) { const sp = 300 + L2 * 130, len = 9 + L2 * 7; x.lineWidth = max(1, (0.35 + L2 * 0.3) * k); x.strokeStyle = `rgba(190,225,225,${0.1 + L2 * 0.05})`; x.beginPath(); for (let i = 0; i < 34; i++) { const yy = (hash(i, 80 + L2) * 340 + t * sp) % 340 - 30, xx = (((hash(i, 90 + L2) * 620 - yy * 0.24 - cx * (0.4 + L2 * 0.4)) % 620) + 620) % 620 - 60; x.moveTo(xx * k, yy * k); x.lineTo((xx - len * 0.24) * k, (yy + len) * k); } x.stroke(); }
    x.strokeStyle = 'rgba(200,235,235,0.3)'; x.lineWidth = max(1, 0.5 * k); x.beginPath(); for (let i = 0; i < 14; i++) { const ph = (t * 2.2 + hash(i, 97)) % 1, X = ((((hash(i + floor(t * 2.2 + hash(i, 97)) * 7, 98) * 560 - cx) % 560) + 560) % 560 - 40) * k, r = (1 + ph * 5) * k; x.moveTo(X + r, GY * k); x.ellipse(X, (GY + 1) * k, r, r * 0.3, 0, 0, PI, true); } x.stroke(); }
  // film grain
  x.globalCompositeOperation = 'source-over'; x.imageSmoothingEnabled = false; const gs = 192 * max(1, round(k / 2)), ox = -floor(random() * gs), oy = -floor(random() * gs); for (let Y = oy; Y < h; Y += gs) for (let X = ox; X < w; X += gs) x.drawImage(ATM.grain, X, Y, gs, gs);
}
/* ---------- status display: blood trough, medallion, rune gem; chunky pixel shapes at full screen resolution ---------- */
const HUD = { els: [], seen: false, on: false };
function hudMake(sl) { const e = document.createElement('div'); e.className = 'hd p' + sl;
  e.innerHTML = '<div class="med"><i></i><span class="t"></span></div><div class="lv t">1</div><div class="hpb"><u class="spk"></u><div class="lag"></div><div class="fill"><b class="dr"></b><b class="dr d2"></b></div><s class="seg"></s><em class="cap"></em></div><div class="mnb"><div></div></div><div class="stb"><div></div></div><div class="xpb"><div></div></div><div class="gem"><i></i></div><div class="sk"><b class="t"></b><b class="t"></b></div><div class="pts t"></div><div class="ch t"><b></b><i></i><s><u></u></s></div>';
  $('hud').appendChild(e); const q = s => e.querySelector(s); return { e, med: q('.med'), em: q('.med span'), lv: q('.lv'), lag: q('.lag'), fill: q('.fill'), mn: q('.mnb div'), st: q('.stb div'), xp: q('.xpb div'), gem: q('.gem'), sk: [...e.querySelectorAll('.sk b')], pts: q('.pts'), ch: q('.ch'), chn: q('.ch b'), chr: q('.ch i'), cht: q('.ch u'), c: {} }; }
drawHud = function () { HUD.seen = true; const used = [];
  heroes.forEach((h, idx) => { const sl = h.slot ?? idx, E = HUD.els[sl] || (HUD.els[sl] = hudMake(sl)), c = E.c, p = h.pg || PROG[0], mhp = h.mhp || 100; used[sl] = 1;
    const set = (k, v, fn) => { if (c[k] !== v) { c[k] = v; fn(v); } }, pc = v => round(clamp(v, 0, 1) * 1000) / 10;
    const hp = pc(h.hp / mhp); if (c.hp !== undefined && hp < c.hp - 0.5) { E.e.classList.remove('hit'); void E.e.offsetWidth; E.e.classList.add('hit'); }
    set('hp', hp, v => E.fill.style.width = v + '%'); set('lag', pc(h.hpLag / mhp), v => E.lag.style.width = v + '%');
    set('mn', pc(h.mana / (h.mmana || 100)), v => E.mn.style.width = v + '%'); set('st', pc(h.stam / 100), v => E.st.style.width = v + '%'); set('xp', pc(p.xp / xpNeed(p.lvl)), v => E.xp.style.width = v + '%');
    set('lvl', p.lvl, v => E.lv.textContent = v); set('cls', h.id ? 1 : 0, v => { E.em.textContent = v ? '☩' : '⚔'; E.e.classList.toggle('pal', !!v); });
    set('flags', (hp < 35 && h.st !== 'dead' ? 'low ' : '') + (h.wrath > 0 ? 'wr ' : '') + (h.st === 'dead' ? 'dead ' : '') + (h.rage >= 100 ? 'full ' : '') + (h.lvlT > 0 ? 'up' : ''), v => { for (const k of ['low', 'wr', 'dead', 'full', 'up']) E.e.classList.toggle(k, v.includes(k)); });
    set('rage', round(clamp(h.rage / 100, 0, 1) * 20) * 5, v => E.gem.style.setProperty('--f', v + '%'));
    const SK = SKILLS[h.id] || [], p2 = twoP && sl === 1, keys2 = p2 ? ['B', 'V'] : ['O', 'P'];
    for (let i = 0; i < 2; i++) { const own = has(h, SK[i]), ok = own && (SK[i] === 'virvel' ? h.stam >= 30 : h.mana >= (SK[i] === 'vigd' ? 40 : 25)); set('sk' + i, own ? (ok ? 2 : 1) : 0, v => { E.sk[i].className = 't' + (v ? ' own' : '') + (v === 2 ? ' ok' : ''); E.sk[i].textContent = v ? keys2[i] : ''; }); }
    set('pts', (p.ap || p.tp) && h.st !== 'dead' ? (p2 ? 'BACKSTEG' : 'TAB') + ' · NYA POÄNG' : '', v => E.pts.textContent = v);
    const chOn = h.chain >= 3 && h.chainT > 0, rk = chOn ? RANKS.filter(r => h.chain >= r[0]).pop() : null;
    set('ch', chOn ? h.chain : 0, v => { E.ch.classList.toggle('on', v > 0); E.chn.textContent = v ? v + ' träffar' : ''; if (v) { E.ch.classList.remove('pop'); void E.ch.offsetWidth; E.ch.classList.add('pop'); } });
    set('rk', rk ? rk[1] : '', v => { E.chr.textContent = v; if (rk) E.chr.style.color = rk[2]; }); if (chOn) set('cht', round(h.chainT / 2.8 * 20) * 5, v => E.cht.style.width = v + '%'); });
  HUD.els.forEach((E, i) => { if (E) E.e.style.display = used[i] ? '' : 'none'; }); };
{ const r3 = render; render = function () { HUD.seen = false; r3(); const on = HUD.seen && !charUI && state === 'play'; if (on !== HUD.on) { HUD.on = on; $('hud').classList.toggle('hide', !on); } }; }

/* ---------- damage numbers: drawn sharp on the light layer, with a punch-in, a tilt and a bleeding fade ---------- */
function hiNums(x, k, cx) { const N = HI.nums; if (!N || !N.length) return; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  for (const n of N) { const u = 1 - n.life / n.max, xp = String(n.v).includes('XP'), sz = (xp ? 5.5 : n.big ? 11 : 7.5) * k, pin = u < 0.14 ? 1 + (1 - u / 0.14) * (n.big ? 1.3 : 0.7) : 1 + max(0, 0.22 - u) * 0.6, a = u < 0.6 ? 0.92 : 0.92 * (1 - (u - 0.6) / 0.4), X = (n.x - cx) * k, Y = n.y * k;
    x.save(); x.translate(X, Y); x.rotate(clamp(n.vx / 14, -1, 1) * 0.16 * (1 - u)); x.scale(pin, pin); x.globalAlpha = max(0, a); x.font = (xp ? '' : 'bold ') + sz + "px 'Old English Text MT',Georgia,serif"; if (xp) x.letterSpacing = 0.12 * sz + 'px';
    x.strokeStyle = 'rgba(8,2,6,0.85)'; x.lineWidth = max(2, sz * 0.22); x.strokeText(n.v, 0, 0);
    if (n.big) { x.shadowColor = n.c === '#ffe08a' ? 'rgba(255,170,40,0.9)' : 'rgba(224,32,44,0.9)'; x.shadowBlur = sz * 0.7; }
    const gr = x.createLinearGradient(0, -sz * 0.5, 0, sz * 0.5); gr.addColorStop(0, u < 0.1 ? '#ffffff' : n.c); gr.addColorStop(0.55, n.c); gr.addColorStop(1, xp ? '#8a5a14' : n.big ? '#c01c20' : '#8a2a2a'); x.fillStyle = gr; x.fillText(n.v, 0, 0); x.shadowBlur = 0; if (xp) x.letterSpacing = '0px';
    if (n.big && u > 0.25) { const d = min(1, (u - 0.25) / 0.5); x.fillStyle = 'rgba(192,20,30,0.9)'; x.fillRect(-sz * 0.18, sz * 0.42, max(1, sz * 0.09), sz * 0.7 * d); x.fillRect(sz * 0.22, sz * 0.42, max(1, sz * 0.07), sz * 0.4 * d); }
    x.restore(); } x.globalAlpha = 1; }
{ const r4 = render; render = function () { HI.nums = fxNums; fxNums = []; try { r4(); } finally { fxNums = HI.nums; } }; }
