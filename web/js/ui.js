// DOM user interface: HUD, hotbar, tooltips and all the panels.
(function () {
  const U = G.ui = { modalOpen: false, cur: null, pot: [], method: 'boil', lastCook: null };
  const $ = id => document.getElementById(id);
  const el = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  const btn = (label, onClick, cls) => {
    const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label);
    b.addEventListener('click', e => { e.stopPropagation(); onClick(e); });
    return b;
  };
  U.el = el;

  // ---------- modal ----------
  U.open = function (title, render) {
    $('mtitle').textContent = title;
    U.cur = render; U.modalOpen = true;
    $('modal').classList.remove('hidden');
    U.refresh();
  };
  U.refresh = function () {
    if (!U.cur) return;
    const b = $('mbody'), st = b.scrollTop;
    b.innerHTML = '';
    U.cur(b);
    b.scrollTop = st;
    U.refreshHotbar();
  };
  U.close = function () {
    $('modal').classList.add('hidden');
    U.modalOpen = false; U.cur = null;
    U.hideTip();
    if (U.onClose) { const f = U.onClose; U.onClose = null; f(); }
  };

  // ---------- slots & tooltips ----------
  U.slot = function (stack, o = {}) {
    const s = el('div', 'slot' + (o.sel ? ' sel' : '') + (o.cls ? ' ' + o.cls : ''));
    if (stack) {
      const img = new Image();
      img.src = G.art.iconURL(stack.id);
      s.appendChild(img);
      if (stack.qty > 1 || o.showQty) s.appendChild(el('span', 'q', stack.qty));
      s.dataset.id = stack.id;
    }
    if (o.key != null) s.appendChild(el('span', 'k', o.key));
    if (o.onClick) s.addEventListener('click', e => o.onClick(e));
    return s;
  };
  U.stars = n => '<span class="stars">' + '★'.repeat(Math.floor(n)) + (n % 1 ? '½' : '') + '<span class="dim">' + '★'.repeat(5 - Math.ceil(n)) + '</span></span>';
  U.icon = (id, cls) => `<img class="${cls || 'ico'}" src="${G.art.iconURL(id)}">`;
  U.itemTip = function (id) {
    const it = G.ITEMS[id];
    if (!it) return '';
    let h = `<b>${it.name}</b>`;
    if (it.type === 'dish') {
      const d = G.cook.get(it.dish);
      h += `<div>${U.stars(d.stars)}</div><div class="muted">${G.cook.describe(d)}</div><div>+${d.energy} energy (F to eat)</div>`;
    } else if (G.edible(it)) h += `<div class="muted">+${G.energyOf(it)} energy (F to eat)</div>`;
    if (it.desc) h += `<div>${it.desc}</div>`;
    if (id === 'can') h += `<div>Water: ${G.S.water}/${G.world.maxWater()}</div>`;
    const p = G.sellPrice(it);
    if (p > 0 && it.type !== 'tool') h += `<div class="price">Sells for $${p}</div>`;
    return h;
  };
  const tip = () => $('tip');
  document.addEventListener('mousemove', e => {
    const s = e.target.closest && e.target.closest('[data-id]');
    if (s && G.S) {
      tip().innerHTML = U.itemTip(s.dataset.id);
      tip().style.display = 'block';
      const w = tip().offsetWidth, h = tip().offsetHeight;
      tip().style.left = Math.min(innerWidth - w - 8, e.clientX + 16) + 'px';
      tip().style.top = Math.max(8, Math.min(innerHeight - h - 8, e.clientY - h - 10)) + 'px';
    } else U.hideTip();
  });
  U.hideTip = () => { tip().style.display = 'none'; };

  // ---------- HUD ----------
  U.refreshHotbar = function () {
    const hb = $('hotbar');
    hb.innerHTML = '';
    for (let i = 0; i < 10; i++) {
      const st = G.S.inv[i];
      const s = U.slot(st, { sel: i === G.S.sel, key: (i + 1) % 10, onClick: () => { G.S.sel = i; U.refreshHotbar(); } });
      if (st && st.id === 'can') {
        const bar = el('div', 'wbar');
        bar.style.width = (G.S.water / G.world.maxWater() * 100) + '%';
        s.appendChild(bar);
      }
      hb.appendChild(s);
    }
  };
  U.fmtTime = function (t) {
    const m = Math.floor(t / 10) * 10, h = Math.floor(m / 60) % 24;
    let hh = h % 12; if (hh === 0) hh = 12;
    return `${hh}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
  };
  const WEATHER = { sunny: '☀ Sunny', rain: '☂ Rain', cloudy: '☁ Cloudy', snow: '❄ Snow' };
  let hudCache = '';
  U.updateHud = function () {
    const S = G.S;
    const date = `${G.WEEKDAYS[(S.day - 1) % 7]}. ${S.day} ${G.SEASONS[S.season]} · Y${S.year}`;
    const time = U.fmtTime(S.time), gold = `$ ${S.gold.toLocaleString()}`;
    const k = date + time + gold + S.weather + Math.round(S.energy);
    if (k === hudCache) return;
    hudCache = k;
    $('date').textContent = date;
    $('time').textContent = time;
    $('weather').textContent = WEATHER[S.weather];
    $('gold').textContent = gold;
    const f = S.energy / G.MAX_ENERGY;
    $('energyFill').style.height = (f * 100) + '%';
    $('energyFill').style.background = f > .5 ? '' : f > .2 ? 'linear-gradient(#f5d36b,#e0a73a)' : 'linear-gradient(#f08a7a,#d4483a)';
    $('energy').title = `Energy ${Math.round(S.energy)}/${G.MAX_ENERGY}`;
  };
  let lastToast = '', lastToastT = 0;
  U.toast = function (msg, kind) {
    const now = performance.now();
    if (msg === lastToast && now - lastToastT < 1200) return;
    lastToast = msg; lastToastT = now;
    const t = el('div', 'toast paper' + (kind ? ' ' + kind : ''), msg);
    if (kind === 'bad') G.audio.sfx('error');
    const box = $('toasts');
    box.appendChild(t);
    setTimeout(() => t.classList.add('out'), 2800);
    setTimeout(() => t.remove(), 3300);
    while (box.children.length > 5) box.firstChild.remove();
  };
  let promptCache = null;
  U.setPrompt = function (text) {
    if (text === promptCache) return;
    promptCache = text;
    $('prompt').style.display = text ? 'block' : 'none';
    $('prompt').innerHTML = text || '';
  };

  // ---------- generic dialogs ----------
  U.confirm = function (title, text, yes, onYes) {
    U.open(title, b => {
      b.append(el('p', null, text));
      const r = el('div', 'row');
      r.append(btn(yes, () => { U.close(); onYes(); }, 'primary'), btn('Not now', U.close));
      b.append(r);
    });
  };

  U.openHelp = function (welcome) {
    U.open(welcome ? 'Welcome to your farm!' : 'How to play', b => {
      if (welcome) b.append(el('p', null, 'Your grandparents left you an overgrown farm and a little restaurant. Clear the land, grow crops through the seasons, then cook and serve your own dishes!'));
      b.append(el('div', 'help', `
        <h3>Controls</h3>
        <ul>
          <li><b>WASD / Arrows</b> — walk</li>
          <li><b>E / Space</b> or <b>click a nearby tile</b> — use tool, harvest, interact</li>
          <li><b>1–0 / mouse wheel</b> — choose hotbar item</li>
          <li><b>F</b> — eat / drink / use the selected item · <b>Q</b> — pick up something you built · <b>C</b> — Structure Book</li>
          <li><b>I</b> — backpack · <b>R</b> — recipe book · <b>J</b> — journal & world map · <b>M</b> — mute music · <b>Esc</b> — menu</li>
        </ul>
        <h3>Farming</h3>
        <ul>
          <li>Clear weeds (scythe), rocks (pickaxe), twigs & stumps (axe). Your house is now enterable — sleep in your bed.</li>
          <li>Till grass with the <b>hoe</b>, plant <b>seeds</b>, and <b>water</b> every day. Rain waters for you.</li>
          <li>Crops only grow in their season. When the season changes, out-of-season crops die.</li>
          <li>Buy seeds & kitchen staples at the <b>General Store</b> in town (9am–9pm).</li>
          <li>Put items in the <b>shipping bin</b> — they're sold overnight. Or keep them in the <b>chest</b>.</li>
          <li>Sleep in your <b>house</b> before 2am, or you'll pass out and lose some gold.</li>
        </ul>
        <h3>Restaurant</h3>
        <ul>
          <li>The <b>chest</b> on the farm and the <b>fridge</b> in the kitchen are the same storage.</li>
          <li>At the <b>stove</b>, put up to 4 ingredients in the pot and pick a method (Boil, Fry, Bake, Grill, Mix).</li>
          <li>Match a classic recipe to discover it — or <b>invent your own dish</b>! Every combination has its own taste rating.</li>
          <li>Use the <b>menu board</b> to choose up to 6 dishes and open the restaurant (customers come 9am–10pm).</li>
          <li>Carry the dish and serve it at the customer's table. Fast service gets bigger tips and more reputation.</li>
          <li>Grind wheat into flour at the <b>mill</b>.</li>
        </ul>
        <h3>Town, sea & mine</h3>
        <ul>
          <li>Walk east along the farm path to reach <b>Town</b>: shops, the Clinic, Boutique, Barbershop, Home & Kitchen, Paws & Claws and a Traveling Cart.</li>
          <li>South of town is the <b>Beach</b> (Fish Shop, sea fishing, shells). North is the <b>Forest</b> (big trees, mushrooms, river fish) and the <b>Mine</b> (ore, coal, quartz).</li>
          <li>Fishing: buy a rod, face water and press E. When “!” appears press E, then <b>hold E / Space</b> to keep the green bar on the fish.</li>
        </ul>
        <h3>Building & automation</h3>
        <ul>
          <li><b>The Frontier</b>: take the east road out of town. It never ends — every region is generated from your world seed with its own biome, traders, ruins, camps, rare seeds, fish, materials, recipes and machine blueprints. Press <b>J</b> for your journal map.</li>
          <li>Press <b>C</b> for the <b>Structure Book</b>: craft floors, walls, gates, chests, machines, belts and auto-farms, then place them on your farm. <b>Q</b> picks things up.</li>
        </ul>
        <h3>Taking care of yourself</h3>
        <ul>
          <li>Watch your <b>food</b>, <b>water</b> and <b>health</b> bars. Eat with F, drink at wells, sinks, the fountain or from bottles.</li>
          <li>Neglect them and you'll get sick — visit the <b>Clinic</b> or take medicine.</li>
          <li>Your home has a bed, wardrobe and sink. Buy furniture, clothes, haircuts and even a pet in town!</li>
        </ul>
        <h3>Animals, villagers & upgrades</h3>
        <ul>
          <li>Build a <b>Coop</b> or <b>Barn</b> in the fenced pen (Store → Build), then buy chickens and cows. Collect eggs and milk at the building door.</li>
          <li>Animals graze on clear days; otherwise they need <b>hay</b> in storage. Pet them every day.</li>
          <li>Villagers stroll the path. Talk to them, give gifts, and fill requests on the <b>notice board</b> for gold and friendship. Friends share recipes and presents!</li>
          <li>Upgrade tools at the <b>Blacksmith</b> with metal bars. Build coops, barns and restaurant renovations at the <b>Carpenter</b>.</li>
        </ul>`));
      b.append(btn(welcome ? "Let's farm!" : 'Close', U.close, 'primary'));
    });
  };

  U.openMenu = function () {
    U.open('Menu', b => {
      const r = el('div', 'col stack');
      r.append(
        btn('Resume', U.close, 'primary'),
        btn('Save game', () => { U.toast(G.save() ? 'Game saved.' : 'Could not save.', 'good'); U.close(); }),
        btn('Backpack (I)', () => U.openInventory()),
        btn('Recipe book (R)', () => U.openBook()),
        btn('How to play', () => U.openHelp(false)),
        btn('Sound settings', () => U.openSound()),
        btn(`Touch controls: ${G.touch.pref()}`, () => { const o = ['auto', 'on', 'off']; G.touch.setPref(o[(o.indexOf(G.touch.pref()) + 1) % 3]); U.refresh(); }),
        btn('Save & quit to title', () => { G.save(); location.reload(); }),
      );
      b.append(r);
      b.append(el('p', 'muted', 'The game also saves automatically every night when you sleep.'));
    });
  };

  U.openSound = function () {
    U.open('Sound', b => {
      const a = G.S.audio;
      [['music', 'Music'], ['sfx', 'Sound effects']].forEach(([k, label]) => {
        const r = el('div', 'row');
        const inp = el('input');
        inp.type = 'range'; inp.min = 0; inp.max = 1; inp.step = .05; inp.value = a[k];
        inp.oninput = () => { a[k] = +inp.value; G.audio.apply(); if (k === 'sfx') G.audio.sfx('click'); };
        r.append(el('span', 'lbl', label), inp);
        b.append(r);
      });
      b.append(el('p', 'muted', 'Press M at any time to mute or unmute the music.'));
      b.append(btn('Done', U.close, 'primary'));
    });
  };

  // ---------- backpack ----------
  U.openInventory = function () {
    let pick = null;
    U.open('Backpack', b => {
      const S = G.S, wrap = el('div', 'cols'), left = el('div', 'col'), g = el('div', 'grid');
      S.inv.forEach((st, i) => g.appendChild(U.slot(st, {
        sel: i === pick, cls: i < 10 ? 'hb' : '',
        onClick: () => {
          if (pick === null) { if (st) pick = i; }
          else { const t = S.inv[i]; S.inv[i] = S.inv[pick]; S.inv[pick] = t; pick = null; }
          U.refresh();
        },
      })));
      left.append(el('p', 'muted', 'Click an item, then another slot to move it. The first row is your hotbar.'), g);
      const right = el('div', 'col');
      const st = pick !== null ? S.inv[pick] : null;
      if (st) {
        const it = G.ITEMS[st.id];
        right.append(el('div', 'detail', `${U.icon(st.id, 'big')}<div>${U.itemTip(st.id)}</div>`));
        if (G.edible(it)) right.append(btn(`Eat (+${G.energyOf(it)} energy)`, () => { G.eat(st.id); pick = null; U.refresh(); }));
      } else right.append(el('p', 'muted', 'Select an item to see details.'));
      right.append(el('div', 'statbox', `
        <div>Gold: <b>$${S.gold.toLocaleString()}</b></div>
        <div>Classic recipes found: <b>${Object.keys(S.known).length}/${Object.keys(G.cook.recipes).length}</b></div>
        <div>Dishes invented: <b>${Object.keys(S.inventions).length}</b></div>
        <div>Crops harvested: <b>${S.stats.harvested}</b> · Meals cooked: <b>${S.stats.cooked}</b></div>
        <div>Customers served: <b>${S.rest.served}</b></div>`));
      wrap.append(left, right);
      b.append(wrap);
    });
  };

  // ---------- storage / shipping ----------
  function transferPanel(title, leftTitle, rightTitle, rightArr, onLeft, onRight, footer) {
    U.open(title, b => {
      const c = el('div', 'cols');
      const l = el('div', 'col'), r = el('div', 'col');
      l.append(el('h3', null, leftTitle));
      const g1 = el('div', 'grid');
      G.S.inv.forEach((st, i) => g1.appendChild(U.slot(st, { onClick: e => { if (st) { onLeft(i, st, e); U.refresh(); } } })));
      l.append(g1);
      r.append(el('h3', null, rightTitle));
      const g2 = el('div', 'grid');
      rightArr().forEach((st, i) => g2.appendChild(U.slot(st, { onClick: e => { if (st) { onRight(i, st, e); U.refresh(); } } })));
      r.append(g2);
      c.append(l, r);
      b.append(c);
      if (footer) b.append(footer());
      b.append(el('p', 'muted', 'Click to move a whole stack. Shift-click to move just one.'));
    });
  }
  function move(fromArr, i, toArr, one) {
    const st = fromArr[i], n = one ? 1 : st.qty;
    const left = G.Inv.add(toArr, st.id, n);
    const moved = n - left;
    st.qty -= moved;
    if (st.qty <= 0) fromArr[i] = null;
    if (left) U.toast('No room!');
  }
  U.openStorage = function (title) {
    transferPanel(title, 'Backpack', 'Storage (chest + fridge share it)', () => G.S.storage,
      (i, st, e) => {
        if (G.ITEMS[st.id].type === 'tool') { U.toast('Keep your tools with you!'); return; }
        move(G.S.inv, i, G.S.storage, e.shiftKey);
      },
      (i, st, e) => move(G.S.storage, i, G.S.inv, e.shiftKey));
  };
  U.openBin = function () {
    transferPanel('Shipping Bin', 'Backpack', 'To ship tonight', () => G.S.shipping,
      (i, st, e) => {
        const it = G.ITEMS[st.id];
        if (it.type === 'tool' || G.sellPrice(it) <= 0) { U.toast("That can't be sold."); return; }
        move(G.S.inv, i, G.S.shipping, e.shiftKey);
      },
      (i, st, e) => move(G.S.shipping, i, G.S.inv, e.shiftKey),
      () => {
        const v = G.S.shipping.reduce((t, s) => t + (s ? G.sellPrice(G.ITEMS[s.id]) * s.qty : 0), 0);
        return el('p', 'big-line', `Tonight's earnings: <b>$${v}</b> — paid when you sleep.`);
      });
  };

  // ---------- store ----------
  // ---------- mill ----------
  U.openMill = function () {
    U.open('Flour Mill', b => {
      const n = G.countAll('wheat');
      b.append(el('div', 'detail', `${U.icon('wheat', 'big')} → ${U.icon('flour', 'big')}`));
      b.append(el('p', null, `Grind wheat into flour. You have <b>${n}</b> wheat (backpack + fridge).`));
      const mill = k => { G.takeAll('wheat', k); G.give('flour', k); U.toast(`Milled ${k} flour`, 'good'); U.refresh(); };
      const r = el('div', 'row');
      const b1 = btn('Mill 1', () => mill(1)), b2 = btn('Mill all', () => mill(n), 'primary');
      b1.disabled = b2.disabled = n < 1;
      r.append(b1, b2);
      b.append(r);
      if (!n) b.append(el('p', 'muted', 'Wheat grows in summer and fall.'));
    });
  };

  // ---------- cooking ----------
  U.openCooking = function () {
    U.open('Stove', b => {
      const C = G.cook;
      const ids = Object.keys(G.ITEMS).filter(id => G.ITEMS[id].ingredient && G.countAll(id) > 0);
      const used = id => U.pot.filter(x => x === id).length;
      U.pot = U.pot.filter(id => G.countAll(id) >= used(id));
      const cols = el('div', 'cols');
      const left = el('div', 'col');
      left.append(el('h3', null, 'Ingredients'), el('p', 'muted', 'From your backpack and the fridge. Click to add to the pot.'));
      if (!ids.length) left.append(el('p', null, 'No ingredients yet — harvest crops or buy staples at the General Store.'));
      const g = el('div', 'grid');
      ids.forEach(id => {
        const avail = G.countAll(id) - used(id);
        g.appendChild(U.slot({ id, qty: avail }, {
          showQty: true, cls: avail <= 0 ? 'dim' : '',
          onClick: () => {
            if (avail <= 0) return;
            if (U.pot.length >= 4) { U.toast('The pot holds 4 ingredients.'); return; }
            U.pot.push(id); U.refresh();
          },
        }));
      });
      left.append(g);

      const right = el('div', 'col');
      right.append(el('h3', null, 'Pot'));
      const pr = el('div', 'grid pot');
      for (let i = 0; i < 4; i++) {
        const id = U.pot[i];
        pr.appendChild(U.slot(id ? { id, qty: 1 } : null, { cls: id ? '' : 'empty', onClick: () => { if (id) { U.pot.splice(i, 1); U.refresh(); } } }));
      }
      right.append(pr);
      right.append(el('h3', null, 'Method'));
      const mr = el('div', 'row wrap');
      for (const m in G.METHODS) mr.append(btn(G.METHODS[m].name, () => { U.method = m; U.refresh(); }, U.method === m ? 'sel' : ''));
      right.append(mr);

      const pv = el('div', 'preview paper');
      if (U.pot.length) {
        const p = C.preview(U.method, U.pot);
        if (p.state === 'known') pv.innerHTML = `${U.icon('dish_' + p.def.id, 'big')}<div><b>${p.def.name}</b><div>${U.stars(p.def.stars)}</div><div class="muted">Worth $${p.def.value} · menu price $${G.rest.price(p.def)}</div></div>`;
        else if (p.state === 'secret') pv.innerHTML = `<div class="q-big">?</div><div><b>This smells like a classic recipe…</b><div class="muted">Cook it to discover it!</div></div>`;
        else pv.innerHTML = `<div class="q-big">✦</div><div><b>Something brand new!</b><div class="muted">Nobody has made this before. Cook it to invent a dish.</div></div>`;
      } else pv.innerHTML = '<div class="muted">Add ingredients to the pot and choose a method.</div>';
      right.append(pv);

      const max = U.pot.length ? C.maxTimes(U.pot) : 0;
      const cookN = n => {
        const res = C.cook(U.method, U.pot, n);
        if (!res) return;
        if (G.build.restBonus().knives) {
          let extra = 0;
          for (let i = 0; i < n; i++) if (Math.random() < .25) extra++;
          if (extra) { G.give('dish_' + res.def.id, extra); G.ui.toast(`Pro knives! +${extra} bonus ${res.def.name}`, 'good'); }
        }
        G.rest.stoveT = 1.5;
        U.lastCook = res;
        G.audio.sfx(res.isNew ? 'discover' : 'cook');
        if (res.isNew) U.toast(res.kind === 'recipe' ? `Recipe discovered: ${res.def.name}!` : `You invented: ${res.def.name}!`, 'good');
        else U.toast(`Cooked ${n} × ${res.def.name}`, 'good');
        U.refresh();
      };
      const r = el('div', 'row');
      const c1 = btn('Cook', () => cookN(1), 'primary');
      const cap = G.S.up.range ? 20 : 10;
      const c2 = btn(`Cook ×${Math.min(max, cap)}`, () => cookN(Math.min(max, cap)));
      c1.disabled = max < 1;
      r.append(c1);
      if (max >= 2) r.append(c2);
      r.append(btn('Clear', () => { U.pot = []; U.refresh(); }));
      right.append(r);

      if (U.lastCook) {
        const d = U.lastCook.def;
        const card = el('div', 'result' + (U.lastCook.isNew ? ' new' : ''));
        card.innerHTML = `${U.icon('dish_' + d.id, 'big')}<div>${U.lastCook.isNew ? `<div class="badge">${U.lastCook.kind === 'recipe' ? 'New recipe!' : 'New invention!'}</div>` : ''}<b>${d.name}</b> ×${U.lastCook.times}<div>${U.stars(d.stars)}</div><div class="muted">${C.describe(d)}</div></div>`;
        if (d.custom) card.append(btn('Rename', () => { const n = prompt('Name your dish:', d.name); if (n) { C.rename(d.id, n.trim()); U.refresh(); } }));
        if (!G.S.rest.menu.includes(d.id)) card.append(btn('Add to menu', () => { G.rest.toggleMenu(d.id); U.refresh(); }));
        right.append(card);
      }
      cols.append(left, right);
      b.append(cols);
    });
  };

  // ---------- recipe book ----------
  let bookTab = 'classic';
  U.openBook = function () {
    U.open('Recipe Book', b => {
      const C = G.cook, S = G.S;
      const tabs = el('div', 'tabs');
      const classics = Object.keys(C.recipes).filter(id => !C.recipes[id].gen), specials = Object.keys(S.known).filter(id => /^gr/.test(id));
      tabs.append(btn(`Classics (${classics.filter(id => S.known[id]).length}/${classics.length})`, () => { bookTab = 'classic'; U.refresh(); }, bookTab === 'classic' ? 'sel' : ''),
        btn(`Specialties (${specials.length})`, () => { bookTab = 'special'; U.refresh(); }, bookTab === 'special' ? 'sel' : ''),
        btn(`My inventions (${Object.keys(S.inventions).length})`, () => { bookTab = 'inv'; U.refresh(); }, bookTab === 'inv' ? 'sel' : ''));
      b.append(tabs);
      const list = el('div', 'list');
      if (bookTab === 'special') {
        if (!specials.length) list.append(el('p', null, 'Regional specialties are found as recipe scrolls in the frontier: traders, relic chests, camps and the Traveling Cart.'));
        specials.forEach(id => list.append(dishRow(C.get(id))));
      } else if (bookTab === 'classic') {
        for (const id in C.recipes) {
          const d = C.recipes[id];
          if (d.gen) continue;
          if (S.known[id]) list.append(dishRow(d));
          else {
            const row = el('div', 'rrow locked');
            row.append(el('div', 'ri q-big', '?'), el('div', 'rt', `<b>???</b><div class="muted">Hint — ${C.hint(d)}</div>`));
            list.append(row);
          }
        }
      } else {
        const inv = Object.values(S.inventions);
        if (!inv.length) list.append(el('p', null, 'Nothing yet! Put any ingredients in the pot and try a method — each new combination becomes your own dish.'));
        inv.sort((a, b) => b.stars - a.stars).forEach(d => list.append(dishRow(d)));
      }
      b.append(list);
    });
  };
  function dishRow(d) {
    const row = el('div', 'rrow');
    row.dataset.id = 'dish_' + d.id;
    const ings = d.ings.map(i => U.icon(i, 'mini')).join('');
    row.append(el('div', 'ri', U.icon('dish_' + d.id)),
      el('div', 'rt', `<b>${d.name}</b> ${U.stars(d.stars)}<div class="muted">${G.METHODS[d.method].name} · ${ings}</div>`),
      el('div', 'rp', `$${G.rest.price(d)}`));
    const on = G.S.rest.menu.includes(d.id);
    row.append(btn(on ? 'On menu ✓' : 'Add to menu', () => { G.rest.toggleMenu(d.id); U.refresh(); }, on ? 'sel' : ''));
    if (d.custom) row.append(btn('Rename', () => { const n = prompt('Name your dish:', d.name); if (n) { G.cook.rename(d.id, n.trim()); U.refresh(); } }));
    return row;
  }

  // ---------- restaurant board ----------
  U.openBoard = function () {
    U.open('Hearth Kitchen', b => {
      const S = G.S, r = S.rest, C = G.cook;
      const top = el('div', 'row wrap');
      top.append(btn(r.open ? 'Close restaurant' : 'Open restaurant', () => {
        if (!r.open && !G.rest.menu().length) { U.toast('Add at least one dish to the menu first.'); return; }
        r.open = !r.open; U.refresh();
      }, r.open ? '' : 'primary'));
      top.append(el('span', 'status ' + (r.open ? 'on' : 'off'), r.open ? (G.rest.isServing() ? 'OPEN — serving' : 'OPEN — customers come 9am–10pm') : 'CLOSED'));
      b.append(top);
      b.append(el('div', 'statbox', `
        <div>Reputation <div class="rep"><div style="width:${r.rep}%"></div></div> ${r.rep}/100</div>
        <div>Today: <b>${r.servedToday}</b> served · <b>$${r.earnedToday}</b> earned</div>
        <div class="muted">Higher reputation brings customers more often. Great dishes (4★+) raise it faster.</div>`));
      b.append(el('h3', null, `Menu (${r.menu.length}/6)`));
      const list = el('div', 'list');
      if (!r.menu.length) list.append(el('p', 'muted', 'Empty — add dishes below.'));
      r.menu.forEach(id => {
        const d = C.get(id);
        if (!d) return;
        const row = el('div', 'rrow');
        row.dataset.id = 'dish_' + id;
        const have = G.Inv.count(S.inv, 'dish_' + id), stored = G.Inv.count(S.storage, 'dish_' + id);
        row.append(el('div', 'ri', U.icon('dish_' + id)), el('div', 'rt', `<b>${d.name}</b> ${U.stars(d.stars)}<div class="muted">Carrying ${have}${stored ? ` · ${stored} in fridge` : ''}</div>`), el('div', 'rp', `$${G.rest.price(d)}`));
        row.append(btn('Remove', () => { G.rest.toggleMenu(id); U.refresh(); }));
        list.append(row);
      });
      b.append(list);
      const avail = C.knownList().filter(d => !r.menu.includes(d.id));
      b.append(el('h3', null, 'Your dishes'));
      const l2 = el('div', 'list');
      if (!avail.length) l2.append(el('p', 'muted', 'Cook at the stove to discover and invent more dishes.'));
      avail.forEach(d => {
        const row = el('div', 'rrow');
        row.dataset.id = 'dish_' + d.id;
        row.append(el('div', 'ri', U.icon('dish_' + d.id)), el('div', 'rt', `<b>${d.name}</b> ${U.stars(d.stars)}<div class="muted">${C.describe(d)}</div>`), el('div', 'rp', `$${G.rest.price(d)}`));
        row.append(btn('Add', () => { G.rest.toggleMenu(d.id); U.refresh(); }));
        l2.append(row);
      });
      b.append(l2);
    });
  };

  // ---------- day summary ----------
  U.daySummary = function (s) {
    const S = G.S;
    U.open(s.passedOut ? 'You passed out…' : 'A new day', b => {
      if (s.passedOut) b.append(el('p', 'bad-line', `You collapsed from exhaustion. Someone carried you home… and charged $${s.lost}.`));
      if (s.lines.length) {
        b.append(el('h3', null, 'Shipped'));
        const l = el('div', 'list');
        s.lines.forEach(x => l.append(el('div', 'rrow', `<div class="ri">${U.icon(x.id)}</div><div class="rt">${G.ITEMS[x.id].name} ×${x.qty}</div><div class="rp">$${x.v}</div>`)));
        b.append(l);
        b.append(el('p', 'big-line', `Shipping total: <b>$${s.total}</b>`));
      }
      if (s.served) b.append(el('p', null, `Restaurant: served <b>${s.served}</b> customers for <b>$${s.restEarned}</b>.`));
      const ar = s.animalReport;
      if (ar) {
        const parts = [];
        if (ar.made.egg) parts.push(`${ar.made.egg} egg${ar.made.egg > 1 ? 's' : ''}`);
        if (ar.made.milk) parts.push(`${ar.made.milk} milk`);
        b.append(el('p', null, `Animals: ${parts.length ? 'produced ' + parts.join(' and ') + ' — collect at the coop/barn door.' : 'nothing produced.'}${ar.hay ? ` Ate ${ar.hay} hay.` : ''}`));
        if (ar.hungry) b.append(el('p', 'bad-line', `${ar.hungry} animal${ar.hungry > 1 ? 's' : ''} went hungry! Keep hay in storage for rainy days and winter.`));
      }
      const lr = s.lifeReport;
      if (lr) {
        if (lr.gotSick) b.append(el('p', 'bad-line', '🤒 You woke up feeling sick. Visit the Clinic in town (8am–8pm) or take medicine.'));
        else if (lr.sick) b.append(el('p', 'bad-line', '🤒 You are still sick — your energy is limited.'));
        if (lr.hungry || lr.thirsty) b.append(el('p', null, `You wake up ${[lr.hungry && 'hungry', lr.thirsty && 'thirsty'].filter(Boolean).join(' and ')}. Have breakfast and a drink!`));
        if (lr.pet) {
          const p = lr.pet;
          if (p.ateBowl) b.append(el('p', null, `🐾 ${p.name} ate from the bowl overnight.`));
          if (p.sad) b.append(el('p', 'bad-line', `🐾 ${p.name} feels neglected. Feed and play with them!`));
          if (p.found) b.append(el('p', null, `🐾 ${p.name} brought you a gift: ${G.ITEMS[p.found].name}!`));
        }
      }
      if (s.news && s.news.length) { b.append(el('h3', null, '📰 News')); s.news.forEach(n => b.append(el('p', null, n))); }
      const rr = s.reqReport;
      if (rr && rr.fresh) b.append(el('p', null, '📌 A villager posted a new request on the notice board.'));
      if (rr && rr.expired) b.append(el('p', 'bad-line', `${rr.expired} request${rr.expired > 1 ? 's' : ''} expired.`));
      if (s.newSeason) {
        b.append(el('p', 'big-line', `🍂 ${G.SEASONS[S.season]} has arrived!` + (S.diedLast ? ` ${S.diedLast} out-of-season crops withered.` : '')));
        b.append(el('p', 'muted', 'New seeds are now in stock at the General Store.'));
      }
      b.append(el('p', null, `Good morning! It's ${G.WEEKDAYS[(S.day - 1) % 7]}, ${G.SEASONS[S.season]} ${S.day}. Today: <b>${WEATHER[S.weather]}</b> · Tomorrow: ${WEATHER[S.tomorrow]}`));
      if (S.weather === 'rain') b.append(el('p', 'muted', 'The rain will water your crops today.'));
      b.append(btn('Start the day', U.close, 'primary'));
    });
  };
})();
