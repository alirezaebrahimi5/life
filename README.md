# Hearth & Harvest

A cozy 2D farming and restaurant game for the web, in a flat, hand-drawn style. Every graphic is drawn in code on a `<canvas>`; there are no image files.

## Run

```bash
npm run dev
```

(This runs `python3 serve.py`.)

Then open http://localhost:8765. (Opening `index.html` directly also works.)

## Gameplay loop

1. **Farm**: clear debris, till the soil, plant seeds by season, water every day, then harvest.
2. **Sell or store**: ship crops in the bin (paid overnight), sell at the General Store, or keep them in the chest. The chest shares its storage with the restaurant fridge.
3. **Cook**: at the stove, put 1–4 ingredients in the pot and choose Boil, Fry, Bake, Grill or Mix.
   - 30 classic recipes can be discovered, with hints in the recipe book (R).
   - Any other combination **invents a new dish**. It gets a generated name, a taste rating (1–5★) based on flavour pairings and how well the method suits the ingredients, and a price. You can rename it.
4. **Serve**: put dishes on the menu board and open the restaurant. Customers order from your menu, and you carry the dish to their table. Fast service brings tips and reputation, and higher reputation brings more customers.

5. **Animals**: build a Coop or Barn in the fenced pen, then buy chickens and cows. They graze on clear days and eat hay otherwise. Collect eggs and milk at the building door, and pet your animals daily.
6. **Villagers**: Mira, Old Tom, Dr. Rosa and Benny stroll the farm path. Talk to them, give gifts (each has loves and dislikes), and fill their requests on the notice board. At 2♥ a villager teaches you a recipe, and at 4♥ they give you a present. They also eat at your restaurant.
7. **Upgrades**: tool tiers (Copper and Steel) work on a line of tiles. Sprinklers water crops automatically. The restaurant can get more tables, Chef's Range and Cozy Decor.
8. **Sound**: all sound effects and music are synthesized live with Web Audio. Each season, the kitchen and the night have their own music. Press M to mute; volume is under Esc → Sound settings.

9. **The wider world**: the farm path leads east into **Town**, which has the General Store, Blacksmith, Carpenter, Clinic, Boutique, Barbershop, Home & Kitchen, Paws & Claws and a daily Traveling Cart. From town, go south to the **Beach** (Fish Shop and sea fishing), or north to the **Forest** (big trees, forage, a river) and the **Mine** (stone, copper, iron, gold, coal, quartz).
10. **Fishing**: cast a rod into the sea, the river or the farm pond. There are 16 fish species to catch in a hold-to-reel minigame, and they all count as fish in recipes.
11. **Structure Book (C)**: craft and place floors, walls, fences, gates, chests, decor and sprinklers. It also has **Factorio-style automation**: conveyor belts, furnace, kiln, preserves jar, keg, cheese press, auto-mill, auto harvester, planter and tiller, produce collector, Pantry Link, extractor and Auto Cook. The book's Guide tab has example factories.
12. **Life**: food, water and health meters. Neglect them and you get sick; cure it with medicine or a Clinic treatment, and if you collapse you wake up at the Clinic. Your house has a bed, a wardrobe, a sink, and furniture you place. You can buy clothes and haircuts and adopt a dog, cat or bunny. Pets need food and play, and a happy pet brings you gifts. Restaurant furniture adds ambience and kitchen bonuses.

13. **The Frontier (infinite procedural world)**: the east road out of town leads to an endless grid of regions, like No Man's Sky. Each new farm gets a random **world seed**, and everything is generated from it, so every playthrough is different:
    - **10 biomes**: meadow, desert, tundra, swamp, volcanic, crystal, mushroom, jungle, autumn and coast. Each has its own terrain, decorations, water or lava, ore and material nodes, forage and fish.
    - **Region features**: traders with daily stock, ruins with relic chests, travelers' camps with quests, healing shrines, lore monoliths that reveal nearby regions, lakes and groves. The farther you travel, the higher the tier and the rarer the loot.
    - **Generated content from puzzle pieces**: crops (shape × colour × pattern × flavour × seasons × stats), fish, forage, materials, regional recipe scrolls, and machine blueprints whose artisan goods are built from whatever you feed them (e.g. *Smoked Ghost Loach*, *Candied Moonberry*). Everything plugs into farming, cooking, invention and automation.
    - **Daily world events**: market booms, food festivals, meteor showers (Star Shards), traveling chefs, seed merchants, wild blooms and ruin rumors.
    - **Journal (J)**: a world map of explored regions, a codex of discoveries and a news log.

Seasons last 28 days. Crops wither when their season ends. The game autosaves each night (localStorage).

## Code map

| File | What it does |
|---|---|
| `js/data.js` | constants, items, crops, pantry staples |
| `js/art.js` | hand-drawn rendering: wobbly shapes, sprites, icons, buildings, characters |
| `js/state.js` | new game, save/load, inventory helpers |
| `js/world.js` | farm and restaurant maps, tools, crop growth, day and season cycle |
| `js/cooking.js` | classic recipes, flavour model, invention of new dishes |
| `js/restaurant.js` | customers, orders, serving, reputation |
| `js/animals.js` | coop/barn animals, wandering, petting, feeding, produce |
| `js/villagers.js` | NPCs, dialogue, gifts, friendship rewards, notice-board requests |
| `js/audio.js` | synthesized sound effects and procedural music |
| `js/data2.js` | fish, ores, forage, artisan goods, blueprints, shops, clothes, furniture, pets |
| `js/art2.js` | art for town/beach/forest/mine/home, machines, furniture, pets, hairstyles |
| `js/places.js` | town, beach, forest, mine and home maps; exits; daily forage and ore |
| `js/build.js` | Structure Book, placement, belts and machines simulation |
| `js/fishing.js` | casting and the catch minigame |
| `js/life.js` | hunger, thirst, health, sickness, pets, clothes, home furniture |
| `js/shops.js` | all town shop panels |
| `js/gen.js` | seeded procedural generator: crops, fish, forage, materials, recipes, machines, artisan goods (lazy, via proxies) |
| `js/regions.js` | infinite frontier: biomes, region layout, features, traders, relics, camps, shrines, monoliths |
| `js/events.js` | daily world events and the Journal (world map, codex, news) |
| `js/art3.js` | art for generated content, biome decorations and frontier features |
| `js/ui.js` | HUD and all panels (store, chest, bin, stove, recipe book, menu board) |
| `js/main.js` | input, player movement, camera, render loop |
