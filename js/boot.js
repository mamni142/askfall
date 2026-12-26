T = ACTS[1]; L = T.len; buildAct(1); heroes = [mkHero(0)]; H0 = heroes[0]; H0.x = -200; camX = 300; // the cathedral glows behind the title
requestAnimationFrame(frame);
window.__g = { get H() { return H0; }, get ens() { return ens; }, get heroes() { return heroes; }, get props() { return props; }, get plats() { return plats; }, get traps() { return traps; }, set twoP(v) { twoP = v; }, get T() { return T; }, startAct, get state() { return state; } };
/* per-actor hit stop: js/game.js holds a struck enemy (e.hsT > 0, state 'hurt') in its own update; the creature and boss updates that wrap it
   know nothing of that, so whatever they moved on a held enemy this frame is put back here. A fresh blow in the same frame (e.hitN) is left alone. */
{ const u9 = update; update = function (dt) { let F = null; try { for (const e of ens) if (e && e.hsT > 0 && !e.dead && e.st === 'hurt') (F || (F = [])).push(e, e.x, e.y, e.vx, e.vy, e.t, e.hitN | 0); } catch (x) { }
    const r = u9.apply(this, arguments); if (F) for (let i = 0; i < F.length; i += 7) { const e = F[i]; if (!e.dead && e.st === 'hurt' && (e.hitN | 0) === F[i + 6]) { e.x = F[i + 1]; e.y = F[i + 2]; e.vx = F[i + 3]; e.vy = F[i + 4]; e.t = F[i + 5]; } } return r; }; }
/* hi-res: before a frame is drawn the canvas takes the size this frame wants (js/game.js hiresWant); the F3 label is drawn last */
{ const r8 = render; render = function () { try { hiresApply(hiresWant()); } catch (e) { } const r = r8.apply(this, arguments);
    if (HIRES_LAB) { if (performance.now() >= HIRES_LABT) HIRES_LAB = ''; else if (typeof hfText === 'function' && typeof HF5 !== 'undefined') try { const og = g; g = main; main.save(); main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = 1; main.globalCompositeOperation = 'source-over'; const w = hfW(HF5, HIRES_LAB) + 12, x = (W - w) >> 1; main.fillStyle = '#050308'; main.fillRect(x, 58, w, 15); main.fillStyle = '#c8963c'; main.fillRect(x, 58, w, 1); main.fillRect(x, 72, w, 1); hfText(HF5, HIRES_LAB, W >> 1, 62, '#ffe6a0', 1, 3); main.restore(); g = og; } catch (e) { } }
    return r; }; }
