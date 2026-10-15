// Everyday life: hunger, thirst, health & sickness, eating and drinking, your pet,
// your look (clothes & hair) and using furniture at home.
(function () {
  const T = G.TILE, A = G.art;
  const L = G.life = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  L.defaults = () => ({
    needs: { hunger: 90, thirst: 90, health: 100, sick: false },
    look: { skin: '#f3c9a4', hair: '#6b3e26', hs: 'short', shirt: '#d9653b', pants: '#4a5a7a', hat: 'straw' },
    wardrobe: { shirt: ['#d9653b'], pants: ['#4a5a7a'], hat: ['straw', 'none'] },
    pet: null,
  });
  L.migrate = function (S) {
    const d = L.defaults();
    for (const k in d) if (S[k] === undefined) S[k] = d[k];
  };

  // ---------- needs ----------
  let warned = {};
  L.update = function (dt) {
    const S = G.S, n = S.needs, min = dt * G.MIN_PER_SEC;
    n.hunger = clamp(n.hunger - min * .1 * (n.sick ? 1.4 : 1), 0, 100);
    n.thirst = clamp(n.thirst - min * .14, 0, 100);
    if (n.hunger <= 0 || n.thirst <= 0) n.health -= min * .15;
    else if (n.sick) n.health -= min * .02;
    else if (n.hunger > 40 && n.thirst > 40) n.health += min * .03;
    n.health = clamp(n.health, 0, 100);
    const warn = (k, cond, msg) => { if (cond && !warned[k]) { warned[k] = true; G.ui.toast(msg, 'bad'); } if (!cond) warned[k] = false; };
    warn('h', n.hunger < 25, "You're getting hungry. Eat something (F).");
    warn('t', n.thirst < 25, "You're thirsty! Drink water at a well, sink or fountain, or buy a bottle.");
    warn('hh', n.health < 40 && !n.sick, 'Your health is low. Eat, drink and rest.');
    if (n.health < 30 && !n.sick) { n.sick = true; G.ui.toast('You feel sick… Visit the Clinic in town or take medicine.', 'bad'); }
    if (n.health <= 0) L.collapse();
    L.updatePet(dt);
  };
  L.speedMul = () => (G.S.needs.sick ? .8 : 1) * (G.S.energy <= 0 ? .6 : 1);
  L.spend = function (n) {
    const S = G.S;
    if (S.energy <= 0) { G.ui.toast('Too tired! Eat something (F) or go to bed.', 'bad'); return false; }
    S.energy = Math.max(0, S.energy - n * (S.needs.sick ? 1.5 : 1));
    S.needs.hunger = Math.max(0, S.needs.hunger - n * .04);
    return true;
  };
  L.collapse = function () {
    const S = G.S, bill = Math.min(S.gold, 500);
    S.gold -= bill;
    S.needs.health = 60; S.needs.hunger = Math.max(S.needs.hunger, 50); S.needs.thirst = Math.max(S.needs.thirst, 50); S.needs.sick = false;
    S.time = Math.min(G.DAY_END - 60, S.time + 180);
    G.warp('town', 42.5, 6.7, 'down');
    G.ui.open('Clinic', b => {
      b.append(G.ui.el('p', 'bad-line', 'You collapsed and woke up at the Clinic.'));
      b.append(G.ui.el('p', null, `Dr. Rosa: “You scared us! You need to eat, drink and rest. I patched you up — the bill is $${bill}.”`));
      const c = G.ui.el('button', 'btn primary', 'Okay');
      c.onclick = G.ui.close; b.append(c);
    });
  };
  L.endDay = function (passedOut) {
    const S = G.S, n = S.needs, report = {};
    n.hunger = Math.max(5, n.hunger - 25);
    n.thirst = Math.max(5, n.thirst - 35);
    if (n.hunger < 20 || n.thirst < 20) n.health = Math.max(5, n.health - 15);
    else if (!n.sick) n.health = Math.min(100, n.health + 15);
    let chance = .03 + (n.hunger < 30 || n.thirst < 30 ? .15 : 0) + (passedOut ? .2 : 0) + (S.weather === 'rain' ? .02 : 0);
    if (!n.sick && Math.random() < chance) { n.sick = true; report.gotSick = true; }
    if (n.sick) { S.energy = Math.min(S.energy, Math.round(G.MAX_ENERGY / 2)); report.sick = true; }
    report.hungry = n.hunger < 30; report.thirsty = n.thirst < 30;
    warned = {};
    if (S.pet) report.pet = L.petNight();
    return report;
  };

  // ---------- eating & drinking ----------
  L.foodValue = function (it) {
    if (it.type === 'dish') { const d = G.cook.get(it.dish); return { hunger: 25 + d.stars * 7, energy: d.energy, thirst: d.method === 'boil' || (d.method === 'mix' && d.sweet) ? 15 : 0 }; }
    if (it.type === 'crop' || (it.type === 'forage' && it.ingredient) || it.id === 'jam' || it.id === 'pickles' || it.id === 'cheese' || it.id === 'egg') return { hunger: Math.min(30, 8 + Math.round(it.price / 10)), energy: Math.round(it.price / 3) + 8, thirst: it.cat === 'fruit' ? 10 : 0 };
    if (it.drink || it.type === 'drink') return { hunger: 0, energy: it.energy || 0, thirst: it.drink || 0 };
    return null;
  };
  G.edible = it => !!it && (!!L.foodValue(it) || it.medicine || it.vitamins);
  G.energyOf = it => { const v = L.foodValue(it); return v ? v.energy : 0; };
  L.consume = function (id) {
    const S = G.S, it = G.ITEMS[id];
    if (!it) return false;
    if (it.type === 'pet' || it.toy) return L.petUse(id);
    if (it.type === 'scroll') return G.gen.learn(id);
    if (it.type === 'fish') { G.ui.toast('Cook the fish before eating it!'); return false; }
    if (it.medicine) {
      G.Inv.remove(S.inv, id, 1);
      S.needs.sick = false; S.needs.health = Math.min(100, S.needs.health + 40);
      G.ui.toast('You take your medicine. You feel much better!', 'good'); G.audio.sfx('heart');
      G.ui.refreshHotbar(); return true;
    }
    if (it.vitamins) {
      G.Inv.remove(S.inv, id, 1);
      S.needs.health = Math.min(100, S.needs.health + 30);
      G.ui.toast('Vitamins! +30 health', 'good'); G.ui.refreshHotbar(); return true;
    }
    const v = L.foodValue(it);
    if (!v) { G.ui.toast("You can't eat that."); return false; }
    if (S.needs.hunger > 97 && S.needs.thirst > 97 && S.energy >= G.MAX_ENERGY) { G.ui.toast("You're full."); return false; }
    G.Inv.remove(S.inv, id, 1);
    S.needs.hunger = Math.min(100, S.needs.hunger + v.hunger);
    S.needs.thirst = Math.min(100, S.needs.thirst + v.thirst);
    S.energy = Math.min(G.MAX_ENERGY, S.energy + v.energy);
    const parts = [];
    if (v.hunger) parts.push(`+${v.hunger} food`); if (v.thirst) parts.push(`+${v.thirst} water`); if (v.energy) parts.push(`+${v.energy} energy`);
    G.ui.toast(`${it.type === 'drink' || it.drink ? 'Drank' : 'Ate'} ${it.name}. ${parts.join(', ')}`, 'good');
    G.audio.sfx('eat');
    G.ui.refreshHotbar();
    return true;
  };
  G.eat = L.consume;
  L.drink = function (amount, msg) {
    const n = G.S.needs;
    n.thirst = Math.min(100, n.thirst + amount);
    G.ui.toast(msg + ` +${amount} water`, 'good');
    G.audio.sfx('water');
  };

  // ---------- HUD ----------
  let hudKey = '';
  L.hud = function () {
    const n = G.S.needs, k = [n.hunger, n.thirst, n.health].map(Math.round).join() + n.sick;
    if (k === hudKey) return;
    hudKey = k;
    const set = (id, v) => { const e = document.getElementById(id); e.style.width = v + '%'; e.parentNode.classList.toggle('low', v < 25); };
    set('nHunger', n.hunger); set('nThirst', n.thirst); set('nHealth', n.health);
    document.getElementById('sickTag').style.display = n.sick ? 'block' : 'none';
  };

  // ---------- your look ----------
  L.playerPal = function (scene) {
    const l = G.S.look;
    const pal = { skin: l.skin, hair: l.hair, hs: l.hs, shirt: l.shirt, pants: l.pants, hat: l.hat, seed: 7 };
    if (scene === 'rest') { pal.hat = 'chef'; pal.apron = true; }
    return pal;
  };
  function lookPreview(look) {
    const c = document.createElement('canvas');
    c.width = 160; c.height = 200;
    const x = c.getContext('2d'); x.scale(2, 2); x.lineCap = 'round'; x.lineJoin = 'round';
    x.translate(40, 92); x.scale(1.5, 1.5); x.translate(-40, -92);
    A.person(x, 40, 92, { pal: Object.assign({ seed: 7 }, look), dir: 'down', t: 0 });
    c.className = 'preview-char';
    return c;
  }
  L.lookPreview = lookPreview;
  function swatches(list, cur, onPick, labelOf) {
    const row = G.ui.el('div', 'swatches');
    list.forEach(v => {
      const s = G.ui.el('button', 'swatch' + (v === cur ? ' sel' : ''));
      if (v[0] === '#') s.style.background = v; else s.textContent = labelOf ? labelOf(v) : v;
      s.title = labelOf ? labelOf(v) : v;
      s.onclick = () => onPick(v);
      row.append(s);
    });
    return row;
  }
  L.swatches = swatches;
  const clothName = (slot, id) => (G.CLOTHES[slot].find(c => c.id === id) || {}).name || id;
  L.openWardrobe = function () {
    G.ui.open('Wardrobe', b => {
      const S = G.S, el = G.ui.el, wrap = el('div', 'cols');
      const left = el('div', 'col');
      left.style.maxWidth = '200px';
      left.append(lookPreview(S.look));
      const right = el('div', 'col');
      [['shirt', 'Shirts'], ['pants', 'Pants'], ['hat', 'Hats']].forEach(([slot, title]) => {
        right.append(el('h3', null, title));
        right.append(swatches(S.wardrobe[slot], S.look[slot], v => { S.look[slot] = v; G.ui.refresh(); }, v => clothName(slot, v)));
      });
      right.append(el('h3', null, 'Skin tone'));
      right.append(swatches(G.SKINS, S.look.skin, v => { S.look.skin = v; G.ui.refresh(); }));
      right.append(el('p', 'muted', 'Buy more clothes at the Boutique, and change your hair at the Barbershop in town.'));
      wrap.append(left, right);
      b.append(wrap);
    });
  };

  // ---------- pets ----------
  L.petEnt = null;
  L.adopt = function (kind, col) {
    const def = G.PETS[kind];
    if (G.S.pet) { G.ui.toast('You already have a pet to love!'); return false; }
    if (!G.pay({ gold: def.price })) { G.ui.toast('Not enough gold.', 'bad'); return false; }
    const name = (prompt(`Name your ${def.name.toLowerCase()}:`, kind === 'dog' ? 'Biscuit' : kind === 'cat' ? 'Mochi' : 'Clover') || def.name).slice(0, 16);
    G.S.pet = { kind, col, name, full: 80, joy: 80, fr: 0, bowl: 0, petDay: 0 };
    L.petEnt = null;
    G.ui.toast(`${name} is now part of your family! Feed and play with them every day.`, 'good');
    G.audio.sfx('heart');
    return true;
  };
  L.petHearts = () => Math.min(5, Math.floor(G.S.pet.fr / 100));
  L.updatePet = function (dt) {
    const p = G.S.pet, P = G.P;
    if (!p) return;
    const min = dt * G.MIN_PER_SEC;
    p.full = clamp(p.full - min * .06, 0, 100);
    p.joy = clamp(p.joy - min * .05, 0, 100);
    let e = L.petEnt;
    if (!e || e.scene !== P.scene) e = L.petEnt = { scene: P.scene, x: P.x - 30, y: P.y + 10, dir: 'right', t: 0, moving: false, wander: 0 };
    e.t += dt;
    const dx = P.x - e.x, dy = P.y + 6 - e.y, d = Math.hypot(dx, dy);
    if (d > 60) {
      const sp = Math.min(d - 50, (d > 200 ? 6 : 3.4) * T * dt);
      e.x += dx / d * sp; e.y += dy / d * sp; e.moving = true;
      if (Math.abs(dx) > 4) e.dir = dx < 0 ? 'left' : 'right';
      if (d > 500) { e.x = P.x - 30; e.y = P.y + 10; }
    } else e.moving = false;
  };
  L.petAt = function (tx, ty) {
    const e = L.petEnt;
    if (!G.S.pet || !e || e.scene !== G.P.scene) return false;
    return Math.abs(Math.floor(e.x / T) - tx) <= 0 && Math.abs(Math.floor((e.y - 6) / T) - ty) <= 0;
  };
  L.petNear = function () {
    const e = L.petEnt;
    return G.S.pet && e && e.scene === G.P.scene && Math.hypot(e.x - G.P.x, e.y - G.P.y) < 2.5 * T;
  };
  L.addPetDrawable = function (list, ctx) {
    const p = G.S.pet, e = L.petEnt;
    if (!p || !e || e.scene !== G.P.scene) return;
    list.push({ y: e.y, f: () => {
      A.pet(ctx, e.x, e.y, p.kind, { dir: e.dir, t: e.t, moving: e.moving, col: p.col });
      if (p.full < 25 || p.joy < 25) { A.rect(ctx, e.x - 9, e.y - 62, 18, 18, { fill: '#fff', r: 6, seed: 2, lw: 2 }); A.signText(ctx, p.full < 25 ? '🍖' : '♪', e.x, e.y - 53, 12, A.INK); }
    } });
  };
  L.petUse = function (id) {
    const p = G.S.pet, it = G.ITEMS[id];
    if (!p) { G.ui.toast('You don\'t have a pet yet. Visit Paws & Claws in town!'); return false; }
    if (!L.petNear()) { G.ui.toast(`${p.name} needs to be next to you.`); return false; }
    if (id === 'pet_food') {
      if (p.full > 90) { G.ui.toast(`${p.name} isn't hungry.`); return false; }
      G.Inv.remove(G.S.inv, id, 1);
      p.full = Math.min(100, p.full + 60); p.fr = Math.min(500, p.fr + 5);
      G.ui.toast(`${p.name} munches happily!`, 'good'); G.audio.sfx('eat');
    } else if (it.toy) {
      const loves = G.PETS[p.kind].toy === id;
      p.joy = Math.min(100, p.joy + (loves ? 50 : 25)); p.fr = Math.min(500, p.fr + (loves ? 15 : 6));
      G.fx.pop(L.petEnt.x, L.petEnt.y - 50, loves ? '♥♥' : '♥', '#ff8fa3');
      G.ui.toast(loves ? `${p.name} LOVES the ${it.name}!` : `${p.name} plays a little.`, 'good'); G.audio.sfx('heart');
    }
    G.ui.refreshHotbar();
    return true;
  };
  L.petTalk = function () {
    const p = G.S.pet, today = G.dayIndex();
    G.audio.sfx(p.kind === 'cat' ? 'cluck' : 'talk');
    if (p.petDay !== today) { p.petDay = today; p.joy = Math.min(100, p.joy + 15); p.fr = Math.min(500, p.fr + 8); G.fx.pop(L.petEnt.x, L.petEnt.y - 50, '♥', '#ff8fa3'); }
    G.ui.open(p.name, b => {
      const el = G.ui.el;
      const c = document.createElement('canvas'); c.width = c.height = 120; c.className = 'portrait';
      const x = c.getContext('2d'); x.scale(2.4, 2.4); x.lineCap = 'round'; x.lineJoin = 'round';
      A.pet(x, 22, 40, p.kind, { dir: 'right', t: 0, col: p.col });
      const box = el('div', 'dialog'); box.append(c);
      const mood = p.full < 25 ? 'is hungry!' : p.joy < 25 ? 'wants to play!' : p.joy > 70 ? 'is very happy.' : 'is doing fine.';
      box.append(el('div', null, `<b>${p.name}</b> the ${G.PETS[p.kind].name.toLowerCase()} <span class="hearts">${'♥'.repeat(L.petHearts())}<span class="dim">${'♥'.repeat(5 - L.petHearts())}</span></span>
        <p class="speech">${p.name} ${mood}</p>
        <div>Food <div class="rep small"><div style="width:${p.full}%;background:#e8a13a"></div></div> · Fun <div class="rep small"><div style="width:${p.joy}%;background:#7cc157"></div></div></div>
        <div class="muted">Bowl at home: ${p.bowl} serving${p.bowl === 1 ? '' : 's'}</div>`));
      b.append(box);
      b.append(el('p', 'muted', `Feed with Pet Food (F near ${p.name}, or fill a Pet Bowl at home). Play with toys — ${p.name} loves the ${G.ITEMS[G.PETS[p.kind].toy].name}. A happy, loved pet sometimes brings you gifts!`));
      const r = el('div', 'row');
      const ok = el('button', 'btn primary', 'Good pet!'); ok.onclick = G.ui.close;
      r.append(ok); b.append(r);
    });
  };
  L.petNight = function () {
    const p = G.S.pet, out = { name: p.name };
    if (p.bowl > 0 && p.full < 80) { p.bowl--; p.full = 100; out.ateBowl = true; }
    if (p.full < 20 || p.joy < 20) { p.fr = Math.max(0, p.fr - 15); out.sad = true; }
    else if (p.full > 50 && p.joy > 50) p.fr = Math.min(500, p.fr + 5);
    if (L.petHearts() >= 2 && p.joy > 50 && Math.random() < .5) {
      const pool = ['mushroom', 'herbs', 'wildberry', 'shell', 'coal', 'quartz', 'daffodil', 'hazelnut'];
      const id = pool[Math.floor(Math.random() * pool.length)];
      G.give(id, 1);
      out.found = id;
    }
    return out;
  };

  // ---------- furniture with actions ----------
  const TIPS = [
    'Kegs turn fruit into wine — the most valuable artisan good!',
    'Rain waters your crops and makes rare fish bite more often.',
    'Fish taste best grilled. Try fish + flour + pepper on the grill!',
    'An Auto Harvester feeding a belt into the shipping bin farms while you sleep.',
    'Villagers love gifts they like. Talk to them every day!',
    'Decorate your restaurant: ambience makes customers more patient.',
  ];
  L.useFurniture = function (id) {
    const S = G.S;
    switch (id) {
      case 'tv': {
        const w = { sunny: 'sunny skies', rain: 'rain showers', cloudy: 'clouds', snow: 'snowfall' }[S.tomorrow];
        G.ui.open('Television', b => {
          b.append(G.ui.el('p', 'speech', `📺 Weather: tomorrow brings <b>${w}</b>.`));
          b.append(G.ui.el('p', null, `🍳 Cooking channel: “${TIPS[G.dayIndex() % TIPS.length]}”`));
          const c = G.ui.el('button', 'btn primary', 'Turn off'); c.onclick = G.ui.close; b.append(c);
        });
        return;
      }
      case 'piano': G.audio.sfx('discover'); G.ui.toast('♪ You play a little tune. Lovely!'); return;
      case 'espresso':
        if (G.Inv.count(S.inv, 'coffee_bean') < 1) { G.ui.toast('You need Coffee Beans (General Store).'); return; }
        G.Inv.remove(S.inv, 'coffee_bean', 1); G.give('coffee', 1);
        G.ui.toast('Brewed a fresh Coffee!', 'good'); G.audio.sfx('cook'); return;
      case 'bowl':
        if (!S.pet) { G.ui.toast('An empty pet bowl. Maybe adopt a pet at Paws & Claws?'); return; }
        if (G.Inv.count(S.inv, 'pet_food') < 1) { G.ui.toast(`${S.pet.name}'s bowl has ${S.pet.bowl} serving(s). Add Pet Food to fill it.`); return; }
        G.Inv.remove(S.inv, 'pet_food', 1); S.pet.bowl++;
        G.ui.toast(`Filled the bowl (${S.pet.bowl} serving${S.pet.bowl > 1 ? 's' : ''}). ${S.pet.name} eats from it overnight.`, 'good'); G.audio.sfx('place');
        G.ui.refreshHotbar(); return;
    }
  };
})();
