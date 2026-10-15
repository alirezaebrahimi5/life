// Random world events (market booms, festivals, meteors, travelling chefs...) and the Journal:
// a world map of the frontier, a codex of discoveries and the latest news.
(function () {
  const GN = G.gen, RG = G.regions;
  const EV = G.events = {};
  G.defineItem('star_shard', { name: 'Star Shard', type: 'ore', price: 400, color: '#fff3a6', form: 'crystal', desc: 'A fragment of a fallen star. Extremely valuable.' });

  EV.active = () => (G.S.events || []).filter(e => e.until >= G.dayIndex());
  const has = type => EV.active().filter(e => e.type === type);

  // ---------- effects of active events ----------
  EV.sellMul = id => has('boom').some(e => e.item === id) ? 2 : 1;
  EV.dishMul = d => has('festival').some(e => e.method === d.method) ? 1.5 : 1;
  EV.bloom = () => has('bloom').length > 0;
  EV.meteorAt = id => has('meteor').some(e => RG.id(e.rx, e.ry) === id);
  EV.cartExtras = function () {
    const out = [], R = GN.rng('cartx', G.dayIndex());
    out.push({ id: 'seed_gc' + GN.int(R, 0, 25), price: 0, qty: GN.int(R, 2, 6) });
    has('chef').forEach(e => out.push({ id: 'scroll_' + e.recipe, price: 0, qty: 1 }));
    has('seeds').forEach(e => e.crops.forEach(c => out.push({ id: 'seed_' + c, price: 0, qty: GN.int(R, 4, 9) })));
    out.forEach(o => o.price = Math.max(50, Math.round(G.ITEMS[o.id].price * 1.6)));
    return out;
  };

  // ---------- generating news ----------
  const TEMPLATES = [
    ['boom', 22], ['festival', 18], ['meteor', 10], ['chef', 14], ['seeds', 14], ['bloom', 10], ['rumor', 12],
  ];
  function make(type, R) {
    const S = G.S, day = G.dayIndex();
    switch (type) {
      case 'boom': {
        const pool = Object.keys(G.CROPS).filter(c => !G.CROPS[c].gen && G.CROPS[c].seasons.includes(G.SKEYS[S.season])).concat(Object.keys(S.codex || {}).filter(k => /^g[cfx]/.test(k)));
        const item = GN.pick(R, pool);
        return { type, item, until: day + 2, text: `📈 Market boom! ${G.ITEMS[item].name} sells for double for 3 days.` };
      }
      case 'festival': {
        const method = GN.pick(R, Object.keys(G.METHODS));
        return { type, method, until: day, text: `🎉 ${G.METHODS[method].name} Festival! Restaurant customers pay 50% more for ${G.METHODS[method].name.toLowerCase()} dishes today.` };
      }
      case 'meteor': {
        const reach = 1 + Math.min(6, Object.keys(S.regions || {}).length);
        const rx = GN.int(R, 0, reach), ry = GN.int(R, -reach, reach);
        return { type, rx, ry, until: day + 1, text: `☄ A meteor fell in ${RG.info(rx, ry).name} (${rx}, ${ry})! Star Shards can be mined there for 2 days.` };
      }
      case 'chef': {
        const recipe = 'gr' + GN.int(R, 0, 120);
        G.ITEMS['scroll_' + recipe];
        return { type, recipe, until: day, text: `👩‍🍳 A traveling chef is selling the secret recipe for ${G.cook.get(recipe) ? G.cook.get(recipe).name : 'a regional specialty'} at the cart today.` };
      }
      case 'seeds': {
        const crops = [0, 1, 2].map(() => 'gc' + GN.int(R, 0, 40));
        return { type, crops, until: day, text: `🌱 A seed merchant brought exotic seeds to the Traveling Cart: ${crops.map(c => G.ITEMS[c].name).join(', ')}.` };
      }
      case 'bloom':
        return { type, until: day, text: '🌸 Wild bloom! Forage is twice as plentiful in the forest and the frontier today.' };
      case 'rumor': {
        for (let i = 0; i < 40; i++) {
          const rx = GN.int(R, 1, 8), ry = GN.int(R, -6, 6), inf = RG.info(rx, ry);
          if (inf.feature === 'ruins' && !RG.state(RG.id(rx, ry)).relic) {
            RG.state(RG.id(rx, ry)).known = true;
            return { type, rx, ry, until: day + 6, text: `🗺 Rumor: ancient ruins with an unopened relic lie in ${inf.name} (${rx}, ${ry}). Marked on your journal map.` };
          }
        }
        return null;
      }
    }
  }
  EV.roll = function () {
    const S = G.S, day = G.dayIndex();
    S.events = (S.events || []).filter(e => e.until >= day);
    const R = GN.rng('event', day), news = [];
    const n = R() < .75 ? (R() < .25 ? 2 : 1) : 0;
    for (let i = 0; i < n; i++) {
      let r = R() * 100, type = TEMPLATES[0][0];
      for (const [t, w] of TEMPLATES) { r -= w; if (r <= 0) { type = t; break; } }
      if (S.events.some(e => e.type === type)) continue;
      const e = make(type, R);
      if (e) { e.day = day; S.events.push(e); news.push(e.text); }
    }
    S.news = (S.news || []).concat(news.map(t => ({ day, t }))).slice(-30);
    return news;
  };

  // ---------- journal ----------
  let tab = 'map';
  EV.openJournal = function () {
    G.audio.sfx('paper');
    G.ui.open('Journal', b => {
      const el = G.ui.el, S = G.S;
      const tabs = el('div', 'tabs');
      [['map', 'World map'], ['codex', 'Codex'], ['news', 'News']].forEach(([t, l]) => { const x = el('button', 'btn' + (tab === t ? ' sel' : ''), l); x.onclick = () => { tab = t; G.ui.refresh(); }; tabs.append(x); });
      tabs.append(el('span', 'gold-chip muted', `World seed ${S.seed}`));
      b.append(tabs);
      if (tab === 'map') drawMap(b);
      else if (tab === 'codex') drawCodex(b);
      else {
        const act = EV.active();
        b.append(el('h3', null, 'Happening now'));
        if (!act.length) b.append(el('p', 'muted', 'Nothing special today.'));
        act.forEach(e => b.append(el('p', null, e.text)));
        b.append(el('h3', null, 'Older news'));
        (S.news || []).slice().reverse().forEach(n => b.append(el('p', 'muted', `Day ${n.day}: ${n.t}`)));
      }
    });
  };
  const BIOME_COL = { meadow: '#8cc56b', desert: '#ead39a', tundra: '#eef3f5', swamp: '#6f8f4a', volcanic: '#7a5550', crystal: '#b9a8d8', mushroom: '#6a8a86', jungle: '#4f8f3c', autumn: '#d9a052', coast: '#7fb8d8' };
  function drawMap(b) {
    const S = G.S, el = G.ui.el, ids = Object.keys(S.regions || {});
    const pts = ids.map(RG.parse).concat([[0, 0], [-1, 0]]);
    let cur = null;
    if (RG.isRegion(G.P.scene)) cur = RG.parse(G.P.scene);
    else if (G.P.scene === 'town') cur = [-1, 0];
    if (cur) pts.push(cur);
    const minX = Math.min(...pts.map(p => p[0])) - 1, maxX = Math.max(...pts.map(p => p[0])) + 1;
    const minY = Math.min(...pts.map(p => p[1])) - 1, maxY = Math.max(...pts.map(p => p[1])) + 1;
    const cell = Math.max(18, Math.min(56, Math.floor(780 / Math.max(maxX - minX + 1, (maxY - minY + 1) * 1.4))));
    const c = document.createElement('canvas');
    c.width = (maxX - minX + 1) * cell * 2; c.height = (maxY - minY + 1) * cell * 2;
    c.style.width = (c.width / 2) + 'px'; c.style.maxWidth = '100%';
    c.className = 'worldmap';
    const x = c.getContext('2d'); x.scale(2, 2); x.lineCap = 'round'; x.lineJoin = 'round';
    x.fillStyle = '#efe3c8'; x.fillRect(0, 0, c.width, c.height);
    const at = (rx, ry) => [(rx - minX) * cell, (ry - minY) * cell];
    for (let ry = minY; ry <= maxY; ry++) for (let rx = minX; rx <= maxX; rx++) {
      const [px, py] = at(rx, ry);
      if (rx === -1 && ry === 0) {
        G.art.rect(x, px + 3, py + 3, cell - 6, cell - 6, { fill: '#f7d9a8', r: 6, seed: 1, lw: 2 });
        G.art.signText(x, '⌂', px + cell / 2, py + cell / 2, cell * .5, G.art.INK);
        continue;
      }
      const st = (S.regions || {})[RG.id(rx, ry)];
      if (!st || (!st.visited && !st.known)) { x.strokeStyle = 'rgba(58,42,34,.15)'; x.strokeRect(px + 2, py + 2, cell - 4, cell - 4); continue; }
      const inf = RG.info(rx, ry);
      G.art.rect(x, px + 3, py + 3, cell - 6, cell - 6, { fill: st.visited ? BIOME_COL[inf.biome.id] : 'rgba(255,255,255,.5)', r: 5, seed: rx * 9 + ry, lw: st.visited ? 2 : 1.5, stroke: st.visited ? G.art.INK : '#a89880' });
      const icon = { settlement: '⚖', ruins: '⌛', camp: '⛺', shrine: '✦', monolith: '▮', lake: '≈', grove: '♣' }[inf.feature];
      if (cell >= 26) G.art.signText(x, st.visited ? icon : '?', px + cell / 2, py + cell / 2, cell * .42, G.art.INK);
      if (EV.meteorAt(RG.id(rx, ry))) G.art.signText(x, '☄', px + cell - 9, py + 10, 12, '#e2554b');
    }
    if (cur) { const [px, py] = at(cur[0], cur[1]); x.strokeStyle = '#e2554b'; x.lineWidth = 3; x.beginPath(); x.arc(px + cell / 2, py + cell / 2, cell / 2 - 2, 0, Math.PI * 2); x.stroke(); }
    b.append(c);
    const visited = ids.filter(i => S.regions[i].visited).length;
    b.append(el('p', 'muted', `Regions explored: <b>${visited}</b> · ⌂ town · ⚖ trader · ⌛ ruins · ⛺ camp · ✦ shrine · ▮ monolith · ≈ lake · ♣ grove · ? rumored. The frontier begins at the east road out of town and never ends.`));
  }
  function drawCodex(b) {
    const S = G.S, el = G.ui.el, codex = Object.keys(S.codex || {});
    const groups = [['gc', 'Frontier crops'], ['gf', 'Frontier fish'], ['gx', 'Wild forage'], ['gm', 'Materials']];
    groups.forEach(([p, title]) => {
      const ids = codex.filter(k => k.startsWith(p));
      b.append(el('h3', null, `${title} (${ids.length} / ∞)`));
      const g = el('div', 'grid');
      if (!ids.length) g.append(el('span', 'muted', 'None yet — explore the frontier!'));
      ids.forEach(id => g.append(G.ui.slot({ id, qty: 1 })));
      b.append(g);
    });
    const recipes = Object.keys(S.known).filter(k => /^gr/.test(k));
    b.append(el('h3', null, `Regional specialties learned (${recipes.length})`));
    const l = el('div', 'list');
    recipes.forEach(id => { const d = G.cook.get(id); l.append(el('div', 'rrow', `<div class="ri">${G.ui.icon('dish_' + id)}</div><div class="rt"><b>${d.name}</b><div class="muted">${G.cook.describe(d)}</div></div>`)); });
    b.append(l);
    b.append(el('h3', null, `Machine blueprints discovered (${(S.genBP || []).length})`));
    const l2 = el('div', 'list');
    (S.genBP || []).forEach(id => l2.append(el('div', 'rrow', `<div class="ri">${G.ui.icon(id)}</div><div class="rt"><b>${G.ITEMS[id].name}</b><div class="muted">${G.ITEMS[id].desc}</div></div>`)));
    b.append(l2);
  }
})();
