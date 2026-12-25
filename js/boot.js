T = ACTS[1]; L = T.len; buildAct(1); heroes = [mkHero(0)]; H0 = heroes[0]; H0.x = -200; camX = 300; // the cathedral glows behind the title
requestAnimationFrame(frame);
window.__g = { get H() { return H0; }, get ens() { return ens; }, get heroes() { return heroes; }, get props() { return props; }, get plats() { return plats; }, get traps() { return traps; }, set twoP(v) { twoP = v; }, get T() { return T; }, startAct, get state() { return state; } };
