// Art for procedurally generated content: any shape + colour + pattern combination for crops
// and forage, biome decorations, frontier features, generated machines, scrolls and artisan goods.
(function () {
  const A = G.art, T = G.TILE, INK = A.INK, OBJ = A.OBJ;

  // ---------- generated produce ----------
  function pattern(ctx, d, cx, cy, rx, ry, seed) {
    const R = A.rng(seed);
    if (d.pattern === 'stripes') for (let i = -1; i <= 1; i++) A.line(ctx, [[cx + i * rx * .45, cy - ry * .8], [cx + i * rx * .55, cy + ry * .8]], { stroke: d.color2, lw: 2, seed: seed + i });
    else if (d.pattern === 'spots') for (let i = 0; i < 4; i++) A.dot(ctx, cx + (R() - .5) * rx * 1.2, cy + (R() - .5) * ry * 1.2, 1.6, d.color2);
    else if (d.pattern === 'glow') { A.dot(ctx, cx - rx * .3, cy - ry * .35, 2.2, '#fff'); A.dot(ctx, cx + rx * .5, cy - ry * .6, 1.4, '#fff8c0'); }
  }
  A.produceGen = function (ctx, d, cx, cy, s) {
    const col = d.color, dark = A.shade(col, -.35), leaf = d.leaf || '#5c9e3f', seed = A.hash(d.id);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s || 1, s || 1);
    if (d.pattern === 'glow') { ctx.fillStyle = A.mix(col, '#ffffff', .5) + '55'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill(); }
    switch (d.shape) {
      case 'root':
        A.ellipse(ctx, -4, -12, 3, 7, { fill: leaf, seed, rot: -.4 }); A.ellipse(ctx, 4, -12, 3, 7, { fill: leaf, seed: seed + 1, rot: .4 });
        A.poly(ctx, [[-8, -7], [8, -7], [6, 0], [1, 14], [-1, 14], [-6, 0]], { fill: col, seed });
        pattern(ctx, d, 0, 2, 6, 9, seed);
        break;
      case 'round':
        A.ellipse(ctx, 0, 2, 11, 10, { fill: col, seed });
        pattern(ctx, d, 0, 2, 9, 8, seed);
        A.ellipse(ctx, -4, -2, 3, 2, { fill: 'rgba(255,255,255,.4)', stroke: null, seed });
        A.line(ctx, [[0, -7], [1, -12]], { stroke: '#7a5a2a', lw: 2.5, seed });
        A.ellipse(ctx, 5, -11, 5, 2.5, { fill: leaf, seed: seed + 2, rot: -.4, lw: 2 });
        break;
      case 'big':
        A.ellipse(ctx, 0, 2, 14, 11, { fill: col, seed });
        for (let i = -1; i <= 1; i += 2) A.line(ctx, [[i * 5, -8], [i * 7, 2], [i * 5, 12]], { stroke: dark, lw: 1.8, seed: seed + i });
        pattern(ctx, d, 0, 2, 12, 9, seed);
        A.rect(ctx, -2, -14, 5, 6, { fill: '#7a5a2a', r: 2, seed });
        break;
      case 'long':
        A.ellipse(ctx, 0, 2, 6, 13, { fill: col, seed, rot: -.5 });
        pattern(ctx, d, 0, 2, 4, 10, seed);
        A.poly(ctx, [[-9, -9], [-2, -14], [3, -10], [-3, -6]], { fill: leaf, seed });
        break;
      case 'berry':
        [[-5, 4], [5, 4], [0, -4], [0, 9]].forEach(([x, y], i) => A.ellipse(ctx, x, y, 5.5, 5.5, { fill: A.shade(col, (i % 2) * .1), seed: seed + i, lw: 2 }));
        if (d.pattern !== 'plain') A.dot(ctx, -2, -6, 1.5, '#fff');
        A.ellipse(ctx, 6, -10, 5, 2.5, { fill: leaf, seed, rot: -.6, lw: 2 });
        break;
      case 'bulb':
        A.poly(ctx, [[0, -12], [3, -6], [10, 2], [8, 10], [0, 12], [-8, 10], [-10, 2], [-3, -6]], { fill: col, seed });
        pattern(ctx, d, 0, 3, 7, 7, seed);
        A.line(ctx, [[0, -12], [-3, -17]], { stroke: leaf, lw: 3, seed });
        break;
      case 'leaf':
        A.ellipse(ctx, -6, -2, 7, 10, { fill: A.shade(col, -.1), seed, rot: -.3 });
        A.ellipse(ctx, 6, -2, 7, 10, { fill: A.shade(col, -.1), seed: seed + 1, rot: .3 });
        A.ellipse(ctx, 0, -5, 7, 11, { fill: col, seed: seed + 2 });
        A.line(ctx, [[0, 6], [0, -12]], { stroke: d.color2, lw: 1.6, seed });
        break;
      case 'tall':
        [-5, 0, 5].forEach((dx, i) => { A.line(ctx, [[dx * .4, 14], [dx, -4]], { stroke: dark, lw: 2, seed: i }); A.ellipse(ctx, dx, -8, 3, 6, { fill: col, seed: seed + i, lw: 2 }); });
        break;
      case 'mushroom':
        A.rect(ctx, -4, 0, 8, 13, { fill: '#f3ede2', r: 3, seed });
        A.ellipse(ctx, 0, -2, 13, 8, { fill: col, seed: seed + 1 });
        pattern(ctx, Object.assign({}, d, { pattern: d.pattern === 'plain' ? 'spots' : d.pattern }), 0, -4, 9, 4, seed);
        break;
      default:
        A.ellipse(ctx, 0, 0, 10, 10, { fill: col, seed });
    }
    ctx.restore();
  };
  const baseProduce = A.produce;
  A.produce = function (ctx, id, cx, cy, s) {
    const c = G.CROPS[id];
    if (c && c.gen) return A.produceGen(ctx, c, cx, cy, s);
    return baseProduce(ctx, id, cx, cy, s);
  };

  // ---------- icons for generated items ----------
  function scrollIcon(ctx, col, inner) {
    A.rect(ctx, 6, 9, 28, 22, { fill: '#f3e3c3', r: 3, seed: 2 });
    A.ellipse(ctx, 6, 20, 4, 11, { fill: '#e2cfa5', seed: 3, lw: 2 });
    A.ellipse(ctx, 34, 20, 4, 11, { fill: '#e2cfa5', seed: 4, lw: 2 });
    A.line(ctx, [[16, 31], [24, 31]], { stroke: col, lw: 4, seed: 5 });
    if (inner) inner();
  }
  const baseExtra = A.iconExtra;
  A.iconExtra = function (ctx, id, it) {
    if (it.type === 'scroll') {
      scrollIcon(ctx, it.learn ? '#e2554b' : '#3f5a91', () => {
        if (it.learn) ctx.drawImage(A.icon('dish_' + it.learn), 12, 8, 16, 16);
        else { A.rect(ctx, 13, 12, 14, 12, { fill: '#a8d8ea', r: 2, seed: 6, lw: 1.5 }); A.line(ctx, [[15, 18], [25, 18]], { stroke: '#3f5a91', lw: 1.5, seed: 7 }); }
      });
      return true;
    }
    if (it.gen && (it.type === 'forage' || it.type === 'crop')) { A.produceGen(ctx, it, 20, 22, 1); return true; }
    if (it.type === 'ore' && it.form === 'crystal') {
      A.poly(ctx, [[20, 4], [29, 14], [25, 34], [15, 34], [11, 14]], { fill: it.color, seed: 3, sharp: true });
      A.poly(ctx, [[30, 18], [36, 24], [33, 34], [27, 34]], { fill: A.shade(it.color, -.15), seed: 4, sharp: true, lw: 2 });
      A.line(ctx, [[20, 6], [20, 32]], { stroke: 'rgba(255,255,255,.6)', lw: 1.5, seed: 1 });
      return true;
    }
    if (it.type === 'artisan' && it.gen) {
      const tint = it.color;
      if (it.form === 'jar') { A.rect(ctx, 9, 11, 22, 25, { fill: A.mix(tint, '#ffffff', .5), r: 6, seed: 2 }); A.rect(ctx, 8, 6, 24, 7, { fill: '#c9a46b', r: 2, seed: 3 }); }
      else if (it.form === 'bottle') { A.rect(ctx, 17, 3, 6, 9, { fill: tint, r: 2, seed: 1 }); A.rect(ctx, 11, 11, 18, 25, { fill: tint, r: 6, seed: 2 }); }
      else if (it.form === 'pouch') { A.poly(ctx, [[10, 14], [30, 14], [34, 36], [6, 36]], { fill: A.mix(tint, '#e8d6b0', .5), seed: 3 }); A.ellipse(ctx, 20, 12, 7, 3, { fill: tint, seed: 4, lw: 2 }); }
      else if (it.form === 'gem') { A.poly(ctx, [[20, 4], [32, 16], [20, 36], [8, 16]], { fill: tint, seed: 5, sharp: true }); A.line(ctx, [[8, 16], [32, 16]], { stroke: 'rgba(255,255,255,.6)', lw: 1.5, seed: 1 }); return true; }
      else { A.ellipse(ctx, 20, 26, 17, 8, { fill: '#fbfbf7', seed: 2 }); }
      if (G.ITEMS[it.src]) ctx.drawImage(A.icon(it.src), 12, 15, 16, 16);
      A.rect(ctx, 26, 4, 10, 10, { fill: '#f2c14e', r: 5, seed: 7, lw: 1.5 });
      return true;
    }
    return baseExtra(ctx, id, it);
  };

  // generated machines in the Structure Book & on the farm
  function glyph(ctx, g, x, y, c) {
    switch (g) {
      case 'smoke': for (let i = 0; i < 3; i++) A.line(ctx, [[x - 6 + i * 6, y + 6], [x - 8 + i * 6, y], [x - 5 + i * 6, y - 7]], { stroke: c, lw: 2.5, seed: i }); break;
      case 'sun': A.dot(ctx, x, y, 6, c); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; A.line(ctx, [[x + Math.cos(a) * 8, y + Math.sin(a) * 8], [x + Math.cos(a) * 11, y + Math.sin(a) * 11]], { stroke: c, lw: 2, seed: i }); } break;
      case 'bubble': [[0, 0, 5], [7, -5, 3], [-6, -6, 2.5]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.stroke(); }); break;
      case 'crystal': A.poly(ctx, [[x, y - 9], [x + 6, y], [x, y + 9], [x - 6, y]], { fill: c, seed: 3, sharp: true, lw: 1.5 }); break;
      case 'flame': A.poly(ctx, [[x, y - 10], [x + 7, y + 2], [x, y + 8], [x - 7, y + 2]], { fill: c, seed: 4, lw: 1.5 }); break;
      case 'drop': A.poly(ctx, [[x, y - 10], [x + 6, y + 2], [x, y + 8], [x - 6, y + 2]], { fill: c, seed: 5, lw: 1.5 }); break;
      case 'leaf': A.ellipse(ctx, x, y, 5, 9, { fill: c, seed: 6, rot: .6, lw: 1.5 }); break;
      case 'heart': A.signText(ctx, '♥', x, y, 18, c); break;
      default: A.signText(ctx, '★', x, y, 18, c);
    }
  }
  const baseStruct = A.struct;
  A.struct = function (ctx, id, dir, on) {
    const bp = G.BLUEPRINTS[id];
    if (bp && bp.gen) {
      A.shadow(ctx, 24, 44, 21, 5);
      A.rect(ctx, 4, 0, 40, 44, { fill: bp.color, r: 8, seed: A.hash(id) % 100 });
      A.rect(ctx, 10, 6, 28, 22, { fill: '#fff6e3', r: 6, seed: 7, lw: 2 });
      glyph(ctx, bp.glyph, 24, 17, on ? '#ef7d3a' : A.shade(bp.color, -.3));
      A.rect(ctx, 14, 32, 20, 6, { fill: on ? '#f2c14e' : '#5a5a62', r: 3, seed: 8, lw: 1.5 });
      return;
    }
    return baseStruct(ctx, id, dir, on);
  };

  // ---------- frontier decorations ----------
  OBJ.deco = {
    px: 14, pt: 60, variant: o => `${o.style}_${o.biome}_${o.seed % 3}`,
    draw(ctx, o, season, v) {
      const b = G.BIOMES.find(x => x.id === o.biome) || G.BIOMES[0], v3 = o.seed % 3, R = A.rng(v3 * 31 + 7);
      const hue = c => c;
      switch (o.style) {
        case 'tree_round': case 'tree_autumn': {
          const canopy = o.style === 'tree_autumn' ? ['#e0862e', '#cf6a2a'] : b.id === 'swamp' ? ['#5a7a3a', '#6a8a48'] : b.id === 'jungle' ? ['#3f8a3c', '#4f9a48'] : ['#5ea64e', '#78b860'];
          A.shadow(ctx, 24, 42, 20, 6);
          A.rect(ctx, 18, 14, 12, 30, { fill: '#7a4f2e', r: 4, seed: v3 });
          A.cloud(ctx, [[24, -4, 22, 18], [10, 8, 13, 11], [38, 8, 13, 11], [24 + (R() - .5) * 6, -20, 14, 12]], canopy, 900 + v3);
          break;
        }
        case 'pine': {
          A.shadow(ctx, 24, 42, 16, 5);
          A.rect(ctx, 20, 26, 8, 18, { fill: '#6a4a2e', r: 2, seed: v3 });
          for (let i = 0; i < 3; i++) A.poly(ctx, [[24, -30 + i * 16], [8 - i * 3, 4 + i * 12], [40 + i * 3, 4 + i * 12]], { fill: '#3f7a52', seed: 910 + i, sharp: true });
          for (let i = 0; i < 3; i++) A.poly(ctx, [[24, -30 + i * 16], [16 - i, -14 + i * 14], [32 + i, -14 + i * 14]], { fill: '#f4f8fa', seed: 913 + i, stroke: null, sharp: true });
          break;
        }
        case 'cactus':
          A.shadow(ctx, 24, 42, 12, 4);
          A.rect(ctx, 18, -14, 12, 58, { fill: '#5c9e5a', r: 6, seed: 920 + v3 });
          A.rect(ctx, 6, 4, 8, 20, { fill: '#5c9e5a', r: 4, seed: 923 }); A.rect(ctx, 8, 18, 12, 6, { fill: '#5c9e5a', r: 3, seed: 924, stroke: null });
          A.rect(ctx, 34, -6, 8, 18, { fill: '#5c9e5a', r: 4, seed: 925 }); A.rect(ctx, 28, 6, 10, 6, { fill: '#5c9e5a', r: 3, seed: 926, stroke: null });
          if (v3 === 1) A.dot(ctx, 24, -16, 4, '#f7b6c8');
          break;
        case 'deadtree':
          A.shadow(ctx, 24, 42, 14, 4);
          A.stick(ctx, [[24, 44], [22, 10], [12, -10]], '#6a5040', 4, 930 + v3);
          A.stick(ctx, [[23, 14], [36, -4], [42, -12]], '#6a5040', 3, 933);
          A.stick(ctx, [[22, 0], [30, -20]], '#6a5040', 2.5, 934);
          break;
        case 'boulder':
          A.shadow(ctx, 24, 42, 20, 6);
          A.ellipse(ctx, 24, 26, 20 + v3, 17, { fill: b.id === 'volcanic' ? '#3a3434' : b.id === 'desert' ? '#c99a62' : '#9a958d', seed: 940 + v3, j: .1 });
          A.ellipse(ctx, 17, 19, 6, 3, { fill: 'rgba(255,255,255,.3)', stroke: null, seed: v3 });
          break;
        case 'iceblock':
          A.shadow(ctx, 24, 42, 18, 5);
          A.poly(ctx, [[6, 40], [8, 8], [24, -4], [40, 6], [42, 40]], { fill: '#cfeaf6', seed: 950 + v3 });
          A.line(ctx, [[16, 10], [22, 30]], { stroke: '#fff', lw: 2.5, seed: 1 });
          break;
        case 'obsidian':
          A.shadow(ctx, 24, 42, 16, 5);
          A.poly(ctx, [[10, 42], [14, 6], [24, -16], [32, 4], [38, 42]], { fill: '#2a2230', seed: 960 + v3, sharp: true });
          A.line(ctx, [[22, -6], [26, 26]], { stroke: '#7a5a9a', lw: 2, seed: 1 });
          break;
        case 'crystal': {
          const c = ['#c9a8f0', '#9fd0f0', '#f0a8d8'][v3];
          A.shadow(ctx, 24, 42, 16, 5);
          A.poly(ctx, [[18, 42], [16, 0], [24, -22], [32, 0], [30, 42]], { fill: c, seed: 970, sharp: true });
          A.poly(ctx, [[30, 42], [34, 14], [42, 4], [44, 42]], { fill: A.shade(c, -.15), seed: 971, sharp: true });
          A.poly(ctx, [[6, 42], [6, 20], [12, 10], [18, 42]], { fill: A.shade(c, .2), seed: 972, sharp: true });
          A.line(ctx, [[24, -16], [24, 30]], { stroke: 'rgba(255,255,255,.7)', lw: 2, seed: 3 });
          break;
        }
        case 'shroom': {
          const c = ['#e2554b', '#9b7ad8', '#6fb7a8'][v3];
          A.shadow(ctx, 24, 42, 16, 5);
          A.rect(ctx, 18, 4, 12, 40, { fill: '#f3ede2', r: 5, seed: 980 });
          A.ellipse(ctx, 24, 2, 26, 15, { fill: c, seed: 981 + v3 });
          [[14, -2], [30, 0], [22, -8], [36, 6]].forEach(([x, y]) => A.dot(ctx, x, y, 3, '#fff6e3'));
          break;
        }
        case 'palm':
          OBJ.palm.draw(ctx, o, season, v3 % 2);
          break;
        case 'reeds':
          for (let i = 0; i < 5; i++) { A.line(ctx, [[12 + i * 6, 44], [10 + i * 7, 6 - (i % 2) * 8]], { stroke: '#6f8f4a', lw: 3, seed: i }); if (i % 2) A.ellipse(ctx, 10 + i * 7, 2 - (i % 2) * 8, 2.5, 6, { fill: '#8a5a33', seed: i, lw: 1.5 }); }
          break;
        case 'flowers':
          A.cloud(ctx, [[16, 28, 12, 10], [32, 28, 12, 10], [24, 18, 12, 10]], ['#6fae52', '#7cbf55'], 990);
          [[14, 24], [28, 18], [34, 30], [22, 32]].forEach(([x, y], i) => A.dot(ctx, x, y, 3.5, ['#f7b6c8', '#fff3a6', '#e27b8f', '#fff'][i]));
          break;
        default: // bush
          A.shadow(ctx, 24, 42, 18, 5);
          A.cloud(ctx, [[14, 30, 12, 10], [32, 30, 12, 10], [24, 20, 12, 11]], ['#5ea64e', '#78b860'], 995);
      }
    },
  };

  // ---------- frontier features ----------
  OBJ.stall = {
    px: 10, pt: 70, variant: o => o.rid,
    draw(ctx, o) {
      const pal = G.regions.npcPal(o.rid);
      A.person(ctx, 48, 6, { pal, dir: 'down', t: 0 });
      A.shadow(ctx, 48, 46, 46, 6);
      A.rect(ctx, 2, 10, 92, 34, { fill: '#c97a3a', r: 4, seed: 1001 });
      A.stick(ctx, [[6, 10], [6, -48]], '#8a5a33', 3, 1); A.stick(ctx, [[90, 10], [90, -48]], '#8a5a33', 3, 2);
      const awn = A.shade(pal.shirt, .1);
      for (let i = 0; i < 6; i++) A.rect(ctx, -2 + i * 16.6, -58, 16.6, 14, { fill: i % 2 ? '#fff' : awn, r: 1, stroke: null, seed: i });
      A.line(ctx, [[-2, -58], [98, -58]], { lw: 3, seed: 3 });
      [['#e2434b', 18], ['#f2c14e', 34], ['#9ccf63', 62], ['#9b7ad8', 78]].forEach(([c, x]) => A.dot(ctx, x, 10, 6, c));
    },
  };
  OBJ.ruins = {
    px: 8, pt: 50,
    draw(ctx) {
      A.shadow(ctx, 96, 92, 90, 8);
      A.rect(ctx, 0, 60, 192, 34, { fill: '#a39f97', r: 4, seed: 1011, j: 2 });
      [[14, -10, 46], [70, 10, 60], [130, -30, 42], [170, 20, 62]].forEach(([x, y, h], i) => {
        A.rect(ctx, x, y, 22, 70 - y, { fill: '#b8b3aa', r: 3, seed: 1012 + i, j: 1.5 });
        A.rect(ctx, x - 4, y - 6, 30, 10, { fill: '#c9c4bb', r: 2, seed: 1016 + i });
        if (i % 2) A.line(ctx, [[x + 6, y + 12], [x + 14, y + 30]], { stroke: '#7f7a72', lw: 2, seed: i });
      });
      A.cloud(ctx, [[40, 66, 12, 8], [150, 70, 14, 8]], ['#6fae52'], 1020);
    },
  };
  OBJ.relic = {
    px: 6, pt: 16, variant: o => (G.S && G.S.regions[o.rid] && G.S.regions[o.rid].relic) ? 'open' : 'closed',
    draw(ctx, o, s, v) {
      A.shadow(ctx, 24, 44, 20, 5);
      A.rect(ctx, 4, 16, 40, 28, { fill: '#7f7a72', r: 4, seed: 1031 });
      if (v === 'closed') {
        A.rect(ctx, 2, 4, 44, 16, { fill: '#9a958d', r: 8, seed: 1032 });
        A.dot(ctx, 24, 18, 5, '#9fd0f0'); A.dot(ctx, 24, 18, 2.5, '#fff');
      } else A.rect(ctx, 2, -6, 44, 10, { fill: '#9a958d', r: 4, seed: 1033 });
    },
  };
  OBJ.tent = {
    px: 8, pt: 30, variant: o => o.rid,
    draw(ctx, o) {
      const c = A.shade(G.regions.npcPal(o.rid + 'camp').shirt, -.05);
      A.shadow(ctx, 48, 92, 46, 7);
      A.poly(ctx, [[0, 92], [48, -10], [96, 92]], { fill: c, seed: 1041, sharp: true });
      A.poly(ctx, [[34, 92], [48, 40], [62, 92]], { fill: '#3a2a22', seed: 1042, sharp: true });
      A.person(ctx, 80, 92, { pal: G.regions.npcPal(o.rid + 'camp'), dir: 'down', t: 0 });
    },
  };
  OBJ.campfire = {
    px: 4, pt: 20,
    draw(ctx) {
      A.stick(ctx, [[10, 40], [38, 30]], '#8a5a33', 4, 1); A.stick(ctx, [[10, 30], [38, 40]], '#8a5a33', 4, 2);
      A.poly(ctx, [[14, 34], [24, 4], [34, 34]], { fill: '#ef7d3a', seed: 1051 });
      A.poly(ctx, [[19, 34], [24, 16], [29, 34]], { fill: '#f2c14e', seed: 1052, stroke: null });
    },
  };
  OBJ.shrine = {
    px: 8, pt: 40,
    draw(ctx) {
      A.shadow(ctx, 24, 44, 20, 5);
      A.rect(ctx, 6, 20, 36, 24, { fill: '#b8b3aa', r: 3, seed: 1061 });
      A.rect(ctx, 12, 0, 24, 22, { fill: '#c9c4bb', r: 3, seed: 1062 });
      A.ellipse(ctx, 24, -10, 11, 11, { fill: '#fff3a6', seed: 1063 });
      A.dot(ctx, 24, -10, 5, '#fff');
    },
  };
  OBJ.monolith = {
    px: 6, pt: 40,
    draw(ctx) {
      A.shadow(ctx, 24, 92, 20, 6);
      A.poly(ctx, [[8, 94], [10, 0], [24, -24], [38, 0], [40, 94]], { fill: '#4a4458', seed: 1071, sharp: true });
      for (let i = 0; i < 5; i++) A.line(ctx, [[16, 10 + i * 14], [20 + (i % 3) * 4, 16 + i * 14], [30, 10 + i * 14]], { stroke: '#8fd0f0', lw: 2, seed: i });
    },
  };
  OBJ.signpost = {
    px: 6, pt: 20,
    draw(ctx) {
      A.stick(ctx, [[24, 46], [24, -10]], '#8a5a33', 3, 1);
      A.poly(ctx, [[6, -12], [40, -12], [46, -4], [40, 4], [6, 4]], { fill: '#c49a62', seed: 1081, sharp: true });
      A.poly(ctx, [[42, 8], [8, 8], [2, 16], [8, 24], [42, 24]], { fill: '#b08452', seed: 1082, sharp: true });
    },
  };

  // ---------- frontier ground ----------
  const baseGround = A.renderGround2;
  A.renderGround2 = function (m, season) {
    if (!m.region) return baseGround(m, season);
    const b = m.biome, c = document.createElement('canvas'), RS = 1.25;
    c.width = Math.ceil(m.w * T * RS); c.height = Math.ceil(m.h * T * RS);
    const ctx = c.getContext('2d');
    ctx.scale(RS, RS); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const g = (x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h) ? null : m.ground[y * m.w + x];
    const fills = { g0: b.g[0], g1: b.g[1], path: A.shade(b.g[0], -.12), water: b.water, lava: '#ef6a2e', bridge: b.water };
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const t = g(x, y); ctx.fillStyle = t === 'g1' ? b.g[0] : fills[t] || b.g[0]; ctx.fillRect(x * T, y * T, T, T); }
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (g(x, y) === 'g1') A.rect(ctx, x * T - 5, y * T - 5, T + 10, T + 10, { fill: b.g[1], stroke: null, r: 16, j: 3, seed: x * 31 + y });
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const t = g(x, y), px = x * T, py = y * T, R = A.rng(x * 7349 + y * 1931 + m.rx * 13 + m.ry * 17);
      if (t === 'g0' || t === 'g1') {
        const d = A.shade(fills[t], -.18);
        if (b.tex === 'grass') { const tx = px + 8 + R() * 30, ty = py + 12 + R() * 28; A.line(ctx, [[tx - 3, ty - 5], [tx, ty], [tx + 3, ty - 6]], { stroke: d, lw: 2, seed: x + y, j: .5 }); }
        else if (b.tex === 'sand') for (let i = 0; i < 3; i++) A.dot(ctx, px + R() * T, py + R() * T, 1.5, d);
        else if (b.tex === 'snow') { A.dot(ctx, px + R() * T, py + R() * T, 1.8, '#c9d7de'); }
        else if (b.tex === 'rock') { if (R() < .4) A.line(ctx, [[px + 8 + R() * 20, py + 10 + R() * 20], [px + 20 + R() * 20, py + 20 + R() * 20]], { stroke: '#3a3434', lw: 1.5, seed: x * y }); }
        else if (b.tex === 'sparkle') { if (R() < .35) { const sx = px + R() * T, sy = py + R() * T; A.line(ctx, [[sx - 3, sy], [sx + 3, sy]], { stroke: '#fff', lw: 1.5, seed: 1, j: 0 }); A.line(ctx, [[sx, sy - 3], [sx, sy + 3]], { stroke: '#fff', lw: 1.5, seed: 2, j: 0 }); } }
        if (R() < .05 && b.tex === 'grass') A.dot(ctx, px + 10 + R() * 28, py + 10 + R() * 28, 2.5, ['#f7b6c8', '#fff3a6', '#fff'][x % 3]);
      } else if (t === 'path') {
        A.rect(ctx, px - 3, py - 3, T + 6, T + 6, { fill: A.shade(b.g[0], -.1), stroke: null, r: 12, j: 2.5, seed: x * 13 + y });
      } else if (t === 'water' || t === 'lava' || t === 'bridge') {
        if (R() < .35) A.line(ctx, [[px + 8 + R() * 20, py + 14 + R() * 20], [px + 22 + R() * 16, py + 14 + R() * 20]], { stroke: t === 'lava' ? '#f2c14e' : 'rgba(255,255,255,.35)', lw: 2, seed: x + y });
        [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([dx, dy]) => {
          const n = g(x + dx, y + dy);
          if (!n || ['water', 'lava', 'bridge'].includes(n)) return;
          const ax = dx === 1 ? px + T : px, ay = dy === 1 ? py + T : py;
          A.line(ctx, dx === 0 ? [[px, ay], [px + T, ay]] : [[ax, py], [ax, py + T]], { stroke: t === 'lava' ? '#3a2a22' : b.wk === 'sea' ? '#f7fbff' : A.shade(b.g[0], -.25), lw: 5, seed: x * 3 + y, j: 1.5 });
        });
        if (t === 'bridge') {
          const horiz = g(x - 1, y) === 'bridge' || g(x + 1, y) === 'bridge' ? false : true;
          A.rect(ctx, px - 1, py - 1, T + 2, T + 2, { fill: b.wk === 'lava' ? '#7f7a72' : '#b07b43', stroke: null, r: 1, seed: x + y, j: .4 });
          ctx.strokeStyle = b.wk === 'lava' ? '#5a5650' : '#8a5a33'; ctx.lineWidth = 2;
          for (let k = 1; k < 4; k++) { ctx.beginPath(); if (horiz) { ctx.moveTo(px, py + k * 12); ctx.lineTo(px + T, py + k * 12); } else { ctx.moveTo(px + k * 12, py); ctx.lineTo(px + k * 12, py + T); } ctx.stroke(); }
        }
      }
    }
    return c;
  };

  // generated material & star nodes
  const baseNode = A.nodeSprite;
  A.nodeSprite = function (type, v, season) {
    if (type === 'star') {
      return A.sprite('node_star' + v, T, T + 10, 0, 10, ctx => {
        ctx.translate(0, 10);
        A.shadow(ctx, 24, 40, 18, 5);
        A.ellipse(ctx, 24, 28, 16, 12, { fill: '#5a524c', seed: 1101 + v });
        A.poly(ctx, [[24, 10], [29, 22], [24, 34], [19, 22]], { fill: '#fff3a6', seed: 1102, sharp: true, lw: 2 });
        A.dot(ctx, 24, 22, 3, '#fff');
      });
    }
    if (/^gm\d/.test(type)) {
      const it = G.ITEMS[type];
      return A.sprite('node_' + type + v, T, T + 10, 0, 10, ctx => {
        ctx.translate(0, 10);
        A.shadow(ctx, 24, 40, 18, 5);
        A.ellipse(ctx, 24, 28, 16 + v, 13, { fill: '#8f8a82', seed: 1110 + v, j: .14 });
        if (it.form === 'crystal') [[16, 22], [28, 18], [32, 30]].forEach(([x, y], i) => A.poly(ctx, [[x, y - 8], [x + 4, y], [x, y + 5], [x - 4, y]], { fill: it.color, seed: i, sharp: true, lw: 1.5 }));
        else [[16, 28], [28, 22], [30, 33], [22, 35]].forEach(([x, y], i) => A.ellipse(ctx, x, y, 3.5, 2.8, { fill: it.color, seed: i + v, lw: 1.5, rot: i }));
      });
    }
    return baseNode(type, v, season);
  };
})();
