// Maps, farming actions and the day / season cycle.
(function () {
  const T = G.TILE;
  const W = G.world = { maps: {} };
  const key = W.key = (x, y) => x + ',' + y;

  function addObj(m, o) {
    m.objects.push(o);
    for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) m.solid[y * m.w + x] = 1;
    if (o.door) m.inter[key(o.door.x, o.door.y)] = { type: o.type + 'Door' };
    if (o.inter) for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) m.inter[key(x, y)] = Object.assign({ type: o.inter }, o.extra || {});
    return o;
  }

  W.addObj = addObj;

  W.buildFarm = function () {
    const w = 32, h = 22;
    const m = { id: 'farm', w, h, ground: new Array(w * h).fill('grass'), solid: new Uint8Array(w * h), objects: [], inter: {}, outdoor: true };
    for (let x = 1; x < w; x++) { m.ground[5 * w + x] = 'path'; m.ground[6 * w + x] = 'path'; }
    const pc = m.pond = { x: 4.6, y: 17.2, rx: 3.2, ry: 2.4 };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (x + .5 - pc.x) / pc.rx, dy = (y + .5 - pc.y) / pc.ry;
      if (dx * dx + dy * dy <= 1) { m.ground[y * w + x] = 'water'; m.solid[y * w + x] = 1; m.inter[key(x, y)] = { type: 'water' }; }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if ((x === 0 || y === 0 || x === w - 1 || y === h - 1) && !(x === w - 1 && (y === 5 || y === 6))) addObj(m, { type: 'tree', x, y, w: 1, h: 1, seed: x * 31 + y * 17 });
    }
    addObj(m, { type: 'house', x: 2, y: 1, w: 5, h: 4, door: { x: 4, y: 4 } });
    addObj(m, { type: 'restaurant', x: 14, y: 1, w: 5, h: 4, door: { x: 15, y: 4 } });
    addObj(m, { type: 'workshop', x: 23, y: 1, w: 5, h: 4, door: { x: 25, y: 4 } });
    m.exits = [{ x: 31, y: 5, w: 1, h: 2, to: 'town', tx: 1.6, ty: 13.9 }];
    m.fishZone = 'pond';
    addObj(m, { type: 'bin', x: 8, y: 4, w: 1, h: 1, inter: 'bin' });
    addObj(m, { type: 'chest', x: 9, y: 4, w: 1, h: 1, inter: 'chest' });
    addObj(m, { type: 'well', x: 11, y: 4, w: 1, h: 1, inter: 'water' });
    [[12, 2], [20, 3], [21, 2], [29, 3], [7, 2]].forEach(([x, y]) => addObj(m, { type: 'bush', x, y, w: 1, h: 1 }));
    addObj(m, { type: 'notice', x: 21, y: 4, w: 1, h: 1, inter: 'notice' });
    // animal pen: fence ring around x 20..30, y 12..20 with a gate on the left side
    const P = W.PEN;
    for (let x = P.x0 - 1; x <= P.x1 + 1; x++) for (let y = P.y0 - 1; y <= P.y1 + 1; y++) {
      const edgeX = x === P.x0 - 1 || x === P.x1 + 1, edgeY = y === P.y0 - 1 || y === P.y1 + 1;
      if (!edgeX && !edgeY) continue;
      if (x === P.gate.x && y === P.gate.y) continue;
      addObj(m, { type: 'fence', x, y, w: 1, h: 1, ori: edgeX && edgeY ? (y === P.y0 - 1 ? 't' : 'b') + (x === P.x0 - 1 ? 'l' : 'r') : edgeY ? 'h' : 'v' });
    }
    const up = (G.S && G.S.up) || {};
    if (up.coop) addObj(m, { type: 'coop', x: 21, y: 13, w: 3, h: 2, door: { x: 22, y: 14 } });
    else addObj(m, { type: 'plot', x: 22, y: 14, w: 1, h: 1, inter: 'plot', extra: { b: 'coop' } });
    if (up.barn) addObj(m, { type: 'barn', x: 25, y: 13, w: 4, h: 3, door: { x: 27, y: 15 } });
    else addObj(m, { type: 'plot', x: 27, y: 15, w: 1, h: 1, inter: 'plot', extra: { b: 'barn' } });
    return m;
  };

  W.buildRest = function () {
    const w = 17, h = 12;
    const m = { id: 'rest', w, h, ground: new Array(w * h).fill('floor'), solid: new Uint8Array(w * h), objects: [], inter: {}, outdoor: false, seats: [] };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (y === 0 || x === 0 || x === w - 1 || y === h - 1) { m.ground[y * w + x] = 'wall'; m.solid[y * w + x] = 1; }
    }
    m.door = { x: 8, y: 11 };
    m.ground[11 * w + 8] = 'door'; m.solid[11 * w + 8] = 0;
    const add = (type, x, y, inter, extra) => addObj(m, Object.assign({ type, x, y, w: 1, h: 1, inter, extra }, extra || {}));
    add('fridge', 1, 1, 'storage');
    add('counter', 2, 1);
    add('stove', 3, 1, 'cook');
    add('counter', 4, 1);
    add('mill', 5, 1, 'mill');
    add('counter', 6, 1);
    add('book', 7, 1, 'book');
    add('board', 10, 1, 'board');
    add('plant', 15, 1); add('plant', 1, 10); add('plant', 15, 10); add('plant', 9, 1);
    const up = (G.S && G.S.up) || {};
    const tables = [[4, 5], [12, 5], [4, 8], [12, 8]];
    if (up.dining1) tables.push([4, 3], [12, 3]);
    if (up.dining2) tables.push([4, 10], [12, 10]);
    if (up.decor) {
      [[5, 0, 0], [11, 0, 1], [15, 0, 2]].forEach(([x, y, v]) => m.objects.push({ type: 'painting', x, y, w: 1, h: 1, v }));
      add('lamp', 1, 5); add('lamp', 15, 5); add('lamp', 1, 8); add('lamp', 15, 8);
    }
    tables.forEach(([tx, ty], i) => {
      const cx = tx < 8 ? tx + 1 : tx - 1;
      const face = cx > tx ? 'left' : 'right';
      add('table', tx, ty, 'seat', { seat: i });
      add('chair', cx, ty, 'seat', { seat: i, face });
      m.seats.push({ i, table: { x: tx, y: ty }, chair: { x: cx, y: ty }, face });
    });
    return m;
  };

  W.PEN = { x0: 21, y0: 13, x1: 29, y1: 19, gate: { x: 20, y: 16 } };
  W.inPen = (x, y) => x >= W.PEN.x0 - 1 && y >= W.PEN.y0 - 1;
  W.tillable = function (x, y) {
    const m = W.maps.farm;
    return x >= 1 && x < m.w - 1 && y >= 7 && y < m.h - 1 && m.ground[y * m.w + x] === 'grass' && !W.inPen(x, y);
  };
  W.rebuild = function () {
    W.maps.farm = W.buildFarm();
    W.maps.rest = W.buildRest();
    G.places.buildAll();
  };

  W.genDebris = function () {
    const R = G.art.rng(1234), d = {};
    let n = 0;
    for (let k = 0; k < 600 && n < 95; k++) {
      const x = 1 + Math.floor(R() * 30), y = 7 + Math.floor(R() * 14);
      if (!W.tillable(x, y) || d[key(x, y)]) continue;
      const r = R(), type = r < .4 ? 'weed' : r < .7 ? 'rock' : r < .9 ? 'twig' : 'stump';
      d[key(x, y)] = { type, hp: type === 'stump' ? 3 : 1, v: Math.floor(R() * 3) };
      n++;
    }
    return d;
  };

  // ---------- crops ----------
  W.isMature = c => !c.dead && c.rg === 0 && c.days >= G.CROPS[c.id].days;
  W.stage = function (c) {
    if (W.isMature(c)) return 4;
    if (c.rg > 0) return 3;
    if (c.days === 0) return 0;
    return Math.max(1, Math.min(3, Math.ceil(c.days / G.CROPS[c.id].days * 3)));
  };

  const spend = n => G.life.spend(n);
  const center = (x, y) => [x * T + T / 2, y * T + T / 2];

  W.harvest = function (x, y) {
    const s = G.S.soil[key(x, y)], c = s.crop, cd = G.CROPS[c.id];
    let n = cd.yield || 1;
    if (!cd.yield && Math.random() < .1) n++;
    G.give(c.id, n);
    G.S.stats.harvested += n;
    const [px, py] = center(x, y);
    G.fx.pop(px, py - 20, `+${n} ${cd.name}`, '#fff6e3');
    G.fx.burst(px, py, cd.color, 8);
    G.audio.sfx('harvest');
    if (cd.regrow) { c.rg = cd.regrow; } else s.crop = null;
  };

  // Farm interactions with buildings / objects. Returns true if handled.
  W.interact = function (x, y, inter) {
    if (!inter) return false;
    const it = G.selItem();
    switch (inter.type) {
      case 'houseDoor': G.warp('home', 6.5, 7.7, 'up'); return true;
      case 'workshopDoor': G.build.openBook(); return true;
      case 'restaurantDoor': G.enterRest(); return true;
      case 'bin': G.ui.openBin(); return true;
      case 'coopDoor': G.animals.openHouse('coop'); return true;
      case 'barnDoor': G.animals.openHouse('barn'); return true;
      case 'plot': G.ui.toast(`A spot for a ${G.BUILD[inter.b].name}. Order it at the General Store (Build tab).`); return true;
      case 'notice': G.villagers.openBoard(); return true;
      case 'chest': G.ui.openStorage('Storage Chest'); return true;
      case 'water':
        if (it && it.id === 'can') {
          G.S.water = W.maxWater();
          G.audio.sfx('water');
          const [px, py] = center(x, y);
          G.fx.burst(px, py, '#8fd0f0', 10);
          G.ui.toast('Watering can refilled.');
          G.P.useT = .3;
        } else G.life.drink(30, 'You drink some fresh water.');
        return true;
    }
    return false;
  };

  // tiles affected by an upgraded tool: a line starting at the target, in the facing direction
  W.lineTiles = function (x, y, lvl) {
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[G.P.dir], out = [];
    for (let i = 0; i < 1 + lvl * 2; i++) out.push([x + d[0] * i, y + d[1] * i]);
    return out;
  };
  W.maxWater = () => [40, 70, 100][(G.S.tools && G.S.tools.can) || 0];

  W.useTool = function (x, y) {
    const S = G.S, k = key(x, y), soil = S.soil[k], deb = S.debris[k], it = G.selItem();
    const [px, py] = center(x, y), lvl = id => (S.tools && S.tools[id]) || 0, SFX = G.audio.sfx;
    if (soil && soil.crop && W.isMature(soil.crop)) { W.harvest(x, y); G.P.useT = .25; return; }
    if (!it) return;
    if (it.type === 'tool') G.P.useT = .3;
    switch (it.id) {
      case 'hoe': {
        if (S.placed[k]) return;
        if (deb) { G.ui.toast('Clear that first.'); return; }
        const tiles = W.lineTiles(x, y, lvl('hoe')).filter(([tx, ty]) => {
          const kk = key(tx, ty);
          return W.tillable(tx, ty) && !S.soil[kk] && !S.debris[kk] && !S.placed[kk];
        });
        if (!tiles.length) { if (!soil) G.ui.toast("You can't till here."); return; }
        if (!spend(2 + lvl('hoe'))) return;
        tiles.forEach(([tx, ty]) => { S.soil[key(tx, ty)] = { w: S.weather === 'rain', crop: null }; G.fx.burst(...center(tx, ty), '#9c6d45', 5); });
        SFX('hoe');
        return;
      }
      case 'can': {
        const tiles = W.lineTiles(x, y, lvl('can')).filter(([tx, ty]) => S.soil[key(tx, ty)]);
        if (!tiles.length) return;
        if (S.water <= 0) { G.ui.toast('The can is empty. Refill it at the well or pond.', 'bad'); return; }
        if (!spend(1 + lvl('can'))) return;
        for (const [tx, ty] of tiles) {
          if (S.water <= 0) break;
          S.water--; S.soil[key(tx, ty)].w = true;
          G.fx.burst(...center(tx, ty), '#8fd0f0', 5);
        }
        SFX('water');
        return;
      }
      case 'axe':
        if (!deb || (deb.type !== 'twig' && deb.type !== 'stump')) return;
        if (!spend(2)) return;
        deb.hp -= 1 + lvl('axe');
        G.fx.burst(px, py, '#a0703c', 6);
        SFX('chop');
        if (deb.hp <= 0) { delete S.debris[k]; const n = deb.type === 'stump' ? 4 : 1; G.give('wood', n); G.fx.pop(px, py - 20, `+${n} Wood`); }
        return;
      case 'pick': {
        if (S.placed[k] || S.floors[k]) { G.build.pickup('farm', x, y); return; }
        const rocks = W.lineTiles(x, y, lvl('pick')).filter(([tx, ty]) => { const d = S.debris[key(tx, ty)]; return d && d.type === 'rock'; });
        if (rocks.length) {
          if (!spend(2 + lvl('pick'))) return;
          rocks.forEach(([tx, ty]) => { delete S.debris[key(tx, ty)]; G.fx.burst(...center(tx, ty), '#a39f97', 8); });
          G.give('stone', rocks.length); G.fx.pop(px, py - 20, `+${rocks.length} Stone`);
          SFX('rock');
        } else if (soil && !soil.crop) {
          if (!spend(2)) return;
          delete S.soil[k]; G.fx.burst(px, py, '#9c6d45', 5); SFX('hoe');
        }
        return;
      }
      case 'scythe':
        if (deb && deb.type === 'weed') {
          delete S.debris[k]; G.fx.burst(px, py, '#6fb04c', 8); SFX('swish');
          if (Math.random() < .6) G.give('fiber', 1);
        } else if (soil && soil.crop && soil.crop.dead) {
          soil.crop = null; G.fx.burst(px, py, '#a8875a', 6); SFX('swish');
        }
        return;
    }
    if (it.type === 'place') { G.build.place('farm', x, y, it.id); return; }
    if (it.type === 'seed') {
      if (!soil) { G.ui.toast('Till the ground with the hoe first.'); return; }
      if (soil.crop) return;
      const cd = G.CROPS[it.crop];
      if (!cd.seasons.includes(G.SKEYS[S.season])) { G.ui.toast(`${cd.name} won't grow in ${G.SEASONS[S.season]}.`, 'bad'); return; }
      soil.crop = { id: it.crop, days: 0, rg: 0 };
      G.Inv.remove(S.inv, it.id, 1);
      G.fx.burst(px, py, '#6b4a2f', 4);
      SFX('plant');
    }
  };

  function rollWeather(season) {
    const r = Math.random();
    if (season === 3) return r < .25 ? 'snow' : r < .45 ? 'cloudy' : 'sunny';
    const rain = [.22, .12, .22][season];
    return r < rain ? 'rain' : r < rain + .2 ? 'cloudy' : 'sunny';
  }

  W.endDay = function (passedOut) {
    const S = G.S;
    // ship
    let total = 0;
    const lines = [];
    S.shipping.forEach(s => {
      if (!s) return;
      const v = G.sellPrice(G.ITEMS[s.id]) * s.qty;
      total += v; lines.push({ id: s.id, qty: s.qty, v });
    });
    S.shipping = new Array(36).fill(null);
    S.gold += total; S.stats.earned += total;
    let lost = 0;
    if (passedOut) { lost = Math.min(1000, Math.floor(S.gold * .1)); S.gold -= lost; }
    // grow
    const rained = S.weather === 'rain', oldWeather = S.weather, oldSeason = S.season;
    for (const k in S.soil) {
      const s = S.soil[k], watered = s.w || rained;
      if (s.crop && !s.crop.dead) {
        if (watered) {
          const cd = G.CROPS[s.crop.id];
          if (s.crop.rg > 0) s.crop.rg--;
          else if (s.crop.days < cd.days) s.crop.days++;
        }
      } else if (!s.crop && !watered && Math.random() < .12) { delete S.soil[k]; continue; }
      s.w = false;
    }
    // calendar
    S.day++;
    let newSeason = false;
    if (S.day > G.DAYS_PER_SEASON) {
      S.day = 1; S.season = (S.season + 1) % 4; newSeason = true;
      if (S.season === 0) S.year++;
      let died = 0;
      for (const k in S.soil) {
        const c = S.soil[k].crop;
        if (c && !c.dead && !G.CROPS[c.id].seasons.includes(G.SKEYS[S.season])) { c.dead = true; died++; }
      }
      S.diedLast = died;
    }
    S.weather = newSeason ? 'sunny' : S.tomorrow;
    S.tomorrow = rollWeather(S.day === G.DAYS_PER_SEASON ? (S.season + 1) % 4 : S.season);
    if (S.weather === 'rain') for (const k in S.soil) S.soil[k].w = true;
    G.build.morning();
    const animalReport = G.animals.endDay(oldWeather, oldSeason);
    const reqReport = G.villagers.endDay();
    // a few weeds creep back
    for (let i = 0; i < 3; i++) {
      const x = 1 + Math.floor(Math.random() * 30), y = 7 + Math.floor(Math.random() * 14), k = key(x, y);
      if (W.tillable(x, y) && !S.soil[k] && !S.debris[k] && !S.placed[k]) S.debris[k] = { type: 'weed', hp: 1, v: i };
    }
    S.time = G.DAY_START;
    S.energy = passedOut ? Math.round(G.MAX_ENERGY * .5) : G.MAX_ENERGY;
    const summary = { lines, total, lost, passedOut, newSeason, served: S.rest.servedToday, restEarned: S.rest.earnedToday, animalReport, reqReport, lifeReport: null, buildReport: null };
    S.rest.servedToday = 0; S.rest.earnedToday = 0;
    G.rest.reset();
    G.P.scene = 'home'; G.P.x = 3.5 * T; G.P.y = 3.8 * T; G.P.dir = 'down';
    G.places.endDay();
    const lifeReport = G.life.endDay(passedOut);
    const buildReport = G.build.endDay();
    G.lateWarned = false;
    G.save();
    G.audio.sfx('sleep');
    summary.lifeReport = lifeReport; summary.buildReport = buildReport;
    summary.news = G.events.roll();
    G.ui.daySummary(summary);
  };
})();
