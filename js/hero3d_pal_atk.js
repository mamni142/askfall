/* ---------- Askfall: the paladin's attack clips for his 3D figure (js/hero3d_pal.js). Loaded after it; fills P3D_CLIPS only; does nothing if that table is missing. ----------
   Clip names: 'atk' + h.combo (the move numbers of MOVES[1].l in js/hero.js):
     1 oath stroke · 2 backhand return · 3 shield bash · 4 lifting blow · 5 bell stroke        (the chain of five; each begins where the one before it ended)
     6 sunward blow · 7 hammerfall · 8 rising from the roll · 9 launcher · 10 ground slam · 11 running blow · 12 air blow · 13 hammer drop · 14 low sweep · 15 shield charge
     heavy (the charge, three stages) · heavySwing_h0 crush · heavySwing_h1 the great turn · heavySwing_h2 quake blow · cast · kast · vigd · burst
   Every clip is drawn by hand as whole-body key poses in the rig's channels (scratchpad p3d/RIG.md) and played through a smooth curve (a monotone cubic through the keys:
   speed is continuous, a key that is a turning point is a soft stop), so a blow is anticipation -> gathering swing -> contact -> overshoot -> settle -> recovery, never a jump
   and never a frozen pose. Times follow the move table (the head travels inside M.act). Render-only: nothing is written to the hero.
   The hammer is given either in its swing plane (sb fixed, sa running: overhead and falling blows) or as a sweep (sa = height of the head, sb = the turn round him:
   0 ahead, PI/2 the viewer's side, PI behind). A blow goes back to the carry round the viewer's side, low, so the haft never crosses the face or the chest. */
(function () {
  if (typeof P3D_CLIPS === 'undefined' || typeof P3D_API === 'undefined') return;
  const PI = Math.PI, C = P3D_CLIPS, I = P3D_API.I, NCH = P3D_API.CH.length, GO = P3D_API.guard, cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const iGR = I.grip, iTR = I.trail, iHT = I.hT, iSA = I.sa, iRY = I.ry, iSY = I.sy, iCB = I.cB, iHY = I.shy;
  const ML = typeof MOVES !== 'undefined' && MOVES[1] ? MOVES[1].l : [], MH = typeof MOVES !== 'undefined' && MOVES[1] ? MOVES[1].h : { sw: 0.13, rec: [0.45, 0.5, 0.58], lv: [0.75, 1.15] };
  /* seq(dur, keys, o): keys = [t, {channel: value, ...}] in time order; a key keeps every channel of the key before it unless it names it (G: 1 starts again from the carry).
     The head looks ahead by itself (hT) unless the key says otherwise. o.trail = [[t0, t1]], o.live = how much the held pose breathes, o.post(h, t, P) */
  function seq(dur, keys, o) { o = o || {}; const n = keys.length, T = new Float64Array(n), V = new Float64Array(n * NCH), M = new Float64Array(n * NCH), cur = new Float64Array(NCH); for (const k in GO) if (I[k] !== undefined) cur[I[k]] = GO[k];
    keys.forEach((kk, i) => { const p = kk[1]; if (p.G) { cur.fill(0); for (const k in GO) if (I[k] !== undefined) cur[I[k]] = GO[k]; } for (const k in p) if (I[k] !== undefined) cur[I[k]] = p[k];
      if (p.hT === undefined) { let w = cur[I.yaw] + cur[I.pT] + cur[I.sT] + cur[I.cT]; w -= 2 * PI * Math.round(w / (2 * PI)); cur[iHT] = cl(-0.5 - w, -0.9, 1.1); } T[i] = kk[0]; V.set(cur, i * NCH); });
    for (let j = 0; j < NCH; j++) { for (let i = 0; i < n; i++) { let m = 0; if (i > 0 && i < n - 1) { const h0 = T[i] - T[i - 1], h1 = T[i + 1] - T[i], d0 = (V[i * NCH + j] - V[(i - 1) * NCH + j]) / (h0 || 1e-6), d1 = (V[(i + 1) * NCH + j] - V[i * NCH + j]) / (h1 || 1e-6);
          if (d0 * d1 > 0) { const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; m = (w1 + w2) / (w1 / d0 + w2 / d1); } } M[i * NCH + j] = m; } }
    const trail = o.trail || null, live = o.live == null ? 1 : o.live, post = o.post || null;
    const first = {}; for (const k in I) first[k] = V[I[k]];
    return { dur, keys: [{ t: 0, pose: first }], fn: function (h, t, P) { let tt = t < 0 ? 0 : t; let i = 0; if (tt >= T[n - 1]) { for (let j = 0; j < NCH; j++) P[j] = V[(n - 1) * NCH + j]; }
        else { while (i < n - 2 && tt >= T[i + 1]) i++; const a = i * NCH, b = a + NCH, hh = T[i + 1] - T[i] || 1e-6, u = cl((tt - T[i]) / hh, 0, 1), u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
          for (let j = 0; j < NCH; j++) P[j] = h00 * V[a + j] + h10 * hh * M[a + j] + h01 * V[b + j] + h11 * hh * M[b + j]; P[iGR] = u < 0.5 ? V[a + iGR] : V[b + iGR]; }
        if (trail) for (let q = 0; q < trail.length; q++) if (tt >= trail[q][0] && tt <= trail[q][1]) P[iTR] = 1;
        if (live) { const tm = typeof time === 'number' ? time : 0, br = Math.sin(tm * 2.3) * live; P[iRY] += 0.16 * br; P[iCB] -= 0.008 * br; P[iSY] += 0.2 * Math.sin(tm * 2.3 - 0.7) * live; P[iSA] += 0.012 * Math.sin(tm * 3.1) * live; P[iHY] += 0.2 * Math.sin(tm * 2.3 - 0.9) * live; }
        if (post) post(h, tt, P); } }; }
  /* bodies */
  const lunge = k => ({ rx: 3 + 3 * k, ry: -2 - 2.5 * k, pB: 0.06 + 0.1 * k, sB: 0.05 + 0.07 * k, cB: 0.14 + 0.14 * k, hB: -0.24 - 0.1 * k, yaw: -0.55, cT: 0.25, pT: 0.08, fRx: 10 + 5 * k, fRy: 0, fRp: 0, fLx: -7 - 3 * k, fLy: 0, fLp: 0.35 });
  const UPR = { rx: 0, ry: 0, pB: 0.03, sB: 0.04, cB: 0.03, hB: 0.03, yaw: -0.85, cT: 0, pT: 0, cS: 0, pS: 0, fRx: 6, fRy: 0, fRp: 0, fLx: -5.5, fLy: 0, fLp: 0 };
  const SHG = { shx: 15, shy: -6, shz: -1.5, shyaw: 0.9, shp: -0.06, shr: 0.08, sg: 0 }, SHT = { shx: 10, shy: -8.5, shz: -3, shyaw: 0.95, shp: -0.02, shr: 0.04 };   // shield at guard · tucked to the chest
  /* back to the carry round the viewer's side: a low pass at tm, home at te. r0 = the head's roll in the blow */
  const home = (tm, te, r0, o) => [[tm, Object.assign({ sx: 4, sy: -6.5, sz: 16.5, sa: -0.2, sb: 1.5, sr: r0 + (PI - r0) * 0.5, grip: 1, lg: 9.5, rx: 1, ry: -1.6, cB: 0.1, sB: 0.05, pB: 0.04, hB: -0.05, yaw: -0.8, cT: 0.12, pT: 0, fRx: 8, fLx: -6, fRy: 0, fLy: 0, fLp: 0, fRp: 0, trail: 0, glow: 0, sg: 0 }, SHG, o || {})],
    [te, { G: 1, sa: -0.46, sb: 3.04, sr: PI }]];
  /* back to the carry over the top: lift it off the ground in front, up past the shoulder on the outside, down behind the hip */
  const homeUp = (t0, te) => [[t0 + (te - t0) * 0.5, Object.assign({ sx: 8.5, sy: 3, sz: 13.5, sa: 1.75, sb: 0, sr: 0, grip: 1, lg: 9.5, rx: 0.5, ry: 0.6, cB: -0.04, sB: 0, pB: 0, hB: 0, yaw: -0.85, cT: -0.1, pT: 0, fRx: 7, fLx: -5.5, fRy: 0, fLy: 0, fLp: 0, fRp: 0, trail: 0, glow: 0, sg: 0 }, SHG)], [te, { G: 1 }]];
  const CARRY_SW = { sa: -0.46, sb: 3.04, sr: PI };   // the carry, written as a sweep (the same pose as the guard)
  const act = id => (ML[id] && ML[id].act) || [0.1, 0.17], dur = id => (ML[id] && ML[id].d) || 0.4;

  /* 1 oath stroke: one hand, from high behind the near shoulder down the diagonal to low in front */
  const HIGH1 = { yaw: -1.0, cT: -0.32, pT: -0.1, cB: -0.1, sB: -0.04, hB: 0.02, rx: -2, ry: 0.6, fRx: 5, fLx: -6.5, sx: -13, sy: 11, sz: 12, sa: 2.3, sb: 0, sr: 0 }, LOW1 = Object.assign(lunge(0.45), { sx: 13, sy: -3.5, sz: 10, sa: -0.16, sb: 0, sr: 0 }, SHT);
  function oath(d, a, air) { const k = [[0, { G: 1 }], [a[0] * 0.62, Object.assign({}, HIGH1, { shx: 13, shy: -4.5, shyaw: 0.75 })], [a[0], { sa: 2.52, sx: -14, sy: 11.6, cT: -0.38, ry: 0.9, cB: -0.13 }],
      [a[0] + (a[1] - a[0]) * 0.36, { sx: 0, sy: 20.5, sz: 11, sa: 1.6, cT: -0.08, yaw: -0.72, rx: 0, ry: 1.2, cB: -0.02, trail: 1, glow: 0.6 }], [a[0] + (a[1] - a[0]) * 0.7, { sx: 13.5, sy: 12, sz: 11, sa: 0.6, cT: 0.18, yaw: -0.56, rx: 2.4, ry: -0.6, cB: 0.14, hB: -0.1, fRx: 9 }], [a[1], Object.assign({}, LOW1, { trail: 1, glow: 0.6 })],
      [a[1] + 0.045, { sa: -0.42, sy: -6, ry: -4.4, cB: 0.28, rx: 5, trail: 0.3, glow: 0.3 }], [a[1] + 0.1, { sa: -0.22, sy: -4, ry: -3.1, cB: 0.2, rx: 4.2, trail: 0, glow: 0 }], ...home(d - 0.055, d, 0)];
    if (air) for (const q of k) Object.assign(q[1], { fLx: -6, fLy: 5, fLp: 0.5, fRx: 5, fRy: 8, fRp: 0.4 }, q[1].ry < -2 ? { ry: -1.5 } : null);
    return seq(d, k, { trail: [[a[0] + 0.01, a[1] + 0.03]] }); }
  C.atk1 = oath(dur(1), act(1)); C.atk12 = oath(dur(12), act(12), 1);

  /* 2 backhand return: from low in front back up the same line to high behind the near shoulder; the hips unwind, he comes up on the back foot */
  { const a = act(2), d = dur(2);
    C.atk2 = seq(d, [[0, Object.assign({ G: 1 }, LOW1, { sa: -0.22, sy: -4, ry: -3.1 })], [a[0] * 0.7, { sa: -0.42, sx: 14, sy: -5.5, cT: 0.36, ry: -4, cB: 0.26 }], [a[0], { sa: -0.36, sx: 13.5 }],
      [a[0] + (a[1] - a[0]) * 0.34, { sx: 13.5, sy: 12, sz: 11, sa: 0.62, cT: 0.16, yaw: -0.58, rx: 2, ry: -0.8, cB: 0.1, sB: 0.03, pB: 0.03, hB: -0.08, fRx: 8, fLx: -6.5, fLp: 0, trail: 1, glow: 0.6 }], [a[0] + (a[1] - a[0]) * 0.68, { sx: 0, sy: 20.5, sz: 11, sa: 1.6, cT: -0.1, yaw: -0.74, rx: 0, ry: 1.1, cB: -0.04, hB: 0 }],
      [a[1], Object.assign({}, HIGH1, { sa: 2.45, sx: -14, sy: 11, ry: 0.9, trail: 1, glow: 0.6 }, { shx: 13, shy: -4.5, shyaw: 0.75, shz: -1.5 })],
      [a[1] + 0.045, { sa: 2.78, sy: 11.8, cB: -0.17, cT: -0.42, ry: 1.3, rx: -2.6, trail: 0.3, glow: 0.3 }], [a[1] + 0.12, { sa: 2.56, sy: 11, cB: -0.1, cT: -0.34, ry: 0.7, rx: -2, trail: 0, glow: 0 }],
      [d, { sa: 2.62, ry: 0.5 }]], { trail: [[a[0] + 0.01, a[1] + 0.03]] }); }
  const COCK = Object.assign({}, HIGH1, { sa: 2.6, sx: -14, sy: 11, ry: 0.5, shx: 13, shy: -4.5, shyaw: 0.75 });

  /* 3 shield bash: the hammer stays cocked; he steps in and punches the face of the shield out at chest height */
  function bash(d, a, far) { return seq(d, [[0, Object.assign({ G: 1 }, COCK)], [a[0] * 0.75, { shx: 6.5, shy: -4, shz: 0, shyaw: 1.25, shp: -0.05, shr: 0, rx: -2.6, ry: -1.8, cT: -0.12, cB: 0.06, yaw: -0.95, sa: 2.75, sy: 9.5 }], [a[0], { shx: 6, rx: -3 }],
      [a[0] + 0.04, { shx: 21 + far, shy: -3, shz: -4, shyaw: 0.66, shp: 0.05, sg: 1, rx: 6.5, ry: -2.6, cT: -0.5, pT: -0.12, yaw: -0.62, cB: 0.22, sB: 0.08, hB: -0.2, fRx: 15, fLx: -8, fLp: 0.4, sa: 2.9, sx: -13, sy: 6 }],
      [a[1], { shx: 23.5 + far, rx: 8, sa: 3.0 }], [a[1] + 0.04, { shx: 20, rx: 6.4, sg: 0.5, ry: -2.2 }], [a[1] + 0.11, { shx: 17, shy: -4.5, rx: 3.5, ry: -1.2, cB: 0.1, cT: -0.25, sg: 0, fRx: 11, sa: 2.75, sy: 9 }],
      [d, Object.assign({}, COCK, { rx: 0, ry: 0.3, cT: -0.3, fRx: 7, fLx: -5.5, fLp: 0, shx: 14, shy: -5, shz: -1.5, shyaw: 0.9, shp: -0.06, pT: 0, sB: 0.04, hB: 0.03, cB: -0.06, yaw: -0.95 })]], {}); }
  C.atk3 = bash(dur(3), act(3), 0);

  /* 4 lifting blow · 8 rising from the roll · 9 launcher: the head drops behind him, comes round the outside of the legs low over the ground and rips up in front.
     two = both hands (the launcher: he leaves the ground); deep = out of a crouch */
  function lift(d, a, two, deep, start) { const top = two ? { sx: 12, sy: 8, sz: 8, sa: 1.38, sb: 0, lg: 9 } : { sx: 14.5, sy: 5, sz: 12, sa: 1.15, sb: 0 }, g2 = two ? 2 : 1, m = a[0] + (a[1] - a[0]) * 0.5;
    return seq(d, [[0, Object.assign({ G: 1 }, start)], [a[0] * 0.5, { sx: -13, sy: -3, sz: 14, sa: 0.1, sb: 3.14, sr: PI, yaw: -1.05, cT: -0.3, pT: -0.1, cB: 0.1, ry: -2 - deep, rx: -2, fRx: 5.5, fLx: -7 }],
      [a[0], { sx: -11, sy: -10.5, sz: 15, sa: -0.42, sb: 2.75, cT: -0.4, cB: 0.24, sB: 0.1, ry: -4.6 - deep, rx: -1, hB: -0.12, grip: g2, lg: 12 }],
      [m, { sx: 4, sy: -11.5, sz: 16.5, sa: -0.5, sb: 1.2, cT: -0.05, yaw: -0.8, cB: 0.2, ry: -4 - deep * 0.6, rx: 2, fRx: 9, trail: 1, glow: 0.6, shx: 10, shy: -6, shyaw: 1.1 }],
      [a[1] - 0.012, { sx: 13.5, sy: -4, sz: 12, sa: 0.25, sb: 0.12, cT: 0.3, yaw: -0.6, cB: 0.02, sB: 0, ry: -0.6, rx: 4, fRx: 11, fLp: 0.4, trail: 1, glow: 0.7 }],
      [a[1] + 0.028, Object.assign({ cT: 0.36, cB: -0.14, sB: -0.05, hB: 0.06, ry: two ? 2.6 : 1.2, rx: 4.5, fRy: two ? 2.4 : 0, fLy: two ? 1.6 : 0, fRp: two ? 0.5 : 0.25, fLp: 0.55, trail: 1, glow: 0.6 }, top)],
      [a[1] + 0.075, { sa: top.sa + 0.26, sy: top.sy + 1.6, sx: top.sx - 1.2, cB: -0.2, ry: two ? 3.2 : 1.6, trail: 0.2, glow: 0.3 }], [a[1] + 0.16, { sa: top.sa + 0.05, sy: top.sy, sx: top.sx, cB: -0.08, ry: 0.4, fRy: 0, fLy: 0, fRp: 0, fLp: 0.2, trail: 0, glow: 0 }],
      [d - 0.075, { sx: 12, sy: -5, sz: 13, sa: -0.3, sb: 0.5, grip: 1, cB: 0.1, cT: 0.15, ry: -1.4, rx: 2, fRx: 9, fLp: 0 }], ...home(d - 0.035, d, PI)].filter(q => q[0] > -1), { trail: [[a[0] + 0.012, a[1] + 0.05]] }); }
  C.atk4 = lift(dur(4), act(4), 0, 0, Object.assign({}, COCK, { sa: 0.54, sb: 3.14, sr: PI }));
  C.atk8 = lift(dur(8), act(8), 0, 4.5, Object.assign({ ry: -7, cB: 0.3, sB: 0.12, rx: 1, fRx: 8, fLx: -7, yaw: -0.75 }, CARRY_SW, { sx: -9, sy: -9 }));
  C.atk9 = lift(dur(9), act(9), 1, 1.5, Object.assign({}, CARRY_SW));

  /* 5 bell stroke (stands on his toes, then into the ground) · 10 ground slam (he leaves the ground and comes down behind it): both hands, the shield slung on the forearm */
  const OVER = { grip: 1, lg: 8, sx: -14, sy: 12, sz: 12, sa: 2.5, sb: 0, sr: 0, yaw: -1.0, cT: -0.38, pT: -0.1, cB: -0.2, sB: -0.08, pB: 0, hB: 0.1, rx: -2, ry: 1.6, fRx: 5, fLx: -6, fRy: 0.9, fLy: 0.9, fRp: 0.45, fLp: 0.45, shx: 15.5, shy: -2.5, shz: -1, shyaw: 0.78, shp: -0.12, shr: 0.04 };
  /* the swing from there: the fist goes up over the crown and out ahead (the haft never crosses the visor), the left hand meets the haft in front */
  const ARC = (t0, t1, o1, o2) => [[t0 + (t1 - t0) * 0.36, Object.assign({ sx: 0, sy: 20.5, sz: 11, sa: 1.62, yaw: -0.72, cT: -0.08, pT: 0, cB: -0.02, sB: 0, hB: 0, rx: 0.5, trail: 1, glow: 0.8, shx: 13, shy: -4, shyaw: 0.9 }, o1)], [t0 + (t1 - t0) * 0.7, Object.assign({ sx: 13.5, sy: 12, sz: 8, sa: 0.62, yaw: -0.56, cT: 0.16, cB: 0.14, hB: -0.1, rx: 2.4, grip: 2, lg: 8, fRx: 9 }, o2)]];
  const SLAM = k => Object.assign(lunge(k), { grip: 2, lg: 8, sx: 13, sy: -7.5 - 2 * k, sz: 5, sa: -0.5, sb: 0, sr: 0, yaw: -0.5, cT: 0.12 });
  function over(d, a, start, leap, k) { const m = a[0] + (a[1] - a[0]) * 0.5, L = leap;
    return seq(d, [[0, Object.assign({ G: 1 }, start)], [a[0] * 0.5, Object.assign({}, OVER, { sa: 2.25, sx: -13, sy: 11, ry: 0.8 + L * 0.3, fRy: 0.4, fLy: 0.4 })], [a[0] - 0.02, Object.assign({}, OVER, { ry: 1.6 + L, fRy: 0.9 + L, fLy: 0.9 + L * 1.25, fLx: -6 - L * 0.4, fRx: 5 + L * 0.3 })], [a[0], { sa: 2.62, sx: -14.6, cB: -0.23, ry: 1.9 + L * 1.1 }],
      ...ARC(a[0], a[1], { ry: 1.4 + L, fRy: 1.2 + L * 0.9, fLy: 0.5 + L }, { ry: 0.2 + L * 0.5, fRx: 9 + L, fRy: 0.6 + L * 0.4, fLy: L * 0.5 }),
      [a[1], Object.assign({}, SLAM(k), { trail: 1, glow: 1 })], [a[1] + 0.045, { sy: -9.6 - 2 * k, ry: -5.2 - 2.6 * k, cB: 0.34 + 0.14 * k, hB: -0.4, sa: -0.56, trail: 0.2, glow: 0.7 }], [a[1] + 0.11, { sy: -6.4 - 2 * k, ry: -2.4 - 2.5 * k, cB: 0.2 + 0.14 * k, hB: -0.26, sa: -0.26, trail: 0, glow: 0.4 }], [a[1] + 0.18, { sy: -8 - 2 * k, ry: -4 - 2.5 * k, cB: 0.26 + 0.14 * k, hB: -0.34, sa: -0.5, glow: 0.3 }],
      [d - 0.14, { sy: -6 - 1.5 * k, ry: -2.6 - 1.6 * k, cB: 0.2 + 0.08 * k, sa: -0.44, glow: 0.15 }], ...home(d - 0.07, d, 0)], { trail: [[a[0] + 0.012, a[1] + 0.035]] }); }
  C.atk5 = over(dur(5), act(5), { sx: 14.5, sy: 5, sz: 12, sa: 1.2, sb: 0, sr: 0, cT: 0.3, yaw: -0.6, ry: 0.4, rx: 4, fRx: 11 }, 0, 1.0);
  C.atk10 = over(dur(10), act(10), {}, 8, 1.25);

  /* 6 sunward blow: planted, both hands, from low in front straight up and a little past */
  { const a = act(6), d = dur(6), m = a[0] + (a[1] - a[0]) * 0.5;
    C.atk6 = seq(d, [[0, Object.assign({ G: 1 }, CARRY_SW)], [a[0] * 0.6, { sx: 6, sy: -10.5, sz: 14, sa: -0.5, sb: 1.0, grip: 2, lg: 10, ry: -5.2, rx: 1, cB: 0.3, sB: 0.12, pB: 0.06, hB: -0.2, yaw: -0.6, cT: 0.1, fRx: 9, fLx: -7.5 }], [a[0], { sx: 10, sy: -11, sz: 10, sa: -0.62, sb: 0.3, ry: -5.8, cB: 0.34 }],
      [m, { sx: 14, sy: -3, sz: 8, sa: 0.3, sb: 0.05, ry: -2.4, cB: 0.12, sB: 0.04, hB: -0.05, trail: 1, glow: 0.7 }], [a[1], { sx: 13.5, sy: 6.5, sz: 7, sa: 1.22, sb: 0, lg: 8.5, ry: 1.3, rx: 2.4, cB: -0.14, sB: -0.06, hB: 0.1, fRp: 0.4, fLp: 0.5, fRy: 0.5, fLy: 0.5, trail: 1, glow: 0.7 }],
      [a[1] + 0.045, { sa: 1.5, sx: 12, sy: 8.4, cB: -0.22, ry: 1.9, trail: 0.2, glow: 0.3 }], [a[1] + 0.12, { sa: 1.3, sx: 13, sy: 6.5, cB: -0.1, ry: 0.5, fRy: 0, fLy: 0, fRp: 0, fLp: 0.2, trail: 0, glow: 0 }],
      [d - 0.075, { sx: 12, sy: -5, sz: 13, sa: -0.3, sb: 0.5, grip: 1, cB: 0.1, cT: 0.15, ry: -1.4, rx: 2 }], ...home(d - 0.035, d, PI)], { trail: [[a[0] + 0.012, a[1] + 0.04]] }); }

  /* 11 running blow: carried by the run, a rising sweep from behind round the viewer's side that ends high in front (never behind him) */
  { const a = act(11), d = dur(11), m = a[0] + (a[1] - a[0]) * 0.5;
    C.atk11 = seq(d, [[0, Object.assign({ G: 1 }, CARRY_SW, { rx: 2, cB: 0.14 })], [a[0] * 0.7, { sx: -12, sy: -5, sz: 14.5, sa: -0.12, sb: 3.3, sr: PI / 2, yaw: -1.1, cT: -0.42, pT: -0.12, cB: 0.14, ry: -2.5, rx: 1, fRx: 4, fLx: -8, fLp: 0.4 }], [a[0], { sb: 3.42, cT: -0.5 }],
      [m, { sx: 4, sy: -3.5, sz: 17, sa: 0.0, sb: 1.45, yaw: -0.8, cT: -0.05, ry: -2.8, rx: 5, fRx: 12, fRy: 1.5, trail: 1, glow: 0.6, shx: 12, shy: -5.5, shz: -3, shyaw: 1.0 }],
      [a[1], { sx: 14.5, sy: 1.5, sz: 11, sa: 0.42, sb: 0.1, yaw: -0.5, cT: 0.42, pT: 0.12, cB: 0.2, sB: 0.07, hB: -0.2, ry: -3.2, rx: 8, fRx: 16, fRy: 0, fLx: -9, fLp: 0.5, trail: 1, glow: 0.6 }],
      [a[1] + 0.045, { sa: 0.6, sb: -0.22, sx: 14, sy: 3, cT: 0.5, ry: -3.6, trail: 0.2, glow: 0.3 }], [a[1] + 0.12, { sa: 0.46, sb: -0.08, sy: 2, cT: 0.4, ry: -2.8, rx: 6.5, trail: 0, glow: 0 }],
      [d - 0.07, { sx: 11, sy: -6, sz: 14, sa: -0.3, sb: 0.6, sr: PI * 0.75, cT: 0.15, cB: 0.1, ry: -1.6, rx: 3, fRx: 10, fLp: 0 }], ...home(d - 0.03, d, PI)], { trail: [[a[0] + 0.01, a[1] + 0.035]] }); }

  /* 14 low sweep: on a deep knee, the head skims the grass in a flat circle from behind, round the viewer's side, to the far hip */
  { const a = act(14), d = dur(14), m = a[0] + (a[1] - a[0]) * 0.5, LOWB = { ry: -9.5, rx: 2, cB: 0.3, sB: 0.14, pB: 0.1, hB: -0.3, fRx: 12, fLx: -10, fLp: 0.7, fLy: 0.6 };
    C.atk14 = seq(d, [[0, Object.assign({ G: 1 }, CARRY_SW)], [a[0] * 0.7, Object.assign({ sx: -9, sy: -9, sz: 15, sa: -0.3, sb: 3.25, sr: PI / 2, yaw: -1.1, cT: -0.4, pT: -0.1 }, LOWB, { ry: -7.5 })], [a[0], { sb: 3.4, ry: -9.5, cT: -0.46 }],
      [m, { sx: 5, sy: -10, sz: 17, sa: -0.26, sb: 1.4, yaw: -0.8, cT: 0, trail: 1, glow: 0.6, shx: 12, shy: -5, shz: -3, shyaw: 1.0 }],
      [a[1], { sx: 13, sy: -10.5, sz: 9, sa: -0.24, sb: -0.3, yaw: -0.5, cT: 0.45, pT: 0.1, rx: 4, trail: 1, glow: 0.6 }],
      [a[1] + 0.045, { sb: -0.62, sx: 12, sz: 7, cT: 0.52, trail: 0.2, glow: 0.3 }], [a[1] + 0.12, { sb: -0.45, cT: 0.44, trail: 0, glow: 0 }],
      [d - 0.07, { sx: 8, sy: -10, sz: 16, sa: -0.3, sb: 1.2, sr: PI * 0.75, cT: 0.1, yaw: -0.75, ry: -6, cB: 0.2, fLp: 0.4 }], ...home(d - 0.03, d, PI, { sb: 2.2, sx: -4, ry: -3 })], { trail: [[a[0] + 0.01, a[1] + 0.035]] }); }

  /* 15 shield charge: the shoulder behind the shield, two driving steps and a last shove; the hammer trails low behind */
  { const a = act(15), d = dur(15), DR = { cB: 0.34, sB: 0.12, pB: 0.1, hB: -0.3, yaw: -0.6, cT: -0.3, pT: -0.08, ry: -3.6, shy: -3.5, shz: -4, shyaw: 0.66, shp: 0.08, shr: 0, sg: 1, sx: -12, sy: -6, sa: 3.42 };
    C.atk15 = seq(d, [[0, { G: 1 }], [a[0] * 0.6, { rx: -3, ry: -3, cB: 0.16, cT: 0.1, shx: 7, shy: -4, shz: 0, shyaw: 1.25, fRx: 4, fLx: -7, yaw: -0.9 }], [a[0], Object.assign({}, DR, { rx: 4, shx: 18, fRx: 14, fRy: 0, fLx: -10, fLp: 0.6 })],
      [a[0] + (a[1] - a[0]) * 0.28, { rx: 5.5, ry: -2.6, shx: 19.5, fLx: 0, fLy: 4.5, fLp: 0.3, fRx: 9, fRp: -0.1 }], [a[0] + (a[1] - a[0]) * 0.55, { rx: 5, ry: -3.8, shx: 19, fLx: 12, fLy: 0, fLp: 0, fRx: -6, fRp: 0.6, fRy: 0.5 }],
      [a[0] + (a[1] - a[0]) * 0.8, { rx: 6, ry: -2.8, shx: 20, fRx: 2, fRy: 4.5, fRp: 0.3, fLx: 7 }], [a[1], { rx: 8.5, ry: -4, shx: 24.5, cT: -0.46, fRx: 16, fRy: 0, fRp: 0, fLx: -8, fLp: 0.6, cB: 0.38 }],
      [a[1] + 0.035, { shx: 21, rx: 7, sg: 0.5 }], [d - 0.05, { shx: 17, shy: -5, rx: 3, ry: -1.5, cB: 0.12, cT: -0.1, sg: 0, fRx: 10, fLx: -6.5, fLp: 0.2, sa: 3.55, sx: -10.5, sy: -8 }], [d, { G: 1 }]], {}); }

  /* 7 hammerfall (the heavy key in the air): both hands, the hammer hauled back overhead while he hangs, then he comes down behind it. The game holds the clock before act[0] until he lands. */
  { const a = act(7), d = dur(7), k = 1.25;
    C.atk7 = seq(d, [[0, Object.assign({ G: 1 }, CARRY_SW, { fLx: -5, fLy: 5, fRx: 4, fRy: 8, fLp: 0.5, fRp: 0.4 })].map((x, i) => i ? Object.assign(x, { sa: 3.6, sb: -0.1, sr: 0 }) : x),
      [a[0] * 0.55, Object.assign({}, OVER, { ry: 1, fLx: -8, fLy: 6, fLp: 0.8, fRx: 2, fRy: 9, fRp: 0.5, cB: -0.24, glow: 0.5 })], [a[0] - 0.03, { sa: 2.66, sx: -14.6, cB: -0.28, fLy: 7, fRy: 8, glow: 0.8 }],
      ...ARC(a[0] - 0.03, a[0] + 0.03, { ry: 1, fLy: 6, fRy: 7 }, { ry: -1, fLy: 2.5, fRy: 3 }), [a[0] + 0.03, Object.assign({}, SLAM(k), { trail: 1, glow: 1 })], [a[0] + 0.075, { sy: -12.2, ry: -8.4, cB: 0.5, hB: -0.42, sa: -0.56, trail: 0.2, glow: 0.7 }], [a[0] + 0.16, { sy: -10.5, ry: -7, cB: 0.42, hB: -0.36, sa: -0.5, trail: 0, glow: 0.3 }],
      [a[0] + 0.26, { sy: -8, ry: -4, cB: 0.24, glow: 0.1 }], ...home(d - 0.08, d, 0)], { trail: [[a[0] - 0.01, a[0] + 0.05]] }); }
  /* 13 hammer drop: tucked behind the shield, the head leading straight down; it stands in the ground when he lands */
  { const a = act(13), d = dur(13);
    C.atk13 = seq(d, [[0, { G: 1, fLx: -5, fLy: 5, fRx: 4, fRy: 8 }], [a[0] * 0.85, { sx: 7, sy: 2, sz: 12, sa: 4.9, sb: 0.25, sr: 0, yaw: -0.6, cB: 0.3, sB: 0.14, hB: -0.1, ry: 1, fLx: -3, fLy: 9, fLp: 0.8, fRx: 5, fRy: 11, fRp: 0.5, shx: 12, shy: -9, shz: 0, shyaw: 0.7, shp: 0.5, sg: 0.6, glow: 0.6, trail: 1 }], [a[0] - 0.005, { sa: 4.96, sy: 2.6, fLy: 9.5, fRy: 10.5 }],
      [a[0] + 0.03, Object.assign(lunge(0.7), { sx: 11, sy: 3.5, sz: 11, sa: 5.36, sb: 0.1, ry: -5.5, cB: 0.3, shx: 14, shy: -7, shp: 0.1, shyaw: 0.9, sg: 1, glow: 1, trail: 1 })], [a[0] + 0.075, { ry: -7, sy: 4.6, cB: 0.38, sa: 5.3, trail: 0, glow: 0.6 }], [a[0] + 0.15, { ry: -5.4, sy: 3.4, cB: 0.3, sa: 5.38, sg: 0.2, glow: 0.2 }],
      [d - 0.09, { ry: -3, cB: 0.18, sx: 12, sy: -3, sa: 5.78, sb: 0.4, sg: 0, glow: 0 }], [d - 0.04, { sx: 3, sy: -9.5, sz: 15.5, sa: 5.86, sb: 1.5, sr: PI / 2, ry: -1.6, cB: 0.1, yaw: -0.8, cT: 0.12, fRx: 8, fLx: -6, fLp: 0 }], [d, { G: 1, sa: 5.82, sb: 3.04, sr: PI }]], { trail: [[a[0] - 0.02, a[0] + 0.04]] }); }

  /* the heavy blow charging: three stages by the clock (MOVES[1].h.lv), each change an eased re-grip, never a new pose in one frame.
     0 hauled back overhead · 1 coiled round, the hammer level behind him · 2 arched back under it on his toes */
  const HV = [Object.assign({}, OVER, { glow: 0.45 }),
    { grip: 1, lg: 8, sx: -13, sy: 1, sz: 12, sa: 3.0, sb: -0.28, sr: 0, shx: 13, shy: -5, shz: -1, shyaw: 0.8, shp: -0.06, shr: 0.04, yaw: -1.15, cT: -0.5, pT: -0.15, cB: 0.1, sB: 0.05, pB: 0.04, hB: -0.05, rx: -2.4, ry: -3.2, fRx: 6, fLx: -8, fRy: 0, fLy: 0, fRp: 0, fLp: 0.2, glow: 0.8 },
    Object.assign({}, OVER, { sa: 2.78, sx: -14.5, sy: 13, shy: -1, cB: -0.32, sB: -0.12, hB: 0.16, ry: 2.4, rx: -2.6, fRy: 1.5, fLy: 1.5, fRp: 0.6, fLp: 0.6, fLx: -7.5, glow: 1 })];
  { const sst = (a, b, x) => { const u = cl((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, c1 = seq(1, [[0, Object.assign({ G: 1 }, HV[1])]], { live: 0 }), c2 = seq(1, [[0, Object.assign({ G: 1 }, HV[2])]], { live: 0 }), A = new Float64Array(NCH), B = new Float64Array(NCH), lv = MH.lv || [0.75, 1.15];
    C.heavy = seq(1.6, [[0, { G: 1 }], [0.1, Object.assign({}, OVER, { sx: -13, sy: 2, sa: 3.1, ry: -1.2, cB: 0.06, fRy: 0, fLy: 0, fRp: 0, fLp: 0, glow: 0.2 })], [0.26, Object.assign({}, HV[0], { sa: 2.62, cB: -0.24 })], [0.4, HV[0]], [1.6, { sa: 2.54 }]],
      { live: 1.4, post: function (h, t, P) { const w1 = sst(lv[0] - 0.02, lv[0] + 0.16, t), w2 = sst(lv[1] - 0.02, lv[1] + 0.16, t); if (w1 > 0) { c1.fn(h, 0, A); for (let j = 0; j < NCH; j++) P[j] += (A[j] - P[j]) * w1; } if (w2 > 0) { c2.fn(h, 0, B); for (let j = 0; j < NCH; j++) P[j] += (B[j] - P[j]) * w2; P[I.sb] += -0.5 * Math.sin(w2 * PI) * 0; }
          const tm = typeof time === 'number' ? time : 0, tr = Math.sin(tm * 47) * (0.006 + 0.006 * (w1 + w2)) + 0.07 * Math.sin(tm * 4.3) + 0.04 * Math.sin(tm * 7.1 + 1); P[iSA] += tr; P[I.sx] += Math.sin(tm * 53) * 0.12 * (w1 + w2) + 0.5 * Math.sin(tm * 4.3 - 0.6); P[iRY] += 0.4 * Math.sin(tm * 4.3 + 0.8); P[iCB] += 0.012 * Math.sin(tm * 4.3 + 2); } }); }
  /* released. Clip time = h.t - h.rel; the head lands at MOVES[1].h.sw */
  { const sw = MH.sw || 0.13, R = MH.rec || [0.45, 0.5, 0.58];
    const crush = (lv, k, hop) => { const d = R[lv]; return seq(d, [[0, Object.assign({ G: 1 }, HV[lv], { glow: 1 })], [0.035, { sa: HV[lv].sa + 0.1, cB: HV[lv].cB - 0.03, ry: HV[lv].ry + 0.4 + hop, fRy: HV[lv].fRy + hop, fLy: HV[lv].fLy + hop * 1.2 }],
        ...ARC(0.035, sw, { ry: 1.4 + hop, fRy: 1.2 + hop * 0.8, fLy: 0.5 + hop }, { ry: 0.2 + hop * 0.5, fRx: 10, fRy: 0.6 + hop * 0.3, fLy: hop * 0.4 }),
        [sw, Object.assign({}, SLAM(k), { trail: 1, glow: 1 })], [sw + 0.045, { sy: -9.6 - 2 * k, ry: -5.2 - 2.6 * k, cB: 0.34 + 0.14 * k, hB: -0.4, sa: -0.56, trail: 0.2, glow: 0.8 }], [sw + 0.11, { sy: -6.4 - 2 * k, ry: -2.4 - 2.5 * k, cB: 0.2 + 0.14 * k, hB: -0.26, sa: -0.26, trail: 0, glow: 0.5 }], [sw + 0.18, { sy: -8 - 2 * k, ry: -4 - 2.5 * k, cB: 0.26 + 0.14 * k, hB: -0.34, sa: -0.5, glow: 0.4 }],
        [d - 0.14, { sy: -6 - 1.5 * k, ry: -2.6 - 1.6 * k, cB: 0.2 + 0.08 * k, sa: -0.44, glow: 0.15 }], ...home(d - 0.065, d, 0)], { trail: [[0.03, sw + 0.035]] }); };
    C.heavySwing_h0 = crush(0, 1.0, 0); C.heavySwing_h2 = crush(2, 1.35, 2.2);
    /* the great turn: the hammer goes right round him once, level and wide (behind, the viewer's side, ahead, the far side, behind), he turns with it, and it comes down ahead of him on the second pass */
    { const d = R[1], T2 = 2 * PI, s0 = HV[1].sb, y0 = HV[1].yaw;
      C.heavySwing_h1 = seq(d, [[0, Object.assign({ G: 1 }, HV[1], { glow: 1 })], [0.03, { sb: s0 + 0.14, cT: -0.56, ry: -3.6 }],
        [0.075, { sr: PI / 2, sb: s0 - PI * 0.5, sa: 3.3, sx: 0, sy: 0, sz: 13, yaw: y0 - 1.2, cT: -0.2, ry: -2.6, rx: 0, lg: 9, trail: 1, fRx: 6, fLx: -6 }],
        [sw - 0.012, { sb: s0 - PI * 1.0, sa: 3.36, sx: 10, sy: 0, sz: 5, yaw: y0 - 2.9, cT: 0.1, trail: 1 }], [sw + 0.035, { sb: s0 - PI * 1.5, sa: 3.02, sx: 1, sy: 1, sz: -8, yaw: y0 - 4.5, cT: 0.2, ry: -2.2, trail: 1 }],
        [sw + 0.08, { sb: s0 - T2 + 0.1, sa: 2.8, sx: -9, sy: 3, sz: 6, yaw: y0 - T2 + 0.3, cT: 0, ry: -1.6, trail: 1, fRx: 6, fLx: -7 }],
        [sw + 0.125, { grip: 2, lg: 8, sb: s0 - T2 - PI * 0.5, sa: 3.3, sx: 3, sy: 0, sz: 14, yaw: -0.8 - T2, cT: 0.1, ry: -3, rx: 3, fRx: 11, trail: 1 }],
        [sw + 0.165, Object.assign({}, SLAM(1.1), { sa: PI + 0.5, sb: -PI - T2, sr: PI, yaw: -0.5 - T2, trail: 1, glow: 1 })], [sw + 0.21, { sa: PI + 0.57, sy: -11.8, ry: -8, cB: 0.48, hB: -0.4, trail: 0.2, glow: 0.7 }], [sw + 0.29, { sa: PI + 0.5, sy: -10, ry: -6.6, cB: 0.4, glow: 0.3, trail: 0 }],
        [d - 0.03, { sy: -8.5, ry: -5, cB: 0.3, glow: 0.1 }], [d, { sx: 12, sy: -7, ry: -3.5, cB: 0.2, grip: 1 }]], { trail: [[0.03, sw + 0.19]] }); } }

  /* the plain cast: the head is brought round and thrust out ahead, light leaves it */
  C.cast = seq(0.4, [[0, Object.assign({ G: 1 }, CARRY_SW)], [0.09, { sx: -8, sy: -5, sz: 15, sa: -0.2, sb: 2.6, yaw: -1.05, cT: -0.3, cB: 0.02, rx: -1.5, ry: -1 }], [0.16, { sx: 14.5, sy: 2.5, sz: 11, sa: 0.34, sb: 0.05, yaw: -0.55, cT: 0.34, cB: 0.16, hB: -0.12, rx: 4, ry: -2, fRx: 11, fLp: 0.4, glow: 1, trail: 0.6 }],
    [0.2, { sx: 15.5, sy: 3.2, sa: 0.28, rx: 4.6, glow: 1 }], [0.28, { sx: 14, sy: 2.2, sa: 0.36, rx: 3.6, glow: 0.6, trail: 0 }], [0.33, { sx: 11, sy: -6, sz: 14, sa: -0.3, sb: 0.6, cT: 0.15, cB: 0.1, ry: -1.4, rx: 2, glow: 0.2 }], ...home(0.365, 0.4, PI)], {});
  /* hammer throw: wound back over the shoulder, a long step, thrown overhand (it leaves the hand at PSKT.kast[0]); the open hand follows through */
  { const T = typeof PSKT !== 'undefined' && PSKT.kast ? PSKT.kast : [0.14, 0.4], r = T[0], d = T[1];
    C.kast = seq(d, [[0, { G: 1 }], [r * 0.55, Object.assign({}, HIGH1, { sx: -14, sy: 10, sa: 2.7, cT: -0.44, yaw: -1.05, ry: -0.6, rx: -3, fRx: 3, fLx: -7, glow: 0.5 })], [r - 0.03, { sa: 2.9, sx: -14.5, cB: -0.16, rx: -3.4 }],
      [r, { sx: 4, sy: 13, sz: 13, sa: 1.0, yaw: -0.7, cT: 0.1, cB: 0.1, rx: 3, ry: -1, fRx: 11, fLp: 0.4, trail: 1, glow: 1 }], [r + 0.045, { sx: 15.5, sy: 3, sz: 10, sa: 0.1, yaw: -0.45, cT: 0.45, pT: 0.12, cB: 0.3, sB: 0.1, hB: -0.22, rx: 6.5, ry: -3, fRx: 14, fLx: -8, fLp: 0.6, trail: 0, glow: 0 }],
      [r + 0.1, { sx: 13, sy: -6, sa: -0.6, cB: 0.34, ry: -3.4 }], [r + 0.18, { sx: 9, sy: -8, cB: 0.2, ry: -2, rx: 4, cT: 0.25, fRx: 11 }], [d, { G: 1, sx: 6, sy: -7, sz: 13, sa: 0.3, sb: 0 }]], { trail: [[r - 0.025, r + 0.01]] }); }
  /* consecration: lifted in both hands, then driven head first into the ground ahead of his leading foot as he drops to one knee (it hallows at PSKT.vigd[0]) */
  { const T = typeof PSKT !== 'undefined' && PSKT.vigd ? PSKT.vigd : [0.16, 0.44], r = T[0], d = T[1];
    C.vigd = seq(d, [[0, Object.assign({ G: 1 }, CARRY_SW)], [r * 0.4, { sx: 8, sy: -8, sz: 14, sa: -0.3, sb: 0.9, grip: 2, lg: 10, ry: -2, cB: 0.14, yaw: -0.6 }], [r * 0.8, { sx: 12.5, sy: 8, sz: 7, sa: 1.32, sb: 0, sr: PI, lg: 8, ry: 1.6, cB: -0.16, sB: -0.05, hB: 0.1, fRp: 0.4, fLp: 0.4, fRy: 0.6, fLy: 0.6, glow: 0.7 }],
      [r - 0.012, { sa: 1.42, sy: 9, ry: 2 }], [r + 0.03, { sx: 14.5, sy: 3, sz: 6, sa: -0.5, sb: 0, lg: 7, ry: -9, rx: 3, cB: 0.2, sB: 0.1, pB: 0.06, hB: -0.3, fRx: 11, fRy: 0, fRp: 0, fLx: -10, fLy: 0.6, fLp: 0.8, trail: 1, glow: 1 }],
      [r + 0.075, { ry: -10.2, sy: 2.2, cB: 0.27, sa: -0.55, trail: 0, glow: 1 }], [r + 0.15, { ry: -9.2, sy: 3.2, cB: 0.2, sa: -0.5, glow: 0.7 }], [d - 0.09, { ry: -6, sy: 2, sx: 13, sa: -0.5, sb: 0.3, cB: 0.16, glow: 0.3, grip: 1 }], ...home(d - 0.04, d, PI)], { trail: [[r - 0.01, r + 0.04]] }); }
  /* the ultimate (beats in ULT[1].b: the sky opens 0.5, the ring 0.72, the great one drops 1.22 and falls 1.42): the hammer raised to the sky, the shield thrust up after it,
     both hands hauled back overhead as the great one drops, arched under it, and down with it */
  { const k = 1.4;
    C.burst = seq(2.2, [[0, Object.assign({ G: 1 }, CARRY_SW)], [0.14, { sx: 8, sy: -8, sz: 14.5, sa: -0.3, sb: 1.0, ry: -2.6, cB: 0.16, yaw: -0.7 }], [0.34, { sx: 13.5, sy: 7, sz: 10, sa: 1.3, sb: 0, ry: 1.2, rx: 1, cB: -0.14, sB: -0.05, hB: 0.14, yaw: -0.7, fRp: 0.3, fLp: 0.3, glow: 1 }], [0.5, { sa: 1.36, sy: 7.6, ry: 1.5 }],
      [0.62, { shx: 12, shy: 6, shz: -3, shyaw: 0.6, shp: -0.55, shr: 0, sg: 1, cB: -0.2, ry: 1.8 }], [0.72, { shy: 8, shp: -0.62 }], [1.0, { shy: 7.4, sa: 1.32, ry: 1.4 }],
      [1.1, { sx: 0, sy: 20, sz: 11, sa: 1.7, sg: 0.4, shx: 15, shy: -4, shp: -0.06, shyaw: 0.9, yaw: -0.8, cT: -0.1 }], [1.22, Object.assign({}, HV[2], { glow: 1 })], [1.33, { sa: 2.9, cB: -0.36, ry: 2.8 }],
      ...ARC(1.33, 1.42, { ry: 2 }, { ry: 0.5, fRx: 10 }), [1.42, Object.assign({}, SLAM(k), { trail: 1, glow: 1 })], [1.47, { sy: -12.6, ry: -9, cB: 0.54, hB: -0.42, sa: -0.57, trail: 0.2 }], [1.58, { sy: -10.8, ry: -7.4, cB: 0.45, hB: -0.36, sa: -0.5, trail: 0 }],
      [1.95, { sy: -10, ry: -6.8, cB: 0.4, glow: 0.5 }], [2.08, { sy: -6, ry: -3, cB: 0.2, glow: 0.2 }], ...home(2.14, 2.2, 0)], { trail: [[1.35, 1.45]], live: 1.3 }); }
})();
