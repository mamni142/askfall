/* ---------- Askfall: the paladin's attack clips for his 3D figure (js/hero3d_pal.js). Loaded after it; fills P3D_CLIPS only; does nothing if that table is missing. ----------
   Clip names: 'atk' + h.combo (the move numbers of MOVES[1].l in js/hero.js, patk):
     1 oath stroke · 2 backhand return · 3 shield bash · 4 lifting blow · 5 bell stroke        (the chain of five; each begins where the one before it ended)
     6 sunward blow (up) · 14 low sweep (down) · 15 shield charge (away, then toward) · 8 rising from the roll · 9 launcher · 10 ground slam · 11 running blow · 12 air blow
     heavySwing_h0 crush · heavySwing_h1 wide sweep · heavySwing_h2 quake blow          (7 hammerfall and 13 hammer drop are left to the rig: they are posed from the fall)
   The clips are not drawn by hand here: they are BUILT from the same key-pose tables the old 2D figure and the hit test use (PKF, PHK in js/hero.js), so the three always agree in
   time and line. A key of those tables is a side view (hammer angle, hand, shield hand, lean, crouch, feet, head, twist, both hands, near-side pass); conv() turns it into a
   whole rig pose. Times follow the move table: the head travels between M.act[0] and M.act[1], the last key sits on M.d. Render-only: nothing is written to the hero. */
(function () {
  if (typeof P3D_CLIPS === 'undefined' || typeof MOVES === 'undefined' || typeof PKF === 'undefined') return;
  const PI = Math.PI, C = P3D_CLIPS, cl = (v, a, b) => v < a ? a : v > b ? b : v;
  /* one side-view key -> one rig pose. q: [t, ang | turn, hx, hy, lean, by, f1x, f2x, f1l, f2l, hdy, tw, ox, oy, two, near]. Chest base stands 29.8 above the feet; the old figure's
     shoulder is at (lean - 2, 30 - by) above them. flat: the second number is the turn of a level sweep (0 ahead, PI/2 the near side, PI behind) */
  function conv(q, flat, o) { const lean = q[4], by = q[5], tw = q[11], two = q[14] > 0.5, ns = q[15] || 0, a = flat ? 0 : q[1];
    const P = { rx: lean * 0.35, ry: -by * 0.75, yaw: -0.85 + tw * 0.5, pB: lean * 0.012, pT: tw * 0.2, cB: lean * 0.03, cT: tw * 0.4, hT: -tw * 0.45, hB: q[10] * 0.07,
      fLx: q[6], fLy: q[8], fLp: q[8] > 1 ? 0.4 : 0, fRx: q[7], fRy: q[9], fRp: q[9] > 1 ? -0.2 : 0,
      sx: cl(q[2] - lean * 0.65, -12, 13), sy: cl(-q[3] - 29.8 + by * 0.75, -12, 16), sz: flat ? 6 : 9 - 3 * (two ? 1 : 0) + 4 * ns * Math.max(0, Math.sin(a)),
      sa: flat ? 0.06 : -a, sb: flat ? q[1] : ns * 0.5 * Math.max(0, Math.sin(a)), sr: 0, grip: two ? 2 : 1, lg: 9,
      shx: cl(q[12] - lean * 0.65 + 4.5, -6, 22), shy: cl(-q[13] - 31 + by * 0.75, -14, 10), shz: -1.5, shyaw: 0.9, shp: -0.06, shr: 0.08, shm: 0, plant: 0, sg: 0, trail: 0, glow: 0 };
    return o ? Object.assign(P, o) : P; }
  /* a clip from a key table. kq: the table's time scale (a move that reuses another's keys at a different length); hit: [t0, t1] the head travels (trail, glow, a firmer ease) */
  function build(K, d, hit, flat, kq, each) { const keys = K.map((q, i) => { const t = q[0] / (kq || 1), on = t > hit[0] + 0.001 && t <= hit[1] + 0.07, o = each ? each(q, i, t) : null, pose = conv(q, flat, o);
      if (on) { pose.trail = t <= hit[1] + 0.005 ? 1 : 0.4; pose.glow = t <= hit[1] + 0.005 ? 0.6 : 0.2; }
      return { t: Math.min(t, d), pose, ease: i === 0 ? undefined : t <= hit[0] + 0.001 ? 'out' : t <= hit[1] + 0.005 ? 'snap' : i === K.length - 1 ? 'back' : 'out' }; });
    return { dur: d, keys, trail: [[Math.max(0, hit[0] - 0.02), hit[1] + 0.04]] }; }
  const L = MOVES[1].l;
  for (let id = 1; id < L.length; id++) { const M = L[id]; if (!M || !M.K) continue; const shd = M.ty === 'shd';
    C['atk' + id] = build(M.K, M.d, M.act, M.ty === 'flat', M.kq, shd ? (q, i, t) => (t > M.act[0] && t <= M.act[1] + 0.06 ? { shyaw: 0, shp: 0, shr: 0, sg: 1, shz: 2 } : { shyaw: 0.5 }) :
      id === 5 || id === 10 ? (q, i, t) => ({ lg: t < M.act[0] + 0.001 ? 14 : 7 }) : null); }
  /* the charged blows: clip time = h.t - h.rel; the head lands at C.sw */
  if (typeof PHK !== 'undefined') { const H = MOVES[1].h; for (let lv = 0; lv < 3; lv++) C['heavySwing_h' + lv] = build(PHK[lv], H.rec[lv], [0.02, H.sw], lv === 1, 1, q => ({ lg: q[0] < H.sw ? 14 : 7 })); }
  /* the skills and the ultimate, from the same tables as the 2D figure (PSK, PSKT, PUK): kast = wound back over the shoulder, thrown overhand (the hammer leaves at PSKT.kast[0]); vigd = lifted in both
     hands and driven head first into the ground on one knee; burst = raised, planted, the shield thrust at the sky (sg), hauled overhead, arched back, down with the great one */
  if (typeof PSK !== 'undefined') { C.kast = build(PSK.kast, PSKT.kast[1], [0.1, PSKT.kast[0]], false, 1); C.vigd = build(PSK.vigd, PSKT.vigd[1], [0.09, PSKT.vigd[0]], false, 1, q => ({ lg: q[0] < 0.1 ? 14 : 6 }));
    C.burst = build(PUK, 2.2, [1.34, 1.42], false, 1, q => (q[0] > 0.68 && q[0] < 1 ? { shyaw: 0.4, shp: -0.5, sg: 1 } : { lg: q[0] > 1.36 ? 7 : 14 })); }
  /* the hold while a heavy charges: a stage for each level (h.cl): overhead · coiled round with the hammer level behind him · arched back under it on his toes */
  { const st = [[0, -1.72, 3, -43, -2, -2, -8, 7, 0, 0, -1, 0, 0, 0, 1, 0], [0, -3.38, -9, -26, 3, 4, -8, 8, 0, 0, 1, -1, 0, 0, 1, 0], [0, -2.6, -2, -45, -5, -3, -7, 6, 0, 0, -2, -1, 0, 0, 1, 0]].map(q => conv(q, false, { lg: 14, glow: 0.5 }));
    C.heavy = { dur: 1.4, keys: [{ t: 0, pose: conv(PKF.c1[0], false) }, { t: 0.3, pose: st[0], ease: 'out' }, { t: 1.4, pose: st[0] }],
      fn: function (h, t, P, I) { const lv = h.cl || 0; if (!lv || !I) return; const S = st[lv]; for (const k in S) if (I[k] != null && k !== 'grip') P[I[k]] = S[k]; } }; }
})();
