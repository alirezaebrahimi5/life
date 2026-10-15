// Building & automation: the Structure Book (crafting), placing structures on the farm,
// furniture in your home / restaurant, and a small Factorio-style simulation of
// conveyor belts, machines, harvesters, planters and storage links.
(function () {
  const T = G.TILE, A = G.art, W = G.world;
  const B = G.build = {};
  const key = (x, y) => x + ',' + y;
  const DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const BELT_SPEED = 1.8;

  // ---------- machine definitions ----------
  const isFruit = id => { const it = G.ITEMS[id]; return it && (it.type === 'crop' || it.type === 'forage') && it.cat === 'fruit'; };
  const isVeg = id => { const it = G.ITEMS[id]; return it && (it.type === 'crop' || it.type === 'forage') && it.cat === 'veg'; };
  B.MACHINES = {
    furnace: { time: 12, label: 'Ore + Coal → Bar', recipes: [{ in: { copper_ore: 1, coal: 1 }, out: 'copper_bar' }, { in: { iron_ore: 1, coal: 1 }, out: 'iron_bar' }, { in: { gold_ore: 1, coal: 1 }, out: 'gold_bar' }] },
    kiln: { time: 15, label: '10 Wood → Coal', recipes: [{ in: { wood: 10 }, out: 'coal' }] },
    press: { time: 20, label: 'Milk → Cheese', recipes: [{ in: { milk: 1 }, out: 'cheese' }] },
    automill: { time: 6, label: 'Wheat → Flour', recipes: [{ in: { wheat: 1 }, out: 'flour' }] },
    jar: { time: 40, label: 'Fruit → Jam · Vegetable → Pickles', dyn: id => isFruit(id) ? 'jam' : isVeg(id) ? 'pickles' : null },
    keg: { time: 60, label: 'Fruit → Wine · Vegetable → Juice', dyn: id => isFruit(id) ? 'wine' : isVeg(id) ? 'juice' : null },
  };
  const kindOf = id => (G.BLUEPRINTS[id] && G.BLUEPRINTS[id].kind) || null;
  function accepts(o, id) {
    const k = kindOf(o.id);
    if (k === 'machine') {
      const M = B.MACHINES[o.id];
      if (M.dyn) return !!M.dyn(id) && total(o.inBuf) < 10;
      const r = M.recipes.find(r => r.in[id]);
      return !!r && (o.inBuf[id] || 0) < Math.max(20, r.in[id] * 4);
    }
    if (k === 'planter') return G.ITEMS[id] && G.ITEMS[id].type === 'seed' && total(o.inBuf) < 99;
    return false;
  }
  const total = buf => Object.values(buf || {}).reduce((a, b) => a + b, 0);
  const addBuf = (buf, id, n = 1) => { buf[id] = (buf[id] || 0) + n; };
  const takeBuf = (buf, id, n = 1) => { buf[id] -= n; if (buf[id] <= 0) delete buf[id]; };
  const firstOf = buf => Object.keys(buf || {})[0];

  function fresh(id, dir) {
    const o = { id, dir: dir || 'down' };
    const k = kindOf(id);
    if (k === 'chest') o.inv = new Array(18).fill(null);
    if (['machine', 'planter', 'harvester', 'collector'].includes(k)) { o.inBuf = {}; o.outBuf = {}; o.t = 0; }
    if (k === 'gate') o.open = false;
    return o;
  }
  B.migrate = function (S) {
    for (const k in S.placed) if (typeof S.placed[k] === 'string') S.placed[k] = fresh(S.placed[k]);
    S.floors = S.floors || {};
    S.decor = S.decor || { home: {}, rest: {} };
  };

  // ---------- collisions ----------
  B.solidAt = function (m, x, y) {
    const S = G.S;
    if (m.id === 'farm') {
      const o = S.placed[key(x, y)];
      if (!o) return false;
      const k = kindOf(o.id);
      if (k === 'belt') return false;
      if (k === 'gate') return !o.open;
      return true;
    }
    const d = S.decor[m.id] && S.decor[m.id][key(x, y)];
    if (!d) return false;
    const f = G.FURNITURE[d.id];
    return !(f.floor || f.wall);
  };

  // ---------- placing & picking up ----------
  B.place = function (scene, x, y, id) {
    const S = G.S, m = W.maps[scene], k = key(x, y), it = G.ITEMS[id];
    const p = G.P, pt = { x: Math.floor(p.x / T), y: Math.floor((p.y - 6) / T) };
    const fail = msg => { G.ui.toast(msg || "You can't place that here."); return false; };
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) return fail();
    if (it.type === 'furniture') {
      if (scene !== 'home' && scene !== 'rest') return fail('Furniture goes inside your home or restaurant.');
      const f = G.FURNITURE[id], dec = S.decor[scene];
      if (f.wall) {
        if (y !== 0 || x < 1 || x > m.w - 2) return fail('Hang this on the top wall.');
        if (Object.keys(dec).some(kk => kk === k)) return fail();
      } else {
        if (m.solid[y * m.w + x] || m.inter[k] || dec[k] || (m.door && m.door.x === x && m.door.y === y)) return fail();
        if (!f.floor && pt.x === x && pt.y === y) return fail('Step aside first.');
        if (scene === 'rest' && x === 8) return fail('Keep the aisle (center column) clear for customers.');
      }
      dec[k] = { id };
      G.Inv.remove(S.inv, id, 1);
      G.audio.sfx('place');
      return true;
    }
    if (scene !== 'farm') return fail('Build structures on your farm.');
    const bp = G.BLUEPRINTS[id];
    if (!bp) return fail();
    const g = m.ground[y * m.w + x];
    if (m.solid[y * m.w + x] || g === 'water' || S.debris[k] || m.exits.some(e => x >= e.x && x < e.x + e.w && y >= e.y && y < e.y + e.h)) return fail();
    if (bp.layer === 'floor') {
      if (S.floors[k] || S.soil[k]) return fail(S.soil[k] ? 'Remove the tilled soil first (pickaxe).' : null);
      S.floors[k] = id;
    } else {
      if (S.placed[k]) return fail();
      if (S.soil[k] && S.soil[k].crop) return fail('There is a crop here.');
      if (bp.kind !== 'belt' && pt.x === x && pt.y === y) return fail('Step aside first.');
      if (S.soil[k]) delete S.soil[k];
      S.placed[k] = fresh(id, G.P.dir);
    }
    G.Inv.remove(S.inv, id, 1);
    G.audio.sfx('place');
    return true;
  };

  B.pickup = function (scene, x, y) {
    const S = G.S, k = key(x, y);
    if (scene === 'farm') {
      const o = S.placed[k];
      if (o) {
        delete S.placed[k];
        G.give(o.id, 1);
        if (o.inv) o.inv.forEach(s => s && G.give(s.id, s.qty));
        [o.inBuf, o.outBuf].forEach(b => { for (const id in b || {}) G.give(id, b[id]); });
        if (o.item) G.give(o.item.id, 1);
        G.audio.sfx('rock');
        return true;
      }
      if (S.floors[k]) { G.give(S.floors[k], 1); delete S.floors[k]; G.audio.sfx('rock'); return true; }
      return false;
    }
    const dec = S.decor[scene];
    if (dec && dec[k]) { G.give(dec[k].id, 1); delete dec[k]; G.audio.sfx('rock'); return true; }
    return false;
  };

  // ---------- item transfer between tiles ----------
  function insertAt(x, y, id) {
    const S = G.S, k = key(x, y), o = S.placed[k];
    if (!o) {
      if (x === 8 && y === 4) return G.Inv.add(S.shipping, id, 1) === 0;  // shipping bin
      if (x === 9 && y === 4) return G.Inv.add(S.storage, id, 1) === 0;   // farm chest
      return false;
    }
    const kd = kindOf(o.id);
    if (kd === 'belt') { if (o.item) return false; o.item = { id, p: 0 }; return true; }
    if (kd === 'chest') return G.Inv.add(o.inv, id, 1) === 0;
    if (kd === 'link') return G.Inv.add(S.storage, id, 1) === 0;
    if (accepts(o, id)) { addBuf(o.inBuf, id); return true; }
    return false;
  }
  function pushOut(x, y, o) {
    const id = firstOf(o.outBuf);
    if (!id) return;
    const d = DIR[o.dir];
    if (insertAt(x + d[0], y + d[1], id)) takeBuf(o.outBuf, id);
  }

  // ---------- simulation ----------
  B.update = function (dt) {
    const S = G.S;
    for (const k in S.placed) {
      const o = S.placed[k], kd = kindOf(o.id);
      if (!kd || kd === 'wall' || kd === 'deco' || kd === 'sprinkler' || kd === 'chest' || kd === 'link' || kd === 'gate' || kd === 'tiller') continue;
      const c = k.indexOf(','), x = +k.slice(0, c), y = +k.slice(c + 1);
      if (kd === 'belt') {
        if (!o.item) continue;
        o.item.p = Math.min(1, o.item.p + dt * BELT_SPEED);
        if (o.item.p >= 1) { const d = DIR[o.dir]; if (insertAt(x + d[0], y + d[1], o.item.id)) o.item = null; }
        continue;
      }
      o.pushT = (o.pushT || 0) - dt;
      if (o.outBuf && o.pushT <= 0) { o.pushT = .4; pushOut(x, y, o); }
      o.t = (o.t || 0) - dt;
      if (kd === 'machine') {
        const M = B.MACHINES[o.id];
        if (!o.cur) {
          if (total(o.outBuf) >= 20) continue;
          if (M.dyn) {
            const id = firstOf(o.inBuf);
            if (id) { takeBuf(o.inBuf, id); o.cur = M.dyn(id); o.t = M.time; }
          } else {
            const r = M.recipes.find(r => Object.keys(r.in).every(i => (o.inBuf[i] || 0) >= r.in[i]));
            if (r) { for (const i in r.in) takeBuf(o.inBuf, i, r.in[i]); o.cur = r.out; o.t = M.time; }
          }
        } else if (o.t <= 0) { addBuf(o.outBuf, o.cur); o.cur = null; }
      } else if (kd === 'harvester' && o.t <= 0) {
        o.t = 1.5;
        if (total(o.outBuf) >= 50) continue;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const s = S.soil[key(x + dx, y + dy)];
          if (!s || !s.crop || !W.isMature(s.crop)) continue;
          const cd = G.CROPS[s.crop.id];
          addBuf(o.outBuf, s.crop.id, cd.yield || 1);
          G.fx.burst((x + dx + .5) * T, (y + dy + .5) * T, cd.color, 4);
          if (cd.regrow) s.crop.rg = cd.regrow; else s.crop = null;
          dy = dx = 9;
        }
      } else if (kd === 'planter' && o.t <= 0) {
        o.t = 1;
        const season = G.SKEYS[S.season];
        const seed = Object.keys(o.inBuf).find(id => G.CROPS[G.ITEMS[id].crop].seasons.includes(season));
        if (!seed) continue;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const s = S.soil[key(x + dx, y + dy)];
          if (!s || s.crop) continue;
          s.crop = { id: G.ITEMS[seed].crop, days: 0, rg: 0 };
          takeBuf(o.inBuf, seed);
          dy = dx = 9;
        }
      } else if (kd === 'collector' && o.t <= 0) {
        o.t = 3;
        if (S.produce.coop > 0) { addBuf(o.outBuf, 'egg', S.produce.coop); S.produce.coop = 0; }
        if (S.produce.barn > 0) { addBuf(o.outBuf, 'milk', S.produce.barn); S.produce.barn = 0; }
      } else if (kd === 'extractor' && o.t <= 0) {
        o.t = 1;
        if (o.filter && G.Inv.count(S.storage, o.filter) > 0) {
          const d = DIR[o.dir];
          if (insertAt(x + d[0], y + d[1], o.filter)) G.Inv.remove(S.storage, o.filter, 1);
        }
      } else if (kd === 'autocook' && o.t <= 0) {
        o.t = 20;
        const d = o.recipe && G.cook.get(o.recipe);
        if (!d) continue;
        const need = {};
        d.ings.forEach(i => need[i] = (need[i] || 0) + 1);
        if (Object.keys(need).every(i => G.Inv.count(S.storage, i) >= need[i])) {
          for (const i in need) G.Inv.remove(S.storage, i, need[i]);
          G.Inv.add(S.storage, 'dish_' + d.id, 1);
          o.made = (o.made || 0) + 1;
          o.flash = 1;
        }
      }
    }
  };

  // morning: sprinklers water, tillers till
  B.morning = function () {
    const S = G.S;
    for (const k in S.placed) {
      const o = S.placed[k], kd = kindOf(o.id);
      const [x, y] = k.split(',').map(Number);
      if (kd === 'sprinkler') {
        const r = G.ITEMS[o.id].range;
        const span = r === 3 ? 2 : 1;
        for (let dy = -span; dy <= span; dy++) for (let dx = -span; dx <= span; dx++) {
          if (!dx && !dy) continue;
          if (r === 1 && dx && dy) continue;
          const s = S.soil[key(x + dx, y + dy)];
          if (s) s.w = true;
        }
      } else if (kd === 'tiller') {
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const tx = x + dx, ty = y + dy, kk = key(tx, ty);
          if (W.tillable(tx, ty) && !S.soil[kk] && !S.debris[kk] && !S.placed[kk] && !S.floors[kk]) S.soil[kk] = { w: S.weather === 'rain', crop: null };
        }
      }
    }
  };
  B.endDay = () => null;

  // restaurant bonuses from furniture
  B.restBonus = function () {
    const dec = (G.S.decor && G.S.decor.rest) || {};
    const r = { amb: 0, spice: false, knives: false };
    for (const k in dec) {
      const f = G.FURNITURE[dec[k].id];
      r.amb += f.amb || 0;
      if (dec[k].id === 'spice_rack') r.spice = true;
      if (dec[k].id === 'knife_block') r.knives = true;
    }
    return r;
  };

  // ---------- interaction ----------
  B.interact = function (scene, x, y) {
    const S = G.S, k = key(x, y), held = G.selItem();
    if (scene !== 'farm') {
      const d = S.decor[scene] && S.decor[scene][k];
      if (!d) return false;
      const f = G.FURNITURE[d.id];
      if (f.inter) { G.life.useFurniture(d.id); return true; }
      return false;
    }
    const o = S.placed[k];
    if (!o) return false;
    const kd = kindOf(o.id);
    if (kd === 'gate') { o.open = !o.open; G.audio.sfx('door'); return true; }
    if (kd === 'belt') {
      if (held && held.type !== 'tool' && held.type !== 'place' && !o.item) { o.item = { id: held.id, p: 0 }; G.Inv.remove(S.inv, held.id, 1); G.ui.refreshHotbar(); }
      else G.ui.toast(`Conveyor belt moving ${o.dir}. Pick up with Q to turn it.`);
      return true;
    }
    if (kd === 'chest') { openChest(o); return true; }
    if (kd === 'link') { G.ui.toast('Pantry Link: anything sent into it goes to your shared storage.'); return true; }
    if (kd === 'extractor') { openExtractor(o); return true; }
    if (kd === 'autocook') { openAutocook(o); return true; }
    if (o.outBuf && total(o.outBuf)) {
      for (const id in o.outBuf) G.give(id, o.outBuf[id]);
      o.outBuf = {};
      G.audio.sfx('harvest');
      return true;
    }
    if (held && o.inBuf && accepts(o, held.id)) {
      let n = 0;
      while (G.Inv.count(S.inv, held.id) > 0 && accepts(o, held.id)) { addBuf(o.inBuf, held.id); G.Inv.remove(S.inv, held.id, 1); n++; }
      G.ui.toast(`Added ${n} ${held.name}.`);
      G.audio.sfx('place');
      return true;
    }
    if (o.inBuf) { openMachine(o); return true; }
    return false;
  };
  B.prompt = function (scene, x, y) {
    const S = G.S, k = key(x, y);
    if (scene !== 'farm') {
      const d = S.decor[scene] && S.decor[scene][k];
      if (!d) return '';
      const f = G.FURNITURE[d.id];
      return f.inter ? { tv: 'Watch TV', piano: 'Play piano', espresso: 'Brew coffee', bowl: 'Fill pet bowl' }[f.inter] : `${f.name} (Q to pick up)`;
    }
    const o = S.placed[k];
    if (!o) return S.floors[k] ? `${G.ITEMS[S.floors[k]].name} (Q to pick up)` : '';
    const kd = kindOf(o.id), name = G.ITEMS[o.id].name;
    if (kd === 'gate') return o.open ? 'Close gate' : 'Open gate';
    if (o.outBuf && total(o.outBuf)) return `Collect from ${name}`;
    if (['machine', 'planter', 'chest', 'extractor', 'autocook'].includes(kd)) return `Use ${name}`;
    return `${name} (Q to pick up)`;
  };

  // ---------- panels ----------
  function slotRow(buf) {
    const g = G.ui.el('div', 'grid');
    const ids = Object.keys(buf || {});
    if (!ids.length) g.append(G.ui.el('span', 'muted', 'empty'));
    ids.forEach(id => g.append(G.ui.slot({ id, qty: buf[id] }, { showQty: true })));
    return g;
  }
  function openMachine(o) {
    const name = G.ITEMS[o.id].name, kd = kindOf(o.id);
    G.ui.open(name, b => {
      const el = G.ui.el;
      const label = kd === 'machine' ? B.MACHINES[o.id].label : { harvester: 'Harvests ripe crops in a 5×5 area.', planter: 'Plants seeds from its input into empty tilled soil (5×5).', collector: 'Gathers eggs and milk from your coop and barn.' }[kd];
      b.append(el('p', null, `<b>${label}</b>`));
      b.append(el('p', 'muted', `Output goes out the front (facing ${o.dir}) onto a belt, chest, Pantry Link, shipping bin or another machine. You can also collect it here.`));
      if (o.cur) b.append(el('p', null, `Working on: ${G.ui.icon(o.cur, 'mini')} ${G.ITEMS[o.cur].name} — ${Math.max(0, Math.ceil(o.t))}s left`));
      b.append(el('h3', null, 'Input'), slotRow(o.inBuf), el('h3', null, 'Output'), slotRow(o.outBuf));
      const r = el('div', 'row');
      const held = G.selItem();
      const ins = el('button', 'btn', held && accepts(o, held.id) ? `Insert ${held.name}` : 'Insert (select an accepted item)');
      ins.disabled = !(held && accepts(o, held.id));
      ins.onclick = () => { B.interact('farm', ...findKey(o)); G.ui.refresh(); };
      const col = el('button', 'btn primary', 'Collect output');
      col.disabled = !total(o.outBuf);
      col.onclick = () => { for (const id in o.outBuf) G.give(id, o.outBuf[id]); o.outBuf = {}; G.ui.refresh(); };
      r.append(ins, col);
      b.append(r);
    });
  }
  function findKey(o) { for (const k in G.S.placed) if (G.S.placed[k] === o) return k.split(',').map(Number); return [0, 0]; }
  function openChest(o) {
    G.ui.open('Chest', b => {
      const el = G.ui.el, c = el('div', 'cols'), l = el('div', 'col'), r = el('div', 'col');
      const mv = (from, i, to, one) => {
        const st = from[i], n = one ? 1 : st.qty, left = G.Inv.add(to, st.id, n);
        st.qty -= n - left; if (st.qty <= 0) from[i] = null;
      };
      l.append(el('h3', null, 'Backpack'));
      const g1 = el('div', 'grid');
      G.S.inv.forEach((st, i) => g1.append(G.ui.slot(st, { onClick: e => { if (st && G.ITEMS[st.id].type !== 'tool') { mv(G.S.inv, i, o.inv, e.shiftKey); G.ui.refresh(); } } })));
      l.append(g1);
      r.append(el('h3', null, 'Chest'));
      const g2 = el('div', 'grid');
      o.inv.forEach((st, i) => g2.append(G.ui.slot(st, { onClick: e => { if (st) { mv(o.inv, i, G.S.inv, e.shiftKey); G.ui.refresh(); } } })));
      r.append(g2);
      c.append(l, r); b.append(c);
      b.append(el('p', 'muted', 'Click to move a stack, shift-click for one. Belts and machines can feed into this chest.'));
    });
  }
  function openExtractor(o) {
    G.ui.open('Extractor', b => {
      const el = G.ui.el;
      b.append(el('p', null, `Pulls the chosen item from shared storage and pushes it out the front (facing ${o.dir}), one per second.`));
      b.append(el('p', null, `Current filter: <b>${o.filter ? G.ITEMS[o.filter].name : 'none'}</b>`));
      const g = el('div', 'grid');
      const ids = [...new Set(G.S.storage.filter(Boolean).map(s => s.id))];
      if (!ids.length) b.append(el('p', 'muted', 'Your shared storage is empty.'));
      ids.forEach(id => g.append(G.ui.slot({ id, qty: G.Inv.count(G.S.storage, id) }, { showQty: true, sel: o.filter === id, onClick: () => { o.filter = id; G.ui.refresh(); } })));
      b.append(g);
      const clr = el('button', 'btn', 'Clear filter');
      clr.onclick = () => { o.filter = null; G.ui.refresh(); };
      b.append(clr);
    });
  }
  function openAutocook(o) {
    G.ui.open('Auto Cook', b => {
      const el = G.ui.el;
      b.append(el('p', null, 'Every 20 seconds, cooks the chosen recipe using ingredients from your shared storage, and puts the dish back into storage — ready to serve.'));
      if (o.made) b.append(el('p', 'muted', `Dishes cooked so far: ${o.made}`));
      const list = el('div', 'list');
      G.cook.knownList().forEach(d => {
        const row = el('div', 'rrow');
        row.append(el('div', 'ri', G.ui.icon('dish_' + d.id)), el('div', 'rt', `<b>${d.name}</b><div class="muted">${G.cook.describe(d)}</div>`));
        const btn = el('button', 'btn' + (o.recipe === d.id ? ' sel' : ''), o.recipe === d.id ? 'Selected' : 'Choose');
        btn.onclick = () => { o.recipe = d.id; G.ui.refresh(); };
        row.append(btn);
        list.append(row);
      });
      b.append(list);
    });
  }

  // ---------- Structure Book ----------
  let bookCat = 'Guide';
  B.openBook = function () {
    G.audio.sfx('paper');
    G.ui.open('Structure Book', b => {
      const el = G.ui.el, S = G.S;
      const tabs = el('div', 'tabs wrap');
      ['Guide'].concat(G.BP_CATS, (S.genBP || []).length ? ['Discovered'] : []).forEach(c => {
        const t = el('button', 'btn' + (bookCat === c ? ' sel' : ''), c);
        t.onclick = () => { bookCat = c; G.ui.refresh(); };
        tabs.append(t);
      });
      b.append(tabs);
      if (bookCat === 'Guide') { b.append(el('div', 'help', GUIDE)); return; }
      const list = el('div', 'list');
      for (const id in G.BLUEPRINTS) {
        const bp = G.BLUEPRINTS[id];
        if (bp.cat !== bookCat || (bp.gen && !(S.genBP || []).includes(id))) continue;
        const row = el('div', 'rrow');
        row.dataset.id = id;
        const have = G.Inv.count(S.inv, id);
        row.append(el('div', 'ri', G.ui.icon(id)), el('div', 'rt', `<b>${bp.name}</b>${bp.yields ? ` <span class="muted">(makes ${bp.yields})</span>` : ''}${have ? ` <span class="muted">· carrying ${have}</span>` : ''}<div class="muted">${bp.desc}</div><div class="cost">${G.costHTML(bp.cost)}</div>`));
        const craft = n => {
          for (let i = 0; i < n; i++) if (!G.pay(bp.cost)) { if (!i) G.ui.toast('Not enough materials.', 'bad'); break; } else G.give(id, bp.yields || 1);
          G.ui.refresh();
        };
        const b1 = el('button', 'btn primary', 'Craft');
        b1.disabled = !G.canPay(bp.cost);
        b1.onclick = () => craft(1);
        const b5 = el('button', 'btn', '×5');
        b5.disabled = !G.canPay(bp.cost);
        b5.onclick = () => craft(5);
        row.append(b1, b5);
        list.append(row);
      }
      b.append(list);
    });
  };
  const GUIDE = `
    <h3>Building</h3>
    <ul>
      <li>Craft structures here (press <b>C</b> anywhere, or visit the <b>Workshop</b> on your farm). Materials come from your backpack and storage.</li>
      <li>Select a structure in your hotbar and press <b>E</b> on a farm tile to place it. Belts and machines face the direction <i>you</i> are facing.</li>
      <li>Press <b>Q</b> on anything you built to pick it up again (contents are returned).</li>
      <li>Floors go under everything. Walls, fences and gates let you design pens, gardens and rooms. Gates open with E.</li>
      <li>Furniture from <b>Home &amp; Kitchen</b> in town is placed the same way inside your home or restaurant.</li>
    </ul>
    <h3>Getting materials</h3>
    <ul>
      <li><b>Wood</b>: twigs & stumps on the farm, big trees in the <b>Forest</b>. <b>Stone, ore, coal, quartz</b>: the <b>Mine</b> (forest, north).</li>
      <li><b>Bars</b>: put ore + coal into a <b>Furnace</b>. No coal? Burn 10 wood in a <b>Charcoal Kiln</b>.</li>
      <li>The Carpenter sells wood & stone; the Blacksmith sells ore & coal if you're in a hurry.</li>
    </ul>
    <h3>Automation</h3>
    <ul>
      <li>Every machine pushes its output out of its <b>front</b> into whatever is there: a <b>belt</b>, <b>chest</b>, <b>Pantry Link</b>, the <b>shipping bin</b>, or another machine.</li>
      <li><b>Belts</b> carry one item at a time in the direction they face, and feed whatever is at their end.</li>
      <li><b>Pantry Link</b> sends items into your shared storage — the same storage your kitchen fridge uses.</li>
      <li><b>Extractor</b> pulls a chosen item out of shared storage onto a belt.</li>
      <li><b>Auto Harvester</b> picks ripe crops (5×5), <b>Auto Planter</b> replants seeds, <b>Auto Tiller</b> tills grass every morning, <b>Sprinklers</b> water.</li>
      <li><b>Produce Collector</b> grabs eggs and milk from your coop and barn. <b>Auto Cook</b> turns stored ingredients into dishes.</li>
    </ul>
    <h3>Example factories</h3>
    <ul>
      <li><b>Hands-free farm</b>: Auto Tiller + Auto Planter (fed seeds) + Gold Sprinkler + Auto Harvester → belt → shipping bin.</li>
      <li><b>Jam factory</b>: Auto Harvester on a berry field → belt → Preserves Jar → belt → Pantry Link.</li>
      <li><b>Cheese line</b>: Produce Collector → belt → Cheese Press → belt → Pantry Link.</li>
      <li><b>Smelter</b>: two Extractors (ore, coal) → belts → Furnace → belt → chest.</li>
      <li><b>Restaurant supply</b>: Extractors feed a mill, the Auto Cook fills the fridge with your best dish while you serve.</li>
    </ul>`;

  // ---------- rendering ----------
  B.drawFloors = function (ctx, m, r) {
    const S = G.S;
    if (m.id === 'farm') {
      for (const k in S.floors) {
        const c = k.indexOf(','), x = +k.slice(0, c), y = +k.slice(c + 1);
        if (x < r[0] || x > r[1] || y < r[2] || y > r[3]) continue;
        A.draw(ctx, A.floorSprite(S.floors[k]), x * T, y * T);
      }
      return;
    }
    const dec = S.decor[m.id];
    for (const k in dec || {}) if (G.FURNITURE[dec[k].id].floor) { const [x, y] = k.split(',').map(Number); A.draw(ctx, A.furnSprite(dec[k].id), x * T, y * T); }
  };
  B.addDrawables = function (list, ctx, m, r) {
    const S = G.S, now = performance.now() / 1000;
    if (m.id !== 'farm') {
      const dec = S.decor[m.id];
      for (const k in dec || {}) {
        const f = G.FURNITURE[dec[k].id];
        if (f.floor) continue;
        const [x, y] = k.split(',').map(Number);
        list.push({ y: f.wall ? y * T + 4 : y * T + 40, f: () => A.draw(ctx, A.furnSprite(dec[k].id), x * T, y * T) });
      }
      return;
    }
    const night = S.time >= 18 * 60;
    for (const k in S.placed) {
      const c = k.indexOf(','), x = +k.slice(0, c), y = +k.slice(c + 1);
      if (x < r[0] || x > r[1] || y < r[2] || y > r[3]) continue;
      const o = S.placed[k], kd = kindOf(o.id), px = x * T, py = y * T;
      if (kd === 'belt') {
        list.push({
          y: py + 2, f: () => {
            A.draw(ctx, A.structSprite('belt', false), px, py);
            const d = DIR[o.dir], off = (now * BELT_SPEED) % 1;
            for (let i = 0; i < 2; i++) {
              const t = ((off + i * .5) % 1) - .5;
              A.arrow(ctx, px + 24 + d[0] * t * 36, py + 24 + d[1] * t * 36, o.dir);
            }
            if (o.item) {
              const p = o.item.p - .5;
              ctx.drawImage(A.icon(o.item.id), px + 24 + d[0] * p * 48 - 15, py + 22 + d[1] * p * 48 - 15, 30, 30);
            }
          },
        });
        continue;
      }
      const on = kd === 'gate' ? o.open : !!(o.cur || (o.flash && o.flash > 0));
      list.push({
        y: py + 40, f: () => {
          A.draw(ctx, A.structSprite(o.id, on), px, py);
          if (o.flash) o.flash = Math.max(0, o.flash - .02);
          if (['machine', 'harvester', 'planter', 'collector', 'extractor', 'autocook'].includes(kd)) {
            const d = DIR[o.dir];
            A.arrow(ctx, px + 24 + d[0] * 20, py + 24 + d[1] * 20, o.dir);
          }
          const out = firstOf(o.outBuf);
          if (out) {
            A.rect(ctx, px + 8, py - 40, 32, 30, { fill: '#fff', r: 10, seed: 3, lw: 2 });
            ctx.drawImage(A.icon(out), px + 10, py - 39, 28, 28);
          }
          if (o.cur && kd === 'machine') { ctx.fillStyle = '#7cc157'; ctx.fillRect(px + 6, py + 44, 36 * (1 - Math.max(0, o.t) / B.MACHINES[o.id].time), 4); }
          if ((o.id === 'lamp_post') && night) { ctx.fillStyle = 'rgba(255,230,150,.25)'; ctx.beginPath(); ctx.arc(px + 24, py - 10, 60, 0, Math.PI * 2); ctx.fill(); }
        },
      });
    }
  };
})();
