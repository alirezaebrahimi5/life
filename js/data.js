// Static game data: constants, items, crops, pantry staples.
window.G = window.G || {};
(function () {
  G.TILE = 48;
  G.SEASONS = ['Spring', 'Summer', 'Fall', 'Winter'];
  G.SKEYS = ['spring', 'summer', 'fall', 'winter'];
  G.DAYS_PER_SEASON = 28;
  G.WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  G.MIN_PER_SEC = 2;          // game minutes per real second (a day ~10 real minutes)
  G.DAY_START = 6 * 60;       // 6:00 am
  G.DAY_END = 26 * 60;        // 2:00 am -> pass out
  G.MAX_ENERGY = 270;
  G.MAX_WATER = 40;

  G.METHODS = {
    boil: { name: 'Boil' },
    fry: { name: 'Fry' },
    bake: { name: 'Bake' },
    grill: { name: 'Grill' },
    mix: { name: 'Mix' },
  };

  G.ITEMS = {};
  function item(id, def) {
    G.ITEMS[id] = Object.assign({ id, stack: true, price: 0 }, def);
  }
  G.defineItem = item;

  // Tools
  item('hoe', { name: 'Hoe', type: 'tool', stack: false, desc: 'Till grass into soil. Pick it up again with the pickaxe.' });
  item('can', { name: 'Watering Can', type: 'tool', stack: false, desc: 'Water soil so crops grow overnight. Refill at the well or pond.' });
  item('axe', { name: 'Axe', type: 'tool', stack: false, desc: 'Chop twigs and stumps for wood.' });
  item('pick', { name: 'Pickaxe', type: 'tool', stack: false, desc: 'Break rocks. Also removes empty soil.' });
  item('scythe', { name: 'Scythe', type: 'tool', stack: false, desc: 'Cut weeds, clear dead plants and harvest.' });

  // Resources
  item('wood', { name: 'Wood', type: 'resource', price: 2, desc: 'Chopped from twigs and stumps.' });
  item('stone', { name: 'Stone', type: 'resource', price: 2, desc: 'Broken from rocks.' });
  item('fiber', { name: 'Fiber', type: 'resource', price: 1, desc: 'Plant fibre from weeds.' });

  // Crops. days = days to mature, regrow = days to re-produce after harvest.
  G.CROPS = {
    parsnip:     { name: 'Parsnip', seasons: ['spring'], days: 4, seed: 20, sell: 35, color: '#efdca6', shape: 'root', cat: 'veg', fl: { sweet: .3, savory: .6 } },
    potato:      { name: 'Potato', seasons: ['spring'], days: 6, seed: 50, sell: 80, color: '#c99a5b', shape: 'round', cat: 'veg', fl: { savory: 1, rich: .3 } },
    garlic:      { name: 'Garlic', seasons: ['spring'], days: 4, seed: 40, sell: 60, color: '#efe5d6', shape: 'bulb', cat: 'veg', fl: { pungent: 1, savory: .6 } },
    carrot:      { name: 'Carrot', seasons: ['spring'], days: 5, seed: 30, sell: 50, color: '#ef8a2c', shape: 'root', cat: 'veg', fl: { sweet: .5, fresh: .5, savory: .3 } },
    cauliflower: { name: 'Cauliflower', seasons: ['spring'], days: 12, seed: 80, sell: 175, color: '#f5f1e1', shape: 'big', cat: 'veg', fl: { savory: .7, fresh: .3 } },
    strawberry:  { name: 'Strawberry', seasons: ['spring'], days: 8, regrow: 4, seed: 100, sell: 120, color: '#e2434b', shape: 'berry', cat: 'fruit', fl: { sweet: 1, fresh: .6 } },
    tomato:      { name: 'Tomato', seasons: ['summer'], days: 11, regrow: 4, seed: 50, sell: 60, color: '#e4513b', shape: 'round', cat: 'veg', fl: { savory: .6, fresh: .6, sweet: .3 } },
    pepper:      { name: 'Hot Pepper', short: 'Pepper', seasons: ['summer'], days: 5, regrow: 3, seed: 40, sell: 40, color: '#d7342a', shape: 'long', cat: 'veg', fl: { spicy: 1 } },
    wheat:       { name: 'Wheat', seasons: ['summer', 'fall'], days: 4, seed: 10, sell: 25, color: '#e2c068', shape: 'tall', cat: 'grain', fl: { savory: .3 } },
    corn:        { name: 'Corn', seasons: ['summer', 'fall'], days: 14, regrow: 4, seed: 150, sell: 50, color: '#f3cd3a', shape: 'long', cat: 'grain', fl: { sweet: .6, savory: .4 } },
    melon:       { name: 'Melon', seasons: ['summer'], days: 12, seed: 80, sell: 250, color: '#9ccf63', shape: 'big', cat: 'fruit', fl: { sweet: 1, fresh: 1 } },
    blueberry:   { name: 'Blueberry', seasons: ['summer'], days: 13, regrow: 4, yield: 3, seed: 80, sell: 50, color: '#4b63c6', shape: 'berry', cat: 'fruit', fl: { sweet: .8, fresh: .6 } },
    pumpkin:     { name: 'Pumpkin', seasons: ['fall'], days: 13, seed: 100, sell: 320, color: '#ee8a25', shape: 'big', cat: 'veg', fl: { sweet: .6, rich: .4, savory: .3 } },
    eggplant:    { name: 'Eggplant', seasons: ['fall'], days: 5, regrow: 5, seed: 20, sell: 60, color: '#6b3b8c', shape: 'long', cat: 'veg', fl: { savory: .8, rich: .3 } },
    yam:         { name: 'Yam', seasons: ['fall'], days: 10, seed: 60, sell: 160, color: '#b8582f', shape: 'root', cat: 'veg', fl: { sweet: .6, rich: .4 } },
    beet:        { name: 'Beet', seasons: ['fall'], days: 6, seed: 20, sell: 100, color: '#9b2348', shape: 'round', cat: 'veg', fl: { sweet: .5, fresh: .4 } },
    cranberry:   { name: 'Cranberries', short: 'Cranberry', seasons: ['fall'], days: 7, regrow: 5, yield: 2, seed: 240, sell: 75, color: '#b81f30', shape: 'berry', cat: 'fruit', fl: { sweet: .5, fresh: .6 } },
    bokchoy:     { name: 'Bok Choy', seasons: ['fall'], days: 4, seed: 50, sell: 80, color: '#7cbf55', shape: 'leaf', cat: 'veg', fl: { fresh: 1, savory: .4 } },
    cabbage:     { name: 'Snow Cabbage', short: 'Cabbage', seasons: ['winter'], days: 7, seed: 60, sell: 120, color: '#b9dca7', shape: 'leaf', cat: 'veg', fl: { fresh: .7, savory: .5 } },
    leek:        { name: 'Frost Leek', short: 'Leek', seasons: ['winter'], days: 5, seed: 40, sell: 70, color: '#e3efd3', shape: 'long', cat: 'veg', fl: { pungent: .5, savory: .6, fresh: .4 } },
  };

  const cap = s => s[0].toUpperCase() + s.slice(1);
  for (const id in G.CROPS) {
    const c = G.CROPS[id];
    c.id = id;
    const seasons = c.seasons.map(cap).join(' & ');
    item(id, {
      name: c.name, short: c.short || c.name, type: 'crop', price: c.sell, color: c.color,
      cat: c.cat, fl: c.fl, ingredient: true,
      desc: `Fresh from the farm. Cook it or sell it.`,
    });
    item('seed_' + id, {
      name: c.name + ' Seeds', type: 'seed', crop: id, price: c.seed, sellPrice: Math.floor(c.seed / 2),
      desc: `Plant in ${seasons}. Matures in ${c.days} days` + (c.regrow ? `, then regrows every ${c.regrow} days.` : '.') + (c.yield ? ` Yields ${c.yield} per harvest.` : ''),
    });
  }

  // Pantry staples sold at the General Store
  G.PANTRY = {
    egg:    { name: 'Egg', price: 20, color: '#fbf1df', cat: 'protein', fl: { rich: .6, savory: .5 } },
    milk:   { name: 'Milk', price: 30, color: '#fbfbf6', cat: 'dairy', fl: { rich: 1, sweet: .2 } },
    cheese: { name: 'Cheese', price: 60, color: '#f6c945', cat: 'dairy', fl: { rich: 1, savory: .7 } },
    flour:  { name: 'Flour', price: 25, color: '#f3ead7', cat: 'grain', fl: { savory: .2 } },
    sugar:  { name: 'Sugar', price: 15, color: '#fdfdfd', cat: 'pantry', fl: { sweet: 1 } },
    rice:   { name: 'Rice', price: 20, color: '#f5f1e6', cat: 'grain', fl: { savory: .3 } },
    oil:    { name: 'Cooking Oil', short: 'Oil', price: 10, color: '#f2c84b', cat: 'pantry', fl: { rich: .5 } },
    fish:   { name: 'Fresh Fish', short: 'Fish', price: 60, color: '#7fa7c9', cat: 'protein', fl: { savory: 1, fresh: .3 } },
  };
  for (const id in G.PANTRY) {
    const p = G.PANTRY[id];
    item(id, {
      name: p.name, short: p.short || p.name, type: 'pantry', price: p.price, sellPrice: Math.floor(p.price / 2),
      color: p.color, cat: p.cat, fl: p.fl, ingredient: true, desc: 'A kitchen staple.',
    });
  }
  G.ITEMS.flour.desc = 'A kitchen staple. Mill your own from wheat in the kitchen!';
  G.ITEMS.egg.desc = 'A kitchen staple. Raise chickens in a coop to get your own!';
  G.ITEMS.milk.desc = 'A kitchen staple. Raise cows in a barn to get your own!';

  // Animal supplies & placeables
  item('hay', { name: 'Hay', type: 'resource', price: 10, sellPrice: 2, desc: 'Animal feed. Animals eat it from storage on days they can\'t graze outside.' });
  item('sprinkler', { name: 'Sprinkler', type: 'place', price: 0, sellPrice: 50, range: 1, desc: 'Place it on the farm. Waters the 4 tiles next to it every morning. Pick it up with the pickaxe.' });
  item('qsprinkler', { name: 'Quality Sprinkler', type: 'place', price: 0, sellPrice: 120, range: 2, desc: 'Place it on the farm. Waters all 8 tiles around it every morning. Pick it up with the pickaxe.' });

  // ---------- animals ----------
  G.ANIMALS = {
    chicken: { name: 'Chicken', home: 'coop', price: 400, product: 'egg', cap: 6, desc: 'Lays an egg every day when fed.' },
    cow: { name: 'Cow', home: 'barn', price: 1200, product: 'milk', cap: 4, desc: 'Gives milk every day when fed.' },
  };
  G.ANIMAL_NAMES = ['Clover', 'Biscuit', 'Daisy', 'Pepper', 'Nugget', 'Maple', 'Butter', 'Peanut', 'Hazel', 'Pudding', 'Waffles', 'Bean', 'Sunny', 'Cocoa', 'Mochi', 'Toffee'];

  // ---------- upgrades ----------
  // cost: { gold, wood, stone, fiber }
  G.TOOL_UP = {
    names: ['Basic', 'Copper', 'Steel'],
    costs: [null, { gold: 1000, stone: 15 }, { gold: 3000, stone: 30, wood: 15 }],
    tools: {
      hoe: 'Tills a line of 1 / 3 / 5 tiles.',
      can: 'Waters a line of 1 / 3 / 5 tiles and holds 40 / 70 / 100 water.',
      axe: 'Chops stumps in 3 / 2 / 1 hits.',
      pick: 'Breaks a line of 1 / 3 / 5 rocks.',
    },
  };
  G.BUILD = {
    coop: { name: 'Chicken Coop', cost: { gold: 1500, wood: 40, stone: 10 }, desc: 'Houses up to 6 chickens. Built in the fenced pen.' },
    barn: { name: 'Barn', cost: { gold: 3500, wood: 80, stone: 30 }, desc: 'Houses up to 4 cows. Built in the fenced pen.' },
    dining1: { name: 'Dining Room I', cost: { gold: 2500, wood: 30 }, desc: 'Adds 2 tables to the restaurant.' },
    dining2: { name: 'Dining Room II', cost: { gold: 6000, wood: 60, stone: 30 }, desc: 'Adds 2 more tables.', needs: 'dining1' },
    range: { name: "Chef's Range", cost: { gold: 3000, stone: 25 }, desc: 'Customers pay 20% more and you can cook up to 20 at once.' },
    decor: { name: 'Cozy Decor', cost: { gold: 2000, wood: 20, fiber: 30 }, desc: 'Customers are 20s more patient and reputation grows faster.' },
  };
  G.CRAFT = {
    sprinkler: { cost: { gold: 100, stone: 5 } },
    qsprinkler: { cost: { gold: 250, stone: 10, wood: 5 } },
  };

  // ---------- villagers ----------
  // loves/dislikes: item ids. likes(it): extra rule. recipe: classic taught at 2 hearts. gift: present at 4 hearts.
  G.VILLAGERS = {
    mira: {
      name: 'Mira', role: 'the baker', pal: { skin: '#f6d7bd', hair: '#c9533d', shirt: '#f7b6c8', pants: '#7a5a8a', hat: 'bun' },
      loves: ['dish_strawberry_cake', 'dish_blueberry_tart', 'dish_pumpkin_pie', 'dish_carrot_cake', 'strawberry'],
      dislikes: ['garlic', 'pepper', 'fish'],
      likes: it => (it.type === 'dish' && G.cook.get(it.dish).sweet) || it.cat === 'fruit' || it.id === 'flour' || it.id === 'sugar',
      recipe: 'carrot_cake', gift: ['seed_strawberry', 10],
      lines: [
        "Oh, you're the new farmer! The whole town smells like your kitchen.",
        'Fresh flour, warm butter... that\'s my idea of a perfect morning.',
        "If you ever grow strawberries, save some for me, okay?",
        "Your cooking is getting the whole village talking. I'm a little jealous!",
      ],
    },
    tom: {
      name: 'Old Tom', role: 'the fisherman', pal: { skin: '#e2b08a', hair: '#dcdcdc', shirt: '#5f86a8', pants: '#5a4a3a', hat: 'cap' },
      loves: ['dish_fish_tacos', 'dish_grilled_fish', 'fish', 'dish_pepper_poppers'],
      dislikes: ['sugar', 'melon', 'dish_melon_sorbet'],
      likes: it => (it.type === 'dish' && !G.cook.get(it.dish).sweet) || it.id === 'pepper',
      recipe: 'fish_tacos', gift: ['qsprinkler', 1],
      lines: [
        "Hmph. Another city kid with a hoe. We'll see how long you last.",
        'The fish bite best when it rains. Remember that.',
        'Your grandpa used to grill trout by that pond every Sunday.',
        "Not bad, kid. Not bad at all. Your grandpa would be proud.",
      ],
    },
    rosa: {
      name: 'Dr. Rosa', role: 'the town doctor', pal: { skin: '#8d5a3c', hair: '#1d1410', shirt: '#9ccf63', pants: '#3f4a5a', hat: 'none' },
      loves: ['dish_garden_salad', 'dish_beet_salad', 'dish_veggie_skewers', 'bokchoy', 'dish_cabbage_rolls'],
      dislikes: ['oil', 'dish_yam_fries', 'dish_hash_browns', 'dish_pepper_poppers'],
      likes: it => it.cat === 'veg' || (it.type === 'dish' && G.cook.get(it.dish).method === 'mix'),
      recipe: 'garden_salad', gift: ['sprinkler', 3],
      lines: [
        "Welcome! Remember: eat your greens and get some sleep.",
        "Farming is great exercise. Just don't pass out in the field at 2am!",
        'A fresh salad is the best medicine, I always say.',
        'You look healthier every time I see you. The farm life suits you.',
      ],
    },
    benny: {
      name: 'Benny', role: 'a curious kid', pal: { skin: '#f3c9a4', hair: '#d9a441', shirt: '#e8a13a', pants: '#4a5a7a', hat: 'cap2' },
      loves: ['dish_berry_smoothie', 'dish_melon_sorbet', 'dish_pizza', 'melon', 'dish_strawberry_cake'],
      dislikes: ['bokchoy', 'cabbage', 'leek', 'garlic', 'beet'],
      likes: it => (it.type === 'dish' && G.cook.get(it.dish).sweet) || it.id === 'sugar' || it.cat === 'fruit',
      recipe: 'pizza', gift: ['seed_melon', 5],
      lines: [
        'Whoa, is that a real watering can? Can I try?!',
        'Do your chickens have names? I bet they have names.',
        'Mom says vegetables are good for me. I say pizza is a vegetable.',
        "You're like, the coolest grown-up in town. Don't tell my mom.",
      ],
    },
  };
})();
