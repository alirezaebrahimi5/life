// Fishing: cast into water, wait for a bite, then keep the green zone on the fish.
(function () {
  const T = G.TILE, A = G.art;
  const F = G.fishing = { state: null, hold: false };

  F.zoneAt = function (m, x, y) {
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) return null;
    return m.ground[y * m.w + x] === 'water' && m.fishZone ? m.fishZone : null;
  };
  const rodLvl = () => (G.S.tools && G.S.tools.rod) || 0;

  function pickFish(zone) {
    const season = G.SKEYS[G.S.season];
    const list = Object.keys(G.FISH).filter(id => G.FISH[id].where.includes(zone) && G.FISH[id].seasons.includes(season));
    if (!list.length) return 'bream';
    const w = list.map(id => 1 / (20 + G.FISH[id].diff) * (G.S.weather === 'rain' ? 1 + G.FISH[id].diff / 100 : 1));
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
    return list[0];
  }

  F.cast = function (m, x, y) {
    const zone = F.zoneAt(m, x, y);
    if (!zone) { G.ui.toast('Cast your rod into water.'); return; }
    if (!G.life.spend(4)) return;
    F.state = 'wait';
    F.zone = zone;
    F.bx = x * T + T / 2; F.by = y * T + T / 2;
    F.timer = Math.max(.8, 1.5 + Math.random() * 4 - rodLvl() * .6);
    F.t = 0;
    G.P.useT = .3;
    G.audio.sfx('swish');
  };

  F.cancel = function (msg) {
    if (!F.state) return;
    F.state = null;
    if (msg) G.ui.toast(msg);
  };

  // E / Space pressed while fishing
  F.press = function () {
    if (F.state === 'wait') { F.cancel('You reel in. Nothing yet.'); return; }
    if (F.state === 'bite') {
      const f = G.FISH[F.fish];
      F.state = 'game';
      F.size = Math.max(.14, .24 + rodLvl() * .06 - f.diff * .0012);
      F.zone0 = .1; F.zv = 0;
      F.pos = .5; F.target = .5; F.prog = .3;
      F.speed = .5 + f.diff / 100 * 1.8;
      G.audio.sfx('click');
    }
  };

  F.update = function (dt) {
    if (!F.state) return;
    F.t += dt;
    if (F.state === 'wait') {
      F.timer -= dt;
      if (F.timer <= 0) { F.state = 'bite'; F.timer = .95; F.fish = pickFish(F.zone); G.audio.sfx('bell'); }
    } else if (F.state === 'bite') {
      F.timer -= dt;
      if (F.timer <= 0) F.cancel('It got away… press E faster when you see “!”');
    } else if (F.state === 'game') {
      const f = G.FISH[F.fish];
      // player's green zone: hold to rise, release to fall
      F.zv += (F.hold ? 2.6 : -2.2) * dt;
      F.zv = Math.max(-1.4, Math.min(1.4, F.zv));
      F.zone0 += F.zv * dt;
      if (F.zone0 < 0) { F.zone0 = 0; F.zv *= -.3; }
      if (F.zone0 > 1 - F.size) { F.zone0 = 1 - F.size; F.zv *= -.3; }
      // fish movement depends on its personality
      const change = f.motion === 'dart' ? 1.2 : .7;
      if (Math.random() < dt * change * (.6 + f.diff / 50)) {
        F.target = f.motion === 'sinker' ? Math.random() * .6 : Math.random();
        if (f.motion === 'dart' && Math.random() < .3) F.pos += (F.target - F.pos) * .5;
      }
      F.pos += (F.target - F.pos) * Math.min(1, dt * F.speed * (f.motion === 'dart' ? 2.6 : 1.3));
      F.pos = Math.max(.03, Math.min(.97, F.pos));
      const inside = F.pos >= F.zone0 && F.pos <= F.zone0 + F.size;
      F.inside = inside;
      F.prog += (inside ? .34 : -(.2 + f.diff * .002)) * dt;
      if (F.prog >= 1) {
        F.state = null;
        G.give(F.fish, 1);
        G.S.stats.fish = (G.S.stats.fish || 0) + 1;
        G.fx.pop(G.P.x, G.P.y - 70, `Caught a ${f.name}!`, '#ffe58a');
        G.audio.sfx('discover');
        G.ui.refreshHotbar();
      } else if (F.prog <= 0) F.cancel(`The ${f.name} got away!`);
    }
  };

  // bobber & line in world space
  F.drawWorld = function (ctx) {
    if (!F.state) return;
    const P = G.P, bob = Math.sin(F.t * 4) * 2 + (F.state === 'bite' ? Math.sin(F.t * 30) * 3 : 0);
    ctx.beginPath();
    ctx.moveTo(P.x + (P.dir === 'left' ? -20 : 20), P.y - 60);
    ctx.quadraticCurveTo((P.x + F.bx) / 2, Math.min(P.y, F.by) - 50, F.bx, F.by + bob);
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.2; ctx.stroke();
    A.ellipse(ctx, F.bx, F.by + bob, 6, 6, { fill: '#e2554b', seed: 1, lw: 2 });
    A.dot(ctx, F.bx, F.by + bob - 3, 3, '#fff');
    if (F.state === 'bite') {
      A.rect(ctx, F.bx - 10, F.by - 52, 20, 30, { fill: '#f2c14e', r: 6, seed: 2 });
      A.signText(ctx, '!', F.bx, F.by - 37, 26, A.INK);
    }
  };

  // minigame panel in screen space
  F.drawScreen = function (ctx, W, H) {
    if (F.state !== 'game') return;
    const f = G.FISH[F.fish];
    const bh = Math.min(360, H * .55), bw = 56, x = W / 2 + 90, y = H / 2 - bh / 2;
    A.rect(ctx, x - 14, y - 40, bw + 64, bh + 60, { fill: '#fbf3e1', r: 16, seed: 5, lw: 3 });
    A.signText(ctx, f.name, x + bw / 2 + 18, y - 22, 18, A.INK);
    ctx.fillStyle = '#3f8fc0'; ctx.fillRect(x, y, bw, bh);
    const zy = y + bh * (1 - F.zone0 - F.size), zh = bh * F.size;
    ctx.fillStyle = F.inside ? 'rgba(124,193,87,.85)' : 'rgba(124,193,87,.55)';
    ctx.fillRect(x + 3, zy, bw - 6, zh);
    ctx.strokeStyle = '#4e8a2e'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, zy, bw - 6, zh);
    ctx.strokeStyle = A.INK; ctx.lineWidth = 3; ctx.strokeRect(x, y, bw, bh);
    const fy = y + bh * (1 - F.pos);
    ctx.drawImage(A.icon(F.fish), x + bw / 2 - 20, fy - 20, 40, 40);
    // progress meter
    const px = x + bw + 14;
    ctx.fillStyle = '#e6d6b8'; ctx.fillRect(px, y, 16, bh);
    const p = Math.max(0, Math.min(1, F.prog));
    ctx.fillStyle = p > .6 ? '#7cc157' : p > .3 ? '#f2c14e' : '#e2554b';
    ctx.fillRect(px, y + bh * (1 - p), 16, bh * p);
    ctx.strokeRect(px, y, 16, bh);
    A.signText(ctx, 'Hold E / Space', x + bw / 2 + 18, y + bh + 14, 14, '#8a7563');
  };
})();
