// Town shops: General Store, Blacksmith, Carpenter, Fish Shop, Clinic, Boutique,
// Barbershop, Home & Kitchen, Paws & Claws and the Traveling Cart.
(function () {
  const SH = G.shops = {};
  const tabState = {};
  const el = (...a) => G.ui.el(...a);
  const btn = (label, fn, cls) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.onclick = e => { e.stopPropagation(); fn(e); }; return b; };
  const TAB_NAMES = { buy: 'Buy', sell: 'Sell', animals: 'Animals', upgrade: 'Tool upgrades', build: 'Build', rods: 'Rods', clinic: 'Clinic', clothes: 'Clothes', hair: 'Hair', furniture: 'Furniture', kitchen: 'Restaurant tools', pets: 'Adopt a pet', cart: "Today's stock" };

  SH.open = function (id) {
    const cfg = G.SHOPS[id], hr = G.S.time / 60;
    if (hr < cfg.hours[0] || hr >= cfg.hours[1]) { G.ui.toast(`${cfg.name} is closed. Open ${cfg.hours[0]}:00 – ${cfg.hours[1]}:00.`); return; }
    G.audio.sfx('door');
    if (!tabState[id] || !cfg.tabs.includes(tabState[id])) tabState[id] = cfg.tabs[0];
    G.ui.open(cfg.name, b => {
      const S = G.S, tab = tabState[id];
      const tabs = el('div', 'tabs wrap');
      if (cfg.tabs.length > 1) cfg.tabs.forEach(t => tabs.append(btn(TAB_NAMES[t], () => { tabState[id] = t; G.ui.refresh(); }, t === tab ? 'sel' : '')));
      tabs.append(el('span', 'gold-chip', `$ ${S.gold.toLocaleString()}`));
      b.append(tabs);
      TABS[tab](b, id, cfg);
    });
  };

  // ---------- shared rows ----------
  function buyRow(itemId, price, opts = {}) {
    const it = G.ITEMS[itemId], row = el('div', 'rrow');
    row.dataset.id = itemId;
    row.append(el('div', 'ri', G.ui.icon(itemId)), el('div', 'rt', `<b>${it.name}</b>${opts.note ? ` <span class="muted">${opts.note}</span>` : ''}<div class="muted">${it.desc || ''}</div>`), el('div', 'rp', `$${price}`));
    const buy = n => {
      if (opts.left !== undefined && n > opts.left()) { G.ui.toast('Sold out!'); return; }
      if (G.S.gold < price * n) { G.ui.toast('Not enough gold.', 'bad'); return; }
      G.S.gold -= price * n; G.give(itemId, n); G.audio.sfx('coin');
      if (opts.onBuy) opts.onBuy(n);
      G.ui.toast(`Bought ${n} ${it.name}`, 'good');
      G.ui.refresh();
    };
    row.append(btn('Buy', () => buy(1)));
    if (it.stack !== false && !opts.single) row.append(btn('×5', () => buy(5)));
    return row;
  }
  function costRow(icon, title, desc, cost, label, onBuy) {
    const row = el('div', 'rrow');
    row.append(el('div', 'ri', icon), el('div', 'rt', `<b>${title}</b><div class="muted">${desc}</div>${cost ? `<div class="cost">${G.costHTML(cost)}</div>` : ''}`));
    const b = btn(label, () => { if (!onBuy) return; if (!G.pay(cost)) { G.ui.toast('You need more gold or materials.', 'bad'); return; } onBuy(); G.ui.refresh(); }, cost ? 'primary' : '');
    b.disabled = !cost;
    row.append(b);
    return row;
  }
  const list = () => el('div', 'list');

  const TABS = {
    buy(b, id, cfg) {
      const l = list(), S = G.S;
      if (id === 'general') {
        b.append(el('h3', null, `${G.SEASONS[S.season]} seeds`));
        Object.keys(G.CROPS).filter(c => !G.CROPS[c].gen && G.CROPS[c].seasons.includes(G.SKEYS[S.season])).forEach(c => l.append(buyRow('seed_' + c, G.ITEMS['seed_' + c].price)));
        b.append(l);
        b.append(el('h3', null, 'Groceries & supplies'));
        const l2 = list();
        Object.keys(G.PANTRY).concat(['coffee_bean', 'water', 'hay']).forEach(i => l2.append(buyRow(i, G.ITEMS[i].price)));
        b.append(l2);
        return;
      }
      cfg.stock.forEach(i => l.append(buyRow(i, G.ITEMS[i].price * (cfg.markup || 1))));
      b.append(l);
    },
    sell(b) {
      b.append(el('p', 'muted', 'Click to sell one, shift-click to sell the stack.'));
      const g = el('div', 'grid'), S = G.S;
      S.inv.forEach(st => g.append(G.ui.slot(st, {
        onClick: e => {
          if (!st) return;
          const it = G.ITEMS[st.id], p = G.sellPrice(it);
          if (it.type === 'tool' || p <= 0) { G.ui.toast("They don't buy that here."); return; }
          const n = e.shiftKey ? st.qty : 1;
          G.Inv.remove(S.inv, st.id, n);
          S.gold += p * n; S.stats.earned += p * n;
          G.audio.sfx('coin');
          G.ui.toast(`Sold ${n} ${it.name} for $${p * n}`, 'good');
          G.ui.refresh();
        },
      })));
      b.append(g);
    },
    animals(b) {
      const l = list(), S = G.S;
      for (const kind in G.ANIMALS) {
        const a = G.ANIMALS[kind], home = G.BUILD[a.home], n = G.animals.count(a.home);
        const c = document.createElement('canvas');
        c.width = c.height = 88; c.className = 'ri';
        const x = c.getContext('2d'); x.scale(2, 2); x.lineCap = 'round'; x.lineJoin = 'round';
        G.art.animal(x, kind === 'cow' ? 18 : 20, 38, kind, { dir: 'right', t: 0 });
        const row = el('div', 'rrow');
        row.append(c, el('div', 'rt', `<b>${a.name}</b> <span class="muted">$${a.price}</span><div class="muted">${a.desc} ${S.up[a.home] ? `Your ${home.name}: ${n}/${a.cap}.` : `Needs a ${home.name} (Carpenter).`}</div>`));
        const bb = btn(S.up[a.home] ? (n < a.cap ? 'Buy' : 'Full') : 'Locked', () => { G.animals.buy(kind); G.ui.refresh(); }, 'primary');
        bb.disabled = !S.up[a.home] || n >= a.cap;
        row.append(bb);
        l.append(row);
      }
      b.append(l);
    },
    upgrade(b) {
      const S = G.S, l = list();
      b.append(el('p', 'muted', 'Bring metal bars (smelt ore + coal in a Furnace — see the Structure Book). Upgrades are instant.'));
      for (const id in G.TOOL_UP.tools) {
        const lvl = S.tools[id] || 0, next = lvl + 1, cost = G.TOOL_UP.costs[next];
        l.append(costRow(G.ui.icon(id), `${G.ITEMS[id].name} <span class="muted">(${G.TOOL_UP.names[lvl]})</span>`, G.TOOL_UP.tools[id], cost || null,
          cost ? `Upgrade to ${G.TOOL_UP.names[next]}` : 'Max level', () => {
            S.tools[id] = next; G.art.forgetIcon(id);
            if (id === 'can') S.water = G.world.maxWater();
            G.ui.toast(`Your ${G.ITEMS[id].name} is now ${G.TOOL_UP.names[next]}!`, 'good');
            G.audio.sfx('discover');
          }));
      }
      b.append(l);
    },
    build(b) {
      const S = G.S, l = list();
      b.append(el('p', 'muted', 'Farm buildings and restaurant renovations. For walls, floors, machines and automation, use the Structure Book (C).'));
      for (const id in G.BUILD) {
        const d = G.BUILD[id], done = S.up[id], locked = d.needs && !S.up[d.needs];
        l.append(costRow('<div class="q-big">⌂</div>', d.name, d.desc + (locked ? ` <i>(needs ${G.BUILD[d.needs].name})</i>` : ''), done || locked ? null : d.cost,
          done ? 'Built ✓' : locked ? 'Locked' : 'Build', () => { S.up[id] = true; G.world.rebuild(); G.ui.toast(`${d.name} is ready!`, 'good'); G.audio.sfx('discover'); }));
      }
      b.append(l);
    },
    rods(b) {
      const S = G.S, l = list(), has = G.countAll('rod') > 0, lvl = S.tools.rod || 0;
      if (!has) {
        l.append(costRow(G.ui.icon('rod'), 'Bamboo Fishing Rod', G.ITEMS.rod.desc, G.ROD_UP.costs[0], 'Buy', () => { G.give('rod', 1); S.tools.rod = 0; G.ui.toast('Got a fishing rod! Try the sea, the forest river or your farm pond.', 'good'); }));
      } else {
        const next = lvl + 1, cost = G.ROD_UP.costs[next];
        l.append(costRow(G.ui.icon('rod'), `Fishing Rod <span class="muted">(${G.ROD_UP.names[lvl]})</span>`, 'Better rods give a bigger catch bar and faster bites.', cost || null,
          cost ? `Upgrade to ${G.ROD_UP.names[next]}` : 'Max level', () => { S.tools.rod = next; G.art.forgetIcon('rod'); G.ui.toast(`Your rod is now ${G.ROD_UP.names[next]}!`, 'good'); }));
      }
      b.append(l);
      b.append(el('h3', null, 'Fish guide'));
      const g = list(), season = G.SKEYS[S.season];
      Object.keys(G.FISH).forEach(fid => {
        const f = G.FISH[fid], now = f.seasons.includes(season);
        g.append(el('div', 'rrow' + (now ? '' : ' locked'), `<div class="ri">${G.ui.icon(fid)}</div><div class="rt"><b>${f.name}</b> <span class="muted">${f.where.join(', ')} · ${f.seasons.join(', ')}</span></div><div class="rp">$${f.price}</div>`));
      });
      b.append(g);
    },
    clinic(b) {
      const S = G.S, n = S.needs;
      b.append(el('div', 'dialog', `<img class="portrait" src="${G.art.portrait('rosa')}"><div><div class="muted">Dr. Rosa</div><p class="speech">“${n.sick ? "You're sick. Let me treat you right away." : n.health < 60 ? 'You look tired. Eat well, drink water, and sleep!' : 'You look healthy! Keep it up.'}”</p>
        <div>Health <div class="rep"><div style="width:${n.health}%;background:#e2554b"></div></div> ${Math.round(n.health)}/100 ${n.sick ? '<b class="bad-line">· Sick</b>' : ''}</div></div>`));
      const l = list();
      l.append(costRow('<div class="q-big">✚</div>', 'Treatment', 'Cures sickness and fully restores your health.', n.sick || n.health < 100 ? { gold: 300 } : null, n.sick || n.health < 100 ? 'Get treated' : 'Not needed', () => {
        n.sick = false; n.health = 100; G.ui.toast('You feel brand new!', 'good'); G.audio.sfx('heart');
      }));
      ['medicine', 'vitamins', 'water'].forEach(i => l.append(buyRow(i, G.ITEMS[i].price)));
      b.append(l);
    },
    clothes(b) {
      const S = G.S;
      const wrap = el('div', 'cols'), left = el('div', 'col');
      left.style.maxWidth = '200px';
      left.append(G.life.lookPreview(S.look));
      left.append(el('p', 'muted', 'Owned clothes can be changed any time at the wardrobe at home.'));
      const right = el('div', 'col');
      [['shirt', 'Shirts'], ['pants', 'Pants & skirts'], ['hat', 'Hats']].forEach(([slot, title]) => {
        right.append(el('h3', null, title));
        const l = list();
        G.CLOTHES[slot].forEach(c => {
          const owned = S.wardrobe[slot].includes(c.id), wearing = S.look[slot] === c.id;
          const sw = c.id[0] === '#' ? `<span class="swatch" style="background:${c.id}"></span>` : '<span class="swatch">🎩</span>';
          const row = el('div', 'rrow', `<div class="ri">${sw}</div><div class="rt"><b>${c.name}</b></div><div class="rp">${owned ? '' : '$' + c.price}</div>`);
          row.append(btn(wearing ? 'Wearing' : owned ? 'Wear' : 'Buy & wear', () => {
            if (!owned) { if (!G.pay({ gold: c.price })) { G.ui.toast('Not enough gold.', 'bad'); return; } S.wardrobe[slot].push(c.id); }
            S.look[slot] = c.id; G.ui.refresh();
          }, wearing ? 'sel' : owned ? '' : 'primary'));
          l.append(row);
        });
        right.append(l);
      });
      wrap.append(left, right);
      b.append(wrap);
    },
    hair(b) {
      const S = G.S;
      SH.hairDraft = SH.hairDraft || { hs: S.look.hs, hair: S.look.hair };
      const d = SH.hairDraft;
      const wrap = el('div', 'cols'), left = el('div', 'col');
      left.style.maxWidth = '200px';
      left.append(G.life.lookPreview(Object.assign({}, S.look, d, { hat: 'none' })));
      const right = el('div', 'col');
      right.append(el('h3', null, 'Style'));
      right.append(G.life.swatches(G.HAIR.styles.map(s => s.id), d.hs, v => { d.hs = v; G.ui.refresh(); }, v => G.HAIR.styles.find(s => s.id === v).name));
      right.append(el('h3', null, 'Color'));
      right.append(G.life.swatches(G.HAIR.colors, d.hair, v => { d.hair = v; G.ui.refresh(); }));
      const same = d.hs === S.look.hs && d.hair === S.look.hair;
      const r = el('div', 'row');
      const go = btn(same ? 'This is your current look' : `Get this look — $${G.HAIR.price}`, () => {
        if (!G.pay({ gold: G.HAIR.price })) { G.ui.toast('Not enough gold.', 'bad'); return; }
        S.look.hs = d.hs; S.look.hair = d.hair; SH.hairDraft = null;
        G.ui.toast('Looking sharp!', 'good'); G.ui.refresh();
      }, 'primary');
      go.disabled = same;
      r.append(go, btn('Reset', () => { SH.hairDraft = null; G.ui.refresh(); }));
      right.append(r);
      wrap.append(left, right);
      b.append(wrap);
    },
    furniture(b) {
      b.append(el('p', 'muted', 'Place furniture in your home or restaurant (select it and press E on a free spot; wall items go on the top wall). Restaurant ambience makes customers more patient and raises reputation faster.'));
      const l = list();
      Object.keys(G.FURNITURE).filter(f => !G.FURNITURE[f].tool && !f.startsWith('pet_')).forEach(f => l.append(buyRow(f, G.FURNITURE[f].price, { single: true })));
      b.append(l);
      b.append(el('p', 'muted', `Current restaurant ambience: <b>${G.build.restBonus().amb}</b>`));
    },
    kitchen(b) {
      b.append(el('p', 'muted', 'Professional equipment for Hearth Kitchen. Place it inside the restaurant for the bonus.'));
      const l = list();
      Object.keys(G.FURNITURE).filter(f => G.FURNITURE[f].tool).forEach(f => l.append(buyRow(f, G.FURNITURE[f].price, { single: true })));
      b.append(l);
    },
    pets(b) {
      const S = G.S;
      if (S.pet) {
        b.append(el('p', null, `You have <b>${S.pet.name}</b> the ${G.PETS[S.pet.kind].name.toLowerCase()}. Pets follow you everywhere — talk to them with E!`));
      }
      SH.petCol = SH.petCol || {};
      const l = list();
      for (const kind in G.PETS) {
        const p = G.PETS[kind], col = SH.petCol[kind] || p.colors[0];
        const c = document.createElement('canvas');
        c.width = c.height = 88; c.className = 'ri';
        const x = c.getContext('2d'); x.scale(2, 2); x.lineCap = 'round'; x.lineJoin = 'round';
        G.art.pet(x, 20, 38, kind, { dir: 'right', t: 0, col });
        const row = el('div', 'rrow');
        const info = el('div', 'rt', `<b>${p.name}</b> <span class="muted">$${p.price} · loves the ${G.ITEMS[p.toy].name}</span>`);
        info.append(G.life.swatches(p.colors, col, v => { SH.petCol[kind] = v; G.ui.refresh(); }));
        row.append(c, info);
        const a = btn('Adopt', () => { if (G.life.adopt(kind, col)) G.ui.refresh(); }, 'primary');
        a.disabled = !!S.pet;
        row.append(a);
        l.append(row);
      }
      b.append(l);
    },
    cart(b) {
      const S = G.S, day = G.dayIndex();
      if (!S.cart || S.cart.day !== day) {
        const pool = G.CART_POOL.slice().sort(() => Math.random() - .5).slice(0, 5);
        const off = Object.keys(G.CROPS).filter(c => !G.CROPS[c].gen && !G.CROPS[c].seasons.includes(G.SKEYS[S.season])).sort(() => Math.random() - .5).slice(0, 2).map(c => 'seed_' + c);
        S.cart = { day, items: pool.concat(off).map(id => ({ id, price: Math.max(50, Math.round(G.ITEMS[id].price * (1.5 + Math.random()))), qty: 1 + Math.floor(Math.random() * 5) })).concat(G.events.cartExtras()) };
      }
      b.append(el('p', 'muted', 'Rare goods from far away, with new stock every day. Out-of-season seeds keep until their season comes.'));
      const l = list();
      S.cart.items.forEach(c => l.append(buyRow(c.id, c.price, { note: `${c.qty} left`, left: () => c.qty, onBuy: n => { c.qty -= n; } })));
      b.append(l);
    },
  };
})();
