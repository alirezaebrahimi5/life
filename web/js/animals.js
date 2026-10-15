// Farm animals: buying, wandering in the pen, petting, feeding and daily produce.
(function () {
  const T = G.TILE, A = G.art, W = G.world;
  const AN = G.animals = { ents: {} };

  AN.count = home => G.S.animals.filter(a => G.ANIMALS[a.kind].home === home).length;
  AN.outside = function () {
    const S = G.S;
    return S.season !== 3 && S.weather !== 'rain' && S.weather !== 'snow' && S.time >= 8 * 60 && S.time < 18 * 60;
  };
  AN.hearts = a => Math.min(5, Math.floor(a.fr / 200));

  AN.buy = function (kind) {
    const def = G.ANIMALS[kind];
    if (!G.S.up[def.home]) { G.ui.toast(`Build a ${G.BUILD[def.home].name} first.`, 'bad'); return false; }
    if (AN.count(def.home) >= def.cap) { G.ui.toast(`Your ${G.BUILD[def.home].name} is full.`, 'bad'); return false; }
    if (!G.pay({ gold: def.price })) { G.ui.toast('Not enough gold.', 'bad'); return false; }
    const used = new Set(G.S.animals.map(a => a.name));
    const name = G.ANIMAL_NAMES.find(n => !used.has(n)) || `${def.name} ${G.S.animals.length + 1}`;
    const col = kind === 'chicken' ? ['#fbfbf6', '#d9a066', '#fbfbf6', '#8a5a3c'][Math.floor(Math.random() * 4)] : null;
    G.S.animals.push({ id: Math.random().toString(36).slice(2, 9), kind, name, col, fr: 0, petted: false });
    G.ui.toast(`${name} the ${def.name} joined your farm!`, 'good');
    G.audio.sfx(kind === 'chicken' ? 'cluck' : 'moo');
    return true;
  };

  function penTile() {
    const P = W.PEN, m = W.maps.farm;
    for (let i = 0; i < 40; i++) {
      const x = P.x0 + Math.floor(Math.random() * (P.x1 - P.x0 + 1)), y = P.y0 + Math.floor(Math.random() * (P.y1 - P.y0 + 1));
      if (!m.solid[y * m.w + x]) return [(x + .5) * T, (y + .7) * T];
    }
    return [(P.x0 + 3.5) * T, (P.y1 + .5) * T];
  }

  AN.update = function (dt) {
    const S = G.S, live = new Set();
    for (const a of S.animals) {
      live.add(a.id);
      let e = AN.ents[a.id];
      if (!e) { const [x, y] = penTile(); e = AN.ents[a.id] = { x, y, tx: x, ty: y, wait: Math.random() * 3, dir: 'right', t: 0, moving: false }; }
      e.t += dt;
      if (e.wait > 0) { e.wait -= dt; e.moving = false; continue; }
      const dx = e.tx - e.x, dy = e.ty - e.y, d = Math.hypot(dx, dy), sp = (a.kind === 'chicken' ? 1.3 : .7) * T * dt;
      if (d <= sp) {
        e.x = e.tx; e.y = e.ty; e.moving = false; e.wait = 1 + Math.random() * 4;
        [e.tx, e.ty] = penTile();
      } else {
        e.x += dx / d * sp; e.y += dy / d * sp; e.moving = true;
        if (Math.abs(dx) > 2) e.dir = dx < 0 ? 'left' : 'right';
      }
    }
    for (const id in AN.ents) if (!live.has(id)) delete AN.ents[id];
  };

  AN.addDrawables = function (list, ctx) {
    if (!AN.outside()) return;
    for (const a of G.S.animals) {
      const e = AN.ents[a.id];
      if (!e) continue;
      list.push({ y: e.y, f: () => A.animal(ctx, e.x, e.y, a.kind, { dir: e.dir, t: e.t, moving: e.moving, col: a.col, seed: a.id.charCodeAt(0) }) });
    }
  };

  AN.at = function (tx, ty) {
    if (!AN.outside()) return null;
    for (const a of G.S.animals) {
      const e = AN.ents[a.id];
      if (e && Math.floor(e.x / T) === tx && Math.floor((e.y - 6) / T) === ty) return a;
    }
    return null;
  };

  AN.pet = function (a) {
    const e = AN.ents[a.id];
    G.audio.sfx(a.kind === 'chicken' ? 'cluck' : 'moo');
    if (a.petted) { G.ui.toast(`${a.name} looks happy.`); return; }
    a.petted = true;
    a.fr = Math.min(1000, a.fr + 15);
    if (e) { G.fx.pop(e.x, e.y - 50, '♥', '#ff8fa3'); e.wait = 1.5; }
    G.audio.sfx('heart');
  };

  AN.openHouse = function (home) {
    const def = G.BUILD[home];
    G.audio.sfx('door');
    G.ui.open(def.name, b => {
      const S = G.S, el = G.ui.el, kind = home === 'coop' ? 'chicken' : 'cow', product = G.ANIMALS[kind].product;
      const list = S.animals.filter(a => G.ANIMALS[a.kind].home === home);
      const n = S.produce[home];
      const top = el('div', 'row wrap');
      top.append(el('div', 'detail', `${G.ui.icon(product, 'big')} <b>${n}</b> ${G.ITEMS[product].name}${n === 1 ? '' : 's'} waiting`));
      const collect = el('button', 'btn primary', 'Collect all');
      collect.disabled = !n;
      collect.onclick = () => { G.give(product, n); S.produce[home] = 0; G.audio.sfx('harvest'); G.ui.refresh(); };
      top.append(collect);
      b.append(top);
      b.append(el('p', 'muted', `Hay in storage: <b>${G.countAll('hay')}</b>. Animals graze outside on clear days; in rain, snow or winter they eat 1 hay each from your storage. Fed animals produce every morning. Pet them daily to raise friendship — happy animals sometimes give double.`));
      b.append(el('h3', null, `Animals (${list.length}/${G.ANIMALS[kind].cap})`));
      const l = el('div', 'list');
      if (!list.length) l.append(el('p', null, `No ${kind}s yet. Buy them at the General Store (Animals tab).`));
      list.forEach(a => {
        const row = el('div', 'rrow');
        const c = document.createElement('canvas');
        c.width = c.height = 88; c.className = 'ri';
        const x = c.getContext('2d'); x.scale(2, 2); x.lineCap = 'round'; x.lineJoin = 'round';
        A.animal(x, a.kind === 'cow' ? 18 : 20, 38, a.kind, { dir: 'right', t: 0, col: a.col, seed: a.id.charCodeAt(0) });
        row.append(c, el('div', 'rt', `<b>${a.name}</b> <span class="hearts">${'♥'.repeat(AN.hearts(a))}<span class="dim">${'♥'.repeat(5 - AN.hearts(a))}</span></span><div class="muted">${a.petted ? 'Petted today ✓' : 'Wants some attention'}</div>`));
        const pet = el('button', 'btn', a.petted ? 'Petted' : 'Pet');
        pet.disabled = a.petted;
        pet.onclick = () => { AN.pet(a); G.ui.refresh(); };
        row.append(pet);
        l.append(row);
      });
      b.append(l);
    });
  };

  AN.endDay = function (oldWeather, oldSeason) {
    const S = G.S, grazed = oldSeason !== 3 && oldWeather !== 'rain' && oldWeather !== 'snow';
    const made = { egg: 0, milk: 0 };
    let hay = 0, hungry = 0;
    for (const a of S.animals) {
      const def = G.ANIMALS[a.kind];
      let fed = grazed;
      if (!fed) { if (G.takeAll('hay', 1)) { fed = true; hay++; } else hungry++; }
      if (fed) {
        const n = a.fr >= 600 && Math.random() < .3 ? 2 : 1;
        S.produce[def.home] = Math.min(40, S.produce[def.home] + n);
        made[def.product] += n;
        a.fr = Math.min(1000, a.fr + 5);
      } else a.fr = Math.max(0, a.fr - 20);
      if (!a.petted) a.fr = Math.max(0, a.fr - 5);
      a.petted = false;
    }
    AN.ents = {};
    return S.animals.length ? { made, hay, hungry } : null;
  };
})();
