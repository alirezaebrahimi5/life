// Content for the wider world: fish, ores, forage, artisan goods, structures, machines,
// shops, clothes, furniture, pets and survival items.
(function () {
  const item = G.defineItem;

  // ---------- mining ----------
  item('copper_ore', { name: 'Copper Ore', type: 'ore', price: 5, color: '#d98a4e', desc: 'Found in the mine. Smelt it in a furnace with coal.' });
  item('iron_ore', { name: 'Iron Ore', type: 'ore', price: 10, color: '#b8c4cc', desc: 'Found in the mine. Smelt it in a furnace with coal.' });
  item('gold_ore', { name: 'Gold Ore', type: 'ore', price: 25, color: '#f2c14e', desc: 'Found deep in the mine. Smelt it in a furnace with coal.' });
  item('coal', { name: 'Coal', type: 'ore', price: 15, color: '#3b3838', desc: 'Furnace fuel. Mine it, or burn wood in a kiln.' });
  item('quartz', { name: 'Quartz', type: 'ore', price: 25, color: '#dff1ff', desc: 'A clear crystal used in advanced machines.' });
  item('copper_bar', { name: 'Copper Bar', type: 'bar', price: 60, color: '#d98a4e', desc: 'Used for tool upgrades and machines.' });
  item('iron_bar', { name: 'Iron Bar', type: 'bar', price: 120, color: '#cfd8de', desc: 'Used for tool upgrades and machines.' });
  item('gold_bar', { name: 'Gold Bar', type: 'bar', price: 250, color: '#f2c14e', desc: 'Used for the best upgrades and machines.' });

  // ---------- forage ----------
  const forage = (id, name, price, color, ing, desc) => item(id, Object.assign({ name, type: 'forage', price, color, desc }, ing ? { ingredient: true, cat: ing.cat, fl: ing.fl } : {}));
  forage('mushroom', 'Common Mushroom', 40, '#c9a27a', { cat: 'veg', fl: { savory: .8, rich: .3 } }, 'An earthy forest mushroom.');
  forage('morel', 'Morel', 150, '#8a6a4a', { cat: 'veg', fl: { savory: 1, rich: .5 } }, 'A prized spring mushroom.');
  forage('chanterelle', 'Chanterelle', 160, '#f2a93b', { cat: 'veg', fl: { savory: .9, rich: .4, sweet: .2 } }, 'A fruity autumn mushroom.');
  forage('wildberry', 'Wild Berries', 25, '#7a3b8c', { cat: 'fruit', fl: { sweet: .6, fresh: .5 } }, 'Sweet berries from the forest brambles.');
  forage('hazelnut', 'Hazelnut', 90, '#a8743f', { cat: 'pantry', fl: { rich: .6, sweet: .3 } }, 'A crunchy autumn nut.');
  forage('herbs', 'Wild Herbs', 30, '#6fae52', { cat: 'veg', fl: { fresh: 1, pungent: .3 } }, 'Fragrant herbs. Great in salads.');
  forage('shell', 'Clam', 50, '#e8d6c0', { cat: 'protein', fl: { savory: .6, fresh: .6 } }, 'Found on the beach at low tide.');
  forage('seaweed', 'Seaweed', 20, '#3f8a5a', { cat: 'veg', fl: { fresh: .8, savory: .3 } }, 'Salty and fresh.');
  forage('coral', 'Coral', 80, '#f28a8a', null, 'A pretty piece of coral. Collectors pay well for it.');
  forage('snow_yam', 'Snow Yam', 100, '#c9b8d8', { cat: 'veg', fl: { sweet: .4, rich: .3 } }, 'Dug from frozen forest soil.');
  forage('crystal_fruit', 'Crystal Fruit', 150, '#bfe8f2', { cat: 'fruit', fl: { sweet: .8, fresh: .8 } }, 'A delicate winter fruit.');
  forage('daffodil', 'Daffodil', 30, '#f7e04a', null, 'A cheerful spring flower. Villagers love flowers.');
  G.FORAGE = {
    town: { spring: ['daffodil', 'herbs'], summer: ['herbs'], fall: ['herbs', 'wildberry'], winter: ['crystal_fruit'] },
    forest: { spring: ['mushroom', 'morel', 'herbs', 'daffodil'], summer: ['mushroom', 'wildberry', 'herbs'], fall: ['mushroom', 'chanterelle', 'hazelnut', 'wildberry'], winter: ['snow_yam', 'crystal_fruit'] },
    beach: { spring: ['shell', 'seaweed', 'coral'], summer: ['shell', 'seaweed', 'coral'], fall: ['shell', 'seaweed', 'coral'], winter: ['shell', 'seaweed'] },
  };

  // ---------- fish ----------
  // where: sea / river / pond · diff 0-100 · motion: smooth / dart / sinker
  G.FISH = {
    sardine: { name: 'Sardine', where: ['sea'], seasons: ['spring', 'fall', 'winter'], diff: 25, price: 40, color: '#9fb3c8', motion: 'dart' },
    anchovy: { name: 'Anchovy', where: ['sea'], seasons: ['spring', 'fall'], diff: 30, price: 30, color: '#8aa0b5', motion: 'dart' },
    halibut: { name: 'Halibut', where: ['sea'], seasons: ['spring', 'summer', 'winter'], diff: 45, price: 80, color: '#c9b8a0', motion: 'sinker' },
    snapper: { name: 'Red Snapper', where: ['sea'], seasons: ['summer', 'fall'], diff: 40, price: 50, color: '#e2554b', motion: 'smooth' },
    tuna: { name: 'Tuna', where: ['sea'], seasons: ['summer', 'winter'], diff: 70, price: 100, color: '#3f5a91', motion: 'smooth' },
    squid: { name: 'Squid', where: ['sea'], seasons: ['winter'], diff: 60, price: 80, color: '#e8c9d8', motion: 'sinker' },
    pufferfish: { name: 'Pufferfish', where: ['sea'], seasons: ['summer'], diff: 85, price: 200, color: '#f2c14e', motion: 'dart' },
    trout: { name: 'Rainbow Trout', where: ['river'], seasons: ['summer'], diff: 45, price: 65, color: '#c97a6a', motion: 'smooth' },
    salmon: { name: 'Salmon', where: ['river'], seasons: ['fall'], diff: 50, price: 75, color: '#e8866a', motion: 'smooth' },
    catfish: { name: 'Catfish', where: ['river'], seasons: ['spring', 'fall'], diff: 75, price: 200, color: '#6f7a5a', motion: 'dart' },
    bream: { name: 'Bream', where: ['river'], seasons: ['spring', 'summer', 'fall', 'winter'], diff: 35, price: 45, color: '#a8a39b', motion: 'smooth' },
    pike: { name: 'Pike', where: ['river'], seasons: ['summer', 'winter'], diff: 65, price: 100, color: '#6f9a5a', motion: 'dart' },
    carp: { name: 'Carp', where: ['pond'], seasons: ['spring', 'summer', 'fall'], diff: 20, price: 30, color: '#b8a05a', motion: 'smooth' },
    sunfish: { name: 'Sunfish', where: ['pond'], seasons: ['spring', 'summer'], diff: 25, price: 30, color: '#e8b44a', motion: 'smooth' },
    perch: { name: 'Perch', where: ['pond'], seasons: ['winter'], diff: 40, price: 55, color: '#7a9a6a', motion: 'dart' },
    bass: { name: 'Largemouth Bass', where: ['pond', 'river'], seasons: ['spring', 'summer', 'fall', 'winter'], diff: 55, price: 100, color: '#5c7a3f', motion: 'sinker' },
  };
  for (const id in G.FISH) {
    const f = G.FISH[id];
    item(id, { name: f.name, short: f.name.split(' ').pop(), type: 'fish', price: f.price, color: f.color, cat: 'protein', fl: { savory: 1, fresh: .4 }, ingredient: true, fishy: true, desc: `Caught in the ${f.where.join(' / ')}. Counts as fish in recipes.` });
  }
  item('rod', { name: 'Fishing Rod', type: 'tool', stack: false, desc: 'Cast into water (sea, river or pond). When a fish bites, press E quickly, then hold E / Space to keep the fish inside the green bar.' });

  // ---------- artisan goods ----------
  item('jam', { name: 'Jam', type: 'artisan', price: 160, color: '#b8202e', ingredient: true, cat: 'pantry', fl: { sweet: 1, fresh: .3 }, desc: 'Made from fruit in a Preserves Jar.' });
  item('pickles', { name: 'Pickles', type: 'artisan', price: 140, color: '#7cbf55', ingredient: true, cat: 'veg', fl: { pungent: .6, fresh: .6, savory: .3 }, desc: 'Made from vegetables in a Preserves Jar.' });
  item('wine', { name: 'Fruit Wine', type: 'artisan', price: 320, color: '#7a1f3d', drink: 20, desc: 'Made from fruit in a Keg. Sells for a lot.' });
  item('juice', { name: 'Veggie Juice', type: 'artisan', price: 170, color: '#9ccf63', drink: 60, ingredient: true, cat: 'pantry', fl: { fresh: 1, sweet: .3 }, desc: 'Made from vegetables in a Keg. Refreshing!' });

  // ---------- survival ----------
  item('water', { name: 'Water Bottle', type: 'drink', price: 15, drink: 50, color: '#a8d8ea', desc: 'Drink with F. Quenches thirst.' });
  item('coffee_bean', { name: 'Coffee Beans', type: 'pantry', price: 10, color: '#6b3e26', desc: 'Brew coffee with an Espresso Machine.' });
  item('coffee', { name: 'Coffee', type: 'drink', price: 60, drink: 30, energy: 40, color: '#6b3e26', desc: 'Drink with F: +thirst, +40 energy.' });
  item('medicine', { name: 'Medicine', type: 'drink', price: 150, medicine: true, color: '#e8f4ff', desc: 'Cures sickness and restores some health. Use with F.' });
  item('vitamins', { name: 'Vitamins', type: 'drink', price: 80, vitamins: true, color: '#f2c14e', desc: 'Restores 30 health. Use with F.' });
  G.ITEMS.milk.drink = 40;

  // ---------- pets ----------
  item('pet_food', { name: 'Pet Food', type: 'pet', price: 20, desc: 'Use F near your pet, or put it in a pet bowl at home.' });
  item('ball', { name: 'Squeaky Ball', type: 'pet', price: 60, toy: 'dog', stack: false, desc: 'Use F near your pet to play. Dogs love it!' });
  item('yarn', { name: 'Yarn Ball', type: 'pet', price: 50, toy: 'cat', stack: false, desc: 'Use F near your pet to play. Cats love it!' });
  item('carrot_toy', { name: 'Carrot Chew', type: 'pet', price: 40, toy: 'bunny', stack: false, desc: 'Use F near your pet to play. Bunnies love it!' });
  G.PETS = {
    dog: { name: 'Dog', price: 1500, toy: 'ball', colors: ['#c9a27a', '#5a4636', '#f3ede2'] },
    cat: { name: 'Cat', price: 1200, toy: 'yarn', colors: ['#f2a93b', '#6b6b6b', '#f3ede2'] },
    bunny: { name: 'Bunny', price: 800, toy: 'carrot_toy', colors: ['#f3ede2', '#c9a27a', '#8a8a8a'] },
  };

  // ---------- clothes & hair ----------
  G.CLOTHES = {
    shirt: [
      { id: '#d9653b', name: 'Farmer Orange', price: 0 }, { id: '#5f86a8', name: 'Denim Blue', price: 200 },
      { id: '#5c9e3f', name: 'Leaf Green', price: 200 }, { id: '#e27b8f', name: 'Rose Pink', price: 250 },
      { id: '#f2c14e', name: 'Sunflower', price: 250 }, { id: '#7a5a8a', name: 'Plum', price: 300 },
      { id: '#f7f2e8', name: 'Linen White', price: 300 }, { id: '#3a2a22', name: 'Night Black', price: 400 },
      { id: '#b5453a', name: 'Plaid Red', price: 350 }, { id: '#6fb7a8', name: 'Mint', price: 300 },
    ],
    pants: [
      { id: '#4a5a7a', name: 'Work Jeans', price: 0 }, { id: '#5a4a3a', name: 'Brown Slacks', price: 150 },
      { id: '#2f2f35', name: 'Black Trousers', price: 200 }, { id: '#c9b28a', name: 'Khakis', price: 150 },
      { id: '#6a4a6a', name: 'Plum Skirt', price: 250 }, { id: '#3f6b4a', name: 'Forest Shorts', price: 150 },
    ],
    hat: [
      { id: 'straw', name: 'Straw Hat', price: 0 }, { id: 'none', name: 'No Hat', price: 0 },
      { id: 'cap', name: 'Blue Cap', price: 150 }, { id: 'cap2', name: 'Red Cap', price: 150 },
      { id: 'beanie', name: 'Cozy Beanie', price: 200 }, { id: 'bow', name: 'Big Bow', price: 250 },
      { id: 'tophat', name: 'Top Hat', price: 800 }, { id: 'flower', name: 'Flower Crown', price: 400 },
    ],
  };
  G.HAIR = {
    styles: [{ id: 'short', name: 'Short' }, { id: 'long', name: 'Long' }, { id: 'bun', name: 'Bun' }, { id: 'spiky', name: 'Spiky' }, { id: 'bob', name: 'Bob' }, { id: 'bald', name: 'Bald' }],
    colors: ['#6b3e26', '#1d1410', '#d9a441', '#c9533d', '#9b9b9b', '#f3ede2', '#5f86a8', '#e27b8f', '#7a5a8a', '#5c9e3f'],
    price: 120,
  };
  G.SKINS = ['#f6d7bd', '#f3c9a4', '#e2b08a', '#c98e63', '#8d5a3c', '#5e3a26'];

  // ---------- furniture (home & restaurant) ----------
  // amb = ambience for the restaurant; wall = hangs on the top wall row; floor = walkable rug
  G.FURNITURE = {
    plant_big: { name: 'Big Plant', price: 200, amb: 2 },
    flower_vase: { name: 'Flower Vase', price: 150, amb: 2 },
    lamp_floor: { name: 'Floor Lamp', price: 250, amb: 2 },
    rug_red: { name: 'Red Rug', price: 300, amb: 2, floor: true },
    rug_blue: { name: 'Blue Rug', price: 300, amb: 2, floor: true },
    painting_sea: { name: 'Seaside Painting', price: 400, amb: 3, wall: true },
    painting_fruit: { name: 'Still-life Painting', price: 400, amb: 3, wall: true },
    clock: { name: 'Wall Clock', price: 300, amb: 1, wall: true },
    bookshelf: { name: 'Bookshelf', price: 500, amb: 2 },
    sofa: { name: 'Sofa', price: 700, amb: 1 },
    armchair: { name: 'Armchair', price: 400, amb: 1 },
    tv: { name: 'Television', price: 900, amb: 0, inter: 'tv' },
    aquarium: { name: 'Aquarium', price: 1200, amb: 5 },
    piano: { name: 'Piano', price: 2500, amb: 6, inter: 'piano' },
    espresso: { name: 'Espresso Machine', price: 1500, amb: 2, inter: 'espresso', tool: true },
    spice_rack: { name: 'Spice Rack', price: 1200, amb: 1, tool: true, wall: true },
    knife_block: { name: 'Pro Knife Block', price: 2000, amb: 1, tool: true },
    pet_bowl: { name: 'Pet Bowl', price: 100, amb: 0, inter: 'bowl' },
    pet_bed: { name: 'Pet Bed', price: 250, amb: 0 },
  };
  for (const id in G.FURNITURE) {
    const f = G.FURNITURE[id];
    const extra = id === 'spice_rack' ? ' In the restaurant: customers pay 10% more.' : id === 'knife_block' ? ' In the restaurant: 25% chance to cook a bonus dish.' : id === 'espresso' ? ' Use it with Coffee Beans to brew Coffee.' : '';
    item(id, { name: f.name, type: 'furniture', price: f.price, sellPrice: Math.floor(f.price / 2), desc: `Place it in your home or restaurant${f.wall ? ' (on the wall)' : ''}.${f.amb ? ` Restaurant ambience +${f.amb}.` : ''}${extra} Pick it up again with Q.` });
  }

  // ---------- structures & machines (Structure Book) ----------
  // layer: floor | obj · kind controls behaviour in build.js · yields: how many you craft at once
  G.BLUEPRINTS = {
    wood_floor: { name: 'Wood Floor', cat: 'Building', layer: 'floor', cost: { wood: 1 }, yields: 2, desc: 'Decorative walkable flooring.' },
    stone_floor: { name: 'Stone Path', cat: 'Building', layer: 'floor', cost: { stone: 1 }, yields: 2, desc: 'A sturdy cobbled path.' },
    brick_floor: { name: 'Brick Floor', cat: 'Building', layer: 'floor', cost: { stone: 2, wood: 1 }, yields: 2, desc: 'Warm red brick tiles.' },
    wood_wall: { name: 'Wood Wall', cat: 'Building', layer: 'obj', kind: 'wall', cost: { wood: 3 }, desc: 'A solid wall block. Build pens, rooms, anything!' },
    stone_wall: { name: 'Stone Wall', cat: 'Building', layer: 'obj', kind: 'wall', cost: { stone: 3 }, desc: 'A solid stone wall block.' },
    fence_wood: { name: 'Wood Fence', cat: 'Building', layer: 'obj', kind: 'wall', cost: { wood: 2 }, desc: 'A low fence segment.' },
    gate: { name: 'Gate', cat: 'Building', layer: 'obj', kind: 'gate', cost: { wood: 4 }, desc: 'Press E to open or close it.' },
    sprinkler: { name: 'Sprinkler', cat: 'Farming', layer: 'obj', kind: 'sprinkler', cost: { copper_bar: 1, stone: 5 }, desc: 'Waters the 4 tiles next to it every morning.' },
    qsprinkler: { name: 'Quality Sprinkler', cat: 'Farming', layer: 'obj', kind: 'sprinkler', cost: { iron_bar: 1, copper_bar: 1, quartz: 1 }, desc: 'Waters all 8 tiles around it.' },
    gsprinkler: { name: 'Gold Sprinkler', cat: 'Farming', layer: 'obj', kind: 'sprinkler', cost: { gold_bar: 1, iron_bar: 1, quartz: 2 }, desc: 'Waters a 5×5 area.' },
    scarecrow: { name: 'Scarecrow', cat: 'Farming', layer: 'obj', kind: 'deco', cost: { wood: 20, fiber: 20 }, desc: 'Every farm needs one. Purely for looks — the crows here are polite.' },
    chest: { name: 'Chest', cat: 'Storage', layer: 'obj', kind: 'chest', cost: { wood: 25 }, desc: 'Holds 18 stacks. Belts and machines can put items into it.' },
    link: { name: 'Pantry Link', cat: 'Storage', layer: 'obj', kind: 'link', cost: { wood: 10, copper_bar: 1 }, desc: 'Anything sent into it goes straight to your shared storage (chest + kitchen fridge).' },
    extractor: { name: 'Extractor', cat: 'Storage', layer: 'obj', kind: 'extractor', cost: { copper_bar: 2, iron_bar: 1 }, desc: 'Pulls a chosen item out of shared storage and pushes it out the front, one per second.' },
    furnace: { name: 'Furnace', cat: 'Machines', layer: 'obj', kind: 'machine', cost: { stone: 25, copper_ore: 10 }, desc: 'Ore + coal → metal bars.' },
    kiln: { name: 'Charcoal Kiln', cat: 'Machines', layer: 'obj', kind: 'machine', cost: { stone: 20, wood: 10 }, desc: '10 wood → 1 coal.' },
    jar: { name: 'Preserves Jar', cat: 'Machines', layer: 'obj', kind: 'machine', cost: { wood: 30, stone: 10, coal: 1 }, desc: 'Fruit → Jam, vegetables → Pickles.' },
    keg: { name: 'Keg', cat: 'Machines', layer: 'obj', kind: 'machine', cost: { wood: 30, copper_bar: 1, iron_bar: 1 }, desc: 'Fruit → Wine, vegetables → Juice.' },
    press: { name: 'Cheese Press', cat: 'Machines', layer: 'obj', kind: 'machine', cost: { wood: 40, stone: 20, copper_bar: 1 }, desc: 'Milk → Cheese.' },
    automill: { name: 'Auto Mill', cat: 'Machines', layer: 'obj', kind: 'machine', cost: { wood: 40, stone: 40, copper_bar: 2 }, desc: 'Wheat → Flour.' },
    belt: { name: 'Conveyor Belt', cat: 'Automation', layer: 'obj', kind: 'belt', cost: { wood: 2, copper_ore: 1 }, yields: 4, desc: 'Moves items in the direction you face when placing it.' },
    harvester: { name: 'Auto Harvester', cat: 'Automation', layer: 'obj', kind: 'harvester', cost: { iron_bar: 3, copper_bar: 3, wood: 20 }, desc: 'Harvests ripe crops in a 5×5 area and pushes them out the front.' },
    planter: { name: 'Auto Planter', cat: 'Automation', layer: 'obj', kind: 'planter', cost: { iron_bar: 2, copper_bar: 2, wood: 20 }, desc: 'Feed it seeds. Plants them in empty tilled soil in a 5×5 area.' },
    tiller: { name: 'Auto Tiller', cat: 'Automation', layer: 'obj', kind: 'tiller', cost: { iron_bar: 2, stone: 30 }, desc: 'Tills grass in a 5×5 area each morning.' },
    collector: { name: 'Produce Collector', cat: 'Automation', layer: 'obj', kind: 'collector', cost: { copper_bar: 3, wood: 20 }, desc: 'Collects eggs & milk from your coop and barn and pushes them out the front.' },
    autocook: { name: 'Auto Cook', cat: 'Automation', layer: 'obj', kind: 'autocook', cost: { gold_bar: 2, iron_bar: 4, stone: 30 }, desc: 'Cooks a recipe you choose, using ingredients from shared storage, into shared storage.' },
    lamp_post: { name: 'Lamp Post', cat: 'Decor', layer: 'obj', kind: 'deco', cost: { wood: 5, coal: 1 }, desc: 'Lights up at night.' },
    flower_pot: { name: 'Flower Pot', cat: 'Decor', layer: 'obj', kind: 'deco', cost: { stone: 3, fiber: 5 }, desc: 'A cheerful planter.' },
    bench: { name: 'Bench', cat: 'Decor', layer: 'obj', kind: 'deco', cost: { wood: 10 }, desc: 'Take a seat and enjoy your farm.' },
  };
  G.BP_CATS = ['Building', 'Farming', 'Storage', 'Machines', 'Automation', 'Decor'];
  // the old shop-bought sprinklers become structure items
  for (const id in G.BLUEPRINTS) {
    const b = G.BLUEPRINTS[id];
    item(id, { name: b.name, type: 'place', price: 0, sellPrice: 1, desc: b.desc + ' Place it on the farm; pick it up again with Q.', range: { sprinkler: 1, qsprinkler: 2, gsprinkler: 3 }[id] });
  }

  // ---------- tools ----------
  G.TOOL_UP = {
    names: ['Basic', 'Copper', 'Steel', 'Gold'],
    costs: [null, { gold: 1000, copper_bar: 5 }, { gold: 3000, iron_bar: 5 }, { gold: 8000, gold_bar: 5 }],
    tools: {
      hoe: 'Tills a line of 1 / 3 / 5 / 7 tiles.',
      can: 'Waters a line of 1 / 3 / 5 / 7 tiles. Holds 40 / 70 / 100 / 140 water.',
      axe: 'Chops stumps and big trees faster.',
      pick: 'Breaks a line of rocks and mines ore faster.',
    },
  };
  G.ROD_UP = { names: ['Bamboo', 'Fiberglass', 'Iridium'], costs: [{ gold: 250 }, { gold: 1800 }, { gold: 7500, gold_bar: 2 }] };

  // ---------- shops ----------
  G.SHOPS = {
    general: { name: 'General Store', owner: 'Pierre-ish', hours: [9, 21], tabs: ['buy', 'sell', 'animals'], roof: '#5d76b0', wall: '#e9dcc4' },
    smith: { name: 'Blacksmith', hours: [9, 18], tabs: ['upgrade', 'buy', 'sell'], roof: '#4a4a52', wall: '#b8a898', stock: ['coal', 'copper_ore', 'iron_ore', 'gold_ore'], markup: 8 },
    carpenter: { name: 'Carpenter', hours: [9, 18], tabs: ['build', 'buy', 'sell'], roof: '#8a5a33', wall: '#e8c79a', stock: ['wood', 'stone', 'fiber'], markup: 6 },
    fishshop: { name: 'Fish Shop', hours: [9, 18], tabs: ['rods', 'buy', 'sell'], roof: '#3f8f86', wall: '#d6ecf0', stock: ['fish', 'seaweed'] },
    clinic: { name: 'Clinic', hours: [8, 20], tabs: ['clinic'], roof: '#e8f4ff', wall: '#ffffff', cross: true },
    boutique: { name: 'Boutique', hours: [10, 19], tabs: ['clothes'], roof: '#e27b8f', wall: '#fbe3ea' },
    barber: { name: 'Barbershop', hours: [9, 18], tabs: ['hair'], roof: '#d9534f', wall: '#f7f2e8', pole: true },
    furniture: { name: 'Home & Kitchen', hours: [9, 19], tabs: ['furniture', 'kitchen', 'sell'], roof: '#c97a3a', wall: '#f7e2c0' },
    pets: { name: 'Paws & Claws', hours: [9, 18], tabs: ['pets', 'buy'], roof: '#7cbf55', wall: '#f3ede2', stock: ['pet_food', 'ball', 'yarn', 'carrot_toy', 'pet_bowl', 'pet_bed'] },
    cart: { name: 'Traveling Cart', hours: [6, 20], tabs: ['cart', 'sell'] },
  };
  G.CART_POOL = ['morel', 'chanterelle', 'crystal_fruit', 'quartz', 'gold_ore', 'iron_bar', 'cheese', 'coffee_bean', 'pufferfish', 'tuna', 'hazelnut', 'jam', 'wine'];
})();
