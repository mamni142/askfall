/* ---------- Askfall: the warrior's attack clips for the 3D figure (js/hero3d.js). Loaded after js/hero3d.js; fills W3D_CLIPS only. ----------
   Clip names are 'atk' + h.combo, the move numbers of MOVES[0].l in js/hero.js:
     1 shoulder cut · 2 rising return · 3 girdle sweep · 4 furrow cut · 5 gravestroke          (the chain of five; each begins where the one before it ended)
     6 skyward cut (up held) · 14 reaping sweep (down held) · 15 long thrust (away, then toward)
     8 rising from the roll · 9 launcher · 10 ground slam · 11 running sweep · 12 air slash · 13 falling wheel      (7, the plunge, is left to hero3d.js)
   Times follow the move table: the blade crosses between M.act[0] and M.act[1], and the last key sits on M.d.
   Rules every pose here keeps, so the figure reads from the side: the face is never behind the hands (raised hands are either behind the head or out in front of it),
   the hands end a cut in front of the body on the viewer's side, the chest never turns its back, and a cut that ends in the ground sets 'plant'.
   Every pose is written out whole (a key does not inherit from its neighbour in the rig). Blade angles are plain numbers; W3D_ATK.cont at the end keeps sa, sb, yaw and
   tilt of every clip within half a turn of what was last shown. Render-only: it writes h._w3c (skipped by the net code) and nothing else. */
(function () {
  if (typeof W3D_CLIPS === 'undefined') return;
  const PI = Math.PI, C = W3D_CLIPS, K = (t, pose, ease) => ease ? { t, pose, ease } : { t, pose };
  /* --- shared poses --- */
  // the wind-up behind the head: both fists above the near shoulder guard, behind the helm, the blade laid back
  const WB = { rx: -1.5, ry: 0.6, yaw: -0.7, pT: -0.15, cT: -0.35, cB: -0.12, hT: 0.35, fRx: 3, fRy: 2.4, fRp: -0.2, fLx: -6, sx: -8, sy: 12.5, sz: 5, sa: 2.55, sb: 0.25, sr: 0.3, grip: 2 };
  // the chain's joints: the pose each strike ends in and the next begins in
  const S1 = { rx: 2, ry: -2.6, yaw: -0.42, pB: 0.08, pT: 0.1, cB: 0.2, cT: 0.18, hT: 0.05, fRx: 10, fLx: -8, fLp: 0.3, sx: 10, sy: -4.5, sz: 3, sa: -0.36, sb: -0.1, sr: 0.25, grip: 2 };
  const S2 = { rx: 0, ry: 0.4, yaw: -0.32, cT: -0.04, cB: -0.06, hT: 0.12, fLx: -4, fRx: 8, sx: 12, sy: 6, sz: 4, sa: 1.65, sb: 0.1, sr: 0.3, grip: 2 };
  const S3 = { rx: 2, ry: -2.2, yaw: -0.15, pT: 0.2, cT: 0.35, cB: 0.1, hT: -0.25, fLx: -7, fRx: 9, sx: 11, sy: -3, sz: 3, sa: 3.04, sb: -3.9, sr: 0.5, grip: 2 };
  const S4 = { rx: 0, ry: 0.8, yaw: -0.35, cT: -0.05, cB: -0.08, hT: 0.12, fLx: -5, fRx: 6, sx: 12, sy: 6, sz: 4, sa: 7.93, sb: -6.283, sr: 0.25, grip: 2 };
  const S4n = { ...S4, sa: 7.93 - PI * 2, sb: 0 };

  /* 1 shoulder cut: the blade goes back behind the head, the front foot steps, and it falls in a diagonal to low in front */
  { const ant = { ...WB }, hip = { ...WB, pT: 0.1, yaw: -0.6, fRx: 7, fRy: 1.2, sa: 2.7, sx: -7 },
      hit = { rx: 3, ry: -3.2, yaw: -0.4, pB: 0.1, pT: 0.15, sB: 0.12, cB: 0.28, cT: 0.25, hB: 0.05, fRx: 11, fLx: -8, fLp: 0.5, sx: 10.5, sy: -4.5, sz: 3, sa: -0.42, sb: -0.12, sr: 0.25, grip: 2, trail: 1, glow: 0.6 },
      ov = { ...hit, ry: -4.1, cB: 0.34, sa: -0.48, sy: -5.2, trail: 0.4, glow: 0.2 };
    C.atk1 = { dur: 0.34, keys: [K(0, { grip: 2 }), K(0.066, ant, 'out'), K(0.083, hip, 'in'), K(0.15, hit, 'snap'), K(0.2, ov, 'out'), K(0.34, S1, 'back')], trail: [[0.08, 0.18]] }; }

  /* 2 rising return: he sinks over the low blade, then drives it up the front, low to high, drawing the rear foot in under him */
  { const ant = { ...S1, ry: -5.5, pB: 0.16, cB: 0.34, hB: 0.12, sx: 7, sy: -7, sa: -0.62 },
      hit = { rx: 1.5, ry: 1.0, yaw: -0.3, cB: -0.12, sB: -0.05, hT: 0.1, hB: -0.12, fLx: -2, fLy: 0.6, fLp: 0.4, fRx: 9, sx: 12.5, sy: 6, sz: 4, sa: 1.5, sb: 0.1, sr: 0.3, grip: 2, trail: 1, glow: 0.6 },
      ov = { ...hit, rx: 0.5, cB: -0.18, sa: 1.8, sy: 7, trail: 0.4, glow: 0.2 };
    C.atk2 = { dur: 0.36, keys: [K(0, S1), K(0.07, ant, 'io'), K(0.155, hit, 'io'), K(0.22, ov, 'out'), K(0.36, S2, 'back')], trail: [[0.08, 0.19]] }; }

  /* level sweeps (3 girdle, 11 running, 12 in the air, 14 reaping): the blade tips back off the near shoulder, comes round level past the viewer and across the front,
     and stops out ahead of him, a little to the far side; the hips unwind under it. o: what differs (height of the hands, crouch, legs) */
  const sweep = (from, o, T) => { const lo = o.lo || 0, air = o.air ? { fLx: -3, fLy: 7, fLp: 0.6, fRx: 4, fRy: 9, fRp: 0.5 } : null, B = { sr: 0.5, grip: 2 },
      ant = { rx: -1, ry: -1.5 - lo * 7.5, yaw: -0.8, pT: -0.25, cT: -0.45, cB: 0.05 + lo * 0.3 + (o.lean || 0), pB: lo * 0.2, hT: 0.6, fLx: -7 - lo * 2, fRx: 7 + lo * 2, sx: -6, sy: 3.5 - lo * 6, sz: 12 + (o.out || 0), sb: -0.39, sa: 2.8 + lo * 0.12, ...B, ...air },
      hit = { rx: 2, ry: -2 - lo * 7.5, yaw: -0.25, pT: 0.18, cT: 0.28, cB: 0.12 + lo * 0.3 + (o.lean || 0), pB: lo * 0.2, hT: -0.15, fLx: -8 - lo * 2, fLp: 0.6, fRx: 10 + lo * 2, sx: 11 + (o.out || 0) * 0.5, sy: -2.5 - lo * 5, sz: 3.5, sb: -3.45, sa: 3.26 + lo * 0.12, ...B, ...air, trail: 1, glow: 0.6 },
      fol = { ...S3, ry: S3.ry - lo * 6, cB: S3.cB + lo * 0.25, pB: lo * 0.15, sy: S3.sy - lo * 4, sa: S3.sa + lo * 0.12, ...air, trail: 0.3 }, end = { ...fol, trail: 0 };
    return { dur: T[4], keys: [K(0, from), K(T[0] - 0.02, ant, 'out'), K(T[0], { ...ant, pT: -0.05, yaw: -0.7 }, 'in'), K(T[1], hit, 'snap'), K(T[2], fol, 'out'), K(T[4], end, 'io')], trail: [[T[0] - 0.01, T[1] + 0.06]] }; };
  C.atk3 = sweep(S2, {}, [0.1, 0.183, 0.3, 0, 0.4]);
  C.atk11 = sweep({ grip: 2 }, { lean: 0.15, out: 2 }, [0.1, 0.183, 0.3, 0, 0.4]);
  C.atk12 = sweep({ grip: 2 }, { air: 1 }, [0.083, 0.167, 0.27, 0, 0.34]);
  C.atk14 = sweep({ grip: 2 }, { lo: 1 }, [0.1, 0.167, 0.28, 0, 0.38]);

  /* 4 furrow cut: the sweep runs on round behind him and the point drops into the dirt at his back; it is dragged forward through the ground and ripped up the front, and he rises with it */
  { const ant = { rx: -1, ry: -5, yaw: -0.55, pB: 0.15, pT: -0.1, cT: -0.25, cB: 0.28, hT: 0.3, hB: 0.1, fLx: -9, fRx: 9, sx: -6, sy: -8, sz: 9, sa: 3.5, sb: -6.4, sr: 0.3, grip: 2 },
      hit = { rx: 1, ry: 1.5, yaw: -0.3, cB: -0.14, sB: -0.05, hT: 0.1, hB: -0.15, fLx: -5, fRx: 6, fRy: 1.5, fRp: -0.3, sx: 12.5, sy: 6, sz: 4, sa: 1.59, sb: -9.425, sr: 3.39, grip: 2, trail: 1, glow: 0.7 },   // written the other way round (sa -> PI - sa, sb + PI, sr + PI): the blade comes round on the viewer's side and up, never under the floor
      ov = { ...hit, sa: 1.34, sy: 7, cB: -0.2, fRy: 2.5, trail: 0.4, glow: 0.2 };
    C.atk4 = { dur: 0.42, keys: [K(0, S3), K(0.09, ant, 'io'), K(0.2, hit, 'io'), K(0.26, ov, 'out'), K(0.42, { ...S4, sa: Math.PI - 1.65, sb: -9.425, sr: (S4.sr || 0) + Math.PI }, 'back')], trail: [[0.11, 0.22]] }; }

  /* 5 gravestroke (and 10, the ground slam, the same blow slower and deeper): a short hop with the blade hauled far back behind the head, then both hands bring it down into the ground, where it stands */
  const grave = (q, deep) => { const up = { rx: -1, ry: 4, yaw: -0.6, pB: -0.08, sB: -0.08, cB: -0.22, cT: -0.3, hB: -0.15, hT: 0.3, fLx: -4, fLy: 6, fLp: 0.5, fRx: 4, fRy: 8, fRp: 0.4, sx: -9, sy: 14.5, sz: 5, sa: 2.7, sb: 0.2, sr: 0.2, grip: 2, glow: 0.3 },
      apex = { ...up, ry: 8, cB: -0.3, fLy: 10, fRy: 12, sa: 3.0, sx: -9.5, glow: 0.6 },
      hit = { rx: 4, ry: -8 - deep, yaw: -0.4, pB: 0.3, sB: 0.2, cB: 0.3 + deep * 0.03, cT: 0.1, hB: -0.05, fLx: -10, fLp: 0.6, fRx: 12, sx: 11, sy: -5, sz: 0.5, sa: -0.75, sb: 0, sr: 0.15, grip: 2, trail: 1, glow: 1, plant: 1 },
      ov = { ...hit, ry: hit.ry - 1, cB: hit.cB + 0.07, sa: -0.8, trail: 0.3, glow: 0.6 }, hold = { ...hit, ry: hit.ry + 2.5, cB: hit.cB - 0.12, hB: 0.08, sx: 10, sy: -3.2, sa: -0.95, trail: 0, glow: 0.2, plant: 0.8 },
      end = { rx: 3, ry: -3.5, yaw: -0.4, pB: 0.12, cB: 0.2, fLx: -8, fRx: 9, sx: 10, sy: -4, sz: 3, sa: -0.5, sb: 0, sr: 0.2, grip: 2, plant: 0.3 };
    return { dur: 0.62 * q, keys: [K(0, S4n), K(0.11 * q, up, 'out'), K(0.185 * q, apex, 'out'), K(0.2 * q, apex), K(0.267 * q, hit, 'snap'), K(0.32 * q, ov, 'out'), K(0.52 * q, hold, 'io'), K(0.62 * q, end, 'io')], trail: [[0.195 * q, 0.3 * q]] }; };
  C.atk5 = grave(1, 0); C.atk10 = grave(0.66 / 0.62, 2);

  /* 6 skyward cut (8 out of the roll, 9 the launcher): a deep crouch over the blade laid low in front, then the whole body uncoils and the cut goes straight up the front */
  const sky = q => { const ant = { ry: -6.5, yaw: -0.4, pB: 0.2, cB: 0.35, cT: 0.2, hB: -0.1, fLx: -9, fRx: 8, sx: 8, sy: -6.5, sz: 4, sa: -0.5, sb: -0.1, sr: 0.2, grip: 2 },
      hit = { rx: 0, ry: 1.6, yaw: -0.3, pB: -0.08, cB: -0.24, hB: -0.25, hT: 0.1, fLx: -5, fLy: 0.8, fLp: 0.6, fRx: 5, fRy: 0.4, fRp: 0.5, sx: 12, sy: 7.5, sz: 4, sa: 1.55, sb: 0.1, sr: 0.2, grip: 2, trail: 1, glow: 0.7 },
      ov = { ...hit, ry: 1.2, sa: 1.8, sy: 8.5, trail: 0.4, glow: 0.2 }, end = { ry: 1, yaw: -0.4, cB: -0.06, cT: -0.05, sx: 11.5, sy: 6, sz: 4, sa: 1.65, sb: 0.1, sr: 0.3, grip: 2 };
    return { dur: 0.38 * q, keys: [K(0, { grip: 2 }), K(0.066 * q, ant, 'out'), K(0.083 * q, ant), K(0.15 * q, hit, 'snap'), K(0.21 * q, ov, 'out'), K(0.38 * q, end, 'back')], trail: [[0.08 * q, 0.19 * q]], fn(h, t, P, I) { if (!h.onG) { const k = Math.min(1, t / (0.12 * q)); P[I.fLx] = -4; P[I.fLy] = 2 + 5 * k; P[I.fLp] = 0.6; P[I.fRx] = 4; P[I.fRy] = 3 + 7 * k; P[I.fRp] = 0.5; P[I.ry] = Math.max(P[I.ry], -2); } } }; };
  C.atk6 = sky(1); C.atk8 = sky(1); C.atk9 = sky(0.42 / 0.38);

  /* 13 falling wheel: knees up, the blade held out ahead, one whole turn forward round his own middle while he drops; on the ground the blade stands in it */
  { const tuck = { pvx: 0, pvy: 24, pB: 0.2, cB: 0.3, hB: 0.1, fLx: -2, fLy: 8, fLp: 0.6, fRx: 3, fRy: 10, fRp: 0.5, sx: 10, sy: 0.5, sz: 3, sa: 0.55, sb: 0, sr: 0.15, grip: 2 };
    C.atk13 = { dur: 0.44, keys: [K(0, { grip: 2 }), K(0.08, { ...tuck, tilt: 0.2 }, 'out'), K(0.1, { ...tuck, tilt: 0.2 }), K(0.3, { ...tuck, tilt: -PI * 2, trail: 1, glow: 0.6 }, 'io'), K(0.44, { ...tuck, tilt: -PI * 2, fLy: 3, fRy: 4, fLx: -5, fRx: 5, sa: -0.5, sy: -3, cB: 0.15 }, 'out')], trail: [[0.1, 0.32]], fn(h, t, P, I) { if (h.onG) { const o = { tilt: -PI * 2, rx: 3, ry: -8, pB: 0.3, sB: 0.2, cB: 0.3, hB: -0.05, yaw: -0.4, fLx: -10, fLy: 0, fLp: 0.6, fRx: 12, fRy: 0, fRp: 0, sx: 11, sy: -5, sz: 0.5, sa: -0.75, sb: 0, sr: 0.15, trail: 0, glow: 0.4, plant: 1 }; for (const k in o) P[I[k]] = o[k]; } } }; }

  /* 15 long thrust: the hands drawn back low past the rear hip with the blade level, then a full lunge behind the point */
  { const ant = { rx: -5, ry: -3.5, yaw: -0.75, pT: -0.25, cT: -0.4, cB: -0.04, pB: 0.05, hT: 0.6, fLx: -8, fRx: 0.5, fRy: 2.2, fRp: -0.2, sx: -5, sy: -9, sz: 9.5, sa: 0.1, sb: 0.06, sr: 0.3, grip: 2 },
      hit = { rx: 8, ry: -4, yaw: -0.3, pT: 0.15, cT: 0.25, cB: 0.36, hT: -0.1, fLx: -11, fLp: 0.6, fRx: 15.5, sx: 15, sy: -1, sz: 3, sa: 0, sb: 0, sr: 0.3, grip: 2, trail: 1, glow: 0.7, ext: 7 },
      end = { rx: 2, ry: -1.5, yaw: -0.4, cB: 0.12, cT: 0.1, fLx: -8, fRx: 9, sx: 10, sy: -2, sz: 3, sa: 0.25, sb: 0, sr: 0.3, grip: 2 };
    C.atk15 = { dur: 0.4, keys: [K(0, { grip: 2 }), K(0.07, ant, 'out'), K(0.133, { ...ant, rx: -5.5, sx: -6 }), K(0.2, hit, 'snap'), K(0.27, { ...hit, rx: 7.2, trail: 0.2, glow: 0.2 }, 'out'), K(0.4, end, 'io')], trail: [[0.13, 0.22]] }; }

  /* the charged blow, one cut for each level (h.atkVar 'h0' 'h1' 'h2' after the release; the hit lands at 0.13):
     h0 headsman's cleave, overhead and down in front · h1 wide reap, a level sweep right round him · h2 sundering wheel, from the ground behind, over the head, into the ground */
  { const coil = { rx: -2, ry: -5, yaw: -0.6, pB: 0.15, pT: -0.1, cT: -0.3, cB: 0.3, hT: 0.3, fLx: -9, fRx: 9, sx: -6, sy: -8, sz: 9, sa: 3.53, sb: 0, sr: 0.2, grip: 2, glow: 0.8 },
      top = { rx: 0, ry: 2, yaw: -0.6, pB: -0.05, cB: -0.25, cT: -0.3, hB: -0.15, hT: 0.3, fLx: -6, fRx: 7, fRy: 2, fRp: -0.2, sx: -9, sy: 14.5, sz: 5, sa: 2.3, sb: 0.1, sr: 0.2, grip: 2, glow: 1 },
      hit = d => ({ rx: 5, ry: -8 - d, yaw: -0.4, pB: 0.3, sB: 0.2, cB: 0.32, cT: 0.1, hB: -0.05, fLx: -11, fLp: 0.6, fRx: 13, sx: 11, sy: -5, sz: 0.5, sa: -0.78, sb: 0, sr: 0.15, grip: 2, trail: 1, glow: 1, plant: 1 }),
      tail = (H, dur) => [K(0.18, { ...H, ry: H.ry - 1, cB: H.cB + 0.06, sa: H.sa - 0.05, trail: 0.3, glow: 0.6 }, 'out'), K(dur - 0.14, { ...H, ry: H.ry + 1, trail: 0, glow: 0.2 }, 'io'), K(dur, { rx: 3, ry: -3.5, yaw: -0.4, pB: 0.12, cB: 0.2, fLx: -8, fRx: 9, sx: 10, sy: -4, sz: 3, sa: -0.5, sb: 0, sr: 0.2, grip: 2, plant: 0.3 }, 'io')];
    C.heavySwing_h0 = { dur: 0.45, keys: [K(0, coil), K(0.055, top, 'out'), K(0.13, hit(0), 'snap'), ...tail(hit(0), 0.45)], trail: [[0.04, 0.17]] };
    C.heavySwing_h2 = { dur: 0.58, keys: [K(0, { ...coil, rx: -3, ry: -8, yaw: -0.74, cT: -0.46, cB: 0.36, sx: -8, sy: 3, sz: 8, sa: 2.55, sb: 0.1 }), K(0.06, { ...top, ry: 6, fLy: 5, fRy: 7, fLp: 0.5, fRp: 0.4, sa: 2.0 }, 'in'), K(0.13, { ...hit(3), ext: 18 }, 'snap'), ...tail(hit(3), 0.58)], trail: [[0.0, 0.2]] };
    C.heavySwing_h1 = { dur: 0.5, keys: [K(0, { grip: 2 })], fn(h, t, P, I) { if (typeof reapAt !== 'function') return; const E = u => u * u * (3 - 2 * u), cl = (v, a, b) => Math.max(a, Math.min(b, v)), th = t < 0.13 ? 2.9 - 3.4 * E(cl(t / 0.13, 0, 1)) : -0.5 - 2.3 * (1 - (1 - cl((t - 0.13) / 0.22, 0, 1)) ** 2), q = reapAt(th), k = cl((2.9 - th) / 3.4, 0, 1), rc = E(cl((t - 0.38) / 0.12, 0, 1)), ry = -5.5 + 2.5 * rc,
        o = { rx: -1 + 4 * k, ry, yaw: -0.5 - (th - 0.6) * 0.45, pB: 0.14, sB: 0.1, cB: 0.26 - 0.1 * rc, pT: 0.25 - 0.5 * k, cT: 0.4 * (1 - k) - 0.2, hT: (th - 0.6) * 0.3, fLx: -9, fRx: 10, fLp: 0.4 * k, sa: q[1], sb: th, sr: 1.1, sx: 1 + Math.cos(th) * 7, sz: 1.5 + Math.sin(th) * 6, sy: 22 - (28 + ry) + 1, grip: 2, trail: t < 0.3 ? 1 : 0, glow: 1 - rc, ext: 15 * Math.min(1, k * 3) * (1 - rc) }; for (const n in o) P[I[n]] = o[n]; } }; }

  /* --- continuity of the turning channels across clips --- */
  const TURN = ['sa', 'sb', 'yaw', 'tilt'];
  const cont = (h, t, P, I) => { const m = h._w3c || (h._w3c = {}); for (const k of TURN) { const i = I[k]; if (i == null) continue; const last = m[k]; if (last != null) P[i] += PI * 2 * Math.round((last - P[i]) / (PI * 2)); m[k] = P[i]; } };
  for (const n in C) { const c = C[n]; if (!c || c._w3c) continue; const f0 = c.fn; c.fn = f0 ? (h, t, P, I) => { f0(h, t, P, I); cont(h, t, P, I); } : cont; c._w3c = 1; }
  if (typeof window !== 'undefined') window.W3D_ATK = { cont, S1, S2, S3, S4 };
})();
/* ---------- the two skills (w3datk round 2). Both are written as one-key clips whose fn lays the pose out from the same numbers the hit test uses (spinAng, virvAt, WDIVE in
   js/hero.js), so the blade on screen is where the blade that hits is. ---------- */
(function () {
  if (typeof W3D_CLIPS === 'undefined' || typeof spinAng !== 'function' || typeof virvAt !== 'function') return;
  const PI = Math.PI, C = W3D_CLIPS, { sin, cos, min, max, exp } = Math, cl = (v, a, b) => max(a, min(b, v)), ez = u => u * u * (3 - 2 * u), lerp = (a, b, u) => a + (b - a) * u;
  const set = (P, I, o) => { for (const k in o) if (I[k] != null) P[I[k]] = o[k]; }, mix = (P, I, o, u) => { for (const k in o) if (I[k] != null) P[I[k]] += (o[k] - P[I[k]]) * u; };
  /* VIRVELHUGG: coil, low pass, level pass, rising pass, the last turn falls into the ground ahead, planted stop */
  const PLANT = { rx: 4, ry: -8.5, pB: 0.3, sB: 0.2, cB: 0.42, cT: 0.2, cS: 0, pT: 0.1, hB: 0.15, hT: -0.1, fLx: -11, fLy: 0, fLp: 0.6, fRx: 13, fRy: 0, sx: 9.5, sy: -6.5, sz: 0.5, sa: -0.46, sr: 0.2, grip: 2 };
  C.virvel = { dur: 1.02, keys: [{ t: 0, pose: { grip: 2 } }], fn(h, t, P, I) { const V = VIRV, w = ez(min(1, t / V.coil)), sp = t >= V.coil ? 1 : 0, th = spinAng(t), q = virvAt(th), cr = q[2], lo = cl((cr - 3) / 6, 0, 1), fin = th > 14.14 ? ez(cl((th - 15.7) / 3.15, 0, 1)) : 0;
      if (t < V.end) { const k = sp ? 1 : w, ry = -cr * 0.9 * k - 1.5 * (1 - k) * w;
        set(P, I, { rx: 1.5 * sp, ry, yaw: -0.5 - (sp ? th + 0.55 : 0.9 * w + (th + 0) * 1), pB: 0.06 + 0.2 * lo * k, sB: 0.05 + 0.12 * lo * k, cB: (0.14 + 0.3 * lo - 0.3 * max(0, q[1])) * k, cT: sp ? 0.35 : -0.5 * w, pT: sp ? -0.1 : -0.25 * w, hT: sp ? -0.5 : 0.6 * w, hB: 0.1 * lo,
          fLx: -7 - 2 * lo, fRx: 7 + 2 * lo, fLy: max(0, sin(th)) * 2.5 * sp, fRy: max(0, -sin(th)) * 2.5 * sp, sa: q[1], sb: th, sr: 1.1, sx: 1 + cos(th) * 7, sz: 1.5 + sin(th) * 6, sy: lerp(-3.5, -q[0] - (28 + ry) + 2, k), grip: 2, trail: sp, glow: 0.25 + 0.6 * fin });
        if (fin > 0) { const o = { ...PLANT, yaw: -0.25 - PI * 6, sb: PI * 6 }; delete o.sa; delete o.sx; delete o.sy; delete o.sz; mix(P, I, o, fin * fin); P[I.sr] = lerp(1.1, 0.2, fin); } }
      else { const s = t - V.end, e = ez(cl((s - 0.1) / 0.12, 0, 1)), bo = exp(-s * 14) * cos(s * 28); set(P, I, { ...PLANT, yaw: -0.25 - PI * 6, sb: PI * 6 }); P[I.ry] += 3.5 * e - 1.2 * bo; P[I.cB] += 0.05 * bo - 0.2 * e; P[I.sa] += 0.06 * bo + 0.3 * e; P[I.sy] += 2.5 * e; P[I.sx] -= 1.5 * e; P[I.fRx] -= 3 * e; P[I.fLx] += 2 * e; P[I.trail] = s < 0.05 ? 1 : 0; P[I.glow] = 1 - e; } } };
  /* FALLHUGG: a rising cut off the ground, the blade wheels back over the head, a falling cleave in front, the landing (the idle state's own landing pose takes over there) */
  C.fall = { dur: 1.6, keys: [{ t: 0, pose: { grip: 2 } }], fn(h, t, P, I) { const D = WDIVE; let a, o;
      if (h.vy <= 20 && !(h.onG && t > 0.12)) { const e = ez(cl((t - 0.04) / 0.12, 0, 1)), w = ez(cl(t / 0.04, 0, 1)), tv = ez(cl((t - 0.16) / 0.1, 0, 1)); a = D[0].a0 + 0.15 * w * (1 - e) + (D[0].a1 - D[0].a0) * e - 0.3 * tv;
        o = { rx: -1 * e, ry: -5 * (1 - e) * w + 2 * e, yaw: -0.3 - 0.35 * e, pB: 0.2 * (1 - e) - 0.1 * e, sB: 0.1 * (1 - e) - 0.1 * e, cB: 0.35 * (1 - e) * w - 0.3 * e - 0.1 * tv, cT: 0.3 * (1 - e) - 0.35 * e, hB: -0.25 * e, hT: 0.2 * e, fLx: -7 + 3 * e, fLy: 6 * e + 3 * tv, fLp: 0.5 * e, fRx: 7 - 3 * e, fRy: 4 * e + 7 * tv, fRp: 0.5 * e, trail: e > 0 && e < 1 ? 1 : 0.3 * (1 - tv), glow: 0.5 }; }
      else { const e = ez(cl((h.vy - 20) / 200, 0, 1)); a = D[1].a0 + (D[1].a1 - D[1].a0) * e;
        o = { rx: 2 * e, ry: 2 - 5 * e, yaw: -0.65 + 0.4 * e, pB: -0.1 + 0.35 * e, sB: -0.1 + 0.3 * e, cB: -0.4 + 0.85 * e, cT: -0.35 + 0.5 * e, hB: -0.25 + 0.4 * e, hT: 0.2 - 0.3 * e, fLx: -3 - 7 * e, fLy: 9 - 3 * e, fLp: 0.5, fRx: 3 + 6 * e, fRy: 11 - 7 * e, fRp: 0.5 - 0.6 * e, trail: 1, glow: 0.5 + 0.5 * e }; }
      set(P, I, o); set(P, I, { sa: -a, sb: 0.12, sr: 0.1, sx: 2 + 7.5 * cos(a), sy: 5.5 - 8.5 * sin(a), sz: 3.5, grip: 2 }); } };
  /* ASKFALLETS DOM (the ultimate): five cuts on the five beats (0.66 0.78 0.9 1.02 1.14), then the blade driven into the floor on the sixth (1.4, the floor breaks).
     1 down across the front · 2 back up the same side · 3 a low level turn · 4 a second turn standing up into a tilted plane (same numbers as ultAt in js/hero.js) · 5 a rising cut that lifts him off the ground */
  { const k = (t, pose, ease) => ease ? { t, pose, ease } : { t, pose },
      chg = { rx: -2, ry: -5, yaw: -0.7, pB: 0.12, cB: 0.3, cT: -0.3, pT: -0.2, hT: 0.4, fLx: -9, fRx: 8, sx: -4, sy: -3, sz: 6.5, sa: 3.4, sb: 0.4, sr: 0.5, grip: 2, glow: 0.4 },
      up = { rx: 0, ry: 1, yaw: -0.3, cT: -0.1, cB: -0.1, fLx: -5, fRx: 5, sx: 3, sy: 12, sz: 4, sa: 1.57, sb: 0, sr: 0.3, grip: 2, glow: 1 },
      w1 = { ...up, yaw: -0.75, pT: -0.2, cT: -0.5, hT: 0.45, fRx: 3, fRy: 2.2, fLx: -6, sx: 0.5, sy: 10, sz: 6.5, sa: 2.6, sb: 0.5, sr: 0.35 },
      c1 = { rx: 3, ry: -3.6, yaw: -0.15, pB: 0.1, pT: 0.3, sB: 0.12, cB: 0.3, cT: 0.55, hT: -0.3, hB: 0.1, fRx: 11, fLx: -8, fLp: 0.5, sx: 9, sy: -6, sz: -2.5, sa: -0.42, sb: -0.45, sr: -0.3, grip: 2, trail: 1, glow: 1 },
      c2 = { rx: 1.5, ry: 1.4, yaw: -0.7, pT: -0.2, cT: -0.45, cB: -0.16, sB: -0.06, hT: 0.4, hB: -0.1, fLx: -2, fLy: 0.6, fLp: 0.4, fRx: 9, sx: 4.5, sy: 10.5, sz: 6, sa: 2.3, sb: 0.45, sr: 0.3, grip: 2, trail: 1, glow: 1 },
      tn = { rx: 1, ry: -5.5, yaw: -0.5, pB: 0.12, sB: 0.08, cB: 0.24, fLx: -8, fRx: 8, sx: 8, sy: -2, sz: 1.5, sa: 0, sb: 0, sr: 1.1, grip: 2, trail: 1, glow: 1 },
      lo = { rx: 2, ry: -5.5, yaw: -0.2, pB: 0.16, sB: 0.1, cB: 0.34, cT: 0.4, pT: 0.2, hB: 0.1, fLx: -9, fRx: 10, fLp: 0.3, sx: 8, sy: -7, sz: 1, sa: -0.45, sb: -0.2, sr: 0.2, grip: 2, glow: 1 },
      hop = { rx: 1, ry: 7, yaw: -0.45, cT: -0.35, cB: -0.16, pT: -0.15, hT: 0.25, hB: -0.15, fLx: -3, fLy: 5, fLp: 0.5, fRx: 4, fRy: 8, fRp: 0.3, sx: 4, sy: 12, sz: 5, sa: 1.75, sb: 0.2, sr: 0.3, grip: 2, trail: 1, glow: 1 },
      apx = { ...hop, ry: 10.5, yaw: -0.65, cT: -0.5, cB: -0.22, pT: -0.25, fLy: 8, fRy: 11, sx: 0.5, sy: 12.5, sz: 6, sa: 2.5, trail: 0.3 },
      drv = { rx: 3, ry: -7.5, yaw: -0.1, pB: 0.3, sB: 0.2, cB: 0.44, cT: 0.3, hB: 0.2, fLx: -10, fLp: 0.6, fRx: 12, sx: 8, sy: -1, sz: 0.5, sa: -1.1, sb: 0, sr: 0.1, grip: 2, trail: 1, glow: 1 };
    C.burst = { dur: 2.0, keys: [k(0, { grip: 2 }), k(0.14, chg, 'out'), k(0.34, { ...chg, ry: -5.6, cB: 0.34, glow: 0.8 }), k(0.4, up, 'snap'), k(0.6, { ...up, ry: 1.6, sy: 12.6 }), k(0.64, w1, 'out'), k(0.69, c1, 'snap'), k(0.76, { ...c1, ry: -4.4, cB: 0.36, sa: -0.48, trail: 0.4 }),
        k(0.81, c2, 'snap'), k(0.87, { ...c2, sa: 2.45, ry: 0.6, trail: 0.4 }), k(0.9, tn), k(1.11, tn), k(1.135, lo, 'out'), k(1.18, hop, 'snap'), k(1.3, apx, 'out'), k(1.36, { ...apx, sa: 2.6, ry: 10 }), k(1.41, drv, 'snap'), k(1.66, { ...drv, trail: 0 }), k(1.9, { ...drv, ry: -6, cB: 0.36, trail: 0, glow: 0.5 }, 'out'), k(2.0, { grip: 2 }, 'out')],
      fn(h, t, P, I) { if (t >= 0.87 && t < 1.11) { const u = (t - 0.87) / 0.24, sg = PI * 4 * u, th = 0.5 - sg, q = typeof ultAt === 'function' ? ultAt(th) : [-22, 0, 6], kk = (q[2] - 6) / -4, ry = -6 + 4.5 * kk;
          set(P, I, { rx: 1, ry, yaw: -0.5 - sg, tilt: 0, pB: 0.12 - 0.06 * kk, sB: 0.08, cB: 0.26 - 0.14 * kk, pT: 0, cT: 0.15, hT: 0.34, hB: 0, fLx: -8, fRx: 8, fLy: max(0, sin(sg)) * 2.5, fRy: max(0, -sin(sg)) * 2.5, fLp: 0, fRp: 0, sa: kk * (0.1 - 0.5 * cos(sg)), sb: sg, sr: 1.1, sx: 1 + cos(sg) * 7, sz: 1.5 + sin(sg) * 6, sy: -2.5 + 4.5 * kk, grip: 2, trail: 1, glow: 1 }); } } }; }
  if (typeof W3D_ATK !== 'undefined' && W3D_ATK.cont) for (const n of ['virvel', 'fall', 'burst']) { const c = C[n], f0 = c.fn; c.fn = (h, t, P, I) => { f0(h, t, P, I); W3D_ATK.cont(h, t, P, I); }; c._w3c = 1; }
})();
