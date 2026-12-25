const ATK = [null, { d: 0.27, a0: -2.7, a1: 1.0, act: [0.07, 0.17], dmg: 2, lunge: 70, r: 44 }, { d: 0.27, a0: 1.1, a1: -2.5, act: [0.07, 0.17], dmg: 2, lunge: 70, r: 44 }, { d: 0.45, a0: -4.0, a1: 1.3, act: [0.12, 0.27], dmg: 4, lunge: 150, r: 52 }];
function press1(code) {
  const h = H0, km = h.km; if (h.st === 'dead') return; if (code === 'KeyS' && h.id !== 1 || code === 'ArrowDown' && (h.id === 1 || !twoP)) { h.drop = 0.25; if (h.y < GY - 2) h.onG = false; }
  const free = h.st === 'idle' || h.st === 'run';
  if (km.jump.includes(code) && (h.onG || (h.jumps || 0) < 2) && (free || h.st === 'atk' && h.t > 0.1)) { if (h.onG) { h.vy = -335; h.jumps = 1; dust(h.x, 4); } else { h.vy = -295; h.jumps = 2; star(h.x, h.y - 2, 24, h.id ? 3 : 0); noise(0.1, 1200, 0.15); } h.onG = false; setSt('idle'); }
  if (code === km.atk) { if (free || !h.onG && h.st === 'idle') { h.combo = 1; h.sw++; setSt('atk'); sfx.swing(); } else if (h.st === 'atk') h.buf = 1; }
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
      if (h.t > A.act[0] && !h.did) { h.did = true; arcs.push({ o: h, f: h.face, a0: A.a0, a1: A.a1, r: A.r, life: 0.2, max: 0.2, wide: h.combo === 3 }); if (h.id && h.combo === 3) { star(h.x + h.face * 34, GY - 4, 50, 3); dust(h.x + h.face * 34, 6); shake = max(shake, 4); } }
      if (h.t > A.act[0] && h.t < A.act[1] + 0.03) heroHit(A.r + 4, A.dmg, h.combo === 3);
      if (h.t > A.d * 0.72 && h.buf && h.combo < 3) { h.buf = 0; h.combo++; h.sw++; setSt('atk'); if (mv) h.face = mv; sfx.swing(); } else if (h.t > A.d) { h.buf = 0; setSt('idle'); } break; }
    case 'heavy': h.vx *= 1 - min(1, dt * 12);
      if (h.t < 0.4) { zoom = 1 + h.t * 0.2; if (random() < 0.7) { const a = random() * PI * 2; part(h.x - h.face * 14 + cos(a) * 34, h.y - 50 + sin(a) * 34, -cos(a) * 80, -sin(a) * 80, 0.4, h.wrath > 0 ? '#ff7a3a' : '#9ff0e0', { add: 1 }); } }
      else if (!h.did) { h.did = true; const ix = h.x + h.face * 40; arcs.push({ o: h, f: h.face, a0: -3.0, a1: 1.45, r: 54, life: 0.26, max: 0.26, wide: 1 }); heroHit(64, 7, true); star(ix, GY - 4, 90, h.id ? 3 : h.wrath > 0 ? 1 : 0); if (h.id) for (const sg of [-1, 1]) shots.push({ x: ix, y: GY - 6, vx: sg * 210, vy: 0, life: 0.7, mine: 1, wave: 1, holy: 1, own: h }); shake = max(shake, 9); flash = max(flash, 0.2); sfx.boom(); dust(ix, 14);
        for (let i = 0; i < 16; i++) part(ix + rnd(-20, 20), GY - 1, rnd(-90, 90), -rnd(80, 240), rnd(0.5, 0.9), T.ramp[5], { g: 600, s: 2 }); hc.fillStyle = T.ramp[0]; for (let i = 0; i < 7; i++) { let x = ix, y = GY + 1; const a = rnd(0.2, PI - 0.2); for (let k = 0; k < 14; k++) { x += cos(a) * 1.6 + rnd(-1, 1); y += sin(a) * 0.9; hc.fillRect(round(x), round(y), 1, 1); } } }
      if (h.t > 0.85) setSt('idle'); break;
    case 'roll': if (h.id) { h.vx = h.face * (h.t < 0.2 ? 280 : 50); if (h.t < 0.22 && heroHit(20, 2, true)) { star(h.x + h.face * 16, h.y - 22, 40, 3); sfx.clang(); } } else h.vx = h.face * (h.t < 0.3 ? 280 : 110); if (random() < dt * 40) dust(h.x - h.face * 6, 1); if (h.t > 0.34) setSt('idle'); break;
    case 'cast': h.vx *= 1 - min(1, dt * 12); if (h.t > 0.16 && !h.did) { h.did = true; shots.push({ x: h.x + h.face * 16, y: h.y - 24, vx: h.face * 330, vy: 0, life: 1.1, mine: 1, own: h, holy: h.id }); sfx.bolt(); h.vx = -h.face * 60; } if (h.t > 0.36) setSt('idle'); break;
    case 'burst': h.vx *= 1 - min(1, dt * 12); h.inv = 0.3; if (h.t < 0.35) zoom = 1 + h.t * 0.4; else if (!h.did) { h.did = true; if (h.id) { star(h.x, GY - 6, 180, 3); for (const x of heroes) { if (x.st === 'dead') { x.st = 'idle'; x.t = 0; x.hp = 50; x.inv = 2; x.y = GY; star(x.x, GY - 20, 70, 3); } else x.hp = min(100, x.hp + 30); } for (const e of ens) if (!e.dead && abs(e.x - h.x) < 200) beams.push({ x: e.x, life: 0.5 }); beams.push({ x: h.x, life: 0.6 }); } else { h.wrath = 7; star(h.x, GY - 6, 170, 0); star(h.x, GY - 6, 100, 1); } flash = 0.7; shake = 14; sfx.boom(); sfx.bell(); h.sw++; for (const e of ens) if (!e.dead && e.st !== 'spawn' && abs(e.x - h.x) < 150) damage(e, 6, sign(e.x - h.x) || 1, true); for (const p of props) if (!p.dead && abs(p.x - h.x) < 150) hitProp(p, 6, sign(p.x - h.x) || 1, true); } if (h.t > 0.8) setSt('idle'); break;
    case 'hurt': if (h.t > 0.3 && h.onG) setSt('idle'); break;
    case 'dead': h.vx *= 1 - min(1, dt * 5); break;
  }
  h.vy += 760 * dt; if (h.vy < 0 && h.st !== 'hurt' && !h.km.jump.some(k => keys[k])) h.vy += 1000 * dt; h.x += h.vx * dt; const py0 = h.y; h.y += h.vy * dt; let on = null; if (h.drop > 0) h.drop -= dt; else if (h.vy >= 0) for (const q of plats) if (py0 <= q.y && h.y >= q.y && abs(h.x - q.x) < q.w / 2 + 3) on = q; if (on) { if (!h.onG && h.vy > 200) dust(h.x, 3); h.y = on.y; h.vy = 0; h.onG = true; h.jumps = 0; } else if (h.y < GY - 1) h.onG = false; if (h.y >= GY) { if (!h.onG && h.vy > 200) dust(h.x, 5); h.y = GY; h.vy = 0; h.onG = true; h.jumps = 0; }
  h.x = clamp(h.x, max(lock ? lock[0] + 12 : 14, twoP ? camX + 10 : -1e9), min(lock ? lock[1] - 12 : L - 14, twoP ? camX + W - 10 : 1e9)); h.stream += (clamp(abs(h.vx) / 90, 0, 1) - h.stream) * min(1, dt * 7);
  if (h.id && h.st !== 'dead' && random() < dt * 16) part(h.x + rnd(-12, 12), h.y - rnd(0, 30), rnd(-6, 6), -rnd(20, 55), rnd(0.5, 1.1), random() < 0.5 ? '#ffe9a8' : '#ffc040', { add: 1, g: -10 });
  { const ax = h.x - h.face * 4, ay = h.y - (h.st === 'roll' ? 14 : h.st === 'dead' ? 6 : 32); if (!h.cape || abs(h.cape[0].x - ax) > 90) h.cape = Array.from({ length: 11 }, (_, i) => ({ x: ax - h.face * i, y: ay + i * 3.3, px: ax - h.face * i, py: ay + i * 3.3 }));
    const c = h.cape; c[0].x = ax; c[0].y = ay; for (let i = 1; i < c.length; i++) { const q = c[i], vx = (q.x - q.px) * 0.9, vy = (q.y - q.py) * 0.9; q.px = q.x; q.py = q.y; q.x += vx + (-h.face * 110 + sin(time * 6 + i * 0.9) * 90 * (0.35 + h.stream)) * dt * dt; q.y += vy + 520 * dt * dt; }
    for (let k = 0; k < 4; k++) for (let i = 1; i < c.length; i++) { const a = c[i - 1], b = c[i], dx = b.x - a.x, dy = b.y - a.y, d = hypot(dx, dy) || 1, f = (d - 3.3) / d; b.x -= dx * f; b.y -= dy * f; if (b.y > GY - 2) b.y = GY - 2; } }
  if (h.wrath > 0 && random() < dt * 40) part(h.x + rnd(-8, 8), h.y - rnd(4, 40), rnd(-10, 10), -rnd(20, 60), rnd(0.3, 0.7), random() < 0.5 ? '#ff7a3a' : '#ffd27a', { add: 1 });
  }
function blade(hx, hy, ang, L2, wr) { const ca = cos(ang), sa = sin(ang);
  LN(hx - ca * 6, hy - sa * 6, hx + ca * 3, hy + sa * 3, '#3a2416', 2); R(hx - ca * 7 - 1, hy - sa * 7 - 1, 3, 3, '#c8963c'); LN(hx + ca * 4 - sa * 4, hy + sa * 4 + ca * 4, hx + ca * 4 + sa * 4, hy + sa * 4 - ca * 4, '#6a6880', 2);
  LN(hx + ca * 5 - sa, hy + sa * 5 + ca, hx + ca * L2 - sa, hy + sa * L2 + ca, '#2a2e40', 3); LN(hx + ca * 5, hy + sa * 5, hx + ca * L2, hy + sa * L2, wr ? '#7a2a1a' : '#4a5068', 3); LN(hx + ca * 5 + sa, hy + sa * 5 - ca, hx + ca * (L2 + 3) + sa * 0.5, hy + sa * (L2 + 3) - ca * 0.5, wr ? '#ffd27a' : '#c8d0e8', 1);
  for (let t = 9; t < L2 - 3; t += 5) R(hx + ca * t, hy + sa * t, 1, 1, wr ? '#fff0c8' : '#5fe8d0');
  if (wr && !WH) { g.globalCompositeOperation = 'lighter'; for (let t = 6; t < L2; t += 2) { const h2 = round(3 + (sin(time * 22 + t * 1.7) + 1) * 3 + (sin(time * 37 + t) > 0.6 ? 4 : 0)); R(hx + ca * t - 1, hy + sa * t - h2, 3, h2, '#c8280e'); R(hx + ca * t, hy + sa * t - h2 * 0.6, 2, round(h2 * 0.6), '#ffb04a'); } g.globalCompositeOperation = 'source-over'; } }
function hammer(hx, hy, ang) { const ca = cos(ang), sa = sin(ang); LN(hx - ca * 7, hy - sa * 7, hx + ca * 30, hy + sa * 30, '#7a5a30', 2); R(hx - ca * 8 - 1, hy - sa * 8 - 1, 3, 3, '#ffd060');
  for (let k = 27; k < 37; k++) for (let q = -7; q <= 7; q++) R(hx + ca * k - sa * q, hy + sa * k + ca * q, 2, 2, abs(q) > 5 || k === 27 || k === 36 ? '#ffd060' : q > 1 ? '#f4f4ff' : '#b0b0c4');
  if (!WH) glow(hx + ca * 32, hy + sa * 32, 15, 'rgba(255,210,100,0.9)', 0.4 + 0.15 * sin(time * 6)); }
function drawCape(h) { const c = h.cape; if (!c) return; const cols = h.wrath > 0 ? ['#2a0604', '#7a1408', '#c8280e', '#ff9a4a'] : h.id ? ['#4a4030', '#b8a878', '#ece4cc', '#ffffff'] : ['#16030a', '#4a0814', '#8a1222', '#d02a36'], P = c.map(q => [q.x - camX, q.y]), wd = i => round(5 + i * 0.75);
  for (let i = 0; i < P.length - 1; i++) { const w = wd(i); line(g, P[i][0] - w / 2 - 1, P[i][1] - 1, P[i + 1][0] - w / 2 - 1, P[i + 1][1] - 1, cols[0], w + 2); }
  for (let i = 0; i < P.length - 1; i++) { const w = wd(i); line(g, P[i][0] - w / 2, P[i][1], P[i + 1][0] - w / 2, P[i + 1][1], cols[2], w); }
  for (let i = 0; i < P.length - 1; i++) { const w = wd(i), f = h.face; line(g, P[i][0] - f * (w / 2 - 1), P[i][1], P[i + 1][0] - f * (w / 2 - 1), P[i + 1][1], cols[1], 2); if (i > 1) line(g, P[i][0] + sin(i * 2.1) * 1.5, P[i][1], P[i + 1][0] + sin(i * 2.1 + 2.1) * 1.5, P[i + 1][1], cols[1], 1); line(g, P[i][0] + f * (w / 2 - 1), P[i][1], P[i + 1][0] + f * (w / 2 - 1), P[i + 1][1], cols[3], 1); }
  const e = P[P.length - 1], w = wd(P.length - 1); for (let k = 0; k < 4; k++) R(e[0] - w / 2 + k * 3, e[1] + 1, 2, 2 + ((k * 7) % 3), k % 2 ? cols[1] : cols[2]); R(e[0] - w / 2, e[1], w, 1, cols[3]); }
function drawHero() {
  const h = H0, st = h.st, t = h.t, X = round(h.x - camX), Y = round(h.y), wr = h.wrath > 0, rim = wr ? '#ff7a3a' : h.id ? '#ffe08a' : T.rim;
  if (h.inv > 0 && st !== 'roll' && st !== 'dead' && st !== 'burst' && floor(time * 24) % 2) return;
  R(X - 10, GY, 20, 2, 'rgba(0,0,0,0.5)');
  if (st !== 'roll' || h.id) drawCape(h);
  PM = h.id ? PMAP : null;
  g.save(); g.translate(X, Y); g.scale(h.face, 1);
  let bob = st === 'run' ? round(abs(cos(h.ph)) * 1.6) : (sin(time * 2.2) > 0.5 ? 1 : 0), lean = st === 'run' ? 2 : 0, ang = -2.62 + sin(time * 2.2) * 0.03, hx = 3, hy = -27, f1 = [-3, 0, 0], f2 = [4, 0, 0], crouch = 0, tw = 0;
  const s = sin(h.ph), c = cos(h.ph);
  if (st === 'run') { f1 = [-s * 7, 0, max(0, -c) * 5]; f2 = [s * 7, 0, max(0, c) * 5]; }
  if (!h.onG && st !== 'dead') { f1 = [-5, 0, 6 + clamp(-h.vy / 60, -3, 3)]; f2 = [5, 0, 9]; ang = -2.3 - clamp(h.vy / 500, -0.4, 0.4); }
  if (st === 'atk') { const A = ATK[h.combo], d = A.a1 > A.a0 ? 1 : -1; let k; if (t < A.act[0]) { ang = A.a0 - d * 0.45 * ease(t / A.act[0]); k = 0; lean = -2 * d; } else { const u = clamp((t - A.act[0]) / (A.act[1] - A.act[0]), 0, 1); k = 1 - (1 - u) ** 3; ang = A.a0 + (A.a1 - A.a0) * k + d * 0.15 * ease(clamp((t - A.act[1]) * 6, 0, 1)); lean = round((d > 0 ? -2 + 7 * k : 5 - 5 * k)); }
    crouch = round(3 * k) + (h.combo === 3 ? 2 : 0); f1 = [-8, 0, 0]; f2 = [8 + 2 * k, 0, 0]; hx = 4 + cos(ang * 0.6 - 0.2) * 7 + lean; hy = -25 + sin(ang * 0.6 - 0.2) * 6 + crouch; tw = 1; }
  if (st === 'heavy') { if (t < 0.4) { const w = ease(min(1, t / 0.3)); ang = -2.3 - 0.8 * w + sin(t * 80) * 0.02; lean = -3 * w; crouch = round(2 * w); } else if (t < 0.48) { const u = (t - 0.4) / 0.08; ang = -3.1 + 4.5 * u; lean = round(-3 + 10 * u); crouch = round(2 + 5 * u); } else { ang = 1.4; lean = 7; crouch = round(7 * (1 - ease(clamp((t - 0.6) / 0.25, 0, 1)))); }
    f1 = [-9, 0, 0]; f2 = [9, 0, 0]; hx = 4 + cos(ang * 0.6 - 0.2) * 8 + lean; hy = -25 + sin(ang * 0.6 - 0.2) * 7 + crouch; tw = 1; }
  if (st === 'cast') { ang = -2.62; hx = 3; lean = t < 0.16 ? -1 : 2; }
  if (st === 'burst') { const u = min(1, t / 0.35); ang = t < 0.35 ? -1.57 - (1 - u) * 0.6 : 1.57; hx = 6; hy = t < 0.35 ? -34 - 6 * u : -18; crouch = t < 0.35 ? 0 : 5; f1 = [-7, 0, 0]; f2 = [7, 0, 0]; tw = 1; lean = 2; }
  if (st === 'hurt') { lean = -4; ang = -1.2; hx = -2; hy = -30; }
  if (st === 'roll' && h.id) { lean = 5; crouch = 2; f1 = [-9, 0, 0]; f2 = [8, 0, 0]; ang = -2.9; }
  else if (st === 'roll') { const u = t / 0.4; g.translate(0, -13); g.rotate(ease(u) * PI * 2); g.translate(0, 13); crouch = 6; f1 = [-3, 0, 8]; f2 = [3, 0, 10]; lean = 3; ang = -2.9; }
  if (st === 'dead') { const u = ease(min(1, t / 0.7)); g.rotate(-u * PI / 2); g.translate(0, -u * 5); ang = -0.3; hx = 8; hy = -16; }
  const by = bob + crouch;
  const leg = (bx, f, col, hi) => { const fx = f[0], fy = -f[2], kx = (bx + fx) / 2 + 2, ky = (-17 + by + fy) / 2 - 1; LN(bx + lean * 0.4, -17 + by, kx, ky, col, 4); LN(kx, ky, fx, fy - 3, col, 3); R(fx - 1, fy - 3, 6, 3, hi); R(fx + 3, fy - 2, 2, 2, '#0a080e'); R(kx, ky - 1, 3, 3, hi); R(kx + 1, ky - 1, 1, 1, '#b8b6d0'); };
  leg(-2, f1, '#1c1a26', '#383646');
  R(-5 + lean, -32 + by, 10, 16, '#2e2c3c'); R(2 + lean, -32 + by, 3, 15, '#5e5c78'); R(4 + lean, -31 + by, 1, 12, '#a8a6c2'); R(-5 + lean, -32 + by, 1, 16, rim); for (let i = 0; i < 3; i++) R(-2 + lean, -28 + by + i * 3, 5, 1, '#262431');
  R(-5 + lean, -18 + by, 10, 2, '#3a2416'); R(1 + lean, -18 + by, 2, 2, '#c8963c'); R(-2 + lean, -16 + by, 5, 7, '#5a121c'); R(-2 + lean, -10 + by, 1, 2, '#5a121c'); R(2 + lean, -10 + by, 1, 1, '#5a121c'); R(0 + lean, -15 + by, 1, 4, '#8e1e24');
  leg(2, f2, '#34323f', '#807e98');
  R(-3 + lean, -41 + by, 8, 9, '#2c2a36'); R(-2 + lean, -42 + by, 6, 1, '#2c2a36'); R(-4 + lean, -40 + by, 1, 6, rim); R(1 + lean, -39 + by, 4, 4, '#040306'); R(2 + lean, -38 + by, 3, 1, wr ? '#ff5a2a' : h.id ? '#ffc24a' : '#5fe8d0'); R(4 + lean, -41 + by, 1, 2, '#6a6880'); R(-1 + lean, -43 + by, 2, 1, '#383646');
  for (let i = 0; i < 8; i++) R(-3 + lean - i, -45 + by + round(sin(time * 9 - i * 0.8) * (0.6 + h.stream) + i * i * 0.1), 2, 2, wr ? (i % 2 ? '#ffb04a' : '#c8280e') : i % 2 ? '#d02a36' : '#8a1222');
  R(-8 + lean, -29 + by, 9, 1, '#c8963c'); R(0 + lean, -28 + by, 2, 2, '#c8963c'); R(-5 + lean, -20 + by, 10, 1, '#0c0a12');
  R(-7 + lean, -34 + by, 8, 5, '#4c4a62'); R(-7 + lean, -34 + by, 8, 1, '#b8b6d0'); R(-7 + lean, -33 + by, 1, 4, rim); R(-5 + lean, -36 + by, 3, 2, '#4c4a62'); R(-4 + lean, -37 + by, 1, 1, '#b8b6d0');
  const shy = -30 + by; LN(1 + lean, shy, (1 + lean + hx) / 2 + 1, (shy + hy) / 2 + 2, '#8a5a44', 3); LN((1 + lean + hx) / 2 + 1, (shy + hy) / 2 + 2, hx, hy, '#4c4a62', 3);
  if (st === 'cast' && t > 0.1) { LN(1 + lean, shy, 12, -26, '#8a5a44', 3); R(12, -27, 3, 3, '#4c4a62'); }
  (h.id ? hammer : blade)(hx, hy + (st === 'idle' || st === 'run' ? by : 0), ang, 40, wr); R(hx - 1, hy - 1 + (st === 'idle' || st === 'run' ? by : 0), 3, 3, '#4c4a62');
  if (h.id) { const sx = (st === 'roll' ? 11 : 4) + lean, sy = -34 + by; for (let y = 0; y < 16; y++) { const w = y < 10 ? 8 : 8 - (y - 10), x0 = sx + ((8 - w) >> 1); R(x0, sy + y, max(1, w), 1, '#e8e8f4'); R(x0, sy + y, 1, 1, '#ffd060'); R(x0 + max(1, w) - 1, sy + y, 1, 1, '#ffd060'); } R(sx, sy, 8, 1, '#ffd060'); R(sx + 3, sy + 2, 2, 10, '#ffd060'); R(sx + 1, sy + 5, 6, 2, '#ffd060'); }
  if (st === 'heavy' && t < 0.4 || st === 'burst' && t < 0.35) { const ch = t / 0.4, ca = cos(ang), sa = sin(ang), col = wr ? '#ff7a3a' : h.id ? '#ffd060' : '#5fd0c0'; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.4 + 0.5 * ch;
    for (let q = 6; q < 40 * min(1, ch * 1.5); q++) { R(hx + ca * q - 1, hy + sa * q - 1, 3, 3, col); R(hx + ca * q, hy + sa * q, 1, 1, '#ffffff'); } g.globalAlpha = 1;
    if (random() < 0.4 + ch * 0.5) { let px = hx + ca * rnd(8, 38), py = hy + sa * rnd(8, 38); for (let k = 0; k < 4; k++) { const nx = px + rnd(-9, 9), ny = py + rnd(-9, 7); LN(px, py, nx, ny, k % 2 ? '#ffffff' : col, 1); px = nx; py = ny; } }
    const tx = hx + ca * 42, ty = hy + sa * 42, r = round(2 + ch * 10 + sin(time * 50) * 2); R(tx - r, ty, r * 2 + 1, 1, '#ffffff'); R(tx, ty - r, 1, r * 2 + 1, '#ffffff'); R(tx - (r >> 1), ty - 1, r + 1, 3, col); R(tx - 1, ty - (r >> 1), 3, r + 1, col); g.globalCompositeOperation = 'source-over'; }
  g.restore(); PM = null;
  if (h.id && st !== 'dead') { const act = st === 'atk' || st === 'heavy' || st === 'burst' || st === 'roll' ? 1 : 0, pu = 0.5 + 0.5 * sin(time * 4); glow(X, Y - 22, 34 + pu * 8 + act * 12, 'rgba(255,215,110,0.9)', 0.2 + pu * 0.12 + act * 0.22); g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 2; k++) { const u = (time * 0.7 + k * 0.5) % 1, r = 6 + u * (24 + act * 10); g.globalAlpha = (1 - u) * 0.8; for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2 + time; R(X + cos(a) * r, Y - 2 + sin(a) * r * 0.28, 1, 1, i % 2 ? '#ffe9a8' : '#ffc040'); } }
    g.globalAlpha = 1; for (let i = 0; i < 6; i++) { const a = time * 2.4 + i * PI / 3; R(X + cos(a) * 15, Y - 22 + sin(a) * 20, 1, 2, '#fff4c8'); } g.globalCompositeOperation = 'source-over'; }
  glow(X + h.face * 3, Y - 37, 10, wr ? 'rgba(255,110,50,0.9)' : h.id ? 'rgba(255,215,110,0.9)' : 'rgba(90,230,210,0.9)', 0.35); if (wr) glow(X, Y - 20, 40, 'rgba(255,80,30,0.8)', 0.3 + 0.1 * sin(time * 20));
}
