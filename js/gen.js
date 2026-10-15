// Procedural content engine.
// Everything here is built from small "puzzle pieces" (name parts, shapes, colours, flavours,
// templates) combined by a seeded RNG. Content is deterministic per world seed, so a save only
// stores ids like "gc12" and the definition is regenerated on demand.
(function () {
  const A = G.art;
  const GN = G.gen = { ready: false };

  // ---------- seeded helpers ----------
  GN.seed = () => (G.S && G.S.seed) || 1;
  GN.rng = (...parts) => A.rng(A.hash(GN.seed() + ':' + parts.join(':')));
  const pick = (R, arr) => arr[Math.floor(R() * arr.length)];
  const between = (R, a, b) => a + R() * (b - a);
  const int = (R, a, b) => Math.floor(between(R, a, b + 1));
  GN.pick = pick; GN.int = int;
  function hsl(h, s, l) {
    s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
  }
  GN.hsl = hsl;

  // ---------- biomes ----------
  G.BIOMES = [
    { id: 'meadow', names: ['Meadow', 'Fields', 'Glade'], adj: ['Sunny', 'Whispering', 'Golden', 'Breezy'], g: ['#8cc56b', '#7cb85c'], water: '#5fa8d3', wk: 'water', deco: ['tree_round', 'bush', 'flowers'], hue: [70, 140], words: ['Sun', 'Honey', 'Clover', 'Dawn', 'Breeze'], tex: 'grass' },
    { id: 'desert', names: ['Dunes', 'Wastes', 'Mesa'], adj: ['Scorched', 'Shifting', 'Amber', 'Silent'], g: ['#ead39a', '#dfc486'], water: '#4fb0c6', wk: 'water', deco: ['cactus', 'boulder', 'deadtree'], hue: [20, 50], words: ['Sand', 'Sun', 'Dust', 'Mirage', 'Scorch'], tex: 'sand' },
    { id: 'tundra', names: ['Tundra', 'Icefield', 'Glacier'], adj: ['Frozen', 'Howling', 'Silver', 'Pale'], g: ['#eef3f5', '#dde7eb'], water: '#9fd0e6', wk: 'water', deco: ['pine', 'boulder', 'iceblock'], hue: [180, 230], words: ['Frost', 'Snow', 'Ice', 'Glacier', 'Aurora'], tex: 'snow' },
    { id: 'swamp', names: ['Bog', 'Marsh', 'Fen'], adj: ['Murky', 'Croaking', 'Misty', 'Sunken'], g: ['#6f8f4a', '#62823f'], water: '#5a7a5a', wk: 'water', deco: ['deadtree', 'reeds', 'tree_round'], hue: [60, 120], words: ['Bog', 'Moss', 'Mire', 'Toad', 'Fog'], tex: 'grass' },
    { id: 'volcanic', names: ['Caldera', 'Ashlands', 'Crater'], adj: ['Smoldering', 'Burning', 'Obsidian', 'Ashen'], g: ['#5f5552', '#524946'], water: '#ef6a2e', wk: 'lava', deco: ['obsidian', 'boulder', 'deadtree'], hue: [0, 35], words: ['Ember', 'Lava', 'Ash', 'Cinder', 'Magma'], tex: 'rock' },
    { id: 'crystal', names: ['Crystal Fields', 'Prism Vale', 'Geode Flats'], adj: ['Glittering', 'Humming', 'Prismatic', 'Gleaming'], g: ['#b9a8d8', '#ab9acb'], water: '#8fd0f0', wk: 'water', deco: ['crystal', 'boulder'], hue: [250, 330], words: ['Prism', 'Crystal', 'Glimmer', 'Opal', 'Star'], tex: 'sparkle' },
    { id: 'mushroom', names: ['Spore Woods', 'Mycel Grove', 'Cap Forest'], adj: ['Glowing', 'Damp', 'Whimsical', 'Twilight'], g: ['#6a8a86', '#5e7d79'], water: '#6fb7a8', wk: 'water', deco: ['shroom', 'shroom', 'bush'], hue: [160, 340], words: ['Spore', 'Glow', 'Cap', 'Myco', 'Twilight'], tex: 'grass' },
    { id: 'jungle', names: ['Jungle', 'Canopy', 'Rainforest'], adj: ['Steaming', 'Wild', 'Emerald', 'Roaring'], g: ['#4f8f3c', '#47843a'], water: '#4fa0a8', wk: 'water', deco: ['palm', 'tree_round', 'bush'], hue: [90, 170], words: ['Vine', 'Jade', 'Parrot', 'Monsoon', 'Fern'], tex: 'grass' },
    { id: 'autumn', names: ['Maple Woods', 'Amber Hills', 'Harvest Vale'], adj: ['Rustling', 'Crimson', 'Cozy', 'Fading'], g: ['#c7a052', '#b9933f'], water: '#5fa8d3', wk: 'water', deco: ['tree_autumn', 'bush', 'boulder'], hue: [5, 45], words: ['Maple', 'Russet', 'Cider', 'Harvest', 'Acorn'], tex: 'grass' },
    { id: 'coast', names: ['Cliffs', 'Shoals', 'Lagoon'], adj: ['Windswept', 'Salty', 'Azure', 'Breezy'], g: ['#f0dca8', '#e6d098'], water: '#3f8fc0', wk: 'sea', deco: ['palm', 'boulder', 'reeds'], hue: [170, 215], words: ['Tide', 'Salt', 'Coral', 'Gull', 'Reef'], tex: 'sand' },
  ];
  const BN = G.BIOMES.length;

  // ---------- name & stat libraries ----------
  const CROP_PRE = ['Moon', 'Sun', 'Ember', 'Frost', 'Velvet', 'Star', 'Thunder', 'Honey', 'Ghost', 'Ruby', 'Jade', 'Dusk', 'Dawn', 'Cloud', 'Storm', 'Pearl', 'Coral', 'Amber', 'Shadow', 'Silver', 'Golden', 'Glow', 'Wild', 'Bitter', 'Sweet', 'Sky', 'Fire', 'Mist', 'Dragon', 'Fairy', 'Comet', 'Snow', 'Spirit', 'Thorn', 'Sugar', 'Echo', 'Rain', 'Wind', 'Copper', 'Lantern'];
  const CROP_BASE = {
    root: ['Radish', 'Turnip', 'Root', 'Tuber', 'Carrot'], round: ['Apple', 'Orb', 'Plum', 'Tomato', 'Peach'], big: ['Squash', 'Melon', 'Gourd', 'Pumpkin'],
    long: ['Pepper', 'Bean', 'Pod', 'Cane', 'Chili'], berry: ['berry', 'currant', 'grape'], bulb: ['Onion', 'Bulb', 'Shallot'], leaf: ['Kale', 'Chard', 'Lettuce', 'Cabbage'], tall: ['Grain', 'Millet', 'Rye', 'Barley'],
  };
  const SHAPES = Object.keys(CROP_BASE);
  const joinName = (pre, base) => base[0] === base[0].toLowerCase() ? pre + base : `${pre} ${base}`;

  function flavorFor(R, cat) {
    const fl = {};
    if (cat === 'fruit') { fl.sweet = between(R, .5, 1); fl.fresh = between(R, .3, .9); }
    else if (cat === 'grain') { fl.savory = between(R, .2, .5); }
    else { fl.savory = between(R, .4, 1); fl.fresh = between(R, .2, .7); }
    const extra = pick(R, ['spicy', 'pungent', 'rich', 'sweet', null, null]);
    if (extra) fl[extra] = (fl[extra] || 0) + between(R, .3, .9);
    for (const k in fl) fl[k] = Math.round(fl[k] * 10) / 10;
    return fl;
  }
  function colorsFor(R, hueRange) {
    const h = hueRange ? between(R, hueRange[0], hueRange[1]) : R() * 360;
    return { color: hsl(h, between(R, 55, 85), between(R, 45, 65)), color2: hsl((h + between(R, 30, 180)) % 360, 70, between(R, 40, 75)), leaf: hsl(between(R, 80, 150), between(R, 35, 60), between(R, 35, 50)) };
  }

  // ---------- crops: "gc<n>" ----------
  GN.crop = function (n) {
    const R = GN.rng('crop', n), shape = pick(R, SHAPES), tier = Math.min(8, 1 + Math.floor(n / 12));
    const cat = shape === 'berry' ? 'fruit' : shape === 'tall' ? 'grain' : (shape === 'round' || shape === 'big') && R() < .55 ? 'fruit' : 'veg';
    const col = colorsFor(R);
    const r = R(), seasons = r < .1 ? ['spring', 'summer', 'fall', 'winter'] : r < .3 ? [pick(R, G.SKEYS), pick(R, G.SKEYS)] : [pick(R, G.SKEYS)];
    const days = Math.round(between(R, 3, 8) + tier * 1.3);
    let sell = Math.round((days * 14 + tier * 30) * between(R, .8, 1.3));
    const regrow = R() < .25 ? int(R, 2, 5) : 0;
    if (regrow) sell = Math.round(sell * .55);
    const name = joinName(pick(R, CROP_PRE), pick(R, CROP_BASE[shape]));
    return {
      id: 'gc' + n, name, short: name, gen: true, tier, shape, cat, seasons: [...new Set(seasons)], days, regrow, yield: R() < .15 ? 2 : 0,
      seed: Math.round(sell * .45), sell, fl: flavorFor(R, cat), pattern: pick(R, ['plain', 'plain', 'stripes', 'spots', 'glow']), ...col,
    };
  };

  // ---------- fish: "gf<n>" (biome = floor(n/100) % BN) ----------
  const FISH_PRE = ['Glow', 'Ghost', 'Ember', 'Frost', 'Sand', 'Mud', 'Crystal', 'Thunder', 'Velvet', 'Spotted', 'Striped', 'Golden', 'Silver', 'Shadow', 'Coral', 'Moss', 'Lava', 'Ice', 'Star', 'Bubble', 'Lantern', 'Rainbow'];
  const FISH_BASE = ['fin', 'gill', 'Koi', 'Eel', 'Perch', 'Ray', 'Pike', 'Minnow', 'Snapper', 'Carp', 'Bass', 'Loach', 'Tetra', 'Sturgeon'];
  GN.fish = function (n) {
    const R = GN.rng('fish', n), b = G.BIOMES[Math.floor(n / 100) % BN], k = n % 100, tier = 1 + Math.floor(k / 3);
    const diff = Math.min(95, Math.round(between(R, 15, 45) + tier * 8));
    return {
      id: 'gf' + n, name: joinName(pick(R, FISH_PRE), pick(R, FISH_BASE)), gen: true, where: ['b:' + b.id], seasons: G.SKEYS.slice(), diff,
      price: Math.round(30 + diff * 2 + tier * 15), color: colorsFor(R, b.hue).color, motion: pick(R, ['smooth', 'dart', 'sinker']), long: R() < .4,
    };
  };

  // ---------- forage: "gx<n>" ----------
  const FOR_BASE = { mushroom: ['Cap', 'Shroom', 'Morel', 'Puffball'], berry: ['berry', 'drupe'], leaf: ['Herb', 'Fern', 'Moss', 'Leaf'], bulb: ['Bulb', 'Root'], round: ['Nut', 'Pod', 'Bean', 'Fruit'] };
  GN.forage = function (n) {
    const R = GN.rng('forage', n), b = G.BIOMES[Math.floor(n / 100) % BN], tier = 1 + Math.floor((n % 100) / 3);
    const shape = pick(R, Object.keys(FOR_BASE)), cat = shape === 'berry' || (shape === 'round' && R() < .5) ? 'fruit' : 'veg';
    const col = colorsFor(R, R() < .6 ? b.hue : null);
    return {
      id: 'gx' + n, name: joinName(pick(R, b.words.concat(CROP_PRE.slice(0, 10))), pick(R, FOR_BASE[shape])), gen: true, shape, cat,
      price: Math.round(between(R, 25, 60) + tier * 22), fl: flavorFor(R, cat), pattern: pick(R, ['plain', 'spots', 'glow']), ...col,
    };
  };

  // ---------- materials: "gm<n>" ----------
  const MAT_BASE = ['stone', 'ore', 'crystal', 'shard', 'amber', 'glass', 'salt', 'opal', 'quartz'];
  GN.material = function (n) {
    const R = GN.rng('mat', n), b = G.BIOMES[Math.floor(n / 100) % BN], tier = 1 + (n % 100);
    const base = pick(R, MAT_BASE);
    return { id: 'gm' + n, name: joinName(pick(R, b.words), base[0].toUpperCase() + base.slice(1)).replace(/ (\w)/, ' $1'), gen: true, form: ['crystal', 'shard', 'opal', 'quartz', 'glass'].includes(base) ? 'crystal' : 'ore', price: Math.round(20 + tier * 18 + R() * 20), color: colorsFor(R, b.hue).color, biome: b.id };
  };

  // ---------- regional recipes: "gr<n>" ----------
  const BASE_INGS = ['egg', 'milk', 'cheese', 'flour', 'sugar', 'rice', 'oil', 'potato', 'tomato', 'garlic', 'pepper', 'carrot', 'corn', 'pumpkin', 'fish', 'herbs', 'mushroom'];
  const NOUNS = { boil: ['Stew', 'Broth', 'Soup', 'Hotpot'], fry: ['Fritters', 'Stir-Fry', 'Hash', 'Crisps'], bake: ['Pie', 'Tart', 'Loaf', 'Casserole'], grill: ['Skewers', 'Kebabs', 'Flatbread', 'Steaks'], mix: ['Salad', 'Bowl', 'Parfait', 'Slaw'] };
  GN.recipe = function (n) {
    const R = GN.rng('recipe', n), method = pick(R, Object.keys(NOUNS));
    const tier = 1 + Math.floor(n / 40);
    const ings = [R() < .5 ? 'gc' + int(R, 0, 12 * tier + 10) : 'gx' + (int(R, 0, BN - 1) * 100 + int(R, 0, 6))];
    const nb = int(R, 1, 2);
    for (let i = 0; i < nb; i++) { const b = pick(R, BASE_INGS); if (!ings.includes(b)) ings.push(b); }
    const main = G.ITEMS[ings[0]];
    const b = G.BIOMES[n % BN];
    const name = `${pick(R, b.adj)} ${main.short || main.name} ${pick(R, NOUNS[method])}`;
    return { id: 'gr' + n, name, method, ings, gen: true };
  };

  // ---------- machines: "gb<n>" and their artisan outputs "ga<n>_<input>" ----------
  const isFood = it => it && (it.type === 'crop' || it.type === 'forage' || it.type === 'fish');
  GN.MACH_T = [
    { name: 'Smokehouse', ok: it => it.type === 'fish', pre: 'Smoked', fl: { rich: .4, savory: .3 }, color: '#7a5a3c', glyph: 'smoke', form: 'plate' },
    { name: 'Dehydrator', ok: it => isFood(it) && it.cat === 'fruit', pre: 'Dried', fl: { sweet: .3 }, color: '#e8a13a', glyph: 'sun', form: 'pouch' },
    { name: 'Fermenter', ok: it => isFood(it) && it.cat === 'veg', pre: 'Fermented', fl: { pungent: .5 }, color: '#7a9a5a', glyph: 'bubble', form: 'jar' },
    { name: 'Candy Kettle', ok: it => isFood(it) && it.cat === 'fruit', pre: 'Candied', fl: { sweet: .8 }, color: '#e27b8f', glyph: 'star', form: 'pouch' },
    { name: 'Crystallizer', ok: it => it.type === 'ore' && it.gen, pre: 'Refined', post: '', color: '#9b7ad8', glyph: 'crystal', form: 'gem', noFood: true, mult: 3 },
    { name: 'Spice Mill', ok: it => isFood(it) && it.fl && (it.fl.spicy || it.fl.pungent), pre: 'Ground', post: 'Spice', fl: { spicy: .5 }, color: '#d7342a', glyph: 'flame', form: 'pouch' },
    { name: 'Oil Press', ok: it => isFood(it) && (it.cat === 'grain' || it.shape === 'round' || it.fl && it.fl.rich), pre: '', post: 'Oil', fl: { rich: .8 }, color: '#f2c84b', glyph: 'drop', form: 'bottle' },
    { name: 'Brine Barrel', ok: it => isFood(it) && (it.cat === 'veg' || it.type === 'fish'), pre: 'Brined', fl: { pungent: .3, savory: .3 }, color: '#5f86a8', glyph: 'drop', form: 'jar' },
    { name: 'Infusion Still', ok: it => isFood(it) && it.fl && it.fl.fresh >= .6, pre: '', post: 'Tonic', drink: true, color: '#6fb7a8', glyph: 'leaf', form: 'bottle' },
    { name: 'Jelly Pot', ok: it => isFood(it) && it.cat === 'fruit', pre: '', post: 'Jelly', fl: { sweet: .6, fresh: .2 }, color: '#b8202e', glyph: 'heart', form: 'jar' },
  ];
  const MACH_PRE = ['Old', 'Rustic', 'Arcane', 'Steam', 'Clockwork', 'Grand', 'Tiny', 'Solar', 'Lunar', 'Humming', 'Copper'];
  GN.machine = function (n) {
    const R = GN.rng('machine', n), t = GN.MACH_T[n % GN.MACH_T.length], tier = 1 + Math.floor(n / GN.MACH_T.length);
    const mat = 'gm' + ((n % BN) * 100 + int(R, 0, 2));
    const cost = { wood: 20 + tier * 10, stone: 10 + tier * 5, [mat]: 3 + tier };
    cost[tier > 2 ? 'iron_bar' : 'copper_bar'] = 1 + Math.floor(tier / 2);
    return {
      id: 'gb' + n, t, name: `${pick(R, MACH_PRE)} ${t.name}`, mult: Math.round((t.mult || between(R, 1.8, 2.8)) * 10) / 10, time: int(R, 20, 50), cost,
      color: t.color, glyph: t.glyph, desc: `Turns ${{ smoke: 'fish', sun: 'fruit', bubble: 'vegetables', star: 'fruit', crystal: 'raw gen-materials', flame: 'spicy or pungent foods', drop: 'suitable foods', leaf: 'fresh herbs and greens', heart: 'fruit' }[t.glyph]} into ${t.pre ? t.pre.toLowerCase() + ' ' : ''}${t.post ? t.post.toLowerCase() + 's' : 'goods'}.`,
    };
  };
  GN.artisan = function (n, inputId) {
    const m = GN.machine(n), t = m.t, src = G.ITEMS[inputId];
    const nm = `${t.pre ? t.pre + ' ' : ''}${src.short || src.name}${t.post ? ' ' + t.post : ''}`;
    const fl = Object.assign({}, src.fl || {});
    for (const k in t.fl || {}) fl[k] = Math.round(((fl[k] || 0) + t.fl[k]) * 10) / 10;
    return { id: `ga${n}_${inputId}`, name: nm, src: inputId, form: t.form, color: A.mix(src.color || '#c9a27a', t.color, .35), price: Math.round((src.price || 30) * m.mult + 20), fl, cat: src.cat === 'fruit' || src.cat === 'veg' || src.cat === 'protein' || src.cat === 'grain' ? src.cat : 'pantry', drink: t.drink ? 50 : 0, noFood: t.noFood };
  };

  // ---------- registration (lazy, through proxies) ----------
  const item = (id, def) => G.defineItem(id, def);
  const building = new Set();
  GN.ensure = function (id) {
    if (building.has(id)) return;
    let m;
    building.add(id);
    try {
      if ((m = /^(?:seed_)?gc(\d+)$/.exec(id))) regCrop(+m[1]);
      else if ((m = /^gf(\d+)$/.exec(id))) regFish(+m[1]);
      else if ((m = /^gx(\d+)$/.exec(id))) regForage(+m[1]);
      else if ((m = /^gm(\d+)$/.exec(id))) regMat(+m[1]);
      else if ((m = /^(?:dish_|scroll_)?gr(\d+)$/.exec(id))) regRecipe(+m[1]);
      else if ((m = /^(?:bp_)?gb(\d+)$/.exec(id))) regMachine(+m[1]);
      else if ((m = /^ga(\d+)_(.+)$/.exec(id))) regArtisan(+m[1], m[2]);
    } finally { building.delete(id); }
  };
  function regCrop(n) {
    const id = 'gc' + n;
    if (rawItems[id]) return;
    const c = GN.crop(n);
    rawCrops[id] = c;
    item(id, { name: c.name, short: c.short, type: 'crop', price: c.sell, color: c.color, cat: c.cat, fl: c.fl, ingredient: true, gen: true, shape: c.shape, pattern: c.pattern, color2: c.color2, leaf: c.leaf, desc: `A rare ${c.cat === 'fruit' ? 'fruit' : c.cat === 'grain' ? 'grain' : 'vegetable'} from the frontier.` });
    const seasons = c.seasons.map(s => s[0].toUpperCase() + s.slice(1)).join(' & ');
    item('seed_' + id, { name: c.name + ' Seeds', type: 'seed', crop: id, price: c.seed, sellPrice: Math.floor(c.seed / 2), gen: true, desc: `Plant in ${seasons}. Matures in ${c.days} days` + (c.regrow ? `, regrows every ${c.regrow}.` : '.') });
  }
  function regFish(n) {
    const id = 'gf' + n;
    if (rawItems[id]) return;
    const f = GN.fish(n);
    rawFish[id] = f;
    item(id, { name: f.name, short: f.name, type: 'fish', price: f.price, color: f.color, cat: 'protein', fl: { savory: 1, fresh: .4 }, ingredient: true, fishy: true, gen: true, desc: `Only found in ${f.where[0].slice(2)} waters. Counts as fish in recipes.` });
  }
  function regForage(n) {
    const id = 'gx' + n;
    if (rawItems[id]) return;
    const f = GN.forage(n);
    item(id, Object.assign({ type: 'forage', ingredient: true, desc: 'A wild find from the frontier.' }, f));
  }
  function regMat(n) {
    const id = 'gm' + n;
    if (rawItems[id]) return;
    const m = GN.material(n);
    item(id, Object.assign({ type: 'ore', desc: `A material found in ${m.biome} regions. Used for discovered machines.` }, m));
  }
  function regRecipe(n) {
    const id = 'gr' + n;
    if (G.cook.recipes[id]) return;
    const r = GN.recipe(n);
    G.cook.addRecipe(r);
    item('scroll_' + id, { name: `Recipe: ${r.name}`, type: 'scroll', price: 200, sellPrice: 50, learn: id, color: '#e8d6b0', desc: `Use (F) to learn a regional specialty: ${G.cook.describe(G.cook.recipes[id])}.` });
  }
  function regMachine(n) {
    const id = 'gb' + n;
    if (G.BLUEPRINTS[id]) return;
    const m = GN.machine(n);
    G.BLUEPRINTS[id] = { name: m.name, cat: 'Discovered', layer: 'obj', kind: 'machine', cost: m.cost, desc: m.desc, gen: true, color: m.color, glyph: m.glyph };
    item(id, { name: m.name, type: 'place', price: 0, sellPrice: 1, gen: true, desc: m.desc + ' Place it on the farm; pick it up with Q.' });
    item('bp_' + id, { name: `Blueprint: ${m.name}`, type: 'scroll', price: 600, sellPrice: 100, learnBP: id, color: '#a8d8ea', desc: `Use (F) to learn how to build this machine. ${m.desc}` });
    G.build.MACHINES[id] = { time: m.time, label: m.desc, dyn: inId => { const it = G.ITEMS[inId]; return it && !String(inId).startsWith('ga') && m.t.ok(it) ? `ga${n}_${inId}` : null; } };
  }
  function regArtisan(n, inputId) {
    const id = `ga${n}_${inputId}`;
    if (rawItems[id] || !G.ITEMS[inputId]) return;
    const a = GN.artisan(n, inputId);
    item(id, Object.assign({ type: 'artisan', gen: true, ingredient: !a.noFood && !a.drink, desc: `Made in a ${GN.machine(n).name}.` }, a));
  }

  // wrap the registries so unknown generated ids are created on first access
  const rawItems = G.ITEMS, rawCrops = G.CROPS, rawFish = G.FISH;
  const handler = { get(t, k) { if (typeof k === 'string' && !(k in t) && GN.ready && /^(seed_|dish_|scroll_|bp_)?g[cfxmrba]/.test(k)) GN.ensure(k); return t[k]; } };
  G.ITEMS = new Proxy(rawItems, handler);
  G.CROPS = new Proxy(rawCrops, handler);
  G.FISH = new Proxy(rawFish, handler);

  // learning from scrolls
  GN.learn = function (id) {
    const it = G.ITEMS[id], S = G.S;
    if (it.learn) {
      if (S.known[it.learn]) { G.ui.toast('You already know this recipe.'); return false; }
      S.known[it.learn] = true;
      G.ui.toast(`Learned a regional specialty: ${G.cook.recipes[it.learn].name}!`, 'good');
    } else if (it.learnBP) {
      S.genBP = S.genBP || [];
      if (S.genBP.includes(it.learnBP)) { G.ui.toast('You already know this blueprint.'); return false; }
      S.genBP.push(it.learnBP);
      G.ui.toast(`New blueprint in your Structure Book: ${G.ITEMS[it.learnBP].name}!`, 'good');
    } else return false;
    G.Inv.remove(S.inv, id, 1);
    G.audio.sfx('discover');
    G.ui.refreshHotbar();
    return true;
  };

  // codex: remember every generated thing the player has obtained
  GN.discover = function (id) {
    const S = G.S;
    if (!S || !/^(seed_)?g[cfxm]\d/.test(id)) return;
    S.codex = S.codex || {};
    const key = id.replace('seed_', '');
    if (!S.codex[key]) { S.codex[key] = G.dayIndex(); G.ui.toast(`New discovery: ${G.ITEMS[key].name}!`, 'good'); }
  };

  // remember discoveries whenever an item is received
  const give0 = G.give;
  G.give = function (id, qty) { give0(id, qty); if (GN.ready) GN.discover(id); };
  // market booms change sell prices
  const sell0 = G.sellPrice;
  G.sellPrice = it => Math.round(sell0(it) * (G.events && it ? G.events.sellMul(it.id) : 1));

  GN.newSeed = () => (Math.random() * 4294967295) >>> 0;
  GN.start = function () {
    const S = G.S;
    if (!S.seed) S.seed = GN.newSeed();
    S.codex = S.codex || {}; S.genBP = S.genBP || []; S.regions = S.regions || {}; S.events = S.events || [];
    GN.ready = true;
    for (const id in S.known) if (/^gr\d/.test(id)) GN.ensure(id);
    S.genBP.forEach(id => GN.ensure(id));
  };
})();
