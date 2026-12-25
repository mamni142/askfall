// Enemy and NPC sprites. Everything is drawn in local space: feet at (0,0), facing +x.
// ol outline, b* bone, f* dead flesh, g* gore, s* iron, z* bell bronze
const ENM = { ol: '#07050a', b0: '#474236', b1: '#746d5a', b2: '#a0987f', f0: '#2a1e23', f1: '#473437', f2: '#66494b', g0: '#3a0810', g1: '#74101a', g2: '#b3202a', s0: '#191822', s1: '#2f2d3b', s2: '#4d4b60', s3: '#7d7b94', z0: '#1e1a12', z1: '#3a3222', z2: '#6a5a34', z3: '#9a8650', au: '#8a6a2c' };
// two-bone IK: returns [jointX, jointY, endX, endY]; dir -1 bends towards +x for a hanging limb
function enmIK(ax, ay, bx, by, l1, l2, dir) {
  let dx = bx - ax, dy = by - ay, d = max(0.01, hypot(dx, dy)); const m = l1 + l2 - 0.05;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  const a = Math.atan2(dy, dx) + dir * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [ax + cos(a) * l1, ay + sin(a) * l1, ax + dx, ay + dy];
}
// outlined limb segment, centred on the line, with an optional highlight on the front edge
function enmSeg(x0, y0, x1, y1, w, c, hi) {
  const o = w >> 1; LN(x0 - o - 1, y0 - o - 1, x1 - o - 1, y1 - o - 1, ENM.ol, w + 2); LN(x0 - o, y0 - o, x1 - o, y1 - o, c, w);
  if (hi) LN(x0 - o + w - 1, y0 - o, x1 - o + w - 1, y1 - o, hi, 1);
}
// cloth hanging behind a figure: columns run backwards from x0, a wave travels to the trailing edge
function enmCloth(x0, y0, n, len, stream, c0, c1, hem, taper, ph) {
  for (let i = 0; i < n; i++) {
    const a = time * 5 - i * 0.55 + ph, top = y0 + round(i * (0.8 - stream * 0.5)), hh = max(2, round(len - i * (taper + stream * 0.3) - stream * len * 0.3 + sin(a) * (0.6 + i * 0.2 * (0.5 + stream))));
    R(x0 - i, top, 1, hh, cos(a) > 0.3 ? c1 : c0); R(x0 - i, top + hh - 1, 1, 1, hem);
    if (i * 7 % 5 < 2) R(x0 - i, top + hh, 1, 1 + i % 3, c0);
  }
  R(x0 - n, y0 + round(n * (0.8 - stream * 0.5)), 1, max(2, round(len - n * taper - stream * len * 0.3) - 3), ENM.ol);
}
function enmArc(cx, cy, r, a0, a1, col) { const n = max(2, round(abs(a1 - a0) * r / 3)); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, w = 1 + round(2 * i / n); R(cx + cos(a) * r, cy + sin(a) * r, w, w, col); } }

function drawEnemy(e, raw) {
  const D = EDEF[e.type], st = e.st, t = e.t, mov = st === 'walk' && abs(e.vx) > 4, ph = time * (e.type === 'boss' ? 5 : e.type === 'brute' ? 6 : 8) + e.ph;
  const q = { st, t, raw, mov, ph, s: mov ? sin(ph) : 0, c: mov ? cos(ph) : 1, wu: st === 'wind' ? ease(min(1, t / D.wind)) : 0, su: st === 'strike' ? min(1, t / D.st) : 0, hu: st === 'hurt' ? 1 - min(1, t / 0.32) : 0, rec: st === 'rec', ru: st === 'rec' ? min(1, t / D.rec) : 0, br: sin(time * 2.2 + e.ph), tw: sin(time * 1.7 + e.ph * 5) > 0.9 ? sin(time * 46) : 0, GL: [] };
  let X = 0;
  if (!raw) {
    X = round(e.x - camX); if (X < -90 || X > W + 90) return; if (st === 'spawn' && e.t < 0) return;
    const u = st === 'spawn' ? clamp(e.t / 0.7, 0, 1) : 1;
    if (!D.fly) R(X - D.w, GY, D.w * 2, 2, 'rgba(0,0,0,0.5)');
    g.save(); g.translate(X, round(e.y)); g.scale(e.face, 1);
    if (st === 'spawn') {
      if (D.fly) { g.globalAlpha = u; g.translate(0, round((1 - ease(u)) * -16)); }
      else { // claw up out of a heaving mound of grave dirt
        for (let i = 0; i < 7; i++) { const mh = round((1 - u) * (3 + 4 * abs(sin(i * 2.1 + e.ph))) + sin(time * 30 + i) * (1 - u)); if (mh > 0) R(-D.w + i * (D.w * 2 / 7), -mh, ceilW(D.w), mh, i & 1 ? '#0c0a10' : '#16121a'); }
        g.beginPath(); g.rect(-80, -140, 160, 140); g.clip(); g.translate(round(sin(time * 38) * (1 - u) * 1.5), round(D.h * (1 - ease(u))));
      }
    }
    if (e.elite || e.pack) glow(0, -D.h / 2, D.h * 0.85, AFX[e.elite || e.pack].c, (e.elite ? 0.4 : 0.2) + 0.12 * sin(time * 8));
  }
  WH = e.flash > 0;
  if (e.type === 'husk') enmHusk(e, q); else if (e.type === 'lancer') enmLancer(e, q); else if (e.type === 'wraith') enmWraith(e, q); else if (e.type === 'brute') enmBrute(e, q); else enmBoss(e, q);
  const fl = WH; WH = false;
  if (!raw) { g.restore(); if (!fl && st !== 'spawn') for (const G of q.GL) glow(X + e.face * round(G[0]), round(e.y) + round(G[1]), G[2], G[3], G[4]); }
}
function ceilW(w) { return round(w * 2 / 7) + 1; }

// ash-husk: a gaunt hunched corpse, ribcage torn open, one arm fused into a long jagged bone scythe. Three body variants.
function enmHusk(e, q) {
  const { ol, b0, b1, b2, f0, f1, f2, g0, g1, g2 } = ENM, { st, s, c, wu, su, hu, mov, tw } = q;
  const v = (e.ph * 97 | 0) % 3, tall = [20, 23, 17][v], hunch = [7, 4, 10][v], bl = [24, 22, 26][v];
  const by = round(max(0, s) * 2.5 + abs(s)), lean = 3 - wu * 5 + su * 8 - hu * 6 + q.br * 0.5, hipX = -2, hipY = -15 + by;
  const tx = k => round(hipX - 2 + lean * k + hunch * k * k), sway = round(sin(time * 5 + e.ph) - (mov ? 1 : 0));
  const Sx = tx(1) + 3, Sy = hipY - tall + 3, jo = 1 + round(wu * 4) + (st === 'strike' ? 4 : 0) + (tw > 0.4 ? 1 : 0);
  const legF = (bx, sg, col, bone, lf) => { const [kx, ky, fx, fy] = enmIK(bx, hipY, bx + sg * s * 5 + (lf ? 1 : -1), -max(0, sg * c) * (lf ? 3 : 1), 8, 8.5, -1); enmSeg(bx, hipY, kx, ky, 2, col); enmSeg(kx, ky, fx, fy - 1, 2, col); if (bone) LN(kx, ky + 1, fx, fy - 2, b0, 1); R(fx - 2, fy - 2, 6, 3, ol); R(fx - 1, fy - 1, 4, 1, col); R(fx + 2, fy - 1, 2, 1, b0); };
  // rear leg and the long rear arm with dragging knuckles
  legF(hipX - 1, -1, f0, 0, 0);
  { const hot = st === 'wind', [ex, ey, hx, hy] = enmIK(Sx - 1, Sy + 1, hot ? Sx + 9 : Sx + 3 - s * 5, hot ? Sy + 2 - wu * 3 : -4, 10, 11, 1); enmSeg(Sx - 1, Sy + 1, ex, ey, 2, f0); enmSeg(ex, ey, hx, hy, 2, f0); for (let i = 0; i < 3; i++) LN(hx, hy, hx + i * 2 - 1 + (hot ? 2 : 0), hy + 3, b0, 1); }
  // torn shroud and a loop of gut swinging from the belly
  for (let i = 0; i < 4; i++) { const len = 4 + (i * 3 + v) % 3 * 2; R(hipX - 4 + i * 2, hipY, 1, len, '#1c161c'); R(hipX - 4 + i * 2 + sway, hipY + len, 1, 2, '#120e14'); }
  legF(hipX + 2, 1, f1, 1, 1);
  // torso: knotted spine down the back, open ribs at the front
  for (let i = 0; i < tall; i++) {
    const k = i / (tall - 1), y = hipY - i, w = 5 + round(4 * sin(k * 2.6)), x = tx(k);
    R(x - 1, y, w + 2, 1, ol); R(x, y, w, 1, i % 5 === 3 ? f0 : f1); R(x + w - 1, y, 1, 1, f2);
    if (i % 3 === 1) R(x - 1, y, 2, 1, b1);
    if (k > 0.4 && k < 0.92) { if (v === 1) { R(x + 2, y, w - 2, 1, '#0e0408'); if (i & 1) { R(x + 2, y, 1, 1, b1); R(x + w - 1, y, 2, 1, b2); } } else { R(x + 2, y, w - 3, 1, i & 1 ? b1 : '#0e0408'); if (i & 1) R(x + w - 2, y, 1, 1, b2); } }
    else if (k > 0.08 && k <= 0.4) R(x + w - 2, y, 2, 1, i & 1 ? g1 : g0);
  }
  { const hk = 0.66, px = tx(hk) + 4, py = hipY - round(hk * (tall - 1)), beat = sin(time * 7 + e.ph) > 0.2; R(px, py, 2 + (beat ? 1 : 0), 2, beat ? g2 : g1); if (beat && !q.raw) q.GL.push([px + 1, py + 1, 7, 'rgba(255,40,40,0.9)', 0.35]);
    const gx = tx(0.2) + 5; LN(gx, hipY - 3, gx + 1 + sway, hipY + 3, g1, 1); R(gx + 1 + sway, hipY + 4, 1, 2, g2); }
  // scythe arm: drags its point along the ground, cocks back overhead, then whips through
  const aa = st === 'wind' ? -2.4 - wu * 0.5 + sin(time * 45) * 0.05 * wu : st === 'strike' ? -2.9 + ease(su) * 4 : q.rec ? 1.25 : st === 'hurt' ? 1.5 + hu * 0.5 : 1.12 + s * 0.16 + tw * 0.05;
  const ex = Sx + cos(aa + 0.4) * 8, ey = Sy + sin(aa + 0.4) * 8;
  if (st === 'strike' && !WH && !q.raw) { enmArc(Sx, Sy, bl + 3, aa - 1.3, aa - 0.1, 'rgba(215,205,180,0.45)'); enmArc(Sx, Sy, bl - 4, aa - 0.9, aa - 0.1, 'rgba(160,30,40,0.4)'); }
  enmSeg(Sx, Sy, ex, ey, 3, f1, f2); R(Sx - 2, Sy - 2, 4, 4, ol); R(Sx - 1, Sy - 1, 2, 2, b1);
  let px = ex, py = ey, tipX = ex, tipY = ey;
  for (let pass = 0; pass < 2; pass++) { px = ex; py = ey; for (let k = 0; k < bl; k++) { const a2 = aa + 0.25 - k * 0.035, wd = k < bl * 0.45 ? 3 : k < bl * 0.8 ? 2 : 1; px += cos(a2); py = min(py + sin(a2), -1);
    if (!pass) R(px - 1, py - 1, wd + 2, wd + 2, ol);
    else { R(px, py, wd, wd, k % 4 === 3 ? b0 : b1); R(px, py, 1, 1, k > bl * 0.6 && k % 3 ? g1 : b2); if (k % 6 === 4 && k < bl - 4) R(px + sin(a2) * 3, py - cos(a2) * 3, 1, 1, b2); } } }
  tipX = px; tipY = py;
  { const dr = (time * 16 + e.ph * 9) % 12; if (tipY + dr < -1) R(tipX, tipY + 2 + dr, 1, 2, g1); if (mov && tipY >= -2 && sin(time * 30 + e.ph) > 0) R(tipX - 3, -1, 2, 1, b1); }
  // neck and head (snaps on a twitch, whips back when hurt)
  const hx = tx(1) + 9 + round(tw * 2 - hu * 4 + su * 2), hy = hipY - tall + (hunch > 6 ? 5 : 2) + round(abs(tw) + wu * -2);
  LN(Sx, Sy - 1, hx + 1, hy + 3, ol, 4); LN(Sx + 1, Sy, hx + 2, hy + 4, f1, 2); R((Sx + hx) / 2 + 1, (Sy + hy) / 2 + 1, 1, 1, b1);
  if (v === 0) { // eyeless skull, jaw hanging by a strand, long teeth
    R(hx - 1, hy - 1, 8, 5, ol); R(hx, hy, 6, 3, b0); R(hx + 1, hy, 4, 1, b1); R(hx + 5, hy + 1, 1, 1, b1); R(hx + 2, hy + 1, 1, 1, '#040306'); if (sin(time * 3 + e.ph) > 0.3) R(hx + 2, hy + 1, 1, 1, g2);
    R(hx, hy + 3, 2, jo + 1, g0); LN(hx - 1, hy + 3, hx + 5, hy + 5 + jo, ol, 2); LN(hx, hy + 3, hx + 5, hy + 4 + jo, b0, 1);
    R(hx + 3, hy + 3, 1, 2, b2); R(hx + 5, hy + 3, 1, 3, b2); R(hx + 3, hy + 2 + round(jo * 0.6), 1, 2, b2); R(hx + 5, hy + 2 + jo, 1, 2, b2); R(hx + 1, hy + 4 + round(jo * 0.3), 1, 3 + (sin(time * 5 + e.ph) > 0 ? 1 : 0), g1);
    R(hx - 2, hy + 1, 1, 5, '#1c161c'); R(hx - 3, hy + 2, 1, 6 + sway, '#120e14');
  } else if (v === 1) { // skull cloven in two, the halves gaping around wet meat
    const sp = round(jo * 0.4); R(hx - 2 - sp, hy - 1, 5, 7, ol); R(hx + 2, hy - 2, 5 + sp, 7, ol);
    R(hx - 1 - sp, hy, 3, 5, b0); R(hx - 1 - sp, hy, 2, 1, b1); R(hx + 3 + sp, hy - 1, 3, 5, b0); R(hx + 4 + sp, hy - 1, 2, 1, b1); R(hx + 5 + sp, hy, 1, 3, b1);
    R(hx + 2 - sp, hy, 1 + sp * 2, 5, g0); R(hx + 2, hy + 1, 1, 3, sin(time * 7 + e.ph) > 0 ? g2 : g1); R(hx + 2 - sp, hy + 1, 1, 1, b2); R(hx + 2 + sp, hy + 3, 1, 1, b2); R(hx + 2 - sp, hy + 4, 1, 1, b2);
    LN(hx - sp, hy + 5, hx - 1 - sp, hy + 8 + sp, b1, 1); LN(hx + 4 + sp, hy + 4, hx + 6 + sp, hy + 8 + sp, b1, 1); R(hx + 2, hy + 5, 1, 3 + sp, g1); R(hx + 4 + sp, hy + 1, 1, 1, '#040306');
  } else { // head bound in a rotten shroud, only a vertical row of teeth showing
    const ow = 2 + (jo > 3 ? 1 : 0); R(hx - 1, hy - 1, 8, 8, ol); R(hx, hy, 6, 6, '#272126'); R(hx + 1, hy, 4, 1, '#463d42'); R(hx, hy + 2, 6, 1, '#191418'); R(hx + 1, hy + 4, 5, 1, '#191418'); R(hx + 5, hy + 1, 1, 4, '#463d42');
    R(hx + 6 - ow, hy + 1, ow, 5, '#0a0306'); for (let i = 0; i < 5; i++) R(hx + 5 - (i & 1) * (ow - 1), hy + 1 + i, 1, 1, b2); R(hx + 3, hy + 6, 1, 2, g1); R(hx + 5, hy + 6, 1, 1 + (sin(time * 4 + e.ph) > 0 ? 1 : 0), g1);
    R(hx - 2, hy + 1, 2, 1, '#272126'); R(hx - 3 + sway, hy + 2, 1, 5, '#191418'); R(hx - 1, hy + 6, 1, 4 - sway, '#191418');
  }
}

// bone lancer: a tall skeletal man-at-arms in rusted plate, narrow visored helm, tower shield, barbed spear
function enmLancer(e, q) {
  const { ol, b0, b1, b2, g1, s0, s1, s2, s3 } = ENM, { st, s, c, wu, su, hu, mov } = q, rim = T.rim;
  const by = round(abs(s) * 1.4), lean = 1 - wu * 4 + su * 7 - hu * 5, hipY = -17 + by, L = round(lean);
  enmCloth(-3 + L, -35 + by, 7, 25, mov ? 0.5 : 0.1, '#120a10', '#22101a', '#4a1018', 1.7, e.ph);
  const leg = (bx, sg, dark) => { const [kx, ky, fx, fy] = enmIK(bx, hipY, bx + sg * s * 5, -max(0, sg * c) * 3, 9, 9, -1); enmSeg(bx, hipY, kx, ky, 3, dark ? s0 : s1); enmSeg(kx, ky, fx, fy - 2, 3, dark ? s0 : s1, dark ? s2 : s3); R(kx - 2, ky - 2, 4, 4, ol); R(kx - 1, ky - 1, 2, 2, dark ? s1 : s2); R(fx - 2, fy - 3, 7, 4, ol); R(fx - 1, fy - 2, 5, 2, dark ? s0 : s1); R(fx + 3, fy - 2, 1, 1, s3); };
  leg(-2, -1, 1); leg(1, 1, 0);
  { const x = -4 + round(lean * 0.3); for (let y = -21; y <= -15; y++) { R(x - 1, y + by, 10, 1, ol); R(x, y + by, 8, 1, y & 1 ? s1 : s0); R(x + 6 - (y & 1) * 3, y + by, 1, 1, s2); } for (let i = 0; i < 4; i++) R(x + i * 2 + (i & 1), -14 + by, 1, 1 + i * 3 % 3, s0); }
  for (let i = 0; i < 14; i++) { const k = i / 13, y = -22 - i + by, w = 7 + round(k * 2), x = -4 + round(lean * k);
    R(x - 1, y, w + 2, 1, ol);
    if (k < 0.5) { R(x, y, w, 1, '#0e080c'); R(x + 1, y, 2, 1, i & 1 ? b1 : b0); if (i & 1) { R(x + 3, y, w - 3, 1, b1); R(x + w - 1, y, 1, 1, b2); } }
    else { R(x, y, w, 1, i === 10 ? s0 : s1); R(x + w - 2, y, 2, 1, s2); R(x + w - 1, y, 1, 1, i % 3 ? s2 : s3); R(x, y, 1, 1, rim); } }
  for (let j = 0; j < 10; j++) R(2 + round(lean * (1 - j / 13) + sin(time * 4 + j * 0.5 + e.ph) * j / 9), -34 + by + j, 2, 1, j % 4 === 3 ? '#2a0a10' : '#4a1018');
  R(L - 6, -38 + by, 8, 5, ol); R(L - 5, -37 + by, 6, 3, s2); R(L - 5, -37 + by, 6, 1, s3); R(L - 5, -35 + by, 6, 1, s1); LN(L - 4, -38 + by, L - 6, -42 + by, s2, 1);
  // helm: a narrow barbute with one slit, a single cold glint, the jaw hanging loose beneath
  const hx = L - round(hu * 2), hy = -46 + by + (q.tw > 0.5 ? 1 : 0);
  R(hx - 1, hy - 1, 7, 10, ol); R(hx, hy, 5, 8, s1); R(hx, hy, 1, 8, s0); R(hx + 4, hy + 1, 1, 6, s2); R(hx + 1, hy, 3, 1, s3); R(hx + 2, hy + 3, 3, 1, '#030206'); R(hx + 3, hy + 3, 1, 1, '#e0482e'); R(hx + 3, hy + 5, 1, 2, '#030206');
  R(hx + 1, hy + 8, 4, 1, b0); R(hx + 2, hy + 9, 1, 1, b2); R(hx + 4, hy + 9, 1, 1, b2);
  LN(hx, hy - 3, hx - 4, hy - 5, ol, 3); LN(hx + 1, hy - 2, hx - 3, hy - 4, b1, 2); LN(hx - 3, hy - 4, hx - 5, hy - 7, b1, 1); R(hx - 5, hy - 8, 1, 1, b2); R(hx + 3, hy - 3, 1, 2, b0);
  if (!q.raw) q.GL.push([hx + 3, hy + 3, 6, 'rgba(255,80,50,0.9)', 0.4]);
  // shield swings aside as the spear is drawn back
  { const sh = st === 'wind' ? wu : st === 'strike' ? 1 : 0, sx = 6 + L - round(sh * 7), sy = -38 + by + round(sh * 3);
    for (let y = 0; y < 24; y++) { const w = y < 3 ? 6 + y : y > 17 ? max(1, 9 - floor((y - 17) * 1.5)) : 9, x = sx + ((9 - w) >> 1); R(x - 1, sy + y, w + 2, 1, ol); R(x, sy + y, w, 1, y % 8 === 5 ? s0 : s1); R(x + w - 1, sy + y, 1, 1, s3); R(x, sy + y, 1, 1, s0); }
    R(sx + 4, sy + 4, 1, 13, '#5a121c'); R(sx + 2, sy + 8, 5, 1, '#5a121c'); LN(sx + 2, sy + 3, sx + 6, sy + 15, '#0c0a12', 1); R(sx + 1, sy + 2, 1, 1, s3); R(sx + 7, sy + 2, 1, 1, s3); R(sx + 9, sy + 10, 2, 1, s3);
    for (let j = 0; j < 4; j++) R(sx + 4 + round(sin(time * 5 + j + e.ph) * j * 0.4), sy + 24 + j * 2, 1, 2, j & 1 ? s3 : s2); }
  // spear: slow shaking draw, instant thrust, slow recovery
  const off = st === 'wind' ? -13 * wu + sin(time * 50) * wu : st === 'strike' ? -13 + 33 * min(1, su * 2.5) : q.rec ? 20 * (1 - ease(min(1, q.ru * 1.4))) : s * 1.5, hy2 = -26 + by;
  if (st === 'strike' && !WH && !q.raw) { R(off - 2, hy2 - 3, 44, 1, 'rgba(230,234,244,0.55)'); R(off - 14, hy2 - 2, 50, 1, 'rgba(230,234,244,0.25)'); R(off - 8, hy2 - 4, 40, 1, 'rgba(230,234,244,0.2)'); }
  LN(-10 + off, hy2 + 2, 34 + off, hy2 - 2, '#33261c', 1); R(-11 + off, hy2 + 1, 2, 2, s2); R(33 + off, hy2 - 4, 9, 4, ol); R(41 + off, hy2 - 3, 5, 2, ol); R(34 + off, hy2 - 3, 7, 2, '#8d90a0'); R(34 + off, hy2 - 3, 7, 1, '#b9bcc8'); R(41 + off, hy2 - 3, 3, 1, '#b9bcc8'); R(44 + off, hy2 - 3, 2, 1, '#e6eaf4'); R(34 + off, hy2 - 5, 2, 1, s3); R(34 + off, hy2, 2, 1, s3); R(39 + off, hy2 - 2, 4, 1, g1); R(31 + off, hy2 - 2, 2, 3 + (sin(time * 6 + e.ph) > 0 ? 1 : 0), '#4a1018');
  if (st === 'wind' && sin(time * 30) > 0) { R(44 + off, hy2 - 5, 2, 4, '#ffffff'); R(43 + off, hy2 - 4, 4, 2, '#ffffff'); if (!q.raw) q.GL.push([45 + off, hy2 - 3, 10, 'rgba(255,255,255,0.9)', 0.5 * wu]); }
  { const [ex, ey, gx, gy] = enmIK(L + 1, -33 + by, 5 + off, hy2 + 1, 7, 8, 1); enmSeg(L + 1, -33 + by, ex, ey, 2, b0); enmSeg(ex, ey, gx, gy, 2, b1); R(gx - 2, gy - 2, 5, 5, ol); R(gx - 1, gy - 1, 3, 3, s2); R(gx - 1, gy - 1, 3, 1, s3); }
}

// thorn shade: an empty hood crowned with thorns, a rib cage with a cold heart, robe shredded into streaming tendrils
function enmWraith(e, q) {
  const { b0, b1, b2 } = ENM, { st, wu, su, hu, mov } = q, rim = T.rim, hot = st === 'wind' || st === 'strike', drift = mov ? 5 : 1.5, rc = st === 'strike' ? -2 : 0;
  const ox = k => round(sin(time * 2.6 + k * 4 + e.ph) * 2.5 * k - k * k * drift) + rc - round(hu * 4 * (1 - k));
  const eyec = hot ? '#ff9aff' : '#b47aff';
  for (let j = 0; j < 7; j++) R(ox(1) - 1 + round(sin(time * 3 + j * 0.7 + e.ph) * j * 0.5 - j * drift * 0.2), -7 + j * 2, j < 5 ? 2 : 1, 1, j & 1 ? b1 : b0);
  if (hot) { const [ex, ey, ax, ay] = enmIK(ox(0.3) + 1, -24, 9, -20 - wu * 7, 8, 8, 1); LN(ox(0.3) + 1, -24, ex, ey, b0, 1); LN(ex, ey, ax, ay, b0, 1); for (let i = -1; i <= 1; i++) LN(ax, ay, ax + 4, ay + i * 3 - 1, b0, 1); }
  for (const [x0, y0, x1, y1] of [[-3, -36, -7, -42], [0, -38, -2, -46], [3, -38, 4, -45], [6, -36, 9, -41], [-5, -34, -10, -35]]) { const sw = round(sin(time * 2 + x0 + e.ph)), o = ox(0.05); LN(x0 + o, y0, x1 + o + sw, y1, '#3a2f52', 1); R(x1 + o + sw, y1, 1, 1, '#8a7ab8'); R((x0 + x1) / 2 + o + 1, (y0 + y1) / 2, 1, 1, '#3a2f52'); }
  for (let i = 0; i < 6; i++) { const bx = -8 + i * 3 + ox(0.68), Ln = 8 + (i * 5 % 4) * 3 + round(sin(time * 2.5 + i * 1.9 + e.ph) * 2);
    for (let j = 0; j < Ln; j++) R(bx + round(sin(time * 4 + j * 0.45 + i * 1.3 + e.ph) * j * 0.22 - j * drift * 0.12), -8 + j, j < Ln * 0.5 ? 2 : 1, 1, j === Ln - 1 ? '#4a3c74' : i & 1 ? '#141020' : '#1e1830'); }
  for (let y = -38; y <= -8; y++) { const k = (y + 38) / 44, hood = y < -28, w = hood ? 5 + round((y + 38) * 0.75) : 12 + round(k * 4 + sin(time * 5 + y * 0.5 + e.ph) * 1.5 * k), x0 = round(-w / 2) + ox(k) + (hood ? 1 : 0);
    R(x0, y, w, 1, '#141020'); R(x0 + w - 2, y, 2, 1, '#2e2648'); R(x0 + w - 1, y, 1, 1, y % 3 ? '#4a3c74' : '#2e2648'); R(x0, y, 1, 1, rim);
    if (y > -26) { R(x0 + 3 + round(sin(time * 3 + y * 0.3 + e.ph) * 1.5), y, 2, 1, '#0a0812'); R(x0 + w - 6, y, 1, 1, '#1e1830'); } }
  R(ox(0) - 3, -39, 4, 1, '#141020'); R(ox(0) - 5, -38, 3, 1, '#141020'); R(ox(0) - 6, -37, 2, 1, rim);
  { const cx0 = ox(0.4), beat = 0.5 + 0.5 * sin(time * (hot ? 16 : 5) + e.ph);
    for (let i = 0; i < 10; i++) { const wd = i < 1 || i > 8 ? 3 : i < 3 || i > 6 ? 5 : 6, xx = cx0 + 1 + ((6 - wd) >> 1); R(xx, -25 + i, wd, 1, '#040308'); if (i & 1) { R(xx, -25 + i, wd - 1, 1, b0); R(xx + wd - 2, -25 + i, 1, 1, b1); } else R(xx, -25 + i, 1, 1, b0); }
    R(cx0 + 3, -22, 2, 3, hot ? '#ff9aff' : beat > 0.5 ? '#9a5ae0' : '#5a2e96'); R(cx0 + 2, -15, 1, 2, '#141020'); R(cx0 + 5, -15, 1, 3, '#141020');
    if (!q.raw) q.GL.push([cx0 + 4, -21, 9 + (hot ? 4 : 0), 'rgba(170,90,255,0.9)', 0.25 + 0.25 * beat]); }
  { const fx = ox(0.15) + 2, jd = hot ? 2 + round(wu * 2) : sin(time * 1.9 + e.ph) > 0.8 ? 1 : 0;
    R(fx + 2, -35, 3, 1, '#020104'); R(fx + 1, -34, 5, 1, '#020104'); R(fx, -33, 6, 5, '#020104'); R(fx + 1, -28, 5, 2, '#020104'); R(fx + 6, -34, 1, 3, '#4a3c74'); if (sin(time * 2.3 + e.ph) > -0.8) R(fx + 4, -32, 1, 2, eyec); if (hot) R(fx + 2, -29, 3, jd + 1, '#7a3ac0');
    R(fx + 2, -30, 1, 2, b2); R(fx + 4, -30, 1, 1, b2); R(fx + 1, -27 + jd, 5, 1, b0); R(fx + 2, -28 + jd, 1, 1, b2); R(fx + 4, -28 + jd, 1, 1, b2);
    if (!q.raw) q.GL.push([fx + 4, -31, 6, 'rgba(190,120,255,0.9)', 0.45]); }
  { const tx = st === 'wind' ? 12 : st === 'strike' ? 17 : q.rec ? 13 : 11 + sin(time * 1.7 + e.ph), ty = st === 'wind' ? -22 - wu * 9 : st === 'strike' ? -19 : q.rec ? -14 : -11 + sin(time * 2 + e.ph) * 1.5, sx = ox(0.3) + 4;
    const [ex, ey, ax, ay] = enmIK(sx, -23, tx, ty, 8, 8, 1); LN(sx, -23, ex, ey, b0, 1); LN(ex, ey, ax, ay, b1, 1); R(ex, ey, 1, 1, b2);
    for (let i = -1; i <= 1; i++) LN(ax, ay, ax + (hot ? 6 : 3 + abs(i)), ay + i * (hot ? 4 : 1) + (hot ? 0 : 4), b2, 1);
    if (st === 'wind' && !WH) { for (let i = 0; i < 6; i++) { const a = time * 13 + i * 1.05, r = 11 - 9 * wu; R(ax + 4 + cos(a) * r, ay + sin(a) * r, 1, 1, i & 1 ? '#ff9aff' : '#c880ff'); } if (wu > 0.3) { const z = 2 + (wu > 0.65 ? 1 : 0); R(ax + 3, ay - 1, z, z, '#ffd0ff'); } }
    if (st === 'strike' && !WH) R(ax + 5, ay, round(12 * (1 - su)), 1, '#ffd0ff');
    if (hot && !q.raw) q.GL.push([ax + 4, ay, 6 + wu * 13, 'rgba(200,110,255,0.95)', 0.8]); }
}

// the butcher: a swollen, stitched mass with a sack-hooded stump of a head, a toothed maw splitting its belly, and a cleaver
function enmBrute(e, q) {
  const { ol, b0, b1, b2, f0, g0, g1, g2, s0, s1, s2, s3 } = ENM, { st, s, c, wu, su, hu, mov } = q;
  const by = round(abs(s) * 2), lean = 2 - wu * 5 + su * 9 - hu * 5, L = round(lean), sqz = st === 'strike' ? round(su * 2) : 0, Y = by + sqz, jig = mov ? round(sin(q.ph * 2 - 0.9)) : round(q.br * 0.6);
  const F0 = '#33252a', F1 = '#4f3a3c', F2 = '#6e5356';
  const leg = (bx, sg, dark) => { const [kx, ky, fx, fy] = enmIK(bx, -18 + Y, bx + sg * s * 5, -max(0, sg * c) * 3, 10, 9.5, -1); enmSeg(bx, -18 + Y, kx, ky, 6, dark ? f0 : F0, dark ? 0 : F1); enmSeg(kx, ky, fx, fy - 3, 5, dark ? f0 : F0, dark ? 0 : F1); R(fx - 4, fy - 4, 10, 5, ol); R(fx - 3, fy - 3, 8, 3, dark ? '#1c1410' : '#2a1c18'); R(fx - 3, fy - 2, 8, 1, '#120c0a'); };
  // withered rear arm ending in an iron hook, then the legs
  { const hx = -12 + L - s * 3, hy = -25 + Y + (st === 'wind' ? -6 * wu : 0); enmSeg(-7 + L, -44 + Y, -11 + L, -34 + Y, 4, f0); enmSeg(-11 + L, -34 + Y, hx, hy, 3, f0); LN(hx, hy, hx, hy + 5, s3, 1); LN(hx, hy + 5, hx + 3, hy + 6, s3, 1); R(hx + 3, hy + 4, 1, 2, s3); R(hx - 1, hy - 1, 3, 2, s1); }
  leg(-5, -1, 1); leg(5, 1, 0);
  // meat hook on a chain slung over the back
  for (let j = 0; j < 8; j++) { const cx = -12 + L - round(sin(time * 3 + e.ph) * j * 0.3 + s * j * 0.3); R(cx, -45 + Y + j * 3, 1, 2, j & 1 ? s3 : s1); if (j === 7) { LN(cx, -22 + Y, cx - 3, -19 + Y, s3, 1); R(cx - 3, -21 + Y, 1, 2, s3); R(cx - 2, -18 + Y, 2, 3, g1); R(cx - 2, -15 + Y, 1, 2, g0); } }
  // body: bruised, bloated, stitched; a leather apron torn away around the maw
  for (let i = 0; i < 33; i++) { const k = i / 32, y = -49 + Y + i, w = 18 + round(12 * sin(k ** 1.3 * PI)) + (k > 0.3 && k < 0.9 ? jig : 0), x = round(-w / 2 + 2 * sin(k * PI) + lean * (1 - k));
    R(x - 1, y, w + 2, 1, ol); R(x, y, w, 1, k > 0.82 ? '#2a1c18' : F1); R(x, y, round(w * 0.3), 1, k > 0.82 ? '#1c1410' : F0); R(x + w - 3, y, 3, 1, k > 0.82 ? '#3a2a22' : F2); R(x, y, 1, 1, T.rim);
    if (k <= 0.82) { if (k > 0.55) R(x + round(w * 0.3), y, w - round(w * 0.3) - 3, 1, i & 1 ? '#473437' : F1); if (i === 9 || i === 10) R(x + round(w * 0.45), y, round(w * 0.45), 1, F0); if (i * 7 % 5 === 0) R(x + 4 + i * 3 % 7, y, 5, 1, '#3e2a34'); if (i % 4 === 1) R(x + w - 5 - i % 3, y, 1, 2, '#5a2a3a'); const sx = x + 5 + round(i * 0.35); R(sx, y, 1, 1, '#160c10'); if (i % 3 === 0) { R(sx - 1, y, 1, 1, b1); R(sx + 1, y, 1, 1, b1); } if (i % 9 === 4) R(x + w - 6, y, 2, 1, g1); }
    else if (i % 2) R(x + 6 + i % 5, y, 4, 1, g0); }
  for (let i = 0; i < 6; i++) R(-9 + i * 4 + round(lean * 0.1), -16 + Y, 2, 2 + i * 5 % 4, i & 1 ? '#1c1410' : '#2a1c18');
  // belly maw
  { const o = st === 'wind' ? 2 + wu * 5 + sin(time * 40) * 0.5 * wu : st === 'strike' ? 7 : q.rec ? 3 : 1.6 + q.br * 0.6, mx = 4 + round(lean * 0.5), my = -31 + Y, hotm = o > 2.5, fl = sin(time * 20) > 0;
    for (let j = -8; j <= 8; j++) { const hw = round(o * sqrt(1 - j * j / 64)), y = my + j; if (hw < 1) { R(mx - 1, y, 2, 1, g0); continue; }
      R(mx - hw - 1, y, hw * 2 + 2, 1, g1); R(mx - hw, y, hw * 2, 1, '#10030a'); if (hw > 2) R(mx - hw + 1, y, hw * 2 - 2, 1, fl ? '#8c1420' : '#5a0a14'); if (hw > 4) R(mx - 1, y, 3, 1, fl ? g2 : '#8c1420');
      const tl = 1 + (hw > 2 ? 1 : 0) + (hw > 5 ? 1 : 0); if (j & 1) R(mx - hw, y, tl, 1, b2); else R(mx + hw - tl, y, tl, 1, b2); }
    if (hotm) { const tx = mx + 6 + o, ty = my + 8 + sin(time * 9) * 1.5; LN(mx, my + 2, tx, ty, ol, 4); LN(mx, my + 3, tx, ty + 1, '#7a2a36', 2); R(tx, ty + 1, 2, 2, '#9a3a46'); if (!q.raw) q.GL.push([mx, my, 14 + o * 2, 'rgba(255,40,40,0.9)', 0.25 + 0.05 * o]); }
    for (let i = 0; i < 2; i++) { const d = (time * 18 + e.ph * 5 + i * 7) % 14; R(mx - 1 + i * 3, my + 9 + d, 1, 2, i ? g1 : g2); } }
  // head: a small stump sunk between the shoulders, sewn into a burlap sack with one torn eyehole
  { const hx = 3 + L - round(hu * 3) + round(q.tw), hy = -56 + Y + (st === 'wind' ? -round(wu * 2) : 0);
    const HW = [3, 5, 7, 7, 7, 6, 6, 4], HO = [3, 2, 1, 0, 0, 0, 1, 2];
    for (let i = 0; i < 8; i++) { const x = hx + HO[i] + (i < 3 ? -1 : 0), y = hy - 1 + i, w = HW[i]; R(x - 1, y, w + 2, 1, ol); R(x, y, w, 1, i % 3 === 2 ? '#30281f' : '#3d3328'); R(x, y, 2, 1, '#251e18'); R(x + w - 1, y, 1, 1, '#574a38'); }
    R(hx - 1, hy - 3, 2, 2, ol); R(hx, hy - 3, 1, 2, '#3d3328'); R(hx + 4, hy + 1, 2, 2, '#040304'); if (sin(time * 2.7 + e.ph) > -0.5) R(hx + 5, hy + 2, 1, 1, '#c89038'); R(hx + 4, hy + 3, 1, 2, g0);
    R(hx + 3, hy + 5, 4, 1, '#120808'); for (let i = 0; i < 3; i++) R(hx + 3 + i * 2 - (i & 1), hy + 4, 1, 3, '#6a6050'); R(hx + 4, hy + 6, 1, 3, g1); R(hx + 6, hy + 6, 1, 2, g0); R(hx - 1, hy + 7, 9, 1, '#4a3a26'); R(hx - 2, hy + 7, 11, 1, ol); R(hx - 1, hy + 7, 9, 1, '#5a4630'); R(hx + 1, hy + 8, 1, 4, '#4a3a26'); }
  // rusted nails driven into the shoulder hump
  for (let i = 0; i < 4; i++) { R(-10 + i * 3 + L, -50 + Y - (i & 1) * 2, 1, 4, s2); R(-11 + i * 3 + L, -51 + Y - (i & 1) * 2, 3, 1, s3); }
  // cleaver arm: hauled back high, then brought down in one frame-snapping chop
  const aa = st === 'wind' ? -2.2 - wu * 0.8 + sin(time * 40) * 0.04 * wu : st === 'strike' ? -3 + ease(su) * 4.2 : q.rec ? 1.2 : st === 'hurt' ? 1.4 : 0.95 + s * 0.2 + q.br * 0.04;
  const sx = 7 + L, sy = -43 + Y, ex = sx + cos(aa - 0.3) * 10, ey = sy + sin(aa - 0.3) * 10, hx = ex + cos(aa) * 9, hy = ey + sin(aa) * 9, ca = cos(aa), sa = sin(aa);
  if (st === 'strike' && !WH && !q.raw) { enmArc(sx, sy, 40, aa - 1.4, aa - 0.15, 'rgba(225,225,235,0.45)'); enmArc(sx, sy, 33, aa - 1.1, aa - 0.15, 'rgba(180,30,40,0.4)'); enmArc(sx, sy, 26, aa - 0.8, aa - 0.15, 'rgba(225,225,235,0.25)'); }
  enmSeg(sx, sy, ex, ey, 7, F1, F2); enmSeg(ex, ey, hx, hy, 6, F1, F2); for (let i = 2; i < 8; i += 2) R(ex + ca * i - 3, ey + sa * i - 3, 6, 1, i & 2 ? '#746d5a' : '#474236'); R(hx - 3, hy - 3, 7, 7, ol); R(hx - 2, hy - 2, 5, 5, F0); R(hx - 2, hy - 2, 5, 1, F1); R(hx, hy + 1, 3, 2, g1); LN(hx - ca * 2, hy - sa * 2, hx + ca * 7, hy + sa * 7, '#3a2a1c', 2);
  for (let k = 6; k < 28; k += 2) for (let d = 0; d < 11; d += 2) { if (d > 8 && (k === 12 || k === 20)) continue; if (k > 25 && d < 3) continue; R(hx + ca * k - sa * d, hy + sa * k + ca * d, 3, 3, d > 8 ? (k % 6 === 0 ? g1 : '#b9bcc8') : d === 0 || k === 6 ? s0 : (k + d) % 8 === 0 ? '#5a3324' : d > 5 ? (k > 14 ? g1 : s2) : s1); }
  R(hx + ca * 22 - sa * 3, hy + sa * 22 + ca * 3, 2, 2, ol);
  { const d = (time * 14 + e.ph * 3) % 16, tx = hx + ca * 20 - sa * 10, ty = hy + sa * 20 + ca * 10; if (ty + d < -1) R(tx, ty + 3 + d, 1, 2, g1); }
}

// the Grave Warden: a giant in tomb-plate, his head sealed inside a cracked bronze bell, wielding a headstone chained to a haft
function enmBoss(e, q) {
  const { ol, b1, g1, g2, s0, s1, s2, s3, z0, z1, z2, z3, au } = ENM, { st, t, s, c, wu, su, mov } = q, rim = T.rim;
  const p2 = e.hp < e.max / 2, eye = p2 ? '#ff3a2a' : T.ramp[11], eyeG = p2 ? 'rgba(255,60,40,0.9)' : T.glowc + '0.9)', by = round(abs(s) * 2), air = e.atk === 'leap' && st === 'strike';
  let ang = 0.55 + q.br * 0.03 + s * 0.05, lean = -q.hu * 4, hx = 8, hy = -44, sq = 0, swing = 0;
  if (st === 'wind') { if (e.atk === 'slam') { ang = -1.75 - wu * 1.1; hy = -52 - wu * 14; lean = -4 * wu; } else if (e.atk === 'sweep') { ang = -1.75 + wu * 4.5; hx = 10 - 16 * wu; hy = -40; lean = -3 * wu; } else { sq = round(8 * wu); ang = -1.6; hx = 10; hy = -52; } const b = 1 - ease(min(1, t / 0.14)); ang += (0.55 - ang) * b; hx += (8 - hx) * b; hy += (-44 - hy) * b; }
  else if (st === 'strike') { const z = ease(su); if (air) { ang = -1.6; hy = -66; } else if (e.atk === 'sweep') { ang = 2.75 - 3.2 * z; hx = -6 + 22 * z; hy = -38; lean = 8 * z; swing = -1; } else { ang = -2.85 + 3.9 * z; hx = 14 + 0; hy = -66 + 30 * z; lean = 10 * z; sq = round(5 * z); swing = 1; } }
  else if (q.rec) { ang = e.atk === 'sweep' ? -0.45 : 1.05; hx = 16; hy = -36; lean = 8 * (1 - ease(max(0, q.ru * 2 - 1))); sq = round(4 * (1 - ease(max(0, q.ru * 2 - 1)))); }
  const L = round(lean), Y = by + sq, hipY = -32 + Y, ring = st === 'wind' && wu > 0.5 ? round(sin(time * 60)) : 0;
  const ca = cos(ang), sa = sin(ang), HX = hx + lean, HY = hy + sq - max(0, hy + sq + sa * 46 + abs(ca) * 13 + 2);
  // cape
  enmCloth(-6 + L, -72 + Y, 24, 64, air ? 0.9 : mov ? 0.45 : 0.08, p2 ? '#140a0e' : '#0c0a12', p2 ? '#2a1014' : '#1a1622', p2 ? g2 : '#5a121c', 2.4, e.ph);
  if (p2 && !WH) for (let i = 0; i < 6; i++) R(-10 + L - i * 3, -12 - (time * 22 + i * 7 + e.ph * 3) % 16, 1, 1, i & 1 ? '#ff6a2a' : '#ffb84a');
  const arm = (sx, sy, tx, ty, dark) => { const [ex, ey, ax, ay] = enmIK(sx, sy, tx, ty, 14, 14, 1); enmSeg(sx, sy, ex, ey, 7, dark ? s0 : s1, dark ? s1 : s2); enmSeg(ex, ey, ax, ay, 6, dark ? s1 : s2, dark ? s2 : s3); R(ex - 3, ey - 3, 6, 6, ol); R(ex - 2, ey - 2, 4, 4, dark ? s1 : s2); R(ax - 4, ay - 4, 8, 8, ol); R(ax - 3, ay - 3, 6, 6, dark ? s1 : s2); R(ax - 3, ay - 3, 6, 1, dark ? s2 : s3); R(ax - 3, ay + 1, 6, 1, au); };
  const leg = (bx, sg, dark) => { const tx = air ? bx - 4 + sg * 3 : bx + sg * s * 7, ty = air ? -8 - sg * 2 : -max(0, sg * c) * 4, [kx, ky, fx, fy] = enmIK(bx, hipY, tx, ty, 17, 17, -1);
    enmSeg(bx, hipY, kx, ky, 8, dark ? s0 : s1, dark ? s1 : s2); enmSeg(kx, ky, fx, fy - 4, 7, dark ? s0 : s1, dark ? s2 : s3);
    R(kx - 4, ky - 4, 9, 8, ol); R(kx - 3, ky - 3, 7, 6, dark ? s1 : s2); R(kx - 3, ky - 3, 7, 1, dark ? s2 : s3); R(kx + 4, ky - 1, 2, 2, s3); R(kx - 3, ky + 2, 7, 1, au);
    R(fx - 5, fy - 5, 13, 6, ol); R(fx - 4, fy - 4, 11, 4, dark ? s0 : s1); R(fx + 1, fy - 3, 6, 2, dark ? s1 : s2); R(fx + 6, fy - 2, 1, 1, s3); R(fx - 3, fy - 6, 6, 1, au); };
  arm(-12 + L, -68 + Y, HX - ca * 12, HY - sa * 12, 1); leg(-7, -1, 1);
  // tabard skirt between the legs
  for (let i = 0; i < 21; i++) { const k = i / 20, y = -34 + Y + i, w = 12 - round(k * 2), x = -6 + round(-s * 2 * k + lean * 0.2 * (1 - k)); R(x - 1, y, w + 2, 1, ol); R(x, y, w, 1, i % 6 === 5 ? '#1c080e' : '#2a0c14'); R(x + w - 2, y, 2, 1, '#4a1422'); R(x, y, 1, 1, au); R(x + (w >> 1), y, 1, 1, i % 4 ? au : '#2a0c14'); if (i === 20) for (let j = 0; j < 4; j++) R(x + j * 3, y + 1, 2, 1 + j * 3 % 3, '#2a0c14'); }
  leg(7, 1, 0);
  // rear pauldron sits behind the torso
  const paul = (px, py, w, dark) => { R(px - 1, py - 1, w + 2, 14, ol); for (let j = 0; j < 3; j++) { R(px + j, py + j * 4, w - j * 2, 4, dark ? s1 : s2); R(px + j, py + j * 4, w - j * 2, 1, dark ? s2 : s3); R(px + j, py + j * 4 + 3, w - j * 2, 1, s0); } R(px + 1, py + 2, 1, 1, au); R(px + w - 2, py + 2, 1, 1, au);
    LN(px + 1, py - 1, px - 1, py - 6, dark ? s2 : s3, 2); LN(px + w - 3, py - 1, px + w - 2, py - 5, dark ? s2 : s3, 2);
    const f = sin(time * 17 + px) > 0 ? 1 : 0; R(px + 5, py - 6, 4, 6, ol); R(px + 6, py - 5, 2, 5, '#8f8872'); R(px + 5, py - 1, 1, 2, '#8f8872'); R(px + 6, py - 8 - f - (p2 ? 2 : 0), 2, 3 + f + (p2 ? 2 : 0), p2 ? '#ff3a2a' : '#ffb84a'); R(px + 6, py - 6, 1, 1, '#fff0c0'); if (!q.raw) q.GL.push([px + 7, py - 7, 12, p2 ? 'rgba(255,60,40,0.9)' : 'rgba(255,180,90,0.9)', 0.4 + f * 0.1]); };
  paul(-24 + L, -78 + Y, 15, 1);
  // torso: layered plate with a gold bell sigil on a blood-dark tabard
  for (let i = 0; i < 38; i++) { const k = i / 37, y = -70 + Y + i, w = round(28 - 9 * sin(min(1, k * 1.25) * PI / 2) + (k > 0.8 ? (k - 0.8) * 20 : 0)), x = round(-w / 2 + lean * (1 - k)), cx = x + (w >> 1) + 2;
    R(x - 1, y, w + 2, 1, ol); R(x, y, w, 1, i % 7 === 6 ? s0 : s1); R(x, y, 3, 1, s0); R(x + w - 5, y, 4, 1, s2); R(x + w - 1, y, 1, 1, s3); if (i % 7 === 0) R(x + 3, y, w - 8, 1, s2); R(x, y, 1, 1, rim);
    if (i > 4) { R(cx - 4, y, 8, 1, '#2a0c14'); R(cx + 3, y, 1, 1, '#4a1422'); const gc = p2 ? (sin(time * 9) > 0 ? '#ff6a2a' : g2) : au; if (i === 10) R(cx - 1, y, 2, 1, gc); else if (i > 10 && i < 17) R(cx - 2, y, 4, 1, gc); else if (i === 17) R(cx - 3, y, 6, 1, gc); else if (i === 19 || i === 20) R(cx - 1, y, 2, 1, gc); }
    if (p2 && i % 5 === 2) { R(x + w - 7 + i % 3, y, 1, 2, '#ff3a2a'); R(x + 4 + i % 4, y + 1, 1, 1, g2); } }
  R(-13 + round(lean * 0.2), -37 + Y, 26, 5, ol); R(-12 + round(lean * 0.2), -36 + Y, 24, 3, '#2a1a10'); R(-12 + round(lean * 0.2), -36 + Y, 24, 1, '#4a3018'); R(1, -37 + Y, 5, 5, au); R(2, -36 + Y, 3, 3, ol);
  for (let i = 0; i < 3; i++) { const bx = -9 + i * 4, sw = round(sin(time * 4 + i * 2) - s * 1.5); R(bx, -33 + Y, 1, 3 + i, s2); R(bx - 1 + sw, -30 + i + Y, 3, 3, z2); R(bx - 1 + sw, -30 + i + Y, 3, 1, z3); R(bx + sw, -27 + i + Y, 1, 1, z3); }
  R(5 + round(lean * 0.3), -34 + Y, 11, 12, ol); R(6 + round(lean * 0.3), -33 + Y, 9, 10, s1); R(6 + round(lean * 0.3), -33 + Y, 9, 1, s3); R(13 + round(lean * 0.3), -32 + Y, 2, 8, s2); R(6 + round(lean * 0.3), -24 + Y, 9, 1, au);
  // fur mantle, neck, bell-helm
  for (let i = 0; i < 9; i++) R(-12 + L + i * 3, -74 + Y - i * 5 % 3, 3, 5, i & 1 ? '#1a141a' : '#0e0a10');
  const hcx = round(lean * 1.1) + 1 + ring, top = -99 + Y + (q.br > 0.6 && !mov ? 1 : 0);
  R(hcx - 6, top + 21, 12, 4, '#050408'); LN(hcx - 5, top + 22, hcx - 6 - round(s * 2), top + 29, s2, 1); R(hcx - 7 - round(s * 2), top + 29, 3, 3, z2);
  R(hcx - 3, top - 5, 6, 5, ol); R(hcx - 2, top - 4, 4, 4, z1); R(hcx - 1, top - 3, 2, 2, ol); R(hcx - 2, top - 4, 4, 1, z2);
  for (let i = 0; i < 22; i++) { const hw = round(i < 4 ? 3 + i * 1.3 : 8 + (i - 4) * 0.15 + (i > 17 ? (i - 17) * 1.1 : 0)), y = top + i, x = hcx - hw;
    R(x - 1, y, hw * 2 + 2, 1, ol); R(x, y, hw * 2, 1, i === 8 || i === 16 ? z0 : i === 21 ? z2 : z1); R(x, y, round(hw * 0.6), 1, z0); R(x + hw * 2 - 4, y, 2, 1, z2); R(x + hw * 2 - 1, y, 1, 1, i % 4 === 1 ? z3 : z2);
    if ((i * 5 + 3) % 7 < 2) R(x + 3 + i * 3 % 5, y, 2, 1, '#2c4636'); if (i === 9 || i === 17) R(x + 1, y, hw * 2 - 2, 1, au);
    if (i > 2 && i < 21) { const cx2 = hcx - 3 + round(sin(i * 1.7) * 1.5); R(cx2, y, p2 && i & 1 ? 2 : 1, 1, p2 ? (sin(time * 8 + i) > 0 ? '#ff6a2a' : g2) : '#0a0806'); } }
  for (let i = 10; i < 16; i++) R(hcx + 2 + (i === 10 ? 1 : 0), top + i, 6 - (i === 10 ? 1 : 0), 1, '#030206');
  if (p2) { R(hcx + 4, top + 15, 1, 1, b1); R(hcx + 6, top + 15, 1, 1, b1); R(hcx + 3, top + 14, 4, 1, '#1c080e'); }
  R(hcx + 5, top + 12, 3, 1, eye); R(hcx + 6, top + 12, 1, 1, '#ffffff'); for (let j = 1; j < (p2 ? 6 : 4); j++) R(hcx + 5 - j + round(sin(time * 9 + j) * 0.6), top + 12 - j, 1, 1, eye);
  if (!q.raw) { q.GL.push([hcx + 6, top + 12, p2 ? 14 : 10, eyeG, 0.6]); if (p2) q.GL.push([0, -48, 62, 'rgba(255,40,30,0.5)', 0.16 + 0.05 * sin(time * 6)]); }
  // maul: after-images first, then haft, front arm, headstone
  if (swing && !WH && !q.raw) for (let j = 1; j < 3; j++) { const a = ang - swing * 0.32 * j, c2 = cos(a), s2g = sin(a); for (let k = 38; k < 55; k += 4) for (let d = -10; d <= 10; d += 4) R(HX + c2 * k - s2g * d, HY + s2g * k + c2 * d, 4, 4, 'rgba(190,190,225,' + (0.3 / j) + ')'); }
  LN(HX - ca * 18 - 1, HY - sa * 18 - 1, HX + ca * 40 - 1, HY + sa * 40 - 1, ol, 4); LN(HX - ca * 18, HY - sa * 18, HX + ca * 40, HY + sa * 40, '#3a2a1c', 2); for (const k of [-16, 8, 30]) R(HX + ca * k - 1, HY + sa * k - 1, 3, 3, au); R(HX - ca * 20 - 1, HY - sa * 20 - 1, 2, 2, s3);
  arm(12 + L, -68 + Y, HX, HY, 0); paul(8 + L, -77 + Y, 15, 0);
  { const rune = (st === 'wind' && sin(time * 30) > 0) || p2;
    for (let k = 36; k <= 54; k += 2) for (let d = -12; d <= 12; d += 2) { if (k >= 52 && abs(d) >= 10) continue; const ad = abs(d);
      R(HX + ca * k - sa * d, HY + sa * k + ca * d, 3, 3, k === 36 || k === 54 || ad === 12 ? '#15141c' : (d === 0 && k > 40 && k < 52) || (k === 44 && ad <= 4) ? (rune ? eye : '#1c1a26') : (k + d + 100) % 8 === 0 ? '#55526c' : k >= 50 && ad % 4 === 2 ? g1 : d > 4 ? '#6a6880' : d < -5 ? '#262431' : '#3f3d4e'); } }
  if (st === 'wind' && !q.raw) q.GL.push([HX + ca * 46, HY + sa * 46, 26, eyeG, 0.4 + 0.3 * sin(time * 40)]);
}

// the Bell-ringer: a tall, stooped ghost in a dissolving robe, tolling a hand bell
function drawNpc() {
  if (!npc) return; const X = round(npc.x - camX), bobn = round(sin(time * 1.6) * 2), A = T.ramp, sw = sin(time * 2.2), bx = 11 + round(sw * 2), byy = -19 + round(abs(sw));
  g.globalAlpha = npc.a * 0.85; g.save(); g.translate(X, GY - 6 + bobn); g.scale(-1, 1);
  // crooked staff with a hanging chain
  LN(-8, 4, -7, -50, A[4], 1); LN(-7, -50, -4, -54, A[4], 1); LN(-4, -54, -2, -51, A[4], 1); for (let j = 0; j < 4; j++) R(-2 + round(sin(time * 2 + j) * j * 0.3), -50 + j * 2, 1, 1, j & 1 ? A[7] : A[4]);
  // robe tails dissolving into mist
  for (let i = 0; i < 6; i++) { const tx0 = -8 + i * 3, Ln = 7 + (i * 5 % 4) * 2 + round(sin(time * 2 + i * 1.7) * 2); for (let j = 0; j < Ln; j++) { if (j > Ln * 0.6 && (j & 1)) continue; R(tx0 + round(sin(time * 3 + j * 0.4 + i) * j * 0.2), -6 + j, j < Ln * 0.5 ? 2 : 1, 1, A[i & 1 ? 3 : 4]); } }
  for (let y = -48; y <= -6; y++) { const k = (y + 48) / 42, hood = y < -38, w = hood ? 5 + round((y + 48) * 0.7) : 11 + round(k * 5 + sin(time * 3 + y * 0.4) * 1.5 * k), x0 = round(-w / 2 + (1 - k) * (1 - k) * 5 + sin(time * 1.6 + k * 3) * k);
    R(x0, y, w, 1, A[3]); R(x0, y, 2, 1, A[2]); R(x0 + w - 2, y, 2, 1, A[6]); R(x0 + w - 1, y, 1, 1, y % 3 ? A[8] : A[6]); if (!hood) { R(x0 + 3 + round(sin(time * 2 + y * 0.3) * 1.5), y, 2, 1, A[2]); if (y % 9 === 0) R(x0 + 2, y, w - 5, 1, A[4]); } }
  // hood void, one faint light, a long thin beard of mist
  R(6, -46, 3, 1, '#030206'); R(5, -45, 5, 1, '#030206'); R(4, -44, 6, 4, '#030206'); R(5, -40, 5, 2, '#030206'); if (sin(time * 1.3) > -0.85) R(8, -42, 1, 1, A[11]); for (let j = 0; j < 9; j++) R(7 + round(sin(time * 2.4 + j * 0.6) * j * 0.15), -38 + j, 1, 1, j % 3 === 2 ? A[6] : A[9]);
  // chain and keys at the waist
  for (let i = 0; i < 6; i++) R(-3 + i * 2, -22 + (i & 1), 1, 1, i & 1 ? A[8] : A[5]); R(6, -21, 1, 4, A[7]); R(5, -17, 3, 1, A[7]);
  // skeletal arm and the swinging bell
  { const [ex, ey, hx, hy] = enmIK(5, -32, bx, byy - 3, 8, 8, 1); LN(5, -32, ex, ey, A[6], 2); LN(ex, ey, hx, hy, A[8], 1); R(hx, hy - 1, 2, 2, A[9]); }
  R(bx, byy - 3, 1, 4, A[4]); R(bx - 1, byy + 1, 3, 1, A[5]); R(bx - 2, byy + 2, 5, 4, A[4]); R(bx - 3, byy + 6, 7, 1, A[6]); R(bx + 1, byy + 2, 1, 4, A[8]); R(bx - 1 + round(sw * 2), byy + 7, 2, 2, A[12]);
  g.restore(); g.globalAlpha = 1; glow(X - bx, GY - 6 + bobn + byy + 5, 26, T.glowc + '0.9)', (0.4 + 0.15 * abs(sw)) * npc.a);
}
