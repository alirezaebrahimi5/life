// The wider world: town, beach, forest, mine and the farmhouse interior.
// Each map has exits to its neighbours; forage and ore/tree nodes refresh daily.
(function () {
  const T = G.TILE, W = G.world;
  const PL = G.places = {};
  const key = (x, y) => x + ',' + y;
  const rand = n => Math.floor(Math.random() * n);

  function base(id, w, h, fill, outdoor) {
    return { id, w, h, ground: new Array(w * h).fill(fill), solid: new Uint8Array(w * h), objects: [], inter: {}, outdoor, exits: [] };
  }
  const set = (m, x, y, g, solid) => { m.ground[y * m.w + x] = g; m.solid[y * m.w + x] = solid ? 1 : 0; };
  const fillRect = (m, x0, y0, x1, y1, g, solid) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(m, x, y, g, solid); };
  function borderTrees(m, gaps) {
    const skip = new Set(gaps.map(([x, y]) => key(x, y)));
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      if ((x === 0 || y === 0 || x === m.w - 1 || y === m.h - 1) && !skip.has(key(x, y)) && !m.solid[y * m.w + x]) {
        W.addObj(m, { type: 'tree', x, y, w: 1, h: 1, seed: x * 31 + y * 17 });
      }
    }
  }
  function shop(m, id, x, y) {
    W.addObj(m, { type: 'shop', shop: id, x, y, w: 5, h: 4, door: { x: x + 2, y: y + 3 } });
    m.inter[key(x + 2, y + 3)] = { type: 'shopDoor', shop: id };
  }
  function townhouse(m, vid, x, y) {
    W.addObj(m, { type: 'townhouse', vid, x, y, w: 5, h: 4 });
    m.inter[key(x + 2, y + 3)] = { type: 'townhouse', vid };
  }

  // ---------- town ----------
  PL.buildTown = function () {
    const m = base('town', 48, 30, 'grass', true);
    for (let x = 0; x < 48; x++) { set(m, x, 13, 'path'); set(m, x, 14, 'path'); }
    for (let y = 0; y < 30; y++) { set(m, 23, y, 'path'); set(m, 24, y, 'path'); }
    for (let x = 1; x < 47; x++) { set(m, x, 24, 'path'); set(m, x, 25, 'path'); }
    fillRect(m, 17, 8, 30, 17, 'cobble');
    // top row shops, doors facing down onto paths to the main road
    [['general', 2], ['smith', 9], ['pets', 16], ['boutique', 26], ['carpenter', 33], ['clinic', 40]].forEach(([id, x]) => {
      for (let y = 6; y <= 12; y++) if (m.ground[y * 48 + x + 2] === 'grass') set(m, x + 2, y, 'path');
      shop(m, id, x, 2);
    });
    [['barber', 2], ['furniture', 9]].forEach(([id, x]) => { set(m, x + 2, 23, 'path'); shop(m, id, x, 19); });
    [['mira', 16], ['tom', 26], ['rosa', 33], ['benny', 40]].forEach(([vid, x]) => { set(m, x + 2, 23, 'path'); townhouse(m, vid, x, 19); });
    W.addObj(m, { type: 'fountain', x: 19, y: 10, w: 2, h: 2, inter: 'fountain' });
    W.addObj(m, { type: 'cart', x: 27, y: 10, w: 2, h: 1, inter: 'cart' });
    W.addObj(m, { type: 'notice', x: 28, y: 15, w: 1, h: 1, inter: 'notice' });
    [[17, 8], [30, 8], [17, 17], [30, 17]].forEach(([x, y]) => W.addObj(m, { type: 'lamppost', x, y, w: 1, h: 1 }));
    [[19, 15], [26, 15]].forEach(([x, y]) => W.addObj(m, { type: 'townbench', x, y, w: 1, h: 1 }));
    [[8, 9], [13, 16], [37, 9], [44, 16], [5, 16], [40, 9]].forEach(([x, y]) => W.addObj(m, { type: 'bush', x, y, w: 1, h: 1 }));
    borderTrees(m, [[0, 13], [0, 14], [23, 0], [24, 0], [23, 29], [24, 29], [47, 13], [47, 14]]);
    W.addObj(m, { type: 'signpost', x: 45, y: 11, w: 1, h: 1, inter: 'frontierSign' });
    m.exits = [
      { x: 0, y: 13, w: 1, h: 2, to: 'farm', tx: 30.3, ty: 5.9 },
      { x: 23, y: 0, w: 2, h: 1, to: 'forest', tx: 21.9, ty: 28.4 },
      { x: 23, y: 29, w: 2, h: 1, to: 'beach', tx: 21.9, ty: 1.6 },
      { x: 47, y: 13, w: 1, h: 2, to: 'r:0,0', tx: 1.7, ty: 12.9 },
    ];
    m.walkSpots = [];
    for (let y = 8; y <= 25; y++) for (let x = 2; x < 46; x++) { const g = m.ground[y * 48 + x]; if ((g === 'cobble' || g === 'path') && !m.solid[y * 48 + x]) m.walkSpots.push([x, y]); }
    m.forage = { n: 3, area: [1, 7, 46, 27] };
    return m;
  };

  // ---------- beach ----------
  PL.buildBeach = function () {
    const m = base('beach', 44, 24, 'sand', true);
    fillRect(m, 0, 0, 43, 1, 'grass');
    fillRect(m, 0, 16, 43, 23, 'water', true);
    fillRect(m, 21, 1, 22, 7, 'path');
    fillRect(m, 30, 11, 31, 21, 'dock');
    shop(m, 'fishshop', 6, 3);
    [[14, 10], [37, 8]].forEach(([x, y]) => W.addObj(m, { type: 'umbrella', x, y, w: 1, h: 1 }));
    [[2, 5], [41, 4], [40, 11], [3, 12]].forEach(([x, y]) => W.addObj(m, { type: 'palm', x, y, w: 1, h: 1, seed: x }));
    borderTrees(m, [[21, 0], [22, 0]]);
    m.exits = [{ x: 21, y: 0, w: 2, h: 1, to: 'town', tx: 24, ty: 28.4 }];
    m.fishZone = 'sea';
    m.forage = { n: 5, area: [1, 7, 42, 15], ground: 'sand' };
    return m;
  };

  // ---------- forest ----------
  PL.buildForest = function () {
    const m = base('forest', 44, 30, 'forest', true);
    fillRect(m, 0, 17, 43, 18, 'water', true);
    fillRect(m, 21, 3, 22, 29, 'path');
    fillRect(m, 21, 17, 22, 18, 'bridge');
    W.addObj(m, { type: 'cave', x: 19, y: 0, w: 6, h: 3 });
    m.inter[key(21, 2)] = { type: 'caveDoor' }; m.inter[key(22, 2)] = { type: 'caveDoor' };
    borderTrees(m, [[21, 29], [22, 29]]);
    m.exits = [{ x: 21, y: 29, w: 2, h: 1, to: 'town', tx: 24, ty: 1.6 }];
    m.fishZone = 'river';
    m.nodeArea = { types: { bigtree: 1 }, count: 34, area: [1, 1, 42, 28], ground: 'forest' };
    m.forage = { n: 8, area: [1, 3, 42, 28], ground: 'forest' };
    return m;
  };

  // ---------- mine ----------
  PL.buildMine = function () {
    const m = base('mine', 30, 22, 'stone', false);
    for (let y = 0; y < 22; y++) for (let x = 0; x < 30; x++) if (x === 0 || y === 0 || x === 29 || y === 21) set(m, x, y, 'rockwall', true);
    W.addObj(m, { type: 'ladder', x: 15, y: 1, w: 1, h: 1, inter: 'ladder' });
    m.nodeArea = { types: { rock: 40, copper: 22, iron: 13, coal: 14, gold: 5, quartz: 6 }, count: 60, area: [1, 1, 28, 20], ground: 'stone', avoid: [13, 1, 17, 4] };
    m.dark = true;
    return m;
  };

  // ---------- farmhouse interior ----------
  PL.buildHome = function () {
    const m = base('home', 12, 9, 'floor', false);
    for (let y = 0; y < 9; y++) for (let x = 0; x < 12; x++) if (y === 0 || x === 0 || x === 11 || y === 8) set(m, x, y, 'wall', true);
    m.door = { x: 6, y: 8 };
    set(m, 6, 8, 'door', false);
    W.addObj(m, { type: 'bed', x: 1, y: 1, w: 2, h: 2, inter: 'bed' });
    W.addObj(m, { type: 'wardrobe', x: 4, y: 1, w: 1, h: 1, inter: 'wardrobe' });
    W.addObj(m, { type: 'sink', x: 7, y: 1, w: 1, h: 1, inter: 'sink' });
    W.addObj(m, { type: 'fridge', x: 8, y: 1, w: 1, h: 1, inter: 'storage' });
    W.addObj(m, { type: 'counter', x: 9, y: 1, w: 1, h: 1 });
    W.addObj(m, { type: 'mirror', x: 5, y: 1, w: 1, h: 1, inter: 'wardrobe' });
    return m;
  };

  PL.buildAll = function () {
    W.maps.town = PL.buildTown();
    W.maps.beach = PL.buildBeach();
    W.maps.forest = PL.buildForest();
    W.maps.mine = PL.buildMine();
    W.maps.home = PL.buildHome();
  };

  // ---------- daily nodes & forage ----------
  PL.state = id => (G.S.places[id] = G.S.places[id] || { nodes: {}, forage: {} });
  function freeTile(m, area, ground, st, avoid) {
    for (let i = 0; i < 60; i++) {
      const x = area[0] + rand(area[2] - area[0] + 1), y = area[1] + rand(area[3] - area[1] + 1), k = key(x, y);
      if (m.solid[y * m.w + x] || st.nodes[k] || st.forage[k] || m.inter[k]) continue;
      if (ground && m.ground[y * m.w + x] !== ground) continue;
      if (avoid && x >= avoid[0] && x <= avoid[2] && y >= avoid[1] && y <= avoid[3]) continue;
      if (m.exits.some(e => x >= e.x - 1 && x <= e.x + e.w && y >= e.y - 2 && y <= e.y + e.h + 1)) continue;
      return [x, y];
    }
    return null;
  }
  const HP = { bigtree: 6, rock: 1, copper: 2, iron: 3, gold: 4, coal: 2, quartz: 2 };
  PL.refresh = function (id) {
    const m = W.maps[id], st = PL.state(id), season = G.SKEYS[G.S.season];
    st.forage = {};
    if (id === 'mine') st.nodes = {};
    if (m.nodeArea) {
      const na = m.nodeArea, types = Object.keys(na.types), total = types.reduce((t, k) => t + na.types[k], 0);
      let have = Object.keys(st.nodes).length;
      while (have < na.count) {
        const t = freeTile(m, na.area, na.ground, st, na.avoid);
        if (!t) break;
        let r = Math.random() * total, type = types[0];
        for (const k of types) { r -= na.types[k]; if (r <= 0) { type = k; break; } }
        st.nodes[key(t[0], t[1])] = { type, hp: HP[type] || 3, v: rand(3) };
        have++;
      }
    }
    if (G.regions.isRegion(id) && G.events.meteorAt(id)) for (let i = 0; i < 3; i++) { const t = freeTile(m, m.nodeArea.area, null, st, m.nodeArea.avoid); if (t) st.nodes[key(t[0], t[1])] = { type: 'star', hp: 4, v: rand(3) }; }
    const pool = m.foragePool || (G.FORAGE[id] && G.FORAGE[id][season]);
    if (m.forage && pool && pool.length) {
      const n = (m.forage.n + rand(3)) * (G.events.bloom() ? 2 : 1);
      for (let i = 0; i < n; i++) {
        const t = freeTile(m, m.forage.area, m.forage.ground === undefined ? 'grass' : m.forage.ground, st);
        if (t) st.forage[key(t[0], t[1])] = pool[rand(pool.length)];
      }
    }
    st.day = G.dayIndex();
  };
  PL.ensure = function (id) {
    const m = W.maps[id];
    if (!m || (!m.nodeArea && !m.forage)) return;
    const st = PL.state(id);
    if (st.day !== G.dayIndex()) PL.refresh(id);
  };
  PL.endDay = function () {
    const S = G.S, day = G.dayIndex();
    for (const id in S.places) {
      S.places[id].day = -1;
      // forget the daily resources of frontier regions you haven't visited in a while (they regenerate)
      if (G.regions.isRegion(id) && (!S.regions[id] || day - (S.regions[id].last || 0) > 7)) delete S.places[id];
    }
  };

  // ---------- interaction in these maps ----------
  PL.solidAt = function (m, x, y) {
    const st = G.S.places[m.id];
    return !!(st && st.nodes[key(x, y)]);
  };

  // hit a node with a tool; returns true if something happened
  PL.useTool = function (m, x, y) {
    const st = PL.state(m.id), k = key(x, y), n = st.nodes[k], it = G.selItem();
    if (!n || !it) return false;
    const lvl = id => (G.S.tools && G.S.tools[id]) || 0;
    const cx = x * T + T / 2, cy = y * T + T / 2;
    if (n.type === 'bigtree') {
      if (it.id !== 'axe') { G.ui.toast('Use the axe on trees.'); return true; }
      if (!G.life.spend(3)) return true;
      n.hp -= 1 + lvl('axe');
      G.fx.burst(cx, cy, '#a0703c', 6); G.audio.sfx('chop'); G.P.useT = .3;
      if (n.hp <= 0) {
        delete st.nodes[k];
        G.give('wood', 8);
        if (Math.random() < .3) G.give('hazelnut', 1);
        G.fx.pop(cx, cy - 30, '+8 Wood');
      }
      return true;
    }
    if (it.id !== 'pick') { G.ui.toast('Use the pickaxe on rocks.'); return true; }
    if (!G.life.spend(2)) return true;
    n.hp -= 1 + lvl('pick');
    G.fx.burst(cx, cy, '#a39f97', 7); G.audio.sfx('rock'); G.P.useT = .3;
    if (n.hp <= 0) {
      delete st.nodes[k];
      const drop = {
        rock: [['stone', 1 + rand(2)], Math.random() < .08 ? ['coal', 1] : null],
        copper: [['copper_ore', 1 + rand(3)]], iron: [['iron_ore', 1 + rand(2)]], gold: [['gold_ore', 1 + rand(2)]],
        coal: [['coal', 1 + rand(2)]], quartz: [['quartz', 1]], star: [['star_shard', 1]],
      }[n.type] || [[n.type, 1 + rand(2)]];
      drop.splice(0, drop.length, ...drop.filter(Boolean));
      drop.forEach(([id, q]) => { G.give(id, q); G.fx.pop(cx, cy - 30, `+${q} ${G.ITEMS[id].name}`); });
    }
    return true;
  };

  PL.pickForage = function (m, x, y) {
    const st = G.S.places[m.id], k = key(x, y);
    if (!st || !st.forage[k]) return false;
    const id = st.forage[k];
    delete st.forage[k];
    G.give(id, 1);
    G.fx.pop(x * T + T / 2, y * T, `+1 ${G.ITEMS[id].name}`);
    G.audio.sfx('harvest');
    return true;
  };

  PL.interact = function (m, x, y, inter) {
    if (!inter) return false;
    switch (inter.type) {
      case 'shopDoor': G.shops.open(inter.shop); return true;
      case 'townhouse': {
        const v = G.VILLAGERS[inter.vid];
        G.ui.toast(G.villagers.out() ? `${v.name}'s house. They're out in town right now.` : `${v.name}'s house. It's late — better not knock.`);
        return true;
      }
      case 'cart': G.shops.open('cart'); return true;
      case 'notice': G.villagers.openBoard(); return true;
      case 'fountain': G.life.drink(25, 'You sip from the fountain. Refreshing!'); return true;
      case 'caveDoor': G.warp('mine', 15.5, 2.8, 'down'); return true;
      case 'ladder': G.warp('forest', 21.9, 3.8, 'down'); return true;
      case 'bed':
        G.ui.confirm('Go to bed?', 'End the day, save the game and wake up tomorrow morning.', 'Sleep', () => W.endDay(false));
        return true;
      case 'wardrobe': G.life.openWardrobe(); return true;
      case 'sink': G.life.drink(50, 'You drink a glass of cool water.'); return true;
      case 'storage': G.ui.openStorage('Fridge'); return true;
      case 'frontierSign': G.ui.toast('East: THE FRONTIER — endless lands, rare seeds, strange fish and lost recipes. (Press J for your journal map.)'); return true;
    }
    return G.regions.interact(m, inter);
  };

  PL.prompt = function (m, x, y, inter) {
    const st = G.S.places[m.id], k = key(x, y);
    if (st && st.forage[k]) return 'Pick up ' + G.ITEMS[st.forage[k]].name;
    if (st && st.nodes[k]) return st.nodes[k].type === 'bigtree' ? 'Chop (axe)' : 'Mine (pickaxe)';
    if (!inter) return '';
    return {
      shopDoor: inter.shop && G.SHOPS[inter.shop] ? 'Enter ' + G.SHOPS[inter.shop].name : '', townhouse: 'Knock', cart: 'Browse the cart', notice: 'Notice board',
      fountain: 'Drink', caveDoor: 'Enter the mine', ladder: 'Climb out', bed: 'Sleep', wardrobe: 'Change clothes', sink: 'Drink water', storage: 'Open fridge', frontierSign: 'Read sign',
    }[inter.type] || G.regions.PROMPTS[inter.type] || '';
  };
})();
