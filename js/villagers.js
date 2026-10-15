// Villagers: they stroll the farm path, chat, accept gifts, post requests and reward friendship.
(function () {
  const T = G.TILE, A = G.art;
  const V = G.villagers = { ents: {} };
  const IDS = Object.keys(G.VILLAGERS);
  const rand = n => Math.floor(Math.random() * n);
  const pick = arr => arr[rand(arr.length)];

  V.rel = id => G.S.villagers[id] || (G.S.villagers[id] = { fr: 0, giftDay: 0, talkDay: 0, ms: 0 });
  V.hearts = id => Math.min(10, Math.floor(V.rel(id).fr / 100));
  V.palOf = id => Object.assign({ seed: A.hash(id) % 100 }, G.VILLAGERS[id].pal);
  V.out = () => G.S.time >= 9 * 60 && G.S.time < 18 * 60;
  V.dining = id => G.rest.customers.some(c => c.vid === id && !c.gone);
  const heartsHTML = id => `<span class="hearts">${'♥'.repeat(V.hearts(id))}<span class="dim">${'♥'.repeat(10 - V.hearts(id))}</span></span>`;

  // friendship + milestone rewards (2♥ recipe, 4♥ present)
  V.addFr = function (id, n) {
    const r = V.rel(id), v = G.VILLAGERS[id], msgs = [];
    r.fr = Math.max(0, Math.min(1000, r.fr + n));
    if (V.hearts(id) >= 2 && r.ms < 1) {
      r.ms = 1;
      const d = G.cook.recipes[v.recipe];
      G.S.known[v.recipe] = true;
      msgs.push(`${v.name} taught you a recipe: ${d.name}!`);
    }
    if (V.hearts(id) >= 4 && r.ms < 2) {
      r.ms = 2;
      G.give(v.gift[0], v.gift[1]);
      msgs.push(`${v.name} gave you ${v.gift[1]} × ${G.ITEMS[v.gift[0]].name} as a thank-you!`);
    }
    msgs.forEach(m => G.ui.toast(m, 'good'));
    if (msgs.length) G.audio.sfx('discover');
    return msgs;
  };

  // ---------- strolling ----------
  function pathSpot() { const s = G.world.maps.town.walkSpots, [x, y] = s[rand(s.length)]; return [(x + .5) * T, (y + .7) * T]; }
  V.update = function (dt) {
    if (!V.out()) { V.ents = {}; return; }
    for (const id of IDS) {
      let e = V.ents[id];
      if (!e) { const [x, y] = pathSpot(); e = V.ents[id] = { x, y, tx: x, ty: y, wait: Math.random() * 4, dir: 'down', t: 0, moving: false }; }
      e.t += dt;
      if (e.talking > 0) { e.talking -= dt; e.moving = false; continue; }
      if (e.wait > 0) { e.wait -= dt; e.moving = false; if (e.wait <= 0) [e.tx, e.ty] = pathSpot(); continue; }
      const dx = e.tx - e.x, dy = e.ty - e.y, d = Math.hypot(dx, dy), sp = 1.5 * T * dt;
      if (d <= sp) { e.x = e.tx; e.y = e.ty; e.moving = false; e.wait = 2 + Math.random() * 6; e.dir = 'down'; }
      else {
        e.x += dx / d * sp; e.y += dy / d * sp; e.moving = true;
        e.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      }
    }
  };
  V.addDrawables = function (list, ctx) {
    if (!V.out() || G.P.scene !== 'town') return;
    for (const id of IDS) {
      const e = V.ents[id];
      if (!e || V.dining(id)) continue;
      list.push({
        y: e.y, f: () => {
          A.person(ctx, e.x, e.y, { pal: V.palOf(id), dir: e.dir, t: e.t, moving: e.moving });
          if (G.S.requests.some(r => r.who === id)) {
            A.rect(ctx, e.x - 7, e.y - 92, 14, 18, { fill: '#f2c14e', r: 5, seed: 3, lw: 2 });
            A.signText(ctx, '!', e.x, e.y - 83, 16, A.INK);
          }
        },
      });
    }
  };
  V.at = function (tx, ty) {
    if (!V.out() || G.P.scene !== 'town') return null;
    for (const id of IDS) {
      const e = V.ents[id];
      if (e && !V.dining(id) && Math.floor(e.x / T) === tx && Math.floor((e.y - 6) / T) === ty) return id;
    }
    return null;
  };

  // ---------- talking & gifts ----------
  V.giftable = it => it && ['crop', 'dish', 'pantry'].includes(it.type);
  V.reaction = function (id, it) {
    const v = G.VILLAGERS[id];
    if (v.loves.includes(it.id)) return { n: 80, text: `Oh my gosh, ${it.name}! I absolutely love this!` };
    if (v.dislikes.includes(it.id)) return { n: -20, text: `Um... ${it.name}? I'm not a fan, sorry.` };
    if (v.likes(it)) return { n: 45, text: `${it.name}! That's really thoughtful, thank you.` };
    return { n: 20, text: `Oh, ${it.name}. Thanks!` };
  };

  V.talk = function (id) {
    const e = V.ents[id], v = G.VILLAGERS[id], r = V.rel(id), today = G.dayIndex();
    if (e) { e.talking = 6; const P = G.P; e.dir = Math.abs(P.x - e.x) > Math.abs(P.y - e.y) ? (P.x < e.x ? 'left' : 'right') : (P.y < e.y ? 'up' : 'down'); }
    let text = v.lines[Math.min(3, Math.floor(V.hearts(id) / 2))];
    if (r.talkDay !== today) { r.talkDay = today; V.addFr(id, 10); }
    G.audio.sfx('talk');
    const portrait = A.portrait(id);
    G.ui.open(v.name, b => {
      const el = G.ui.el;
      const box = el('div', 'dialog');
      box.innerHTML = `<img class="portrait" src="${portrait}"><div><div class="muted">${v.name}, ${v.role} · ${heartsHTML(id)}</div><p class="speech">“${text}”</p></div>`;
      b.append(box);
      const reqs = G.S.requests.filter(q => q.who === id);
      if (reqs.length) b.append(el('p', null, `<b>${v.name}'s request:</b> ${reqs.map(V.reqText).join(', ')} — check the notice board (farm or town square).`));
      const row = el('div', 'row wrap');
      const sel = G.S.inv[G.S.sel], it = sel && G.ITEMS[sel.id];
      if (V.giftable(it)) {
        const g = el('button', 'btn primary', r.giftDay === today ? 'Already gave a gift today' : `Give ${it.name}`);
        g.disabled = r.giftDay === today;
        g.onclick = () => {
          const re = V.reaction(id, it);
          G.Inv.remove(G.S.inv, it.id, 1);
          r.giftDay = today;
          text = re.text;
          V.addFr(id, re.n);
          G.audio.sfx(re.n > 0 ? 'heart' : 'error');
          if (e && re.n > 0) G.fx.pop(e.x, e.y - 80, re.n >= 80 ? '♥♥♥' : '♥', '#ff8fa3');
          G.ui.refresh();
        };
        row.append(g);
      } else row.append(el('span', 'muted', 'Tip: select a crop or dish in your hotbar before talking to give it as a gift.'));
      const close = el('button', 'btn', 'Bye!');
      close.onclick = G.ui.close;
      row.append(close);
      b.append(row);
      b.append(el('p', 'muted', `At 2♥ ${v.name} shares a recipe, at 4♥ a special present.`));
    });
  };

  // ---------- requests ----------
  V.reqText = function (q) {
    if (q.kind === 'stars') return `any dish rated ${q.min}★ or better`;
    return `${q.qty} × ${G.ITEMS[q.item].name}`;
  };
  V.genRequest = function () {
    const S = G.S, day = G.dayIndex();
    const free = IDS.filter(id => !S.requests.some(q => q.who === id));
    const who = pick(free.length ? free : IDS);
    const q = { id: ++S.reqSeq, who, due: day + 3 };
    const r = Math.random(), hasAnimals = S.animals.length > 0;
    if (r < .4) {
      const crops = Object.keys(G.CROPS).filter(c => !G.CROPS[c].gen && G.CROPS[c].seasons.includes(G.SKEYS[S.season]));
      const c = G.CROPS[pick(crops)];
      q.kind = 'item'; q.item = c.id; q.qty = c.sell >= 150 ? 1 + rand(2) : 3 + rand(5);
      q.reward = Math.round(c.sell * q.qty * 1.8 + 30);
    } else if (r < .7) {
      const known = Object.keys(S.known);
      if (Math.random() < .55 && known.length) {
        const d = G.cook.recipes[pick(known)];
        q.kind = 'item'; q.item = 'dish_' + d.id; q.qty = 1 + rand(2);
        q.reward = Math.round(d.value * q.qty * 2.2);
      } else { q.kind = 'stars'; q.min = 4; q.qty = 1; q.reward = 350; }
    } else if (r < .85 || !hasAnimals) {
      q.kind = 'item'; q.item = pick(['wood', 'stone', 'fiber']); q.qty = 10 + rand(11);
      q.reward = q.qty * 8;
    } else {
      q.kind = 'item'; q.item = pick(S.animals.map(a => G.ANIMALS[a.kind].product)); q.qty = 3 + rand(3);
      q.reward = G.ITEMS[q.item].price * q.qty * 2;
    }
    S.requests.push(q);
  };
  function starsDish(min) {
    for (const arr of [G.S.inv, G.S.storage]) for (const s of arr) {
      if (!s) continue;
      const it = G.ITEMS[s.id];
      if (it.type === 'dish' && G.cook.get(it.dish).stars >= min) return s.id;
    }
    return null;
  }
  V.canDeliver = q => q.kind === 'stars' ? !!starsDish(q.min) : G.countAll(q.item) >= q.qty;
  V.deliver = function (q) {
    if (!V.canDeliver(q)) return;
    if (q.kind === 'stars') G.takeAll(starsDish(q.min), 1); else G.takeAll(q.item, q.qty);
    G.S.gold += q.reward; G.S.stats.earned += q.reward;
    G.S.requests = G.S.requests.filter(x => x !== q);
    G.ui.toast(`${G.VILLAGERS[q.who].name} thanks you! +$${q.reward}`, 'good');
    G.audio.sfx('coin');
    V.addFr(q.who, 40);
  };
  V.fill = function (force) {
    const S = G.S;
    if (S.requests.length < 3 && (force || !S.requests.length || Math.random() < .6)) V.genRequest();
  };
  V.endDay = function () {
    const S = G.S, day = G.dayIndex();
    const expired = S.requests.filter(q => q.due < day);
    expired.forEach(q => V.addFr(q.who, -10));
    S.requests = S.requests.filter(q => q.due >= day);
    const before = S.requests.length;
    V.fill(false);
    V.ents = {};
    return { expired: expired.length, fresh: S.requests.length - before };
  };

  V.openBoard = function () {
    G.audio.sfx('paper');
    G.ui.open('Notice Board', b => {
      const S = G.S, el = G.ui.el, day = G.dayIndex();
      b.append(el('p', 'muted', 'Villagers post requests here. Deliver within the deadline for gold and friendship. Items can come from your backpack or storage.'));
      const list = el('div', 'list');
      if (!S.requests.length) list.append(el('p', null, 'No requests right now. Check back tomorrow!'));
      S.requests.forEach(q => {
        const v = G.VILLAGERS[q.who], left = q.due - day;
        const row = el('div', 'rrow');
        const icon = q.kind === 'stars' ? '<div class="q-big">★</div>' : G.ui.icon(q.item);
        row.append(el('div', 'ri', icon), el('div', 'rt', `<b>${v.name}</b> wants ${V.reqText(q)}<div class="muted">${left <= 0 ? 'Due today!' : `${left} day${left > 1 ? 's' : ''} left`} · ${heartsHTML(q.who)}</div>`), el('div', 'rp', `$${q.reward}`));
        const d = el('button', 'btn primary', 'Deliver');
        d.disabled = !V.canDeliver(q);
        d.onclick = () => { V.deliver(q); G.ui.refresh(); };
        row.append(d);
        list.append(row);
      });
      b.append(list);
      b.append(el('h3', null, 'Villagers'));
      const vl = el('div', 'list');
      IDS.forEach(id => {
        const v = G.VILLAGERS[id], r = V.rel(id);
        vl.append(el('div', 'rrow', `<div class="ri"><img class="ico" src="${A.portrait(id)}"></div><div class="rt"><b>${v.name}</b>, ${v.role} ${heartsHTML(id)}<div class="muted">${r.ms >= 1 ? '✓ Shared a recipe' : 'Recipe at 2♥'} · ${r.ms >= 2 ? '✓ Gave a present' : 'Present at 4♥'}</div></div>`));
      });
      b.append(vl);
    });
  };
})();
