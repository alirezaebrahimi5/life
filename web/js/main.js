// Main loop: input, player movement between maps, camera and world rendering.
(function () {
  const T = G.TILE, A = G.art, W = G.world, PL = G.places;
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  let dpr = 1, zoom = 1, VW = 0, VH = 0, camX = 0, camY = 0;
  const P = G.P = { scene: 'farm', x: 4.5 * T, y: 5.7 * T, dir: 'down', moving: false, t: 0, useT: 0 };
  const SPEED = 3.6 * T;
  const keys = {};
  const mouse = { x: 0, y: 0, active: false, inside: false, down: false };
  let started = false, fade = 0;
  const particles = [], floaters = [], weatherFx = [];
  const PLACE_NAMES = { farm: 'Your Farm', rest: 'Hearth Kitchen', town: 'Town', beach: 'Beach', forest: 'Forest', mine: 'The Mine', home: 'Home' };
  const OUTDOOR = { farm: 1, town: 1, beach: 1, forest: 1 };

  // ---------- effects ----------
  G.fx = {
    pop(x, y, text, color) { floaters.push({ x, y, text, color: color || '#fff6e3', t: 1.6 }); },
    burst(x, y, color, n) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 80;
        particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: .5 + Math.random() * .3, color, r: 2 + Math.random() * 2.5 });
      }
    },
  };

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    // show ~12.5 tiles vertically on landscape screens and ~9 tiles across in portrait
    zoom = Math.max(.55, Math.min(1.7, innerHeight / ((innerHeight < 600 ? 8.5 : 12.5) * T), innerWidth / (9 * T)));
    VW = innerWidth / zoom; VH = innerHeight / zoom;
  }
  addEventListener('resize', resize);

  // ---------- map helpers ----------
  const curMap = () => W.maps[P.scene];
  function solidAt(m, tx, ty) {
    if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return true;
    if (m.solid[ty * m.w + tx]) return true;
    if (m.id === 'farm' && G.S.debris[tx + ',' + ty]) return true;
    return PL.solidAt(m, tx, ty) || G.build.solidAt(m, tx, ty);
  }
  function collides(m, x, y) {
    const hw = 11, x0 = Math.floor((x - hw) / T), x1 = Math.floor((x + hw) / T), y0 = Math.floor((y - 12) / T), y1 = Math.floor((y - 1) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (solidAt(m, tx, ty)) return true;
    return false;
  }
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const ptile = () => ({ x: Math.floor(P.x / T), y: Math.floor((P.y - 6) / T) });
  function front() { const p = ptile(), d = DIRS[P.dir]; return { x: p.x + d[0], y: p.y + d[1] }; }
  const mouseTile = () => ({ x: Math.floor((mouse.x / zoom + camX) / T), y: Math.floor((mouse.y / zoom + camY) / T) });
  function inReach(t) { const p = ptile(); return Math.abs(t.x - p.x) <= 1 && Math.abs(t.y - p.y) <= 1; }
  function target() {
    if (mouse.active && mouse.inside) { const mt = mouseTile(); if (inReach(mt)) return mt; }
    return front();
  }

  // ---------- moving between places ----------
  G.warp = function (scene, tx, ty, dir) {
    G.fishing.cancel();
    if (!W.maps[scene] && G.regions.isRegion(scene)) G.regions.ensureMap(scene);
    P.scene = scene; P.x = tx * T; P.y = ty * T; P.dir = dir || P.dir; fade = 1;
    PL.ensure(scene);
    G.regions.onEnter(scene);
    G.audio.sfx('door');
  };
  G.enterRest = function () {
    G.warp('rest', 8.5, 10.6, 'up');
    if (!G.S.rest.open) G.ui.toast('Tip: use the menu board to pick dishes and open the restaurant.');
  };
  G.exitRest = () => G.warp('farm', 15.5, 5.8, 'down');

  function act(t) {
    t = t || target();
    const p = ptile(), S = G.S;
    if (t.x !== p.x || t.y !== p.y) {
      const dx = t.x - p.x, dy = t.y - p.y;
      if (Math.abs(dx) >= Math.abs(dy)) P.dir = dx < 0 ? 'left' : 'right'; else P.dir = dy < 0 ? 'up' : 'down';
    }
    const m = curMap(), k = t.x + ',' + t.y, inter = m.inter[k], held = G.selItem();
    const done = () => G.ui.refreshHotbar();
    if (G.life.petAt(t.x, t.y)) { if (held && held.type === 'pet') G.life.petUse(held.id); else G.life.petTalk(); return done(); }
    if (held && held.id === 'rod' && G.fishing.zoneAt(m, t.x, t.y)) { G.fishing.cast(m, t.x, t.y); return done(); }
    switch (P.scene) {
      case 'farm': {
        const an = G.animals.at(t.x, t.y);
        if (an) G.animals.pet(an);
        else if (G.build.interact('farm', t.x, t.y)) { /* handled */ }
        else if (!W.interact(t.x, t.y, inter)) W.useTool(t.x, t.y);
        break;
      }
      case 'rest':
        if (G.build.interact('rest', t.x, t.y)) break;
        if (inter || (t.x === m.door.x && t.y === m.door.y)) { G.rest.interact(t.x, t.y, inter); break; }
        if (held && held.type === 'furniture') G.build.place('rest', t.x, t.y, held.id);
        break;
      case 'home':
        if (G.build.interact('home', t.x, t.y)) break;
        if (PL.interact(m, t.x, t.y, inter)) break;
        if (held && held.type === 'furniture') G.build.place('home', t.x, t.y, held.id);
        break;
      default: {
        const vid = G.villagers.at(t.x, t.y);
        if (vid) { G.villagers.talk(vid); break; }
        if (PL.pickForage(m, t.x, t.y)) break;
        if (PL.interact(m, t.x, t.y, inter)) break;
        if (PL.useTool(m, t.x, t.y)) break;
        if (held && (held.type === 'place' || held.type === 'furniture')) G.ui.toast(held.type === 'place' ? 'Build structures on your farm.' : 'Furniture goes in your home or restaurant.');
      }
    }
    done();
  }

  // ---------- input ----------
  const KEYMAP = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
  addEventListener('keydown', e => {
    if (!started) return;
    const k = e.key.toLowerCase();
    if (G.ui.modalOpen) {
      if (k === 'escape' || ((k === 'i' || k === 'tab') && document.getElementById('mtitle').textContent === 'Backpack')) { e.preventDefault(); G.ui.close(); }
      return;
    }
    if (k === 'e' || k === ' ') {
      e.preventDefault();
      keys.act = true;
      if (e.repeat) return;
      if (G.fishing.state) G.fishing.press(); else act();
      return;
    }
    if (KEYMAP[k]) { keys[KEYMAP[k]] = true; e.preventDefault(); return; }
    if (k >= '0' && k <= '9') { G.S.sel = (Number(k) + 9) % 10; G.ui.refreshHotbar(); return; }
    if (k === 'f') { const s = G.S.inv[G.S.sel]; if (s) G.life.consume(s.id); return; }
    if (k === 'q') { const t = target(); if (!G.build.pickup(P.scene, t.x, t.y)) G.ui.toast('Nothing you built is there.'); G.ui.refreshHotbar(); return; }
    if (k === 'c') { G.build.openBook(); return; }
    if (k === 'j') { G.events.openJournal(); return; }
    if (k === 'm') { G.audio.toggleMusic(); return; }
    if (k === 'i' || k === 'tab') { e.preventDefault(); G.ui.openInventory(); return; }
    if (k === 'r') { G.ui.openBook(); return; }
    if (k === 'h') { G.ui.openHelp(false); return; }
    if (k === 'escape') { G.ui.openMenu(); return; }
  });
  addEventListener('keyup', e => {
    const k = e.key.toLowerCase();
    if (k === 'e' || k === ' ') keys.act = false;
    if (KEYMAP[k]) keys[KEYMAP[k]] = false;
  });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; });
  cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; mouse.inside = true; });
  cv.addEventListener('pointerleave', () => { mouse.inside = false; mouse.down = false; });
  addEventListener('pointerup', () => { mouse.down = false; });
  cv.addEventListener('pointerdown', e => {
    if (!started || G.ui.modalOpen || e.button !== 0) return;
    e.preventDefault();
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.down = true;
    const touch = e.pointerType !== 'mouse';
    mouse.active = !touch; mouse.inside = !touch;
    if (G.fishing.state) { G.fishing.press(); return; }
    const t = mouseTile();
    if (inReach(t)) act(t);
  });
  cv.addEventListener('wheel', e => {
    if (!started || G.ui.modalOpen) return;
    G.S.sel = (G.S.sel + (e.deltaY > 0 ? 1 : 9)) % 10;
    G.ui.refreshHotbar();
  }, { passive: true });
  document.getElementById('mclose').addEventListener('click', () => G.ui.close());
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.btn, .slot, .swatch')) G.audio.sfx('click'); }, true);
  document.getElementById('modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') G.ui.close(); });

  // ---------- update ----------
  function update(dt) {
    const S = G.S;
    S.time += dt * G.MIN_PER_SEC;
    if (S.time >= 24 * 60 && !G.lateWarned) { G.lateWarned = true; G.ui.toast("It's midnight… you should head to bed.", 'bad'); }
    if (S.time >= G.DAY_END) { W.endDay(true); return; }

    G.fishing.hold = !!(keys.act || mouse.down);
    let dx = 0, dy = 0;
    if (keys.left) dx--; if (keys.right) dx++; if (keys.up) dy--; if (keys.down) dy++;
    const analog = G.joy.active && !dx && !dy;
    if (analog) { dx = G.joy.x; dy = G.joy.y; }
    if (G.fishing.state && (dx || dy)) { if (G.fishing.state === 'game') { dx = dy = 0; } else G.fishing.cancel(); }
    P.moving = !!(dx || dy);
    if (P.moving) {
      mouse.active = false;
      if (analog) P.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      else {
        if (dx && dy) { dx *= .7071; dy *= .7071; }
        if (dx && !dy) P.dir = dx < 0 ? 'left' : 'right';
        else if (dy && !dx) P.dir = dy < 0 ? 'up' : 'down';
        else if (!((P.dir === 'left' && dx < 0) || (P.dir === 'right' && dx > 0) || (P.dir === 'up' && dy < 0) || (P.dir === 'down' && dy > 0))) P.dir = dy < 0 ? 'up' : 'down';
      }
      const sp = SPEED * G.life.speedMul() * dt, m = curMap();
      const nx = P.x + dx * sp;
      if (!collides(m, nx, P.y)) P.x = nx;
      const ny = P.y + dy * sp;
      if (!collides(m, P.x, ny)) P.y = ny;
      else if (dy < 0) {
        const f = front(), it = m.inter[f.x + ',' + f.y];
        if (it && it.type === 'restaurantDoor') G.enterRest();
        if (it && it.type === 'caveDoor') G.warp('mine', 15.5, 2.8, 'down');
      }
      P.t += dt;
      // exits to neighbouring maps
      const pt = ptile();
      for (const ex of m.exits || []) {
        if (pt.x >= ex.x && pt.x < ex.x + ex.w && pt.y >= ex.y && pt.y < ex.y + ex.h) { G.warp(ex.to, ex.tx, ex.ty); break; }
      }
      if (P.scene === 'rest' && ptile().y >= 11) G.exitRest();
      if (P.scene === 'home' && ptile().y >= 8) G.warp('farm', 4.5, 5.8, 'down');
    }
    G.rest.update(dt);
    G.animals.update(dt);
    G.villagers.update(dt);
    G.build.update(dt);
    G.fishing.update(dt);
    G.life.update(dt);
    P.useT = Math.max(0, P.useT - dt);

    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt; }
    for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life <= 0) particles.splice(i, 1);
    for (const f of floaters) { f.y -= 28 * dt; f.t -= dt; }
    for (let i = floaters.length - 1; i >= 0; i--) if (floaters[i].t <= 0) floaters.splice(i, 1);
    updatePrompt();
  }

  const PROMPTS = {
    houseDoor: 'Go inside', restaurantDoor: 'Enter restaurant', workshopDoor: 'Structure Book', bin: 'Ship items', chest: 'Open chest',
    storage: 'Open fridge', coopDoor: 'Enter coop', barnDoor: 'Enter barn', notice: 'Notice board', plot: 'Building plot', cook: 'Cook', mill: 'Mill flour', book: 'Recipe book', board: 'Menu & open/close', seat: 'Serve',
  };
  function updatePrompt() {
    const F = G.fishing;
    if (F.state) { G.ui.setPrompt(F.state === 'game' ? '<b>Hold E</b> Reel it in!' : F.state === 'bite' ? '<b>E</b> Hook it!' : 'Waiting for a bite… (move to stop)'); return; }
    const t = target(), m = curMap(), k = t.x + ',' + t.y, inter = m.inter[k], held = G.selItem();
    let text = '';
    if (G.life.petAt(t.x, t.y)) text = 'Talk to ' + G.S.pet.name;
    else if (held && held.id === 'rod' && F.zoneAt(m, t.x, t.y)) text = 'Cast';
    else if (P.scene === 'farm') {
      const an = G.animals.at(t.x, t.y), s = G.S.soil[k];
      if (an) text = 'Pet ' + an.name;
      else if (G.build.prompt('farm', t.x, t.y)) text = G.build.prompt('farm', t.x, t.y);
      else if (inter && PROMPTS[inter.type]) text = PROMPTS[inter.type];
      else if (inter && inter.type === 'water') text = held && held.id === 'can' ? 'Refill watering can' : 'Drink';
      else if (s && s.crop && W.isMature(s.crop)) text = 'Harvest ' + G.CROPS[s.crop.id].name;
    } else if (P.scene === 'rest') {
      text = G.build.prompt('rest', t.x, t.y) || (inter && PROMPTS[inter.type]) || (t.x === m.door.x && t.y === m.door.y ? 'Leave' : '');
    } else {
      const vid = G.villagers.at(t.x, t.y);
      text = vid ? 'Talk to ' + G.VILLAGERS[vid].name : G.build.prompt(P.scene, t.x, t.y) || PL.prompt(m, t.x, t.y, inter);
    }
    G.ui.setPrompt(text ? `<b>E</b> ${text}` : '');
  }

  // ---------- render ----------
  const grounds = {};
  function groundFor(m) {
    const k = m.id + '_' + G.S.season;
    if (!grounds[k]) {
      for (const g in grounds) if (g.startsWith(m.id + '_') || (m.region && g.startsWith('r:'))) delete grounds[g];
      grounds[k] = A.renderGround(m, G.S.season);
    }
    return grounds[k];
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function drawObj(o) {
    const x = o.x * T, y = o.y * T, s = A.objSprite(o, G.S.season);
    if (s) A.draw(ctx, s, x, y);
    if (o.type === 'stove' && G.rest.stoveT > 0) {
      const t = performance.now() / 120;
      for (let i = 0; i < 3; i++) A.ellipse(ctx, x + 14 + i * 10, y - 4 - Math.abs(Math.sin(t + i)) * 6, 4, 7, { fill: i % 2 ? '#f2c14e' : '#ef7d3a', stroke: null, seed: i + Math.floor(t) });
      for (let i = 0; i < 2; i++) A.line(ctx, [[x + 16 + i * 14, y - 18], [x + 12 + i * 14, y - 30 - Math.sin(t) * 3], [x + 18 + i * 14, y - 42]], { stroke: 'rgba(255,255,255,.6)', lw: 3, seed: i });
    }
    if (o.type === 'board') {
      const open = G.S.rest.open;
      A.rect(ctx, x + 6, y + 18, 36, 14, { fill: open ? '#7cc157' : '#e2554b', r: 4, seed: 3, lw: 2 });
      A.signText(ctx, open ? 'OPEN' : 'CLOSED', x + 24, y + 25, 11, '#fff');
    }
    if (o.type === 'restaurant' && G.S.rest.open) {
      A.rect(ctx, x + 60, y + 60, 44, 16, { fill: '#7cc157', r: 4, seed: 5, lw: 2 });
      A.signText(ctx, 'OPEN', x + 82, y + 68, 13, '#fff');
    }
    if (o.type === 'lamppost' && G.S.time >= 18 * 60) { ctx.fillStyle = 'rgba(255,230,150,.25)'; ctx.beginPath(); ctx.arc(x + 24, y - 30, 70, 0, Math.PI * 2); ctx.fill(); }
  }

  function drawPlayer() {
    const pal = G.life.playerPal(P.scene);
    const s = G.S.inv[G.S.sel];
    const holdBehind = P.dir === 'up';
    const drawTool = () => {
      if (!s) return;
      if (G.fishing.state && s.id === 'rod') {
        ctx.save(); ctx.translate(P.x + (P.dir === 'left' ? -14 : 14), P.y - 30); ctx.rotate(P.dir === 'left' ? -.6 : .6);
        ctx.drawImage(A.icon('rod'), -18, -30, 36, 36); ctx.restore();
        return;
      }
      if (P.useT <= 0) return;
      const d = DIRS[P.dir], k = P.useT / .3;
      ctx.save();
      ctx.translate(P.x + d[0] * 18, P.y - 30 + d[1] * 10);
      ctx.rotate((P.dir === 'left' ? -1 : 1) * (1 - k) * 1.6 - .6);
      ctx.drawImage(A.icon(s.id), -18, -30, 36, 36);
      ctx.restore();
    };
    if (holdBehind) drawTool();
    A.person(ctx, P.x, P.y, { pal, dir: P.dir, t: P.t, moving: P.moving });
    if (!holdBehind) drawTool();
    if (G.S.needs.sick) A.signText(ctx, '🤒', P.x + 16, P.y - 78, 16, A.INK);
  }

  function render() {
    const m = curMap(), S = G.S;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = m.outdoor ? '#3f6b30' : '#2b1f1a';
    ctx.fillRect(0, 0, cv.width, cv.height);
    const mw = m.w * T, mh = m.h * T;
    camX = mw <= VW ? (mw - VW) / 2 : clamp(P.x - VW / 2, 0, mw - VW);
    camY = mh <= VH ? (mh - VH) / 2 : clamp(P.y - 24 - VH / 2, 0, mh - VH);
    const sc = dpr * zoom;
    ctx.setTransform(sc, 0, 0, sc, -Math.round(camX * sc), -Math.round(camY * sc));
    ctx.drawImage(groundFor(m), 0, 0, mw, mh);
    const tx0 = Math.max(0, Math.floor(camX / T) - 2), tx1 = Math.min(m.w - 1, Math.ceil((camX + VW) / T) + 2);
    const ty0 = Math.max(0, Math.floor(camY / T) - 1), ty1 = Math.min(m.h - 1, Math.ceil((camY + VH) / T) + 4);
    const range = [tx0, tx1, ty0, ty1];
    const now = performance.now() / 1000;
    const list = [];
    const inRange = (x, y) => x >= tx0 && x <= tx1 && y >= ty0 && y <= ty1;
    const each = (obj, fn) => { for (const k in obj) { const c = k.indexOf(','), x = +k.slice(0, c), y = +k.slice(c + 1); if (inRange(x, y)) fn(x, y, obj[k]); } };

    G.build.drawFloors(ctx, m, range);
    if (m.id === 'farm') {
      if (S.season !== 3) for (let i = 0; i < 4; i++) {
        const px = m.pond.x * T - 60 + i * 34 + Math.sin(now + i) * 8, py = m.pond.y * T - 30 + (i % 2) * 40;
        A.line(ctx, [[px, py], [px + 14, py]], { stroke: 'rgba(255,255,255,.55)', lw: 2.5, seed: i });
      }
      each(S.soil, (x, y, s) => {
        A.draw(ctx, A.soilSprite(s.w, (x * 7 + y * 13) % 4), x * T, y * T);
        if (s.crop) { const cr = s.crop; list.push({ y: y * T + 34, f: () => A.draw(ctx, A.cropSprite(cr.id, W.stage(cr), cr.dead), x * T, y * T) }); }
      });
      each(S.debris, (x, y, d) => list.push({ y: y * T + 36, f: () => A.draw(ctx, A.debrisSprite(d.type, d.v || 0), x * T, y * T) }));
      G.animals.addDrawables(list, ctx);
    }
    const st = S.places && S.places[m.id];
    if (st) {
      each(st.nodes, (x, y, n) => list.push({ y: y * T + 38, f: () => A.draw(ctx, A.nodeSprite(n.type, n.v, S.season), x * T, y * T) }));
      each(st.forage, (x, y, id) => list.push({
        y: y * T + 30, f: () => {
          A.shadow(ctx, x * T + 24, y * T + 38, 12, 4);
          ctx.drawImage(A.icon(id), x * T + 8, y * T + 6 + Math.sin(now * 2 + x) * 2, 32, 32);
          if ((now + x * .37) % 2 < .25) A.dot(ctx, x * T + 36, y * T + 8, 2.5, '#fff');
        },
      }));
    }
    G.build.addDrawables(list, ctx, m, range);
    G.villagers.addDrawables(list, ctx);
    G.life.addPetDrawable(list, ctx);
    for (const o of m.objects) {
      if (o.x + o.w < tx0 || o.x > tx1 || o.y + o.h < ty0 || o.y > ty1 + 2) continue;
      list.push({ y: (o.y + o.h) * T - (o.type === 'tree' ? 6 : 1), f: () => drawObj(o) });
    }
    if (started && !G.ui.modalOpen && !G.fishing.state) {
      const t = target();
      A.rect(ctx, t.x * T + 2, t.y * T + 2, T - 4, T - 4, { fill: 'rgba(255,255,255,.12)', stroke: 'rgba(255,255,255,.85)', lw: 2.5, r: 8, seed: 1 });
    }
    list.push({ y: P.y, f: drawPlayer });
    if (P.scene === 'rest') G.rest.addDrawables(list, ctx);
    list.sort((a, b) => a.y - b.y).forEach(d => d.f());
    G.fishing.drawWorld(ctx);

    for (const p of particles) A.dot(ctx, p.x, p.y, p.r, p.color);
    ctx.font = "20px 'Patrick Hand', cursive"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const f of floaters) {
      ctx.globalAlpha = Math.min(1, f.t * 2);
      ctx.lineWidth = 4; ctx.strokeStyle = A.INK; ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    // screen space
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const outdoor = OUTDOOR[m.id] || m.region;
    if (outdoor) drawWeather();
    let dark = clamp((S.time - 18 * 60) / 150, 0, 1) * .5;
    if (!outdoor) dark *= .35;
    if (S.weather === 'rain' && outdoor) dark = Math.max(dark, .12);
    if (dark > 0) { ctx.fillStyle = `rgba(25,25,70,${dark})`; ctx.fillRect(0, 0, innerWidth, innerHeight); }
    if (m.dark) {
      const sx = (P.x - camX) * zoom, sy = (P.y - 30 - camY) * zoom;
      const g = ctx.createRadialGradient(sx, sy, 60 * zoom, sx, sy, 330 * zoom);
      g.addColorStop(0, 'rgba(10,8,6,0)'); g.addColorStop(1, 'rgba(10,8,6,.82)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, innerWidth, innerHeight);
    }
    G.fishing.drawScreen(ctx, innerWidth, innerHeight);
    if (fade > 0) { ctx.fillStyle = `rgba(20,14,10,${fade})`; ctx.fillRect(0, 0, innerWidth, innerHeight); }
  }

  function drawWeather() {
    const w = G.S.weather;
    if (w !== 'rain' && w !== 'snow') { weatherFx.length = 0; return; }
    const want = w === 'rain' ? 140 : 90;
    while (weatherFx.length < want) weatherFx.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, s: .6 + Math.random() * .6 });
    const dt = 1 / 60;
    if (w === 'rain') {
      ctx.strokeStyle = 'rgba(190,215,255,.55)'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (const p of weatherFx) {
        p.y += 700 * p.s * dt; p.x -= 120 * p.s * dt;
        if (p.y > innerHeight) { p.y = -10; p.x = Math.random() * (innerWidth + 100); }
        ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 4, p.y + 14);
      }
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      const t = performance.now() / 1000;
      for (const p of weatherFx) {
        p.y += 50 * p.s * dt; p.x += Math.sin(t + p.s * 9) * .5;
        if (p.y > innerHeight) { p.y = -5; p.x = Math.random() * innerWidth; }
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.2 * p.s, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // ---------- loop ----------
  let last = performance.now(), hudTick = 0;
  function frame(t) {
    const dt = Math.min(.05, (t - last) / 1000);
    last = t;
    if (G.S) {
      if (started && !G.ui.modalOpen) update(dt);
      else G.ui.setPrompt('');
      fade = Math.max(0, fade - dt * 3);
      render();
      if (started && ++hudTick % 6 === 0) {
        G.ui.updateHud();
        G.life.hud();
        const where = document.getElementById('where');
        const m = curMap(), name = m.region ? `${m.name} (${m.rx}, ${m.ry})` : PLACE_NAMES[P.scene];
        if (where.textContent !== name) where.textContent = name;
      }
    }
    requestAnimationFrame(frame);
  }

  // ---------- boot ----------
  function drawTitleArt() {
    const c = document.getElementById('titleArt'), x = c.getContext('2d');
    x.scale(c.width / 360, c.height / 140);
    x.lineCap = 'round'; x.lineJoin = 'round';
    const items = ['carrot', 'tomato', 'pumpkin', 'strawberry', 'corn', 'melon'];
    items.forEach((id, i) => A.produce(x, id, 30 + i * 60, 40 + (i % 2) * 14, 1.3));
    ['pizza', 'pumpkin_pie', 'corn_chowder', 'veggie_skewers', 'berry_smoothie'].forEach((id, i) => A.dish(x, G.cook.recipes[id], 50 + i * 65, 105, 1.3));
  }

  function prepareState(S) {
    S.places = S.places || {};
    S.tools = S.tools || {};
    G.build.migrate(S);
    G.life.migrate(S);
    return S;
  }
  function startGame(saved) {
    G.S = prepareState(saved ? G.migrate(saved) : G.newState());
    G.gen.start();
    W.rebuild();
    if (G.regions.isRegion(G.S.pos.scene)) G.regions.ensureMap(G.S.pos.scene);
    if (!G.S.shipping || G.S.shipping.length < 36) G.S.shipping = (G.S.shipping || []).concat(new Array(36).fill(null)).slice(0, 36);
    G.cook.loadInventions();
    P.scene = G.S.pos.scene in W.maps ? G.S.pos.scene : 'farm';
    P.x = G.S.pos.x; P.y = G.S.pos.y; P.dir = G.S.pos.dir || 'down';
    PL.ensure(P.scene);
    G.lateWarned = G.S.time >= 24 * 60;
    G.rest.reset();
    document.getElementById('title').classList.add('hidden');
    ['hud', 'energy', 'hotbar', 'needs'].forEach(id => document.getElementById(id).classList.remove('hidden'));
    started = true;
    G.started = true;
    G.touch.apply();
    G.audio.init(); G.audio.apply();
    if (!G.S.requests.length) G.villagers.fill(true);
    fade = 1;
    G.ui.refreshHotbar();
    G.ui.updateHud();
    if (!saved) { G.events.roll(); G.ui.openHelp(true); }
  }

  async function boot() {
    resize();
    try { await Promise.race([document.fonts.load("20px 'Patrick Hand'"), new Promise(r => setTimeout(r, 2000))]); } catch (e) { /* offline: fallback font */ }
    G.cook.init();
    W.rebuild();
    G.S = prepareState(G.newState()); // background scene behind the title
    P.x = 16 * T; P.y = 8 * T;
    drawTitleArt();
    const cont = document.getElementById('btnContinue');
    if (!G.hasSave()) cont.style.display = 'none';
    cont.onclick = () => startGame(G.load());
    document.getElementById('btnNew').onclick = () => {
      if (G.hasSave() && !confirm('Start a new farm? Your current save will be overwritten.')) return;
      startGame(null);
      G.save();
    };
    addEventListener('beforeunload', () => { if (started) G.save(); });
    // mobile apps get paused instead of unloaded: save whenever the game goes to the background
    document.addEventListener('visibilitychange', () => { if (document.hidden && started) G.save(); });
    G.touch.init();
    requestAnimationFrame(frame);
  }
  boot();
})();
