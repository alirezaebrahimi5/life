// Cooking: classic recipes to discover + procedural invention of new dishes.
(function () {
  const C = G.cook = { recipes: {}, byKey: {} };

  // [id, name, method, ingredients]
  const DEFS = [
    ['parsnip_soup', 'Parsnip Soup', 'boil', ['parsnip', 'milk']],
    ['fried_egg', 'Fried Egg', 'fry', ['egg']],
    ['bread', 'Fresh Bread', 'bake', ['flour']],
    ['hash_browns', 'Hash Browns', 'fry', ['potato', 'oil']],
    ['mashed_potatoes', 'Mashed Potatoes', 'boil', ['potato', 'milk']],
    ['garlic_bread', 'Garlic Bread', 'bake', ['flour', 'garlic']],
    ['omelet', 'Omelet', 'fry', ['egg', 'milk']],
    ['carrot_cake', 'Carrot Cake', 'bake', ['carrot', 'flour', 'sugar', 'egg']],
    ['strawberry_cake', 'Strawberry Shortcake', 'bake', ['strawberry', 'flour', 'sugar', 'milk']],
    ['cauli_gratin', 'Cauliflower Gratin', 'bake', ['cauliflower', 'cheese', 'milk']],
    ['pizza', 'Pizza', 'bake', ['flour', 'tomato', 'cheese']],
    ['garden_salad', 'Garden Salad', 'mix', ['tomato', 'bokchoy']],
    ['corn_chowder', 'Corn Chowder', 'boil', ['corn', 'milk', 'potato']],
    ['grilled_corn', 'Grilled Corn', 'grill', ['corn']],
    ['pepper_poppers', 'Pepper Poppers', 'fry', ['pepper', 'cheese']],
    ['melon_sorbet', 'Melon Sorbet', 'mix', ['melon', 'sugar']],
    ['berry_smoothie', 'Berry Smoothie', 'mix', ['blueberry', 'milk']],
    ['blueberry_tart', 'Blueberry Tart', 'bake', ['blueberry', 'flour', 'sugar', 'egg']],
    ['fish_tacos', 'Fish Tacos', 'grill', ['fish', 'flour', 'pepper']],
    ['veggie_skewers', 'Veggie Skewers', 'grill', ['eggplant', 'pepper', 'tomato']],
    ['pumpkin_soup', 'Pumpkin Soup', 'boil', ['pumpkin', 'milk']],
    ['pumpkin_pie', 'Pumpkin Pie', 'bake', ['pumpkin', 'flour', 'sugar', 'egg']],
    ['eggplant_parm', 'Eggplant Parmesan', 'bake', ['eggplant', 'tomato', 'cheese']],
    ['yam_fries', 'Yam Fries', 'fry', ['yam', 'oil']],
    ['beet_salad', 'Beet & Cheese Salad', 'mix', ['beet', 'cheese']],
    ['cranberry_sauce', 'Cranberry Sauce', 'boil', ['cranberry', 'sugar']],
    ['fried_rice', 'Fried Rice', 'fry', ['rice', 'egg', 'carrot']],
    ['grilled_fish', 'Grilled Fish', 'grill', ['fish']],
    ['cabbage_rolls', 'Cabbage Rolls', 'boil', ['cabbage', 'rice']],
    ['leek_soup', 'Potato Leek Soup', 'boil', ['leek', 'potato', 'milk']],
  ];

  C.key = (method, ings) => method + ':' + ings.slice().sort().join('+');

  C.flavor = function (ings) {
    const F = { sweet: 0, savory: 0, spicy: 0, fresh: 0, rich: 0, pungent: 0 };
    ings.forEach(id => { const fl = G.ITEMS[id].fl || {}; for (const k in fl) F[k] += fl[k]; });
    return F;
  };

  // How well each ingredient category suits a cooking method (-1..1)
  const AFF = {
    boil: { veg: .6, grain: .3, dairy: .5, fruit: -.3, protein: .4, pantry: 0 },
    fry: { veg: .5, grain: .4, dairy: .1, fruit: -.6, protein: .7, pantry: .2 },
    bake: { veg: .3, grain: .8, dairy: .5, fruit: .5, protein: .2, pantry: .2 },
    grill: { veg: .6, grain: -.2, dairy: -.6, fruit: .1, protein: .8, pantry: 0 },
    mix: { veg: .6, grain: -.6, dairy: .3, fruit: .8, protein: -.8, pantry: .1 },
  };

  // Taste rating 1..5 (half steps). Deterministic for a given combination.
  C.rate = function (method, ings) {
    const F = C.flavor(ings), n = ings.length;
    let s = 2.6, a = 0;
    ings.forEach(i => a += AFF[method][G.ITEMS[i].cat] || 0);
    s += a / n;
    if (F.sweet > .5 && F.rich > .5) s += .5;
    if (F.savory > .8 && F.rich > .5) s += .4;
    if (F.spicy > .5 && (F.savory > .5 || F.rich > .5)) s += .4;
    if (F.fresh > .5 && F.savory > .5) s += .3;
    if (F.sweet > .6 && F.fresh > .6) s += .4;
    if (F.sweet > .6 && F.pungent > .4) s -= 1.2;
    if (F.sweet > .8 && F.spicy > .8) s -= .3;
    if (ings.includes('fish') && F.sweet > .5) s -= 1;
    if (F.spicy > 1.5) s -= .6;
    if (n === 1) s -= .4;
    if (n >= 3) s += .3;
    s -= (n - new Set(ings).size) * .3;
    s += ((G.art.hash(C.key(method, ings)) % 1000) / 1000 - .5) * .6;
    return Math.max(1, Math.min(5, Math.round(s * 2) / 2));
  };

  C.valueOf = function (ings, stars) {
    const base = ings.reduce((t, i) => t + G.ITEMS[i].price, 0);
    return Math.round(base * (1.2 + .15 * ings.length) * (.55 + stars * .15) + 15);
  };

  function makeDef(id, name, method, ings, stars, custom) {
    return {
      id, name, method, ings: ings.slice(), stars, custom,
      value: C.valueOf(ings, stars),
      energy: Math.round(25 + ings.length * 12 + stars * 8),
      colors: ings.map(i => G.ITEMS[i].color),
      sweet: ings.some(i => G.ITEMS[i].cat === 'fruit' || i === 'sugar'),
    };
  }

  C.registerItem = function (d) {
    G.defineItem('dish_' + d.id, { name: d.name, type: 'dish', dish: d.id, price: d.value, desc: d.custom ? 'Your own creation!' : 'A classic recipe.' });
    G.art.forgetIcon('dish_' + d.id);
  };

  C.init = function () {
    DEFS.forEach(([id, name, method, ings]) => {
      const d = makeDef(id, name, method, ings, Math.max(4, C.rate(method, ings)), false);
      C.recipes[id] = d;
      C.byKey[C.key(method, ings)] = d;
      C.registerItem(d);
    });
  };
  // generated regional specialties (see gen.js)
  C.addRecipe = function (r) {
    const d = makeDef(r.id, r.name, r.method, r.ings, Math.max(4.5, C.rate(r.method, r.ings)), false);
    d.gen = true;
    d.value = Math.round(d.value * 1.3);
    C.recipes[r.id] = d;
    C.byKey[C.key(r.method, r.ings)] = d;
    C.registerItem(d);
    G.ITEMS['dish_' + r.id].desc = 'A regional specialty from the frontier.';
  };
  C.loadInventions = function () {
    for (const id in G.S.inventions) C.registerItem(G.S.inventions[id]);
  };
  C.get = id => C.recipes[id] || (G.S && G.S.inventions[id]) || null;
  C.isKnown = id => !!(G.S.known[id] || G.S.inventions[id]);
  C.knownList = function () {
    const out = [];
    for (const id in C.recipes) if (G.S.known[id]) out.push(C.recipes[id]);
    for (const id in G.S.inventions) out.push(G.S.inventions[id]);
    return out;
  };
  C.describe = d => `${G.METHODS[d.method].name}: ` + d.ings.map(i => G.ITEMS[i].short || G.ITEMS[i].name).join(' + ');

  // ---------- inventing ----------
  const ADJ = {
    sweet: ['Sweet', 'Honeyed', 'Sugared'], savory: ['Rustic', 'Savory', 'Homestyle'],
    spicy: ['Spicy', 'Fiery', 'Zingy'], fresh: ['Fresh', 'Garden', 'Crisp'],
    rich: ['Hearty', 'Creamy', 'Golden'], pungent: ['Zesty', 'Garlicky', 'Bold'],
  };
  const STAPLES = ['oil', 'sugar', 'flour'];

  function noun(method, ings) {
    const has = x => ings.includes(x);
    const fruit = ings.some(i => G.ITEMS[i].cat === 'fruit'), sweet = has('sugar') || fruit;
    switch (method) {
      case 'boil': if (has('rice')) return 'Congee'; if (has('milk') || has('cheese')) return 'Chowder'; return ings.length >= 3 ? 'Stew' : 'Soup';
      case 'fry': if (has('egg')) return 'Frittata'; if (has('flour')) return 'Fritters'; if (has('rice')) return 'Fried Rice'; return 'Stir-Fry';
      case 'bake': if (has('flour') && sweet) return fruit ? 'Tart' : 'Cake'; if (has('flour')) return 'Pot Pie'; if (has('cheese')) return 'Gratin'; if (has('egg')) return 'Soufflé'; return 'Roast';
      case 'grill': return 'Skewers';
      case 'mix': if (fruit && (has('milk') || has('sugar'))) return 'Smoothie'; if (fruit) return 'Fruit Bowl'; return 'Salad';
    }
    return 'Dish';
  }

  C.inventName = function (method, ings) {
    const h = G.art.hash(C.key(method, ings));
    const F = C.flavor(ings);
    let dom = 'savory';
    for (const k in F) if (F[k] > F[dom]) dom = k;
    const adj = ADJ[dom][h % 3];
    const nn = noun(method, ings);
    let mains = [...new Set(ings)].filter(i => !STAPLES.includes(i));
    if (!mains.length) mains = [...new Set(ings)];
    mains.sort((a, b) => G.ITEMS[b].price - G.ITEMS[a].price);
    let names = mains.slice(0, 2).map(i => G.ITEMS[i].short || G.ITEMS[i].name).filter(n => !nn.includes(n));
    if (method === 'grill' && mains.length === 1) return `${adj} Grilled ${names[0] || ''}`.trim();
    return `${adj} ${names.join(' & ')} ${nn}`.replace(/\s+/g, ' ').trim();
  };

  C.invent = function (method, ings) {
    const id = 'inv_' + G.art.hash(C.key(method, ings)).toString(36);
    return makeDef(id, C.inventName(method, ings), method, ings, C.rate(method, ings), true);
  };

  C.findInvention = function (method, ings) {
    const k = C.key(method, ings);
    for (const id in G.S.inventions) if (C.key(G.S.inventions[id].method, G.S.inventions[id].ings) === k) return G.S.inventions[id];
    return null;
  };

  // What the player will get, without revealing undiscovered classics
  const norm = ings => ings.map(i => (G.ITEMS[i] && G.ITEMS[i].fishy) ? 'fish' : i);
  C.classicFor = (method, ings) => C.byKey[C.key(method, ings)] || C.byKey[C.key(method, norm(ings))];
  C.preview = function (method, ings) {
    const r = C.classicFor(method, ings);
    if (r) return G.S.known[r.id] ? { state: 'known', def: r } : { state: 'secret' };
    const inv = C.findInvention(method, ings);
    return inv ? { state: 'known', def: inv } : { state: 'new' };
  };

  C.maxTimes = function (ings) {
    const need = {};
    ings.forEach(i => need[i] = (need[i] || 0) + 1);
    let m = Infinity;
    for (const i in need) m = Math.min(m, Math.floor(G.countAll(i) / need[i]));
    return m === Infinity ? 0 : m;
  };

  C.cook = function (method, ings, times) {
    if (!ings.length || C.maxTimes(ings) < times) return null;
    ings.forEach(i => G.takeAll(i, times));
    let def = C.classicFor(method, ings), isNew = false, kind = 'recipe';
    if (def) {
      if (!G.S.known[def.id]) { G.S.known[def.id] = true; isNew = true; }
    } else {
      kind = 'invention';
      def = C.findInvention(method, ings);
      if (!def) {
        def = C.invent(method, ings);
        G.S.inventions[def.id] = def;
        C.registerItem(def);
        isNew = true;
      }
    }
    G.give('dish_' + def.id, times);
    G.S.stats.cooked += times;
    return { def, isNew, kind, times };
  };

  C.rename = function (id, name) {
    const d = G.S.inventions[id];
    if (!d || !name) return;
    d.name = name.slice(0, 40);
    G.ITEMS['dish_' + id].name = d.name;
  };

  C.hint = d => `${G.METHODS[d.method].name}: ${G.ITEMS[d.ings[0]].short || G.ITEMS[d.ings[0]].name}` + (d.ings.length > 1 ? ` + ${d.ings.length - 1} more` : '');
})();
