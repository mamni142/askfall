const ATK = [null, { d: 0.27, a0: -2.7, a1: 1.0, act: [0.07, 0.17], dmg: 2, lunge: 70, r: 44 }, { d: 0.27, a0: 1.1, a1: -2.5, act: [0.07, 0.17], dmg: 2, lunge: 70, r: 44 }, { d: 0.45, a0: -4.0, a1: 1.3, act: [0.12, 0.27], dmg: 4, lunge: 150, r: 52 }];
function press1(code) {
  const h = H0, km = h.km; if (h.st === 'dead') return; if (code === 'KeyS' && (h.slot ?? h.id) !== 1 || code === 'ArrowDown' && ((h.slot ?? h.id) === 1 || !twoP)) { h.drop = 0.25; if (h.y < GY - 2) h.onG = false; }
  const free = h.st === 'idle' || h.st === 'run';
  if (km.jump.includes(code) && (h.onG || (h.jumps || 0) < 2) && (free || h.st === 'atk' && h.t > 0.1)) { if (h.onG) { h.vy = -335; h.jumps = 1; h.tk = 0.12; h.flip = 0; dust(h.x, 4); } else { h.vy = -295; h.jumps = 2; h.flip = 0.42; star(h.x, h.y - 2, 24, h.id ? 3 : 0); noise(0.1, 1200, 0.15); } h.onG = false; setSt('idle'); }
  { const dir = km.r.includes(code) ? 1 : km.l.includes(code) ? -1 : 0; // double-tap a direction: dash
    if (dir) { if (h.tapK === code && time - h.tapT < 0.25 && (free || h.st === 'atk' && h.t > 0.12) && h.stam >= 12 && (h.onG || !h.adash) && !(h.dcd > 0)) { h.tapK = null; h.stam -= 12; h.face = dir; if (!h.onG) h.adash = 1; setSt('dash'); h.sw++; h.inv = max(h.inv, 0.22); h.dcd = 0.4; h.gh = []; h.ghT = 0; h.buf = 0; if (h.onG) dust(h.x - dir * 4, 7); noise(0.16, 900, 0.22); noise(0.1, 2400, 0.1); capeKick(h, -dir * 4, -1); return; } h.tapK = code; h.tapT = time; } }
  if (code === km.atk) { if (free || !h.onG && h.st === 'idle' || h.st === 'dash' && h.t > 0.11) { h.combo = 1; h.sw++; setSt('atk'); sfx.swing(); } else if (h.st === 'atk') h.buf = 1; }
  if (code === km.heavy && free && h.onG && h.stam >= 25) { h.stam -= 25; h.sw++; setSt('heavy'); }
  if (code === km.roll && (free || h.st === 'atk') && h.onG && h.stam >= 22) { h.stam -= 22; const mv = mvOf(h); if (mv) h.face = mv; setSt('roll'); h.sw++; h.inv = 0.36; noise(0.2, 500, 0.2); }
  if (code === km.cast && free && h.mana >= 34) { h.mana -= 34; setSt('cast'); }
  if (code === km.burst && free && h.onG && h.rage >= 100) { h.rage = 0; setSt('burst'); }
}
function updHero(dt) {
  const h = H0, mv = mvOf(h);
  h.t += dt; h.inv -= dt; h.stam = min(100, h.stam + 30 * dt); h.mana = min(100, h.mana + 9 * dt); h.hpLag += (h.hp - h.hpLag) * min(1, dt * 4); if (h.wrath > 0) h.wrath -= dt;
  const spd = h.wrath > 0 ? 152 : 130;
  switch (h.st) {
    case 'idle': case 'run': h.vx += (mv * spd - h.vx) * min(1, dt * (h.onG ? 20 : 11)); if (mv) h.face = mv; if (h.onG) { const r = abs(h.vx) > 12; if (r !== (h.st === 'run')) h.st = r ? 'run' : 'idle'; if (r) { h.ph += dt * 14; if (floor(h.ph / PI) !== floor((h.ph - dt * 14) / PI)) { dust(h.x, 1); noise(0.05, 300, 0.08); } } } break;
    case 'atk': { const A = ATK[h.combo]; h.vx += ((h.t < A.act[1] ? h.face * A.lunge : 0) - h.vx) * min(1, dt * 16);
      if (h.t > A.act[0] && !h.did) { h.did = true; arcs.push({ o: h, f: h.face, a0: A.a0, a1: A.a1, r: A.r, life: 0.2, max: 0.2, wide: h.combo === 3 }); { const d = A.a1 > A.a0 ? 1 : -1, m = h.combo === 3 ? 1.7 : 1; capeKick(h, h.face * d * 2.2 * m, d > 0 ? -1.3 * m : -2.4); } if (h.id && h.combo === 3) { star(h.x + h.face * 34, GY - 4, 50, 3); dust(h.x + h.face * 34, 6); shake = max(shake, 4); } }
      if (h.t > A.act[0] && h.t < A.act[1] + 0.03) heroHit(A.r + 4, A.dmg, h.combo === 3);
      if (h.t > A.d * 0.72 && h.buf && h.combo < 3) { h.buf = 0; h.combo++; h.sw++; setSt('atk'); if (mv) h.face = mv; sfx.swing(); } else if (h.t > A.d) { h.buf = 0; setSt('idle'); } break; }
    case 'heavy': h.vx *= 1 - min(1, dt * 12);
      if (h.t < 0.4) { zoom = 1 + h.t * 0.2; if (random() < 0.7) { const a = random() * PI * 2; part(h.x - h.face * 14 + cos(a) * 34, h.y - 50 + sin(a) * 34, -cos(a) * 80, -sin(a) * 80, 0.4, h.wrath > 0 ? '#ff7a3a' : '#9ff0e0', { add: 1 }); } }
      else if (!h.did) { h.did = true; capeKick(h, h.face * 3.2, -3.6); const ix = h.x + h.face * 40; arcs.push({ o: h, f: h.face, a0: -3.0, a1: 1.45, r: 54, life: 0.26, max: 0.26, wide: 1 }); heroHit(64, 7, true); star(ix, GY - 4, 90, h.id ? 3 : h.wrath > 0 ? 1 : 0); if (h.id) for (const sg of [-1, 1]) shots.push({ x: ix, y: GY - 6, vx: sg * 210, vy: 0, life: 0.7, mine: 1, wave: 1, holy: 1, own: h }); shake = max(shake, 9); flash = max(flash, 0.2); sfx.boom(); dust(ix, 14);
        for (let i = 0; i < 16; i++) part(ix + rnd(-20, 20), GY - 1, rnd(-90, 90), -rnd(80, 240), rnd(0.5, 0.9), T.ramp[5], { g: 600, s: 2 }); hc.fillStyle = T.ramp[0]; for (let i = 0; i < 7; i++) { let x = ix, y = GY + 1; const a = rnd(0.2, PI - 0.2); for (let k = 0; k < 14; k++) { x += cos(a) * 1.6 + rnd(-1, 1); y += sin(a) * 0.9; hc.fillRect(round(x), round(y), 1, 1); } } }
      if (h.t > 0.85) setSt('idle'); break;
    case 'roll': if (h.id) { h.vx = h.face * (h.t < 0.2 ? 280 : 50); if (h.t < 0.22 && heroHit(20, 2, true)) { star(h.x + h.face * 16, h.y - 22, 40, 3); sfx.clang(); } } else h.vx = h.face * (h.t < 0.3 ? 280 : 110); if (random() < dt * 40) dust(h.x - h.face * 6, 1); if (h.t > 0.34) setSt('idle'); break;
    case 'cast': h.vx *= 1 - min(1, dt * 12); if (h.t > 0.16 && !h.did) { h.did = true; shots.push({ x: h.x + h.face * 16, y: h.y - 24, vx: h.face * 330, vy: 0, life: 1.1, mine: 1, own: h, holy: h.id }); sfx.bolt(); h.vx = -h.face * 60; } if (h.t > 0.36) setSt('idle'); break;
    case 'burst': h.vx *= 1 - min(1, dt * 12); h.inv = 0.3; if (h.t < 0.35) zoom = 1 + h.t * 0.4; else if (!h.did) { h.did = true; capeKick(h, -h.face * 2.5, -5.5); if (h.id) { star(h.x, GY - 6, 180, 3); for (const x of heroes) { if (x.st === 'dead') { x.st = 'idle'; x.t = 0; x.hp = 50; x.inv = 2; x.y = GY; star(x.x, GY - 20, 70, 3); } else x.hp = min(100, x.hp + 30); } for (const e of ens) if (!e.dead && abs(e.x - h.x) < 200) beams.push({ x: e.x, life: 0.5 }); beams.push({ x: h.x, life: 0.6 }); } else { h.wrath = 7; star(h.x, GY - 6, 170, 0); star(h.x, GY - 6, 100, 1); } flash = 0.7; shake = 14; sfx.boom(); sfx.bell(); h.sw++; for (const e of ens) if (!e.dead && e.st !== 'spawn' && abs(e.x - h.x) < 150) damage(e, 6, sign(e.x - h.x) || 1, true); for (const p of props) if (!p.dead && abs(p.x - h.x) < 150) hitProp(p, 6, sign(p.x - h.x) || 1, true); } if (h.t > 0.8) setSt('idle'); break;
    case 'dash': { const u = min(1, h.t / 0.2), col = h.wrath > 0 ? '#ff8a3a' : h.id ? '#ffe9a8' : '#8fe8dc'; h.vx = h.face * 400 * (1 - 0.7 * u * u); if (!h.onG) h.vy = 0;
      h.ghT -= dt; if (h.ghT <= 0) { h.ghT = 0.04; (h.gh || (h.gh = [])).push({ x: h.x, y: h.y, f: h.face, l: 0.26 }); }
      if (random() < dt * 90) part(h.x - h.face * rnd(0, 16), h.y - rnd(3, 42), -h.face * rnd(60, 200), 0, rnd(0.1, 0.22), random() < 0.3 ? '#ffffff' : col, { add: 1 });
      if (h.t > 0.2) { setSt('idle'); h.vx = h.face * 170; h.skid = 0.16; if (h.onG) { sparks(h.x + h.face * 8, h.y - 1, 5, col); dust(h.x + h.face * 6, 4); noise(0.08, 500, 0.15); } } break; }
    case 'hurt': if (h.t > 0.3 && h.onG) setSt('idle'); break;
    case 'dead': h.vx *= 1 - min(1, dt * 5); break;
  }
  const vy0 = h.vy, air0 = !h.onG;
  h.vy += 760 * dt; if (h.vy < 0 && h.st !== 'hurt' && !h.km.jump.some(k => keys[k])) h.vy += 1000 * dt; h.x += h.vx * dt; const py0 = h.y; h.y += h.vy * dt; let on = null; if (h.drop > 0) h.drop -= dt; else if (h.vy >= 0) for (const q of plats) if (py0 <= q.y && h.y >= q.y && abs(h.x - q.x) < q.w / 2 + 3) on = q; if (on) { if (!h.onG && h.vy > 200) dust(h.x, 3); h.y = on.y; h.vy = 0; h.onG = true; h.jumps = 0; } else if (h.y < GY - 1) h.onG = false; if (h.y >= GY) { if (!h.onG && h.vy > 200) dust(h.x, 5); h.y = GY; h.vy = 0; h.onG = true; h.jumps = 0; }
  h.x = clamp(h.x, max(lock ? lock[0] + 12 : 14, twoP ? camX + 10 : -1e9), min(lock ? lock[1] - 12 : L - 14, twoP ? camX + W - 10 : 1e9)); h.stream += (clamp(abs(h.vx) / 90, 0, 1) - h.stream) * min(1, dt * 7);
  // animation timers (render-only state: landing squash, take-off stretch, double-jump flip, turn skid)
  if (air0 && h.onG && vy0 > 150) { h.land = 0.24; h.flip = 0; } if (h.land > 0) h.land -= dt; if (h.onG) h.adash = 0; if (h.dcd > 0) h.dcd -= dt; if (h.skid > 0) h.skid -= dt; if (h.gh && h.gh.length) { for (const q of h.gh) q.l -= dt; if (h.gh[0].l <= 0) h.gh.shift(); } if (h.tk > 0) h.tk -= dt; if (h.flip > 0) h.flip -= dt;
  if (h.onG && (h.st === 'idle' || h.st === 'run') && h.vx * h.face < -30 && random() < dt * 30) dust(h.x + h.face * 6, 1);
  if (h.id && h.st !== 'dead' && random() < dt * 9) part(h.x + rnd(-11, 11), h.y - rnd(0, 34), rnd(-4, 4), -rnd(16, 40), rnd(0.6, 1.2), random() < 0.5 ? '#fff0c0' : '#ffc850', { add: 1, g: -8 });
  updCape(h, dt);
  if (h.wrath > 0) { if (random() < dt * 40) part(h.x + rnd(-8, 8), h.y - rnd(4, 40), rnd(-10, 10), -rnd(20, 60), rnd(0.3, 0.7), random() < 0.5 ? '#ff7a3a' : '#ffd27a', { add: 1 }); const e = h.cape && h.cape.b; if (e && random() < dt * 26) { const q = e[2 + floor(random() * (e.length - 2))]; part(q.x, q.y, rnd(-12, 12), -rnd(10, 40), rnd(0.3, 0.6), '#ff9a4a', { add: 1 }); } }
}

// ───────────────────────── cape: two verlet strands (inner A / outer B) tied by a billowing width ─────────────────────────
const CN = 10, CS = 3.4;
const CAPEC = [['#05020a', '#1b040b', '#340812', '#4e0e18', '#8a1a26', '#b8842e'], ['#171a2c', '#565e86', '#a4aac6', '#d8dcec', '#ffffff', '#e0a830'], ['#0e0202', '#3a0804', '#641206', '#96200a', '#ff9a4a', '#ffd27a']];
function capeInit(h, ax, ay) { const mkS = o => Array.from({ length: CN }, (_, i) => { const x = ax - h.face * (o + i * (0.3 + o * 0.25)), y = ay + i * CS; return { x, y, px: x, py: y }; }); h.cape = { a: mkS(0), b: mkS(3) }; }
function capeKick(h, kx, ky) { const c = h.cape; if (!c || !c.a) return; for (const S of [c.a, c.b]) for (let i = 1; i < CN; i++) { const w = i / (CN - 1) * (S === c.b ? 1 : 0.7); S[i].px -= kx * w; S[i].py -= ky * w; } }
function updCape(h, dt) {
  dt = min(dt, 1 / 30); if (!(dt > 0)) return;
  const f = h.face, ax = h.x + f * (h.cax ?? -4), ay = h.y + (h.cay ?? -33);
  if (!h.cape || !h.cape.a || abs(h.cape.a[0].x - ax) > 70 || abs(h.cape.a[0].y - ay) > 70) capeInit(h, ax, ay);
  const A = h.cape.a, B = h.cape.b, damp = exp(-dt * 4.4), dd = dt * dt, run = h.stream, dead = h.st === 'dead';
  A[0].x = ax; A[0].y = ay; B[0].x = ax - f * 3; B[0].y = ay - 1;
  for (let s = 0; s < 2; s++) { const S = s ? B : A; for (let i = 1; i < CN; i++) { const q = S[i], w = i / (CN - 1), vx = (q.x - q.px) * damp, vy = (q.y - q.py) * damp; q.px = q.x; q.py = q.y;
    const fl = sin(time * (4.5 + run * 7) - i * 0.9 + s * 1.2) * (22 + run * 110) * w + sin(time * 1.9 + i * 0.45 + s) * 20 * w;
    q.x += vx + (-f * (30 + s * 55 + run * (120 + s * 110)) + fl * (1 - run * 0.7) * (s ? 1 : 0.5)) * dd;
    q.y += vy + (540 - run * (200 + s * 140) * w + fl * run * (s ? 1 : 0.6)) * dd; } }
  const gy = (h.onG ? h.y : GY) - 1, bx = h.x - f * 4;
  for (let k = 0; k < 4; k++) {
    for (let s = 0; s < 2; s++) { const S = s ? B : A; for (let i = 1; i < CN; i++) { const p = S[i - 1], q = S[i], dx = q.x - p.x, dy = q.y - p.y, d = hypot(dx, dy) || 1, e = (d - CS) / d; q.x -= dx * e; q.y -= dy * e; } }
    for (let i = 1; i < CN; i++) { const p = A[i], q = B[i], wt = (2.6 + i * 0.95) * (1 + 0.16 * sin(time * 2.4 - i * 0.7) + run * 0.25); let dx = q.x - p.x, dy = q.y - p.y, d = hypot(dx, dy); if (d < 0.01) { dx = -f; dy = -0.2; d = 1; } const e = (d - wt) / d * 0.22; p.x += dx * e * 0.4; p.y += dy * e * 0.4; q.x -= dx * e * 0.6; q.y -= dy * e * 0.6;
      if (!dead) for (const n of [p, q]) { const o = (n.x - bx) * f; if (o > 0 && n.y > h.y - 36) n.x -= o * f * 0.4; }
      for (const n of [p, q]) if (n.y > gy) { n.y = gy; n.px += (n.x - n.px) * 0.4; } }
  }
}
function polyFill(P, col, gr) { let y0 = 1e9, y1 = -1e9; const n = P.length, xs = []; for (const p of P) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
  for (let y = y0; y <= y1; y++) { xs.length = 0; const yc = y + 0.01; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((u, v) => u - v);
    for (let i = 0; i + 1 < xs.length; i += 2) { const xa = round(xs[i]), xb = round(xs[i + 1]); R(xa - gr, y - gr, xb - xa + 1 + gr * 2, 1 + gr * 2, col); } } }
function drawCape(h) { const c = h.cape; if (!c || !c.a) return; const C = CAPEC[h.wrath > 0 ? 2 : h.id ? 1 : 0], f = h.face, n = CN - 1;
  const A = c.a.map(q => [round(q.x - camX), round(q.y)]), B = c.b.map(q => [round(q.x - camX), round(q.y)]), M = A.map((p, i) => [round((p[0] + B[i][0]) / 2), round((p[1] + B[i][1]) / 2)]);
  const all = A.concat(B.slice().reverse());
  polyFill(all, C[0], 1);
  for (let i = 0; i < n; i++) { // per-segment shading: folds from the bend of the cloth, shadowed inside toward the body, lining when the cloth flips over
    const tx = M[i + 1][0] - M[i][0], ty = M[i + 1][1] - M[i][1], cx = B[i + 1][0] - A[i + 1][0], cy = B[i + 1][1] - A[i + 1][1], flip = (tx * cy - ty * cx) * f < -2;
    const j = max(1, i), bend = ((M[j][0] - M[j - 1][0]) * ty - (M[j][1] - M[j - 1][1]) * tx) * f, tone = flip ? 1 : bend > 1.2 ? 3 : bend < -1.2 ? 1 : 2;
    polyFill([M[i], M[i + 1], B[i + 1], B[i]], C[tone], 0);
    polyFill([A[i], A[i + 1], M[i + 1], M[i]], C[flip ? 1 : max(1, tone - 1)], 0); }
  for (let i = 1; i < n; i++) { const u = 0.72, x0 = A[i][0] + (B[i][0] - A[i][0]) * u, y0 = A[i][1] + (B[i][1] - A[i][1]) * u, x1 = A[i + 1][0] + (B[i + 1][0] - A[i + 1][0]) * u, y1 = A[i + 1][1] + (B[i + 1][1] - A[i + 1][1]) * u; line(g, x0, y0, x1, y1, C[i % 3 ? 1 : 3], 1); }
  for (let i = 2; i < n; i++) line(g, B[i][0], B[i][1], B[i + 1][0], B[i + 1][1], WH ? '#ffffff' : C[4], 1);
  // tattered hem
  const ea = A[n], eb = B[n], dx = (A[n][0] - A[n - 1][0] + B[n][0] - B[n - 1][0]) / 2, dy = (A[n][1] - A[n - 1][1] + B[n][1] - B[n - 1][1]) / 2, dl = hypot(dx, dy) || 1, T5 = [3, 1, 4, 0, 2, 4, 1];
  line(g, ea[0], ea[1], eb[0], eb[1], WH ? '#ffffff' : h.id ? C[5] : C[3], 1);
  for (let k = 0; k < 7; k++) { const u = k / 6, x = ea[0] + (eb[0] - ea[0]) * u, y = ea[1] + (eb[1] - ea[1]) * u, l = T5[k]; if (l) line(g, x, y, x + dx / dl * l, y + dy / dl * l, WH ? '#ffffff' : C[k % 2 ? 2 : 1], 1); }
}

// ───────────────────────── sprites & palettes ─────────────────────────
const mkSpr = rows => { const o = []; rows.forEach((r, y) => { for (let x = 0; x < r.length;) { const ch = r[x]; let n = 1; while (r[x + n] === ch) n++; if (ch !== '.') o.push([x, y, n, ch]); x += n; } }); return o; };
const spr = (S, x, y, p) => { for (const q of S) R(x + q[0], y + q[1], q[2], 1, p[q[3]]); };
const HPAL = [
  { o: '#07060c', 1: '#1a1926', 2: '#2c2b40', 3: '#484762', 4: '#77759a', 5: '#bab8d8', k: '#020104', e: '#5fe8d0', g: '#b8842e', G: '#f0cc70', d: '#6a4a1c', W: '#484762', c0: '#2a0610', c1: '#5a0e1a', c2: '#8e1a26', lea: '#3a2416', lea2: '#5e3c22' },
  { o: '#12141f', 1: '#39415e', 2: '#667094', 3: '#9aa4c2', 4: '#cfd5ea', 5: '#ffffff', k: '#1a1226', e: '#ffd060', g: '#dba42c', G: '#fff0a8', d: '#8a5c18', W: '#f4f0e0', c0: '#2c3f96', c1: '#e8e6f2', c2: '#ffffff', pl: ['#1e2f7a', '#3a5ac8', '#7f9cf4'], lea: '#6a4a24', lea2: '#a07a3c' },
  { o: '#0a0304', 1: '#1c0e12', 2: '#30161a', 3: '#502226', 4: '#84382e', 5: '#e88a50', k: '#140202', e: '#ffb04a', g: '#d05a20', G: '#ffd27a', d: '#6a2410', W: '#502226', c0: '#4a0a04', c1: '#96200a', c2: '#ff9a4a', lea: '#2a1410', lea2: '#4a2014' }];
const HELM = [mkSpr([
  '....oo....',
  '...o55o...',
  '..o3445o..',
  '.o2334455o',
  'or2334455o',
  'or23ggGGGo',
  'or23kkkkko',
  'or23kkeeko',
  'or2344k45o',
  '.o2334k4o.',
  '.o12334o..',
  '..ooooo...']), mkSpr([
  '...oGGo...',
  '..oG55Go..',
  '.o334455o.',
  'o23344555o',
  'o23344555o',
  'ogggGGGGGo',
  'o233kkkgko',
  'o23keeegeo',
  'o2344kgk5o',
  '.o2344g45o',
  '.o123445o.',
  '..oooooo..'])];
const PAUL = mkSpr([
  '...ooo...',
  '.oo445oo.',
  'o23444g5o',
  'or233445o',
  'or223344o',
  'oggggGGgo',
  '.o22333o.',
  '..ooooo..']);
const SHLD = mkSpr([
  '..ooooooo..',
  '.oGGgggggo.',
  'oG4555554go',
  'og455g5543o',
  'og455g5543o',
  'og45gGg543o',
  'ogggGeGgggo',
  'og45gGg543o',
  'og445g5433o',
  'od445g543do',
  '.og44g543o.',
  '.og44g433o.',
  '.od34g43do.',
  '..og3g33o..',
  '..od3g3do..',
  '...ogg3o...',
  '....odo....',
  '.....o.....']);
const CRACKS = [[1, 1], [2, 2], [3, 2], [4, 3], [5, 3], [3, -2], [4, -3], [5, -2], [8, 0], [9, 1], [7, -1], [12, 2]];
function ik(ax, ay, bx, by, l1, l2, s) { let dx = bx - ax, dy = by - ay; const d = hypot(dx, dy) || 0.01, D = min(d, l1 + l2 - 0.01), a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), hh = sqrt(max(0, l1 * l1 - a * a)); dx /= d; dy /= d; return [ax + dx * a - dy * hh * s, ay + dy * a + dx * hh * s]; }
const limb = (x0, y0, x1, y1, c, w) => { const o = w >> 1; LN(x0 - o, y0 - o, x1 - o, y1 - o, c, w); };
function swingAng(c, t) { const A = ATK[c], d = A.a1 > A.a0 ? 1 : -1; if (t < A.act[0]) return A.a0 - d * 0.5 * ease(max(0, t) / A.act[0]); const u = clamp((t - A.act[0]) / (A.act[1] - A.act[0]), 0, 1), v = clamp((t - A.act[1]) / (A.d - A.act[1]), 0, 1); return A.a0 + (A.a1 - A.a0) * (1 - (1 - u) ** 3) + d * (0.3 * ease(min(1, v * 3)) - 0.16 * ease(clamp(v * 1.5 - 0.5, 0, 1))); }
function heavyAng(t) { if (t < 0.4) { const w = ease(clamp(t / 0.3, 0, 1)); return -2.3 - 0.9 * w + sin(t * 80) * 0.025 * w; } if (t < 0.48) return -3.2 + 4.65 * (t - 0.4) / 0.08; const s = t - 0.48, rc = ease(clamp((t - 0.62) / 0.23, 0, 1)); return 1.45 + 0.14 * exp(-s * 16) * cos(s * 30) - 0.5 * rc * rc; }

// ───────────────────────── weapons ─────────────────────────
function blade(hx, hy, ang, L2, wr) { const ca = cos(ang), sa = sin(ang), sd = ca >= 0 ? -1 : 1;
  const fat = (t0, t1, q, col, w, stp) => { const o = (w - 1) / 2; for (let t = t0; t <= t1; t += stp) R(hx + ca * t - sa * q - o, hy + sa * t + ca * q - o, w, w, col); };
  fat(-7, 3, 0, '#120c08', 3, 2); fat(-7, 3, 0, '#3a2416', 2, 1); for (let t = -5; t < 3; t += 3) R(hx + ca * t, hy + sa * t, 1, 1, '#7a5634');
  R(hx - ca * 9 - 1.5, hy - sa * 9 - 1.5, 4, 4, '#0c0a10'); R(hx - ca * 9 - 1, hy - sa * 9 - 1, 3, 3, '#b8842e'); R(hx - ca * 9 - 1, hy - sa * 9 - 1, 1, 1, '#f0cc70');
  const core = wr ? '#1a0806' : '#0d0e18', mid = wr ? '#5a1c12' : '#3c4460', lit = wr ? '#c8502a' : '#8a93b6', edge = wr ? '#ffd27a' : '#e2e8ff', rune = wr ? '#fff0c8' : '#5fe8d0';
  fat(6, L2 - 4, 0, core, 5, 2); fat(6, L2 - 1, 0, mid, 3, 1.5); fat(7, L2 - 2, sd * 0.5, lit, 2, 2); fat(8, L2 - 5, sd * 2, edge, 1, 1); fat(10, L2 - 12, 0, wr ? '#2a0a06' : '#1b2032', 1, 1); fat(L2 - 2, L2 + 2, 0, edge, 1, 1);
  for (let t = 12; t < L2 - 12; t += 5) if (sin(time * 4 - t * 0.35) > -0.3) R(hx + ca * t, hy + sa * t, 1, 1, rune);
  // crossguard: dark steel bar with gold tips swept toward the blade and a glowing centre stone
  for (let q = -7; q <= 7; q += 2) R(hx + ca * 4.5 - sa * q - 1.5, hy + sa * 4.5 + ca * q - 1.5, 4, 4, '#0c0a10');
  for (let q = -6; q <= 6; q++) R(hx + ca * 4.5 - sa * q - 0.5, hy + sa * 4.5 + ca * q - 0.5, 2, 2, abs(q) > 4 ? '#b8842e' : q * sd > 0 ? '#9a98b8' : '#5c5a78');
  for (const q of [-6, 6]) R(hx + ca * 6.5 - sa * q - 0.5, hy + sa * 6.5 + ca * q - 0.5, 2, 2, '#f0cc70'); R(hx + ca * 4.5 - 0.5, hy + sa * 4.5 - 0.5, 2, 2, rune);
  if (wr && !WH) { g.globalCompositeOperation = 'lighter'; for (let t = 7; t < L2; t += 2) { const fl = sin(time * 22 + t * 1.7) + sin(time * 13 - t * 0.9), h2 = round(4 + fl * 2.5 + (sin(time * 37 + t) > 0.6 ? 5 : 0)), x = hx + ca * t, y = hy + sa * t; if (h2 < 1) continue; R(x - 1, y - h2, 3, h2, '#a81c08'); R(x, y - h2 * 0.65, 2, round(h2 * 0.65) || 1, '#ff8a2a'); if (h2 > 5) R(x, y - h2 * 0.3, 1, round(h2 * 0.3), '#ffe6a0'); } g.globalCompositeOperation = 'source-over';
    glow(hx + ca * L2 * 0.35, hy + sa * L2 * 0.35, 13, 'rgba(255,90,30,0.9)', 0.3); glow(hx + ca * L2 * 0.8, hy + sa * L2 * 0.8, 12, 'rgba(255,120,40,0.9)', 0.28 + 0.08 * sin(time * 17)); } }
function hammer(hx, hy, ang, len = 30) { const ca = cos(ang), sa = sin(ang), k0 = len + 2, st = sa > 0 ? -1 : 1, sd = ca >= 0 ? -1 : 1, P = (t, q, o, w, c) => R(hx + ca * t - sa * q - o, hy + sa * t + ca * q - o, w, w, c);
  for (let t = -7; t <= len; t += 2) P(t, 0, 1, 3, '#1c1208'); for (let t = -7; t <= len; t++) P(t, 0, 0.5, 2, '#6a4a24'); for (let t = -6; t <= len; t += 1) P(t, sd * 0.6, 0, 1, '#a07a3c');
  for (const t of [-3, 1, 14, len - 3]) P(t, 0, 1, 3, '#dba42c'); P(-9, 0, 1.5, 4, '#1c1208'); P(-9, 0, 1, 3, '#dba42c'); P(-9, 0, 1, 1, '#fff0a8');
  for (let q = -6; q <= 6; q += 2) P(k0, q, 5, 11, '#12141f');
  for (let q = -5; q <= 5; q += 2) P(k0, q, 4, 9, '#667094'); for (let q = -4; q <= 4; q += 2) P(k0 + st * 1.5, q, 2.5, 6, '#9aa4c2'); for (let q = -4; q <= 4; q += 1.5) P(k0 + st * 3, q, 1, 2, '#ffffff');
  for (const s of [-1, 1]) { for (let t = -4; t <= 4; t += 1.5) P(k0 + t, s * 6, 1, 3, '#dba42c'); for (let t = -2; t <= 2; t += 2) P(k0 + t, s * 7, 0.5, 2, '#fff0a8'); }
  for (let q = -5; q <= 5; q += 1.5) P(k0, q, 1, 2, '#dba42c'); for (const q of [-3, 3]) P(k0, q, 1, 3, '#8a5c18'); P(k0, 0, 2, 5, '#dba42c'); P(k0, 0, 1, 3, '#fff8d8');
  for (let t = 5; t < 9; t++) P(k0 + t, 0, t < 7 ? 1 : 0.5, t < 7 ? 3 : 2, t < 7 ? '#dba42c' : '#fff0a8');
  if (!WH) glow(hx + ca * k0, hy + sa * k0, 13, 'rgba(255,214,120,0.9)', 0.3 + 0.12 * sin(time * 6)); }

// ───────────────────────── hero ─────────────────────────
function dashGhost(x, y, f, a, col, pal) { if (a <= 0.01) return; g.globalAlpha = a; const r = (dx, dy, w, hh) => R(f > 0 ? x + dx : x - dx - w, y + dy, w, hh, col);
  r(5, -45, 8, 3); r(4, -42, 10, 6); r(5, -36, 7, 2); r(-1, -34, 12, 4); r(-2, -30, 12, 5); r(-4, -25, 11, 5); r(-5, -20, 10, 4); // helm, shoulders, torso, hips
  r(3, -16, 5, 5); r(6, -11, 4, 6); r(6, -5, 7, 3); r(-9, -16, 6, 4); r(-13, -12, 6, 4); r(-17, -8, 6, 4); r(-18, -4, 6, 2); // legs
  r(-14, -33, 11, 3); r(-24, -31, 13, 4); r(-33, -28, 12, 3); // cape
  if (pal) { r(10, -33, 7, 14); r(-12, -24, 10, 2); r(-22, -28, 10, 2); r(-32, -35, 9, 11); } else for (let k = 0; k < 5; k++) r(-12 - k * 8, -20 + k, 9, k < 4 ? 3 : 2); }
function drawHero() {
  const h = H0, st = h.st, t = h.t, X = round(h.x - camX), Y = round(h.y), wr = h.wrath > 0, p = HPAL[h.id ? 1 : wr ? 2 : 0], rim = wr ? '#ff7a3a' : h.id ? '#fff4c8' : T.rim, pal = !!h.id;
  const dtd = clamp(time - (h.pt ?? time), 0, 0.05); h.pt = time; PM = null;
  // ── target pose (local space, facing +x, origin at the feet) ──
  const air = !h.onG && st !== 'dead', free = st === 'idle' || st === 'run', br = sin(time * 2.3 + h.id * 1.7), fwd = clamp(h.vx * h.face / 130, -1, 1);
  let by = 0, lean = 0, hpx = 0, chy = 0, f1x = -4, f1l = 0, f2x = 4, f2l = 0, ang = (pal ? -2.3 : -2.5) + br * 0.035, hx = 4, hy = -25, hdx = 0, hdy = 0, rot = 0, pvy = 0, ty = 0, rate = 20, sm = 0, two = !pal, ox = 7, oy = -24, tw = 0;
  if (free && !air) {
    if (st === 'run') { const s = sin(h.ph), c = cos(h.ph), push = max(0, -c) * abs(s); f1x = -s * 9 - 1; f1l = max(0, -c) * 6 + max(0, s) * 1.5; f2x = s * 9 + 1; f2l = max(0, c) * 6 + max(0, -s) * 1.5; by = abs(s) * 2.4 - 1.2; lean = 3 + c * 0.6; hpx = -s * 0.8; tw = s; hdx = 1; hdy = abs(c) * 0.8 + push; two = false;
      if (pal) { ang = -2.35 + c * 0.1; hx = 4 - s * 3; hy = -23 + abs(s) * 1.5; ox = 9 + s * 2; oy = -24 + abs(c); } else { ang = 2.78 + c * 0.08 + abs(s) * 0.05; hx = -1 - s * 2.5; hy = -20 + abs(s) * 1.6; ox = 5 + s * 6; oy = -20 - abs(s) * 2.5; } }
    else { const ws = sin(time * 0.8); chy = br > 0.25 ? -1 : 0; hpx = ws * 0.9; lean = -ws * 0.6; hy = -25 + (br > 0.6 ? -1 : 0); f2l = max(0, sin(time * 0.8 + 1) - 0.92) * 12; if (pal) { hx = 3; hy = -24 + (br > 0.6 ? -1 : 0); ox = 7 + ws * 0.6; oy = -23 + (br > 0.4 ? -1 : 0); } }
    lean += fwd * (st === 'run' ? 0.6 : 2); if (fwd < -0.2) { const k = min(1, -fwd * 1.6); lean -= 4 * k; by += 2 * k; f2x = 8 * k + f2x * (1 - k); f2l *= 1 - k; f1x = -3 * k + f1x * (1 - k); f1l *= 1 - k; hdx = -1; } // skid on turn
    if (h.skid > 0) { const k = ease(min(1, h.skid / 0.12)); lean -= 5 * k; by += 3 * k; f2x = 9 * k + f2x * (1 - k); f2l *= 1 - k; f1x = -4 * k + f1x * (1 - k); f1l *= 1 - k; }
    if (h.land > 0) { const u = h.land / 0.24, q = u > 0.7 ? (1 - u) / 0.3 : u / 0.7, sq = q * q * (3 - 2 * q); by += 5 * sq; lean += 1.5 * sq; f1x -= 3 * sq; f2x += 3 * sq; hy += 4 * sq; oy += 3 * sq; hdy += sq; }
  }
  if (air && free) { const v = clamp(h.vy / 240, -1, 1), up = max(0, -v), dn = max(0, v), ap = 1 - abs(v), tk = clamp((h.tk || 0) / 0.12, 0, 1); two = false;
    f1x = -5 - dn * 2 + ap * 2; f1l = up * 1 + ap * 8 + dn * 5; f2x = 3 + up * 2 + ap * 2 + dn * 2; f2l = up * 7 + ap * 11 + dn * 1.5; lean = 2 * up - 1.5 * dn + fwd; by = -1.5 * up + 2 * ap; hdx = up > 0.3 ? 1 : 0; hdy = dn > 0.4 ? 1 : 0;
    if (tk > 0) { f1l *= 1 - tk; f2l *= 1 - tk * 0.8; f1x = -3; by = -2 * tk; lean = 3 * tk; }
    if (pal) { ang = -2.2 + dn * 0.5; hx = 3 - up; hy = -25 - dn * 8 - ap * 2; ox = 8; oy = -24 - dn * 4; } else { ang = -2.75 + up * 0.5 + dn * 0.85; hx = 2 + dn; hy = -24 - dn * 9 - ap * 3 + up * 2; ox = 6 + dn * 2; oy = -24 - dn * 8 + up * 5; }
    if (h.flip > 0) { const u = 1 - h.flip / 0.42; rot = ease(clamp(u, 0, 1)) * PI * 2; pvy = -22; by = 4; lean = 3; f1x = -2; f1l = 9; f2x = 4; f2l = 12; hdx = 1; hdy = 2; hx = 5; hy = -22; ang = pal ? -2.6 : -2.9; ox = 7; oy = -20; } }
  if (st === 'atk') { const A = ATK[h.combo], d = A.a1 > A.a0 ? 1 : -1, big = h.combo === 3 ? 1 : 0, w = ease(min(1, t / A.act[0])), u = clamp((t - A.act[0]) / (A.act[1] - A.act[0]), 0, 1), k = t < A.act[0] ? 0 : 1 - (1 - u) ** 3, v = clamp((t - A.act[1]) / (A.d - A.act[1]), 0, 1), rec = ease(v);
    ang = swingAng(h.combo, t); rate = 70;
    if (d > 0) { lean = -(2.5 + big * 1.5) * w * (1 - k) + (7 + big * 2) * k - 2.5 * rec; by = -(1 + big * 2) * w * (1 - k) - big * 3 * sin(u * PI) * (1 - u) + (3 + big * 3) * k - 1.5 * rec; f1x = -6 - 2 * k; f1l = big * 2 * w * (1 - k); f2x = 4 + (6 + big * 2) * k; f2l = sin(k * PI) * (2.5 + big * 2); hpx = 2 * k - rec; hdx = k > 0.5 ? 1 : -w * (1 - k); hdy = k * (1 + big); tw = -w + 2 * k; }
    else { lean = 5 - 2 * w * (1 - k) - 7 * k + 2 * rec; by = 3 + w * (1 - k) - 5 * k + rec; f1x = -8 + 2 * k; f2x = 9 - 2 * k; f1l = sin(k * PI) * 1.5; hpx = 1 - 2 * k; hdx = k > 0.5 ? -1 : 1; tw = w - 2 * k; }
    if (air) { f1x = -5; f1l = 5 - 2 * k; f2x = 5; f2l = 8 - 5 * k; by = min(by, 2); }
    hx = lean + 2 + cos(ang * 0.6 - 0.2) * 8; hy = -27 + by + sin(ang * 0.6 - 0.2) * 7; sm = t > A.act[0] && t < A.act[1] + 0.03 ? 1 : 0;
    if (pal) { ox = lean + 5 - 3 * k + (d < 0 ? 3 : 0); oy = -24 + by * 0.5 + k * 2; } }
  if (st === 'heavy') { rate = 70; f1x = -8; f2x = 8; ang = heavyAng(t);
    if (t < 0.4) { const w = ease(min(1, t / 0.3)), r = ease(clamp((t - 0.27) / 0.13, 0, 1)); lean = -3.5 * w; by = 3 * w - 6 * r; hdx = -w; tw = -w; f2l = r * 2; hpx = -w; }
    else if (t < 0.48) { const u = (t - 0.4) / 0.08; lean = -3.5 + 11 * u; by = -3 + 11 * u; f2x = 8 + 4 * u; f1x = -8 - u; hpx = 2 * u; hdx = 1; hdy = 2 * u; tw = 2 * u; sm = 1; }
    else { const s = t - 0.48, rc = ease(clamp((t - 0.62) / 0.23, 0, 1)); lean = 7.5 - 4 * rc; by = 8 * (1 - rc) + 1.5 * exp(-s * 12) * cos(s * 26); f2x = 12 - 3 * rc; f1x = -9 + 2 * rc; hpx = 2 - 2 * rc; hdx = 1; hdy = 2 * (1 - rc); tw = 2 - 2 * rc; }
    hx = lean + 2 + cos(ang * 0.6 - 0.2) * 8; hy = -27 + by + sin(ang * 0.6 - 0.2) * 7; if (pal) { ox = lean + 3; oy = -22 + by * 0.6; } }
  if (st === 'cast') { const u = ease(clamp(t / 0.14, 0, 1)), k = ease(clamp((t - 0.14) / 0.1, 0, 1)), rc = ease(clamp((t - 0.26) / 0.1, 0, 1)); rate = 45; two = false; lean = -3 * u * (1 - k) + 4 * k - 3 * rc; by = 1.5 * u - k; f1x = -6; f2x = 5 + 2 * k; hdx = k > 0.5 ? 1 : 0;
    if (pal) { ang = -2.3 + 1.6 * k - 0.4 * rc; hx = lean + 2 + 8 * k; hy = -25 - 2 * k; ox = lean + 5; oy = -23; } else { ang = -2.7 - 0.3 * k; hx = lean - 1 - 2 * k; hy = -23; ox = lean + 4 + 9 * k - 2 * rc; oy = -24 - 3 * k; } }
  if (st === 'burst') { rate = 70; f1x = -7; f2x = 7;
    if (t < 0.35) { const u = ease(t / 0.35); ang = -1.57 - (1 - u) * 0.8 + sin(t * 70) * 0.02; hx = 3 + u; hy = -32 - 6 * u; by = 3 * sin(u * PI) - 2 * u; lean = 1 - 2 * u; hdx = -1; hdy = -u; if (pal) { ox = 8; oy = -24 - 4 * u; } }
    else { const s = t - 0.35, rc = ease(clamp((t - 0.6) / 0.2, 0, 1)); ang = 1.57 + 0.12 * exp(-s * 14) * cos(s * 28); hx = 8; hy = -19 + 2 * exp(-s * 12); by = 7 - 4 * rc; lean = 4 - rc; hdx = 1; hdy = 2 - rc; f2x = 9; if (pal) { ox = 9; oy = -22; } } }
  if (st === 'dash') { const u = min(1, t / 0.2), e = sin(u * PI); rate = 70; two = false; lean = 6 + e; by = 3 + e; hpx = 1; f1x = -10 - e; f1l = 1 + e * 2; f2x = 8; f2l = 2 * (1 - u); hdx = 2; hdy = 2; tw = 1;
    if (pal) { ang = 2.75; hx = -3; hy = -20; ox = lean + 6; oy = -22; } else { ang = 2.98; hx = -3; hy = -17; ox = lean + 5; oy = -19; } if (air) { f1l += 3; f2l += 5; } }
  if (st === 'hurt') { rate = 32; two = false; lean = -4; hdx = -1; hdy = -1; ang = -0.9 + sin(t * 22) * 0.12; hx = -3; hy = -31; f1x = -1; f1l = 3; f2x = 7; f2l = 6; by = 1; ox = 6; oy = -31; if (pal) { ox = 5; oy = -27; } }
  if (st === 'roll') { rate = 70; two = false; if (pal) { const u = min(1, t / 0.2), b = sin(u * PI); lean = 4 + 2 * b; by = 2 + b; f1x = -9; f2x = 8 + 2 * b; f2l = b * 2; ang = -2.9; hx = -1; hy = -23; ox = lean + 6 + 4 * b; oy = -27 - 2 * b; hdx = 1; }
    else { rot = ease(min(1, t / 0.34)) * PI * 2; pvy = -14; by = 5; lean = 3; f1x = -2; f1l = 8; f2x = 3; f2l = 10; ang = -2.9; hx = 3; hy = -20; hdx = 2; hdy = 2; ox = 6; oy = -17; } }
  if (st === 'dead') { rate = 9; two = false; const u = min(1, t / 0.55), s = max(0, t - 0.55); rot = -PI / 2 * u * u + (u >= 1 ? 0.14 * exp(-s * 9) * abs(sin(s * 13)) : 0); ty = -5 * u * u; ang = 1.52; hx = -4; hy = -27; f1x = -4; f2x = 5; f2l = 3; hdx = -1; lean = -1; ox = 5; oy = -20; }
  // ── smoothing: every pose value eases toward its target so state changes blend instead of popping ──
  hy -= 3; oy -= 3;
  if (two) { ox = hx - cos(ang) * 3; oy = hy - sin(ang) * 3; }
  const tg = { by, lean, hpx, hx, hy, ang, f1x, f1l, f2x, f2l, ox, oy, tw }; let v = h.vp; if (!v) v = h.vp = tg; else { const k = 1 - exp(-rate * dtd); for (const q in tg) { let d = tg[q] - v[q]; if (q === 'ang') d = ((d + PI) % (PI * 2) + PI * 2) % (PI * 2) - PI; v[q] += d * k; } }
  const BY = round(v.by), LEAN = round(v.lean), hipX = round(v.hpx), hipY = -20 + BY, shX = hipX + LEAN, shY = -34 + BY + chy, HX = round(v.hx), HY = round(v.hy), ANG = v.ang, OX = round(v.ox), OY = round(v.oy), TW = round(clamp(v.tw, -1, 1)), hX = shX + round(hdx), hY = shY + round(hdy);
  { let ax = shX - 4, ay = shY + 1; if (st === 'roll' && !pal || h.flip > 0 && rot) { ax = -2; ay = -15; } else if (rot) { const c = cos(rot), s = sin(rot), x = ax; ax = x * c - ay * s; ay = x * s + ay * c + ty; } h.cax = ax; h.cay = ay; }
  if (h.inv > 0 && st !== 'roll' && st !== 'dash' && st !== 'dead' && st !== 'burst' && floor(time * 24) % 2) return;
  { const sy = h.onG ? Y : GY, w = round(clamp(22 - (sy - Y) / 5, 8, 22)); R(X - (w >> 1), sy, w, 1, 'rgba(0,0,0,0.5)'); R(X - (w >> 1) + 2, sy + 1, w - 4, 1, 'rgba(0,0,0,0.4)'); }
  if (pal && st !== 'dead' && !WH) { const act = st === 'atk' || st === 'heavy' || st === 'burst' || st === 'roll' ? 1 : 0, pu = 0.5 + 0.5 * sin(time * 3); glow(X, Y - 24, 30 + pu * 5 + act * 10, 'rgba(255,220,130,0.9)', 0.1 + pu * 0.04 + act * 0.12); }
  if (!WH && (h.gh && h.gh.length || st === 'dash')) { const col = wr ? '#ff7a2a' : pal ? '#ffe2a0' : '#6fd8cc'; g.globalCompositeOperation = 'lighter';
    if (h.gh) for (const q of h.gh) dashGhost(round(q.x - camX), round(q.y), q.f, max(0, q.l / 0.26) ** 1.5 * 0.3, col, pal);
    if (st === 'dash') { const fr = floor(time * 40); for (let i = 0; i < 7; i++) { const r1 = (sin(fr * 12.9 + i * 78.2) * 43758.5) % 1, r2 = (sin(fr * 3.1 + i * 41.7) * 2531.3) % 1, ln = 12 + abs(r2) * 26, yy = Y - 3 - round(abs(r1) * 42), x0 = X - h.face * (6 + abs(r2) * 18); g.globalAlpha = 0.25 + abs(r1) * 0.4; R(h.face > 0 ? x0 - ln : x0, yy, round(ln), 1, i % 3 ? col : '#ffffff'); } }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  drawCape(h);
  g.save(); g.translate(X, Y + round(ty)); g.scale(h.face, 1); if (rot) { g.translate(0, pvy); g.rotate(rot); g.translate(0, -pvy); }
  const leg = (ox2, fx, fl, far) => { const ax = hipX + ox2, ay = hipY, bx = round(fx), b2 = -round(fl) - 3, kn = ik(ax, ay, bx, b2, 9.5, 9.5, -1), kx = round(kn[0]), ky = round(kn[1]), fy = b2 + 3;
    if (!far) { limb(ax, ay, kx, ky, p.o, 5); limb(kx, ky, bx, b2, p.o, 5); }
    limb(ax, ay, kx, ky, far ? p[1] : p[2], 3); limb(kx, ky, bx, b2, far ? p[2] : p[3], 3);
    if (!far) { LN(ax + 1, ay + 1, kx + 1, ky, p[3], 1); LN(kx + 1, ky + 1, bx + 1, b2, p[4], 1); LN(kx - 1, ky + 1, bx - 1, b2, rim, 1); R(round((kx + bx) / 2) - 1, round((ky + b2) / 2), 3, 1, p.g); }
    R(kx - 2, ky - 2, 4, 4, far ? p[1] : p.o); R(kx - 1, ky - 1, 3, 3, far ? p[3] : p[4]); if (!far) { R(kx, ky - 1, 2, 1, p[5]); R(kx + 1, ky, 1, 1, p.g); }
    R(bx - 3, fy - 4, 7, 4, p.o); R(bx + 2, fy - 3, 4, 3, p.o); R(bx - 2, fy - 3, 5, 2, far ? p[2] : p[3]); R(bx + 2, fy - 2, 3, 1, far ? p[2] : p[3]); if (!far) { R(bx - 1, fy - 3, 3, 1, p[5]); R(bx + 4, fy - 2, 1, 1, p[4]); R(bx - 2, fy - 3, 1, 2, rim); } };
  const arm = (sx, sy, tx, ty2, far) => { const e = ik(sx, sy, tx, ty2, 7, 7, 1), ex = round(e[0]), ey = round(e[1]);
    if (!far) { limb(sx, sy, ex, ey, p.o, 5); limb(ex, ey, tx, ty2, p.o, 5); }
    limb(sx, sy, ex, ey, far ? p[1] : p[2], 3); limb(ex, ey, tx, ty2, far ? p[2] : p[3], 3); if (!far) { LN(ex, ey - 1, tx, ty2 - 1, p[4], 1); R(ex - 1, ey - 1, 3, 3, p[4]); R(ex, ey - 1, 1, 1, p[5]); }
    R(tx - 2, ty2 - 2, 5, 5, p.o); R(tx - 1, ty2 - 1, 3, 3, far ? p[3] : p[4]); if (!far) { R(tx - 1, ty2 - 1, 2, 1, p[5]); R(tx - 1, ty2 + 1, 3, 1, p.g); } };
  leg(-2 - TW, v.f1x, v.f1l, true);
  // torso: sheared rows from hip to shoulder (cuirass, lames, belt, fauld)
  const TB = [-4, -5, -5, -5, -5, -5, -4, -4, -4, -3, -3, -4, -4, -4], TF = [3, 4, 5, 5, 5, 4, 4, 3, 3, 3, 3, 4, 4, 4], rowX = r => hipX + round(LEAN * (1 - r / 13)), rowY = r => hipY - 13 + r + (r < 6 ? chy : 0);
  for (let r = 0; r < 14; r++) { const x0 = rowX(r) + TB[r], w = TF[r] - TB[r] + 1, belt = r === 11 || r === 12, sep = r === 6 || r === 8 || r === 10;
    for (let e = 0; e < (chy && r === 5 ? 2 : 1); e++) { const y = rowY(r) + e; R(x0 - 1, y, w + 2, 1, p.o); R(x0, y, w, 1, belt ? p.lea : sep ? p[1] : r > 6 ? p[2] : p[3]); R(x0, y, 1, 1, rim);
      if (belt) { R(x0 + 2, y, w - 4, 1, r === 11 ? p.lea2 : p.lea); R(x0 + w - 3, y, 2, 1, r === 11 ? p.G : p.g); } else if (!sep) { R(x0 + 1, y, r < 6 ? 3 : 2, 1, r > 6 ? p[1] : p[2]); R(x0 + w - 3, y, 2, 1, r > 6 ? p[3] : p[4]); if (r > 1 && r < 5) R(x0 + w - 1, y, 1, 1, p[5]); else if (r === 13) R(x0 + 1, y, w - 2, 1, p.g); } } }
  { const cx = rowX(3), cy = rowY(3); R(cx + 1, cy - 1, 1, 4, p.g); R(cx, cy, 3, 1, p.g); R(cx + 1, cy, 1, 1, p.G); if (pal) { R(cx - 1, cy + 3, 5, 1, p.g); R(cx + 1, cy + 4, 1, 2, p.g); } else LN(rowX(0) - 3, rowY(1), rowX(10) + 3, rowY(10), p.lea, 1); } // chest sigil / baldric strap
  R(shX - 5, shY, 10, 2, p.c0); R(shX - 5, shY, 9, 1, p.c1); R(shX + 3, shY, 2, 2, p.G); R(shX - 2, shY - 2, 6, 2, p[1]); R(shX - 1, shY - 2, 4, 1, p[3]); // mantle + gorget
  leg(2 + TW, v.f2x, v.f2l, false);
  R(hipX - 3, hipY - 1, 7, 7, p.o); R(hipX - 2, hipY - 1, 5, 5, p[2]); R(hipX - 2, hipY - 1, 5, 1, p[4]); R(hipX + 1, hipY, 2, 3, p[3]); R(hipX - 2, hipY + 4, 5, 1, p.g); R(hipX - 2, hipY, 1, 4, rim); R(hipX - 1, hipY + 5, 3, 1, p[2]); // tasset
  { const sw = clamp(-h.vx * h.face / 45, -3, 3) + sin(time * 3.1) * 0.5 + (air ? clamp(-h.vy / 120, -2, 2) : 0); for (let j = 0; j < 12; j++) { const x = hipX + 3 + round(sw * (j / 11) ** 1.5), y = hipY + 1 + j; if (y > -1) break; R(x - 1, y, 5, 1, p.o); R(x, y, 3, 1, j === 10 ? p.g : j === 11 ? p.c0 : p.c1); R(x + 2, y, 1, 1, j === 11 ? p.o : p.c2); R(x, y, 1, 1, p.c0); if (pal && (j === 3 || j === 4)) R(x + 1, y, 1, 1, p.g); } } // tabard
  // crest plume, helm
  { const n = pal ? 9 : 10, px = hX - (pal ? 0 : 1), py = hY - 13; for (let i = 0; i < n; i++) { const yy = py + round(sin(time * 8 - i * 0.75) * (0.5 + h.stream * 1.1) * min(1, i / 3) + i * i * (0.11 - h.stream * 0.05) - (air ? clamp(h.vy / 90, -2, 4) * i * 0.3 : 0) - (i < 3 ? 2 - i : 0)); R(px - i - 1, yy - 1, 3, 4, p.o); }
    for (let i = 0; i < n; i++) { const yy = py + round(sin(time * 8 - i * 0.75) * (0.5 + h.stream * 1.1) * min(1, i / 3) + i * i * (0.11 - h.stream * 0.05) - (air ? clamp(h.vy / 90, -2, 4) * i * 0.3 : 0) - (i < 3 ? 2 - i : 0)); R(px - i, yy, 2, 2, wr ? (i % 2 ? '#ffb04a' : '#c8280e') : pal ? p.pl[i % 3 === 1 ? 1 : 2] : i % 3 === 1 ? p.c1 : p.c2); R(px - i, yy + 1, 2, 1, wr ? '#7a1408' : pal ? p.pl[0] : '#5a0e1a'); } }
  if (pal) { R(hX - 7, hY - 13, 3, 3, p.o); R(hX - 6, hY - 11, 3, 3, p.o); R(hX - 6, hY - 12, 2, 1, p.G); R(hX - 5, hY - 11, 2, 1, p.G); R(hX - 5, hY - 10, 2, 1, p.g); } // helm wing
  spr(HELM[h.id ? 1 : 0], hX - 4, hY - 13, { ...p, r: rim }); if (wr && !WH) { R(hX + 1, hY - 10, 1, 2, '#ff7a3a'); R(hX, hY - 8, 1, 1, '#ffd27a'); R(hX - 2, hY - 4, 1, 2, '#ff7a3a'); }
  if (!WH) { const blink = sin(time * 0.9 + h.id) > 0.985; if (blink) R(hX + 1, hY - 7, 4, 2, p.k); else glow(hX + 3, hY - 6, 8, wr ? 'rgba(255,110,50,0.9)' : pal ? 'rgba(255,215,110,0.9)' : 'rgba(90,230,210,0.9)', 0.4 + 0.08 * br); }
  // off arm (+ shield for the paladin)
  arm(shX + 2 + TW, shY + 3, OX, OY, true);
  if (pal) { const sx = OX - 5, sy = OY - 8; spr(SHLD, sx, sy, p); R(sx + 1, sy + 2, 1, 7, rim); if (!WH && (st === 'roll' || st === 'cast')) glow(sx + 5, sy + 6, 14, 'rgba(255,225,140,0.9)', 0.35); }
  else if (st === 'cast' && t > 0.1 && !WH) { glow(OX + 2, OY, 9, 'rgba(120,240,220,0.9)', 0.6); R(OX + 2, OY - 3, 1, 7, '#c8fff4'); R(OX - 1, OY, 7, 1, '#c8fff4'); }
  // weapon with motion smear on the fastest frames
  const sa = sin(ANG), wy = HY + (free && !air ? 0 : 0), grounded = h.onG && !rot;
  const wl = pal ? (grounded && sa > 0.1 ? clamp((-1 - wy) / sa - 9, 12, 30) : 30) : (grounded && sa > 0.1 ? clamp((3 - wy) / sa, 14, 44) : 44);
  if (sm && !WH) { const col = wr ? '#ff8a3a' : pal ? '#ffe9a8' : '#bff4ea', rr = pal ? 36 : 43, a1 = st === 'atk' ? swingAng(h.combo, t - 0.05) : heavyAng(max(0.4, t - 0.05)), n = min(26, Math.ceil(abs(ANG - a1) / 0.08)); g.globalCompositeOperation = 'lighter';
    for (let i = 1; i <= n; i++) { const a = ANG + (a1 - ANG) * i / n, ca2 = cos(a), sa2 = sin(a), gx = LEAN + 2 + cos(a * 0.6 - 0.2) * 8, gy = -30 + BY + sin(a * 0.6 - 0.2) * 7; g.globalAlpha = 0.34 * (1 - i / (n + 1)) ** 1.3; R(gx + ca2 * (rr - 2) - 3, gy + sa2 * (rr - 2) - 3, 6, 6, col); if (i < n * 0.75) R(gx + ca2 * (rr - 8) - 2, gy + sa2 * (rr - 8) - 2, 5, 5, col); if (i < n * 0.45) { R(gx + ca2 * (rr - 14) - 2, gy + sa2 * (rr - 14) - 2, 5, 5, col); R(gx + ca2 * rr - 1, gy + sa2 * rr - 1, 3, 3, '#ffffff'); } }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  if (pal) hammer(HX, wy, ANG, wl); else blade(HX, wy, ANG, wl, wr);
  // main arm, pauldron
  arm(shX - TW, shY + 3, HX, wy, false);
  spr(PAUL, shX - 5 - TW, shY - 3, { ...p, r: rim }); if (!pal) { R(shX - 3 - TW, shY - 5, 2, 2, p.o); R(shX - 3 - TW, shY - 5, 1, 2, p[4]); }
  // wrath: molten cracks through the plate
  if (wr && !WH) { g.globalCompositeOperation = 'lighter'; CRACKS.forEach(([r, dx], i) => { const fl = sin(time * 18 + i * 2.3); R(rowX(r) + dx, rowY(r), 1, 1, fl > 0.2 ? '#ffd27a' : '#ff5a1a'); if (fl > 0.6) R(rowX(r) + dx - 1, rowY(r), 3, 1, '#7a1a08'); }); R(shX - 3 - TW, shY - 1, 1, 2, '#ff7a3a'); R(shX - 1 - TW, shY, 2, 1, '#ffd27a'); R(hipX, hipY + 1, 1, 2, '#ff7a3a'); g.globalCompositeOperation = 'source-over'; glow(shX, shY + 8, 16, 'rgba(255,90,30,0.9)', 0.22 + 0.1 * sin(time * 20)); }
  // charge FX (heavy wind-up / burst raise)
  if (!WH && (st === 'heavy' && t < 0.4 || st === 'burst' && t < 0.35)) { const ch = t / 0.4, ca = cos(ANG), col = wr ? '#ff7a3a' : pal ? '#ffd060' : '#5fd0c0', ln = pal ? 36 : 44; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35 + 0.5 * ch;
    for (let q = 6; q < ln * min(1, ch * 1.5); q += 2) { R(HX + ca * q - 1, wy + sa * q - 1, 3, 3, col); R(HX + ca * q, wy + sa * q, 1, 1, '#ffffff'); } g.globalAlpha = 1;
    if (random() < 0.4 + ch * 0.5) { let px = HX + ca * rnd(8, ln - 4), py = wy + sa * rnd(8, ln - 4); for (let k = 0; k < 4; k++) { const nx = px + rnd(-9, 9), ny = py + rnd(-9, 7); LN(px, py, nx, ny, k % 2 ? '#ffffff' : col, 1); px = nx; py = ny; } }
    const tx = HX + ca * (ln + 2), ty3 = wy + sa * (ln + 2), r = round(2 + ch * 10 + sin(time * 50) * 2); R(tx - r, ty3, r * 2 + 1, 1, '#ffffff'); R(tx, ty3 - r, 1, r * 2 + 1, '#ffffff'); R(tx - (r >> 1), ty3 - 1, r + 1, 3, col); R(tx - 1, ty3 - (r >> 1), 3, r + 1, col); g.globalCompositeOperation = 'source-over'; }
  g.restore();
  // paladin: halo, turning rune ring on the ground, rising light motes
  if (pal && st !== 'dead' && !WH) { const act = st === 'atk' || st === 'heavy' || st === 'burst' || st === 'roll' ? 1 : 0, pu = 0.5 + 0.5 * sin(time * 3), hxs = X + h.face * (shX + round(hdx)), hys = Y + shY - 17 + round(sin(time * 2) * 0.6); g.globalCompositeOperation = 'lighter';
    if (!rot) { g.globalAlpha = 0.55 + 0.3 * pu; for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2 + time * 1.5; R(hxs + round(cos(a) * 6), hys + round(sin(a) * 1.6), 1, 1, i % 2 ? '#fff6d0' : '#ffd060'); } }
    const gyy = h.onG ? Y : GY, fade = h.onG ? 1 : clamp(1 - (GY - Y) / 70, 0, 1), r0 = 17 + act * 5 + pu * 1.5;
    g.globalAlpha = (0.5 + 0.25 * pu) * fade; for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2 + time * 0.9; R(X + round(cos(a) * r0), gyy - 1 + round(sin(a) * r0 * 0.22), i % 6 ? 1 : 2, 1, i % 6 ? '#ffc850' : '#fff6d0'); }
    g.globalAlpha = 0.4 * fade; for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 - time * 1.3; R(X + round(cos(a) * (r0 - 6)), gyy - 1 + round(sin(a) * (r0 - 6) * 0.22), 1, 1, '#ffe9a8'); }
    { const u = (time * 0.6) % 1, r = r0 + u * 14; g.globalAlpha = (1 - u) * 0.45 * fade; for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2; R(X + round(cos(a) * r), gyy - 1 + round(sin(a) * r * 0.22), 1, 1, '#ffd060'); } }
    for (let i = 0; i < 6; i++) { const u = (time * 0.45 + i / 6) % 1, a = time * 2 + i * 2.1; g.globalAlpha = sin(u * PI) * 0.9; R(X + round(cos(a) * (13 - u * 5)), Y - 2 - round(u * 46), 1, u > 0.5 ? 1 : 2, '#fff4c8'); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  if (wr && !WH) glow(X, Y - 20, 36, 'rgba(255,80,30,0.8)', 0.2 + 0.08 * sin(time * 20));
}
