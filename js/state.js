// Game state, inventory helpers and save/load.
(function () {
  const SAVE_KEY = 'hearth-harvest-save-v1';

  G.newState = function () {
    const inv = new Array(30).fill(null);
    ['hoe', 'can', 'axe', 'pick', 'scythe'].forEach((id, i) => inv[i] = { id, qty: 1 });
    inv[5] = { id: 'seed_parsnip', qty: 15 };
    inv[6] = { id: 'seed_potato', qty: 5 };
    const storage = new Array(48).fill(null);
    storage[0] = { id: 'egg', qty: 3 };
    storage[1] = { id: 'milk', qty: 3 };
    storage[2] = { id: 'flour', qty: 3 };
    storage[3] = { id: 'oil', qty: 2 };
    return {
      v: 1, day: 1, season: 0, year: 1, time: G.DAY_START,
      gold: 500, energy: G.MAX_ENERGY, water: G.MAX_WATER,
      weather: 'sunny', tomorrow: 'sunny',
      inv, sel: 0, storage, shipping: new Array(36).fill(null),
      soil: {}, debris: G.world.genDebris(),
      pos: { scene: 'farm', x: 4.5 * G.TILE, y: 5.7 * G.TILE, dir: 'down' },
      rest: { open: false, menu: [], rep: 5, servedToday: 0, earnedToday: 0, served: 0 },
      known: { parsnip_soup: true, fried_egg: true, bread: true },
      inventions: {},
      up: {}, tools: { hoe: 0, can: 0, axe: 0, pick: 0 }, placed: {},
      animals: [], produce: { coop: 0, barn: 0 },
      villagers: {}, requests: [], reqSeq: 0,
      audio: { music: .5, sfx: .7 },
      stats: { earned: 0, cooked: 0, harvested: 0 },
    };
  };

  // fill in fields added after a save was created
  G.migrate = function (S) {
    const d = G.newState();
    for (const k of ['up', 'tools', 'placed', 'animals', 'produce', 'villagers', 'requests', 'reqSeq', 'audio']) if (S[k] === undefined) S[k] = d[k];
    for (const k in S.debris) { const [x, y] = k.split(',').map(Number); if (G.world.inPen(x, y)) delete S.debris[k]; }
    for (const k in S.soil) { const [x, y] = k.split(',').map(Number); if (G.world.inPen(x, y)) delete S.soil[k]; }
    return S;
  };
  G.dayIndex = (S = G.S) => (S.year - 1) * 112 + S.season * 28 + S.day;

  G.save = function () {
    try {
      G.S.pos = { scene: G.P.scene, x: G.P.x, y: G.P.y, dir: G.P.dir };
      localStorage.setItem(SAVE_KEY, JSON.stringify(G.S));
      return true;
    } catch (e) { return false; }
  };
  G.load = function () {
    try { const t = localStorage.getItem(SAVE_KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; }
  };
  G.hasSave = function () {
    try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
  };

  // Inventories are fixed-size arrays of {id, qty} | null.
  G.Inv = {
    add(arr, id, qty) {
      const it = G.ITEMS[id];
      if (!it) return qty;
      if (it.stack !== false) {
        for (const s of arr) if (s && s.id === id) { s.qty += qty; return 0; }
      }
      for (let i = 0; i < arr.length && qty > 0; i++) {
        if (arr[i]) continue;
        if (it.stack === false) { arr[i] = { id, qty: 1 }; qty--; } else { arr[i] = { id, qty }; qty = 0; }
      }
      return qty;
    },
    count(arr, id) {
      let n = 0;
      for (const s of arr) if (s && s.id === id) n += s.qty;
      return n;
    },
    remove(arr, id, qty) {
      let r = 0;
      for (let i = 0; i < arr.length && qty > 0; i++) {
        const s = arr[i];
        if (s && s.id === id) {
          const k = Math.min(s.qty, qty);
          s.qty -= k; qty -= k; r += k;
          if (s.qty <= 0) arr[i] = null;
        }
      }
      return r;
    },
  };

  G.give = function (id, qty = 1) {
    const left = G.Inv.add(G.S.inv, id, qty);
    if (left > 0) {
      G.Inv.add(G.S.storage, id, left);
      G.ui.toast(`Backpack full! ${left} ${G.ITEMS[id].name} sent to storage.`);
    }
    G.ui.refreshHotbar();
  };
  G.countAll = id => G.Inv.count(G.S.inv, id) + G.Inv.count(G.S.storage, id);
  G.takeAll = function (id, qty) {
    let r = G.Inv.remove(G.S.inv, id, qty);
    if (r < qty) r += G.Inv.remove(G.S.storage, id, qty - r);
    return r;
  };
  G.selItem = function () {
    const s = G.S.inv[G.S.sel];
    return s ? G.ITEMS[s.id] : null;
  };
  G.sellPrice = it => (it ? (it.sellPrice ?? it.price ?? 0) : 0);

  // costs: { gold, wood, stone, fiber } — materials come from backpack + storage
  G.canPay = cost => Object.keys(cost).every(k => k === 'gold' ? G.S.gold >= cost.gold : G.countAll(k) >= cost[k]);
  G.pay = function (cost) {
    if (!G.canPay(cost)) return false;
    for (const k in cost) { if (k === 'gold') G.S.gold -= cost.gold; else G.takeAll(k, cost[k]); }
    G.audio.sfx('coin');
    return true;
  };
  G.costHTML = cost => Object.keys(cost).map(k => {
    const have = k === 'gold' ? G.S.gold : G.countAll(k), ok = have >= cost[k];
    const label = k === 'gold' ? `$${cost[k].toLocaleString()}` : `${cost[k]} ${G.ITEMS[k].name}`;
    return `<span class="${ok ? 'ok' : 'short'}">${label}</span>`;
  }).join(' · ');

  G.edible = it => !!it && (it.type === 'dish' || it.type === 'crop');
  G.energyOf = it => it.type === 'dish' ? G.cook.get(it.dish).energy : Math.round(it.price / 3) + 8;
  G.eat = function (id) {
    const it = G.ITEMS[id];
    if (!G.edible(it)) { G.ui.toast("You can't eat that."); return false; }
    if (G.S.energy >= G.MAX_ENERGY) { G.ui.toast("You're already full of energy."); return false; }
    if (G.Inv.remove(G.S.inv, id, 1) < 1) return false;
    const e = G.energyOf(it);
    G.S.energy = Math.min(G.MAX_ENERGY, G.S.energy + e);
    G.ui.toast(`Ate ${it.name}. +${e} energy`, 'good');
    G.ui.refreshHotbar();
    return true;
  };
})();
