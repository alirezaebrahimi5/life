// Restaurant service: customers arrive, order from your menu, and pay when served.
(function () {
  const T = G.TILE, A = G.art;
  const R = G.rest = { customers: [], spawnT: 4, stoveT: 0 };
  const PALS = [
    { skin: '#f3c9a4', hair: '#5a3825', shirt: '#7fb3d5', pants: '#4a5a7a' },
    { skin: '#c98e63', hair: '#22160f', shirt: '#e8a13a', pants: '#5a4a3a' },
    { skin: '#8d5a3c', hair: '#1d1410', shirt: '#9ccf63', pants: '#3f4a5a' },
    { skin: '#f6d7bd', hair: '#d9a441', shirt: '#e27b8f', pants: '#6a4a6a' },
    { skin: '#e2b08a', hair: '#8a3b22', shirt: '#b39ddb', pants: '#4a4a4a' },
    { skin: '#ffe0c7', hair: '#9b9b9b', shirt: '#6fb7a8', pants: '#6a5a4a' },
  ];

  R.reset = function () { R.customers = []; R.spawnT = 4; };
  R.menu = () => G.S.rest.menu.filter(id => G.cook.get(id));
  R.price = d => Math.round(d.value * 1.4 * (G.S.up.range ? 1.2 : 1) * (G.build.restBonus().spice ? 1.1 : 1) * G.events.dishMul(d));
  R.isServing = () => G.S.rest.open && G.S.time >= 9 * 60 && G.S.time < 22 * 60;

  R.toggleMenu = function (id) {
    const m = G.S.rest.menu, i = m.indexOf(id);
    if (i >= 0) m.splice(i, 1);
    else if (m.length >= 6) { G.ui.toast('Your menu can hold 6 dishes.'); return; }
    else m.push(id);
  };

  function seatOf(i) { return G.world.maps.rest.seats[i]; }
  const tc = (tx, ty) => [(tx + .5) * T, (ty + .5) * T + 10];

  R.spawn = function () {
    const m = G.world.maps.rest;
    const free = m.seats.filter(s => !R.customers.some(c => c.seat === s.i));
    const menu = R.menu();
    if (!free.length || !menu.length) return;
    const seat = free[Math.floor(Math.random() * free.length)];
    const order = menu[Math.floor(Math.random() * menu.length)];
    const [sx, sy] = tc(m.door.x, m.door.y), [cx, cy] = tc(seat.chair.x, seat.chair.y);
    let pal = Object.assign({ seed: Math.floor(Math.random() * 1000) }, PALS[Math.floor(Math.random() * PALS.length)]), vid = null;
    const free_v = Object.keys(G.VILLAGERS).filter(id => !R.customers.some(c => c.vid === id));
    if (free_v.length && Math.random() < .3) { vid = free_v[Math.floor(Math.random() * free_v.length)]; pal = G.villagers.palOf(vid); }
    const maxPat = 50 + G.S.rest.rep * .25 + (G.S.up.decor ? 20 : 0) + Math.min(30, G.build.restBonus().amb * 1.5);
    R.customers.push({ seat: seat.i, order, vid, x: sx, y: sy, path: [[sx, cy], [cx, cy]], state: 'walk', pat: maxPat, maxPat, pal, dir: 'up', t: 0, face: seat.face });
    if (G.P.scene === 'rest') G.audio.sfx('bell');
  };

  R.update = function (dt) {
    R.stoveT = Math.max(0, R.stoveT - dt);
    if (R.isServing() && R.menu().length) {
      R.spawnT -= dt;
      if (R.spawnT <= 0) {
        R.spawnT = Math.max(7, 24 - G.S.rest.rep * .17) * (.8 + Math.random() * .4);
        R.spawn();
      }
    }
    const m = G.world.maps.rest;
    for (const c of R.customers) {
      c.t += dt;
      if (c.path.length) {
        const [tx, ty] = c.path[0], dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), sp = 2.4 * T * dt;
        if (Math.abs(dx) > Math.abs(dy)) c.dir = dx < 0 ? 'left' : 'right'; else c.dir = dy < 0 ? 'up' : 'down';
        if (d <= sp) { c.x = tx; c.y = ty; c.path.shift(); } else { c.x += dx / d * sp; c.y += dy / d * sp; }
        if (!c.path.length) {
          if (c.state === 'walk') { c.state = 'wait'; c.dir = c.face; }
          else if (c.state === 'leave') c.gone = true;
        }
        continue;
      }
      if (c.state === 'wait') {
        c.pat -= dt;
        if (c.pat <= 0) {
          G.S.rest.rep = Math.max(0, G.S.rest.rep - 2);
          G.fx.pop(c.x, c.y - 70, 'Too slow!', '#ffb4a8');
          if (c.vid) G.villagers.addFr(c.vid, -5);
          if (G.P.scene === 'rest') G.ui.toast('A customer left hungry. Reputation -2', 'bad');
          leave(c, 'angry');
        }
      } else if (c.state === 'eat') {
        c.eatT -= dt;
        if (c.eatT <= 0) leave(c, 'happy');
      }
    }
    R.customers = R.customers.filter(c => !c.gone);

    function leave(c, mood) {
      const s = seatOf(c.seat), [dx, dy] = tc(m.door.x, m.door.y), [, cy] = tc(s.chair.x, s.chair.y);
      c.state = 'leave'; c.mood = mood;
      c.path = [[dx, cy], [dx, dy + T]];
    }
  };

  R.serve = function (seat) {
    const c = R.customers.find(x => x.seat === seat && x.state === 'wait');
    if (!c) {
      const eating = R.customers.find(x => x.seat === seat && x.state === 'eat');
      G.ui.toast(eating ? 'They are enjoying their meal.' : 'Nobody is waiting at this table.');
      return;
    }
    const d = G.cook.get(c.order), item = 'dish_' + c.order;
    if (G.Inv.count(G.S.inv, item) < 1) {
      G.ui.toast(`They ordered ${d.name}. Cook it and carry it in your backpack.`);
      return;
    }
    G.Inv.remove(G.S.inv, item, 1);
    const base = R.price(d);
    const tip = Math.round(base * .3 * (c.pat / c.maxPat));
    const pay = Math.round(base * (.75 + d.stars * .07)) + tip;
    G.S.gold += pay; G.S.stats.earned += pay;
    G.S.rest.served++; G.S.rest.servedToday++; G.S.rest.earnedToday += pay;
    G.S.rest.rep = Math.min(100, G.S.rest.rep + (d.stars >= 4 ? 2 : d.stars >= 2.5 ? 1 : 0) + (G.S.up.decor ? 1 : 0) + (G.build.restBonus().amb >= 10 ? 1 : 0));
    if (c.vid) G.villagers.addFr(c.vid, 15);
    G.audio.sfx('coin');
    if (d.stars < 2) G.S.rest.rep = Math.max(0, G.S.rest.rep - 1);
    c.state = 'eat'; c.eatT = 6;
    G.fx.pop(c.x, c.y - 70, `+$${pay}` + (tip > 0 ? ` (tip $${tip})` : ''), '#ffe58a');
    G.ui.refreshHotbar();
  };

  R.interact = function (x, y, inter) {
    const m = G.world.maps.rest;
    if (x === m.door.x && y === m.door.y) { G.exitRest(); return; }
    if (!inter) return;
    switch (inter.type) {
      case 'storage': G.ui.openStorage('Kitchen Fridge'); break;
      case 'cook': G.ui.openCooking(); break;
      case 'mill': G.ui.openMill(); break;
      case 'book': G.ui.openBook(); break;
      case 'board': G.ui.openBoard(); break;
      case 'seat': R.serve(inter.seat); break;
    }
  };

  R.addDrawables = function (list, ctx) {
    for (const c of R.customers) {
      const seated = !c.path.length && (c.state === 'wait' || c.state === 'eat');
      list.push({
        y: c.y + (seated ? 2 : 0), f: () => {
          A.person(ctx, c.x, c.y, { pal: c.pal, dir: c.dir, t: c.t, moving: c.path.length > 0, sit: seated, mood: c.mood });
          if (c.state === 'wait' && seated) bubble(ctx, c.x, c.y - 78, c.order, c.pat / c.maxPat);
        },
      });
      if (c.state === 'eat') {
        const s = seatOf(c.seat);
        list.push({ y: (s.table.y + 1) * T - 1, f: () => ctx.drawImage(A.icon('dish_' + c.order), s.table.x * T + 8, s.table.y * T + 2, 32, 32) });
      }
    }
  };

  function bubble(ctx, x, y, dishId, frac) {
    A.rect(ctx, x - 22, y - 22, 44, 40, { fill: '#fff', r: 14, seed: 9 });
    A.poly(ctx, [[x - 6, y + 17], [x + 6, y + 17], [x, y + 26]], { fill: '#fff', seed: 4, sharp: true, lw: 2 });
    ctx.drawImage(A.icon('dish_' + dishId), x - 17, y - 19, 34, 34);
    ctx.beginPath();
    ctx.arc(x + 22, y - 20, 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, frac));
    ctx.lineTo(x + 22, y - 20); ctx.closePath();
    ctx.fillStyle = frac > .5 ? '#7cc157' : frac > .25 ? '#f2c14e' : '#e2554b';
    ctx.fill();
    ctx.beginPath(); ctx.arc(x + 22, y - 20, 7, 0, Math.PI * 2);
    ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.stroke();
  }
})();
