// The Frontier: an endless grid of procedurally generated regions east of town.
// Region (0,0) is the Trailhead. Every region is built from the world seed + its coordinates:
// biome, layout, water, decorations, resources, forage, fish and one special feature.
(function () {
  const T = G.TILE, W = G.world, GN = G.gen;
  const RG = G.regions = {};
  const MW = 36, MH = 26;
  const key = (x, y) => x + ',' + y;
  const BN = () => G.BIOMES.length;

  RG.id = (rx, ry) => `r:${rx},${ry}`;
  RG.parse = id => id.slice(2).split(',').map(Number);
  RG.isRegion = id => typeof id === 'string' && id.startsWith('r:');

  RG.biomeAt = function (rx, ry) {
    if (rx === 0 && ry === 0) return G.BIOMES[0];
    const R = GN.rng('biome', Math.floor((rx + 1000) / 2), Math.floor((ry + 1000) / 2));
    let i = Math.floor(R() * BN());
    const R2 = GN.rng('bjit', rx, ry);
    if (R2() < .25) i = (i + 1 + Math.floor(R2() * (BN() - 1))) % BN();
    return G.BIOMES[i];
  };
  const FEATURES = [['settlement', 22], ['ruins', 20], ['camp', 15], ['shrine', 12], ['monolith', 10], ['lake', 11], ['grove', 10]];
  RG.info = function (rx, ry) {
    const b = RG.biomeAt(rx, ry), bi = G.BIOMES.indexOf(b), R = GN.rng('region', rx, ry);
    const dist = Math.abs(rx) + Math.abs(ry), tier = Math.min(8, 1 + Math.floor(dist / 2));
    let feature = 'settlement';
    if (rx || ry) { let r = R() * 100; for (const [f, w] of FEATURES) { r -= w; if (r <= 0) { feature = f; break; } } }
    const uniq = (f, n) => { const s = new Set(); for (let i = 0; i < n * 4 && s.size < n; i++) s.add(f()); return [...s]; };
    return {
      rx, ry, biome: b, tier, dist, feature,
      name: rx === 0 && ry === 0 ? 'Trailhead Meadow' : `${GN.pick(R, b.adj)} ${GN.pick(R, b.names)}`,
      crops: uniq(() => 'gc' + ((tier - 1) * 10 + GN.int(R, 0, 14)), 3),
      forage: uniq(() => 'gx' + (bi * 100 + GN.int(R, 0, Math.min(9, 3 + tier))), 3),
      mats: uniq(() => 'gm' + (bi * 100 + GN.int(R, 0, Math.min(5, 1 + tier))), 2),
      fish: uniq(() => 'gf' + (bi * 100 + GN.int(R, 0, Math.min(14, 2 + tier * 2))), 3),
      recipe: 'gr' + GN.int(R, 0, 40 * tier),
      machine: 'gb' + GN.int(R, 0, GN.MACH_T.length * Math.min(4, tier) - 1),
    };
  };
  RG.state = id => (G.S.regions[id] = G.S.regions[id] || {});

  // ---------- map building ----------
  RG.build = function (id) {
    const [rx, ry] = RG.parse(id), inf = RG.info(rx, ry), b = inf.biome, R = GN.rng('layout', rx, ry);
    const m = { id, w: MW, h: MH, ground: new Array(MW * MH).fill('g0'), solid: new Uint8Array(MW * MH), objects: [], inter: {}, outdoor: true, exits: [], region: true, biome: b, info: inf, name: inf.name, rx, ry };
    const set = (x, y, g, solid) => { if (x < 0 || y < 0 || x >= MW || y >= MH) return; m.ground[y * MW + x] = g; m.solid[y * MW + x] = solid ? 1 : 0; };
    const blob = (cx, cy, rxx, ryy, g, solid) => { for (let y = Math.floor(cy - ryy); y <= cy + ryy; y++) for (let x = Math.floor(cx - rxx); x <= cx + rxx; x++) { const dx = (x + .5 - cx) / rxx, dy = (y + .5 - cy) / ryy; if (dx * dx + dy * dy <= 1 + (R() - .5) * .25) set(x, y, g, solid); } };
    for (let i = 0; i < 7; i++) blob(GN.int(R, 2, 33), GN.int(R, 2, 23), GN.int(R, 2, 5), GN.int(R, 2, 4), 'g1', false);
    const liquid = b.wk === 'lava' ? 'lava' : 'water';
    const FEAT = [22, 2, 30, 9]; // feature area
    if (b.wk === 'sea') { for (let y = 19; y < MH; y++) for (let x = 0; x < MW; x++) set(x, y, 'water', true); for (let x = 0; x < MW; x++) if (R() < .5) set(x, 18, 'water', true); }
    else if (inf.feature === 'lake') blob(10, 18, 7, 4, liquid, true);
    else if (R() < .7) for (let i = 0, n = GN.int(R, 1, 2); i < n; i++) blob(GN.pick(R, [7, 9, 27, 29]), GN.pick(R, [6, 19, 20]), GN.int(R, 2, 4), GN.int(R, 2, 3), liquid, true);
    // paths: a cross linking the four exits, bridges over water
    const pathAt = (x, y) => set(x, y, m.ground[y * MW + x] === 'water' || m.ground[y * MW + x] === 'lava' ? 'bridge' : 'path', false);
    for (let x = 0; x < MW; x++) { pathAt(x, 12); pathAt(x, 13); }
    for (let y = 0; y < MH; y++) { pathAt(17, y); pathAt(18, y); }
    for (let y = FEAT[1]; y <= FEAT[3]; y++) for (let x = FEAT[0]; x <= FEAT[2]; x++) if (m.ground[y * MW + x] !== 'path') set(x, y, 'g0', false);
    // border of biome decorations, with gaps for the exits
    const gaps = new Set(['0,12', '0,13', '35,12', '35,13', '17,0', '18,0', '17,25', '18,25']);
    const decoStyle = b.deco[0];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      if ((x === 0 || y === 0 || x === MW - 1 || y === MH - 1) && !gaps.has(key(x, y)) && !m.solid[y * MW + x]) W.addObj(m, { type: 'deco', style: decoStyle, biome: b.id, x, y, w: 1, h: 1, seed: x * 7 + y });
    }
    // scattered decorations
    const free = (x, y) => !m.solid[y * MW + x] && m.ground[y * MW + x] !== 'path' && m.ground[y * MW + x] !== 'bridge' && !(x >= FEAT[0] - 1 && x <= FEAT[2] + 1 && y >= FEAT[1] - 1 && y <= FEAT[3] + 1) && !(x <= 3 && y >= 9 && y <= 15);
    for (let i = 0; i < 46; i++) {
      const x = GN.int(R, 2, MW - 3), y = GN.int(R, 2, MH - 3);
      if (free(x, y) && free(x + 1, y) && free(x, y + 1)) W.addObj(m, { type: 'deco', style: GN.pick(R, b.deco), biome: b.id, x, y, w: 1, h: 1, seed: i });
    }
    // feature
    const st = { x: 24, y: 5 };
    switch (inf.feature) {
      case 'settlement': W.addObj(m, { type: 'stall', rid: id, x: 24, y: 5, w: 2, h: 1, inter: 'trader' }); W.addObj(m, { type: 'deco', style: 'tree_round', biome: b.id, x: 28, y: 4, w: 1, h: 1, seed: 3 }); break;
      case 'ruins': W.addObj(m, { type: 'ruins', x: 23, y: 3, w: 4, h: 2 }); W.addObj(m, { type: 'relic', rid: id, x: 25, y: 6, w: 1, h: 1, inter: 'relic' }); break;
      case 'camp': W.addObj(m, { type: 'tent', rid: id, x: 24, y: 4, w: 2, h: 2, inter: 'camp' }); W.addObj(m, { type: 'campfire', x: 27, y: 6, w: 1, h: 1 }); m.inter[key(24, 5)] = m.inter[key(25, 5)] = { type: 'camp' }; break;
      case 'shrine': W.addObj(m, { type: 'shrine', rid: id, x: 25, y: 5, w: 1, h: 1, inter: 'shrine' }); break;
      case 'monolith': W.addObj(m, { type: 'monolith', rid: id, x: 25, y: 4, w: 1, h: 2, inter: 'monolith' }); break;
    }
    W.addObj(m, { type: 'signpost', x: 3, y: 11, w: 1, h: 1, inter: 'signpost' });
    // exits to neighbours (Trailhead's west exit leads back to town)
    const home = rx === 0 && ry === 0;
    m.exits = [
      { x: 0, y: 12, w: 1, h: 2, to: home ? 'town' : RG.id(rx - 1, ry), tx: home ? 46.3 : 34.3, ty: home ? 13.9 : 12.9 },
      { x: 35, y: 12, w: 1, h: 2, to: RG.id(rx + 1, ry), tx: 1.7, ty: 12.9 },
      { x: 17, y: 0, w: 2, h: 1, to: RG.id(rx, ry - 1), tx: 17.9, ty: 24.3 },
      { x: 17, y: 25, w: 2, h: 1, to: RG.id(rx, ry + 1), tx: 17.9, ty: 1.7 },
    ];
    // resources & forage (refreshed daily by places.js)
    const types = { rock: 16, copper: 10, coal: 6, iron: inf.tier > 1 ? 8 : 2, gold: inf.tier > 3 ? 4 : 0, quartz: inf.tier > 2 ? 3 : 0 };
    inf.mats.forEach(id => types[id] = 14);
    if (['meadow', 'swamp', 'jungle', 'autumn', 'mushroom'].includes(b.id)) types.bigtree = 10;
    for (const k in types) if (!types[k]) delete types[k];
    m.nodeArea = { types, count: 16 + inf.tier * 2, area: [2, 2, 33, 23], avoid: FEAT };
    m.forage = { n: inf.feature === 'grove' ? 10 : 4, area: [2, 2, 33, 23], ground: null };
    m.foragePool = inf.forage.concat(inf.feature === 'grove' ? inf.forage : []);
    const hasWater = m.ground.some(g => g === 'water');
    m.fishZone = hasWater ? 'b:' + b.id : null;
    inf.fish.forEach(f => G.FISH[f]);   // register this biome's fish
    return m;
  };

  // keep a few region maps in memory
  const order = [];
  RG.ensureMap = function (id) {
    if (W.maps[id]) return W.maps[id];
    W.maps[id] = RG.build(id);
    order.push(id);
    while (order.length > 6) { const old = order.shift(); if (old !== G.P.scene) delete W.maps[old]; }
    return W.maps[id];
  };
  RG.onEnter = function (id) {
    if (!RG.isRegion(id)) return;
    const st = RG.state(id), m = W.maps[id], first = !st.visited;
    st.visited = true; st.last = G.dayIndex();
    if (first) {
      G.ui.toast(`Discovered: ${m.name} (${m.rx}, ${m.ry})`, 'good');
      G.audio.sfx('discover');
      G.S.stats.regions = (G.S.stats.regions || 0) + 1;
    }
  };

  // ---------- features ----------
  const TRADER_NAMES = ['Ondra', 'Pim', 'Sefa', 'Bram', 'Lio', 'Maru', 'Tesk', 'Yara', 'Quill', 'Nell', 'Orrin', 'Juno', 'Kip', 'Vesta'];
  RG.npcPal = function (id) {
    const R = GN.rng('npc', id);
    return { skin: GN.pick(R, G.SKINS), hair: GN.pick(R, G.HAIR.colors), hs: GN.pick(R, ['short', 'long', 'bun', 'spiky', 'bob']), shirt: GN.hsl(R() * 360, 55, 55), pants: GN.hsl(R() * 360, 30, 35), hat: GN.pick(R, ['none', 'cap', 'beanie', 'straw', 'tophat']), seed: Math.floor(R() * 99) };
  };
  RG.npcName = id => GN.pick(GN.rng('npcname', id), TRADER_NAMES);

  function traderStock(id) {
    const st = RG.state(id), day = G.dayIndex();
    if (st.stock && st.stock.day === day) return st.stock;
    const [rx, ry] = RG.parse(id), inf = RG.info(rx, ry), R = GN.rng('stock', id, day);
    const items = [];
    inf.crops.forEach(c => items.push({ id: 'seed_' + c, qty: GN.int(R, 3, 10) }));
    inf.forage.slice(0, 2).forEach(f => items.push({ id: f, qty: GN.int(R, 1, 4) }));
    inf.mats.forEach(f => items.push({ id: f, qty: GN.int(R, 2, 6) }));
    if (R() < .45) items.push({ id: 'scroll_' + inf.recipe, qty: 1 });
    if (R() < .3) items.push({ id: 'bp_' + inf.machine, qty: 1 });
    items.forEach(i => i.price = Math.max(10, Math.round(G.ITEMS[i.id].price * (1.1 + R() * .5))));
    const wantPool = Object.keys(G.CROPS).filter(c => !G.CROPS[c].gen).concat(['wine', 'jam', 'cheese', 'copper_bar', 'iron_bar']);
    st.stock = { day, items, want: GN.pick(R, wantPool) };
    return st.stock;
  }
  RG.openTrader = function (id) {
    const name = RG.npcName(id), m = W.maps[id];
    G.audio.sfx('talk');
    let tab = 'buy';
    G.ui.open(`${name}'s Stall`, b => {
      const el = G.ui.el, S = G.S, stock = traderStock(id);
      b.append(el('p', null, `“Welcome to ${m.name}! Goods you won't find in town.” <span class="muted">Today ${name} pays <b>2.5×</b> for ${G.ITEMS[stock.want].name}.</span>`));
      const tabs = el('div', 'tabs');
      ['buy', 'sell'].forEach(t => { const x = el('button', 'btn' + (tab === t ? ' sel' : ''), t === 'buy' ? 'Buy' : 'Sell'); x.onclick = () => { tab = t; G.ui.refresh(); }; tabs.append(x); });
      tabs.append(el('span', 'gold-chip', `$ ${S.gold.toLocaleString()}`));
      b.append(tabs);
      if (tab === 'buy') {
        const l = el('div', 'list');
        stock.items.forEach(s => {
          const it = G.ITEMS[s.id], row = el('div', 'rrow');
          row.dataset.id = s.id;
          row.append(el('div', 'ri', G.ui.icon(s.id)), el('div', 'rt', `<b>${it.name}</b> <span class="muted">${s.qty} left</span><div class="muted">${it.desc || ''}</div>`), el('div', 'rp', `$${s.price}`));
          const bb = el('button', 'btn primary', 'Buy');
          bb.disabled = s.qty < 1;
          bb.onclick = () => { if (!G.pay({ gold: s.price })) { G.ui.toast('Not enough gold.', 'bad'); return; } s.qty--; G.give(s.id, 1); G.ui.refresh(); };
          row.append(bb);
          l.append(row);
        });
        b.append(l);
      } else {
        const g = el('div', 'grid');
        S.inv.forEach(st => g.append(G.ui.slot(st, {
          onClick: e => {
            if (!st) return;
            const it = G.ITEMS[st.id];
            let p = G.sellPrice(it);
            if (it.type === 'tool' || p <= 0) return;
            if (st.id === stock.want) p = Math.round(p * 2.5);
            const n = e.shiftKey ? st.qty : 1;
            G.Inv.remove(S.inv, st.id, n); S.gold += p * n; G.audio.sfx('coin');
            G.ui.toast(`Sold ${n} ${it.name} for $${p * n}`, 'good'); G.ui.refresh();
          },
        })));
        b.append(el('p', 'muted', 'Click to sell one, shift-click for the stack.'), g);
      }
    });
  };

  RG.openRelic = function (id) {
    const st = RG.state(id);
    if (st.relic) { G.ui.toast('The relic chest is empty now.'); return; }
    const [rx, ry] = RG.parse(id), inf = RG.info(rx, ry), R = GN.rng('relic', id);
    st.relic = true;
    const loot = [['gold', 80 * inf.tier + GN.int(R, 0, 200)]];
    loot.push(R() < .55 ? ['scroll_' + inf.recipe, 1] : ['bp_' + inf.machine, 1]);
    loot.push(['seed_gc' + ((inf.tier) * 10 + GN.int(R, 0, 15)), GN.int(R, 3, 8)]);
    if (R() < .4) loot.push(['star_shard', 1]);
    loot.forEach(([i, q]) => { if (i === 'gold') G.S.gold += q; else G.give(i, q); });
    G.audio.sfx('discover');
    G.ui.open('Ancient Relic', b => {
      b.append(G.ui.el('p', null, 'The old chest creaks open. Inside you find:'));
      const l = G.ui.el('div', 'list');
      loot.forEach(([i, q]) => l.append(G.ui.el('div', 'rrow', i === 'gold' ? `<div class="ri q-big">$</div><div class="rt"><b>${q} gold</b></div>` : `<div class="ri">${G.ui.icon(i)}</div><div class="rt"><b>${G.ITEMS[i].name}</b> ×${q}<div class="muted">${G.ITEMS[i].desc || ''}</div></div>`)));
      b.append(l);
      const c = G.ui.el('button', 'btn primary', 'Wonderful!'); c.onclick = G.ui.close; b.append(c);
    });
  };

  RG.useShrine = function (id) {
    const st = RG.state(id), today = G.dayIndex(), S = G.S;
    if (st.shrine === today) { G.ui.toast('The shrine is resting. Come back tomorrow.'); return; }
    st.shrine = today;
    S.energy = G.MAX_ENERGY; S.needs.health = Math.min(100, S.needs.health + 30); S.needs.sick = false;
    S.needs.thirst = Math.min(100, S.needs.thirst + 30);
    G.audio.sfx('heart');
    G.ui.toast('A warm light washes over you. Energy restored, health renewed!', 'good');
  };

  function quest(id) {
    const st = RG.state(id), [rx, ry] = RG.parse(id), inf = RG.info(rx, ry);
    if (st.quest) return st.quest;
    const R = GN.rng('quest', id, st.questsDone || 0);
    const pool = inf.forage.concat(inf.mats, Object.keys(G.CROPS).filter(c => !G.CROPS[c].gen && G.CROPS[c].seasons.includes(G.SKEYS[G.S.season])));
    const it = GN.pick(R, pool);
    const qty = G.ITEMS[it].price > 100 ? GN.int(R, 1, 3) : GN.int(R, 3, 8);
    const reward = R() < .5 ? ['scroll_' + ('gr' + GN.int(R, 0, 40 * inf.tier)), 1] : ['seed_gc' + (inf.tier * 10 + GN.int(R, 0, 15)), 5];
    st.quest = { item: it, qty, gold: Math.round(G.ITEMS[it].price * qty * 2 + 50 * inf.tier), reward };
    return st.quest;
  }
  RG.openCamp = function (id) {
    const name = RG.npcName(id + 'camp'), st = RG.state(id);
    G.audio.sfx('talk');
    G.ui.open(`${name}'s Camp`, b => {
      const el = G.ui.el, q = quest(id), have = G.countAll(q.item);
      b.append(el('p', 'speech', `“Traveler! I'm ${name}. I need <b>${q.qty} × ${G.ITEMS[q.item].name}</b> for my journey. Help me out?”`));
      b.append(el('div', 'rrow', `<div class="ri">${G.ui.icon(q.item)}</div><div class="rt">You have ${have}/${q.qty}</div>`));
      b.append(el('p', null, `Reward: <b>$${q.gold}</b> + ${G.ITEMS[q.reward[0]].name} ×${q.reward[1]}`));
      const d = el('button', 'btn primary', 'Hand it over');
      d.disabled = have < q.qty;
      d.onclick = () => {
        G.takeAll(q.item, q.qty); G.S.gold += q.gold; G.give(q.reward[0], q.reward[1]);
        st.quest = null; st.questsDone = (st.questsDone || 0) + 1;
        G.audio.sfx('discover'); G.ui.toast(`${name} thanks you! +$${q.gold}`, 'good'); G.ui.close();
      };
      b.append(d);
    });
  };

  const LORE_A = ['Long ago', 'Before the towns', 'In the age of stars', 'When the rivers were young', 'Under a violet moon'];
  const LORE_B = ['the first farmers', 'a wandering chef', 'the sky-folk', 'the old traders', 'a forgotten queen'];
  const LORE_C = ['planted seeds that never stopped growing', 'cooked a meal that fed a thousand', 'carved these stones to mark the endless road', 'hid their recipes in the ruins', 'followed the comets east'];
  RG.openMonolith = function (id) {
    const st = RG.state(id), [rx, ry] = RG.parse(id), inf = RG.info(rx, ry), R = GN.rng('lore', id);
    const text = `${GN.pick(R, LORE_A)}, ${GN.pick(R, LORE_B)} ${GN.pick(R, LORE_C)}.`;
    let reward = '';
    if (!st.monolith) {
      st.monolith = true;
      const g = 50 * inf.tier; G.S.gold += g;
      for (let i = 0; i < 3; i++) { const dx = GN.int(R, -3, 3), dy = GN.int(R, -3, 3); RG.state(RG.id(rx + dx, ry + dy)).known = true; }
      reward = `<p class="muted">You feel wiser. +$${g}, and three nearby regions appear on your journal map.</p>`;
      G.audio.sfx('discover');
    }
    G.ui.open('Ancient Monolith', b => { b.append(G.ui.el('p', 'speech', `The runes glow: “${text}”`)); b.append(G.ui.el('div', null, reward)); });
  };

  RG.openSign = function (m) {
    const nb = [['West', m.rx - 1, m.ry], ['East', m.rx + 1, m.ry], ['North', m.rx, m.ry - 1], ['South', m.rx, m.ry + 1]];
    G.ui.open('Signpost', b => {
      const el = G.ui.el;
      b.append(el('p', 'speech', `<b>${m.name}</b> · region (${m.rx}, ${m.ry}) · ${m.biome.id} · danger & riches level ${m.info.tier}`));
      const l = el('div', 'list');
      nb.forEach(([d, x, y]) => {
        const name = x === -1 && y === 0 ? 'Town' : RG.info(x, y).name;
        const f = x === -1 && y === 0 ? '' : RG.state(RG.id(x, y)).visited ? ` · ${RG.info(x, y).feature}` : '';
        l.append(el('div', 'rrow', `<div class="rt"><b>${d}</b> → ${name} <span class="muted">(${x}, ${y})${f}</span></div>`));
      });
      b.append(l);
      b.append(el('p', 'muted', 'The frontier goes on forever. Regions farther from town hold rarer crops, fish, materials and recipes.'));
    });
  };

  RG.interact = function (m, inter) {
    switch (inter.type) {
      case 'trader': RG.openTrader(m.id); return true;
      case 'relic': RG.openRelic(m.id); return true;
      case 'shrine': RG.useShrine(m.id); return true;
      case 'camp': RG.openCamp(m.id); return true;
      case 'monolith': RG.openMonolith(m.id); return true;
      case 'signpost': RG.openSign(m); return true;
    }
    return false;
  };
  RG.PROMPTS = { trader: 'Trade', relic: 'Open relic', shrine: 'Pray at shrine', camp: 'Talk to traveler', monolith: 'Read monolith', signpost: 'Read signpost' };
})();
