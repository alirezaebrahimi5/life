// Art for the wider world: ground for new maps, town buildings, nodes, new items,
// structures & machines, furniture, pets, hairstyles and hats.
(function () {
  const A = G.art, T = G.TILE, INK = A.INK, OBJ = A.OBJ;
  const signText = A.signText;
  const GRASS = ['#8cc56b', '#79b85a', '#c7b161', '#eef3f5'], GRASS_D = ['#6fae52', '#5f9f45', '#a8913f', '#c9d7de'];
  const FOREST = ['#6aa653', '#5a9a48', '#a8913f', '#dfe8ec'], FOREST_D = ['#4f8a3c', '#457f36', '#8a742f', '#b9c9d1'];

  // ---------- ground for town / beach / forest / mine / home ----------
  A.renderGround2 = function (m, season) {
    const c = document.createElement('canvas'), RS = 2;
    c.width = m.w * T * RS; c.height = m.h * T * RS;
    const ctx = c.getContext('2d');
    ctx.scale(RS, RS); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const g = (x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h) ? null : m.ground[y * m.w + x];
    // pass 1: base fills
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const t = g(x, y), px = x * T, py = y * T;
      const fill = {
        grass: GRASS[season], forest: FOREST[season], sand: season === 3 ? '#efe8dc' : '#f0dca8', water: m.fishZone === 'sea' ? '#3f8fc0' : '#5fa8d3',
        stone: '#8f8a82', rockwall: '#4a4440', floor: (x + y) % 2 ? '#c99a62' : '#c4955c', wall: '#6f4b32', door: '#c99a62',
        path: GRASS[season], cobble: GRASS[season], dock: m.fishZone === 'sea' ? '#3f8fc0' : '#5fa8d3', bridge: '#5fa8d3',
      }[t] || '#888';
      ctx.fillStyle = fill; ctx.fillRect(px, py, T, T);
    }
    // pass 2: textures
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const t = g(x, y), px = x * T, py = y * T, R = A.rng(x * 7349 + y * 1931 + m.w);
      if (t === 'grass' || t === 'forest') {
        const d = t === 'grass' ? GRASS_D[season] : FOREST_D[season];
        for (let i = 0; i < 2; i++) { const tx = px + 6 + R() * 36, ty = py + 10 + R() * 32; A.line(ctx, [[tx - 3, ty - 5], [tx, ty], [tx + 3, ty - 6]], { stroke: d, lw: 2, seed: x * 31 + y + i, j: .5 }); }
        if (season === 0 && R() < .08) { const fx = px + 10 + R() * 28, fy = py + 10 + R() * 28; for (let k = 0; k < 5; k++) A.dot(ctx, fx + Math.cos(k * 1.256) * 3, fy + Math.sin(k * 1.256) * 3, 2.2, ['#f7b6c8', '#fff3a6', '#fff'][x % 3]); }
        if (season === 2 && R() < .2) A.ellipse(ctx, px + 10 + R() * 28, py + 10 + R() * 28, 3.5, 2, { fill: ['#d9652b', '#e8a13a', '#b8432a'][y % 3], stroke: null, rot: R() * 3 });
      } else if (t === 'path') {
        A.rect(ctx, px - 3, py - 3, T + 6, T + 6, { fill: season === 3 ? '#e3d8c6' : '#dcc08f', stroke: null, r: 12, j: 2.5, seed: x * 13 + y });
      } else if (t === 'cobble') {
        ctx.fillStyle = season === 3 ? '#dcd8d0' : '#c9c1b2'; ctx.fillRect(px, py, T, T);
        for (let i = 0; i < 4; i++) A.rect(ctx, px + (i % 2) * 24 + 2 + (y % 2) * 6 - 3, py + Math.floor(i / 2) * 24 + 2, 20, 20, { fill: ['#d8d0c0', '#cfc6b5', '#e0d8c8'][(x + y + i) % 3], stroke: '#a8a090', lw: 1.5, r: 6, seed: x * 5 + y * 3 + i, j: 1 });
      } else if (t === 'sand') {
        for (let i = 0; i < 3; i++) A.dot(ctx, px + R() * T, py + R() * T, 1.5, '#d9c08a');
      } else if (t === 'stone') {
        for (let i = 0; i < 2; i++) A.ellipse(ctx, px + 8 + R() * 32, py + 8 + R() * 32, 4, 2.5, { fill: '#7f7a72', stroke: null, seed: i });
      } else if (t === 'rockwall') {
        A.rect(ctx, px + 2, py + 2, T - 4, T - 4, { fill: ['#5a524c', '#4f4843', '#625a53'][(x + y) % 3], stroke: '#2f2a27', r: 10, j: 2, seed: x * 3 + y, lw: 2 });
      } else if (t === 'floor' || t === 'door') {
        ctx.strokeStyle = '#a8784a'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(px, py + 24); ctx.lineTo(px + T, py + 24); ctx.stroke();
        if (t === 'door') A.rect(ctx, px + 4, py + 8, T - 8, T - 14, { fill: '#5d8a5a', r: 6, seed: 3 });
      } else if (t === 'wall') {
        if (y === 0 && x > 0 && x < m.w - 1) {
          ctx.fillStyle = '#e8d6b0'; ctx.fillRect(px, py, T, T);
          ctx.fillStyle = '#dcc79c'; for (let k = 0; k < 3; k++) A.dot(ctx, px + 10 + k * 14, py + 14 + (k % 2) * 10, 2.5, '#d6bf90');
          ctx.fillStyle = '#9c6b42'; ctx.fillRect(px, py + T - 14, T, 14);
        } else { ctx.fillStyle = '#86603f'; ctx.fillRect(px, py, T, 6); }
      }
    }
    // pass 3: water details, shore foam, docks and bridges
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const t = g(x, y), px = x * T, py = y * T, R = A.rng(x * 17 + y * 101);
      if (t === 'water' || t === 'dock' || t === 'bridge') {
        if (R() < .35) A.line(ctx, [[px + 8 + R() * 20, py + 14 + R() * 20], [px + 22 + R() * 16, py + 14 + R() * 20]], { stroke: 'rgba(255,255,255,.35)', lw: 2, seed: x + y });
        const shore = [[0, -1], [0, 1], [-1, 0], [1, 0]].filter(([dx, dy]) => { const n = g(x + dx, y + dy); return n && !['water', 'dock', 'bridge'].includes(n); });
        shore.forEach(([dx, dy]) => {
          const ax = dx === 1 ? px + T : px, ay = dy === 1 ? py + T : py;
          const pts = dx === 0 ? [[px, ay], [px + T, ay]] : [[ax, py], [ax, py + T]];
          A.line(ctx, pts, { stroke: m.fishZone === 'sea' ? '#f7fbff' : '#d9c38e', lw: 5, seed: x * 3 + y, j: 1.5 });
        });
      }
      if (t === 'dock' || t === 'bridge') {
        const horiz = t === 'bridge';
        A.rect(ctx, px - 1, py - 1, T + 2, T + 2, { fill: '#b07b43', stroke: null, r: 1, seed: x + y, j: .4 });
        ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2;
        for (let k = 1; k < 4; k++) {
          ctx.beginPath();
          if (horiz) { ctx.moveTo(px + k * 12, py); ctx.lineTo(px + k * 12, py + T); } else { ctx.moveTo(px, py + k * 12); ctx.lineTo(px + T, py + k * 12); }
          ctx.stroke();
        }
        if (t === 'bridge') { A.line(ctx, [[px, py + 3], [px + T, py + 3]], { stroke: '#7a5235', lw: 4, seed: x }); A.line(ctx, [[px, py + T - 3], [px + T, py + T - 3]], { stroke: '#7a5235', lw: 4, seed: x + 1 }); }
      }
    }
    if (m.id === 'home') {
      A.ellipse(ctx, 6.5 * T, 5 * T, 3.4 * T, 1.8 * T, { fill: '#a8c8a0', seed: 7, j: .03, n: 22 });
      A.ellipse(ctx, 6.5 * T, 5 * T, 3 * T, 1.5 * T, { fill: null, stroke: '#f7f3ea', lw: 3, seed: 8, j: .03, n: 22 });
      for (const wx of [3, 10]) {
        A.rect(ctx, wx * T + 6, 4, 36, 26, { fill: '#a8d8ea', r: 3, seed: wx });
        A.line(ctx, [[wx * T + 24, 6], [wx * T + 24, 28]], { lw: 2, seed: wx + 1 });
      }
    }
    return c;
  };

  // ---------- town buildings ----------
  function windowPane(ctx, x, y, w, h, seed) {
    A.rect(ctx, x, y, w, h, { fill: '#a8d8ea', r: 3, seed });
    A.line(ctx, [[x + w / 2, y + 2], [x + w / 2, y + h - 2]], { lw: 2, seed: seed + 1 });
    A.line(ctx, [[x + 2, y + h / 2], [x + w - 2, y + h / 2]], { lw: 2, seed: seed + 2 });
  }
  function storeLike(ctx, season, cfg, seed) {
    A.shadow(ctx, 120, 190, 120, 10);
    A.rect(ctx, 10, 66, 220, 124, { fill: cfg.wall, r: 6, seed });
    A.poly(ctx, [[-6, 78], [20, 0], [220, 0], [246, 78]], { fill: cfg.roof, seed: seed + 1, j: 1.5, sharp: true });
    for (let i = 1; i < 3; i++) A.line(ctx, [[-6 + i * 9, 78 - i * 26], [246 - i * 9, 78 - i * 26]], { stroke: A.shade(cfg.roof, -.2), lw: 2, seed: seed + 40 + i });
    if (season === 3) A.poly(ctx, [[20, 0], [220, 0], [228, 22], [12, 22]], { fill: '#f4f8fa', seed: seed + 3, stroke: null, sharp: true });
    A.rect(ctx, 50, 84, 140, 28, { fill: '#fff6e3', r: 5, seed: seed + 4 });
    signText(ctx, cfg.name, 120, 98, cfg.name.length > 13 ? 17 : 20, A.shade(cfg.roof, -.35));
    A.rect(ctx, 100, 122, 40, 66, { fill: '#7b5a3c', r: 6, seed: seed + 5 });
    A.rect(ctx, 106, 128, 28, 24, { fill: '#a8d8ea', r: 4, seed: seed + 6 });
    A.dot(ctx, 132, 160, 2.5, '#f2c14e');
    windowPane(ctx, 22, 122, 56, 36, seed + 7);
    windowPane(ctx, 162, 122, 56, 36, seed + 8);
  }
  const SHOP_EXTRA = {
    general(ctx) {
      A.rect(ctx, 20, 164, 34, 24, { fill: '#b98a55', r: 3, seed: 37 });
      [['#e4513b', 28], ['#f3cd3a', 37], ['#ef8a2c', 46]].forEach(([c, x]) => A.dot(ctx, x, 164, 5, c));
    },
    smith(ctx) {
      A.rect(ctx, 180, -30, 24, 50, { fill: '#6a6460', r: 3, seed: 51 });
      A.rect(ctx, 176, 162, 40, 12, { fill: '#5a5a62', r: 3, seed: 52 });
      A.rect(ctx, 188, 172, 16, 16, { fill: '#4a4a52', r: 2, seed: 53 });
      A.dot(ctx, 50, 140, 8, '#ef7d3a'); A.dot(ctx, 50, 140, 4, '#f2c14e');
    },
    carpenter(ctx) {
      A.rect(ctx, 182, 160, 40, 28, { fill: '#b07b43', r: 3, seed: 61 });
      for (let i = 0; i < 3; i++) A.ellipse(ctx, 190 + i * 12, 160, 6, 6, { fill: '#e0b47c', seed: 62 + i, lw: 2 });
    },
    fishshop(ctx) {
      A.ellipse(ctx, 120, 40, 22, 10, { fill: '#7fa7c9', seed: 71 });
      A.poly(ctx, [[98, 40], [86, 30], [86, 50]], { fill: '#7fa7c9', seed: 72 });
      A.dot(ctx, 132, 37, 2, INK);
      A.rect(ctx, 186, 162, 36, 26, { fill: '#5fa9bd', r: 4, seed: 73 });
    },
    clinic(ctx) {
      A.rect(ctx, 108, 26, 24, 40, { fill: '#e2554b', r: 3, seed: 81, stroke: null });
      A.rect(ctx, 100, 34, 40, 24, { fill: '#e2554b', r: 3, seed: 82, stroke: null });
    },
    boutique(ctx) {
      A.poly(ctx, [[42, 130], [58, 130], [64, 156], [36, 156]], { fill: '#e27b8f', seed: 91 });
      A.poly(ctx, [[182, 130], [198, 130], [204, 156], [176, 156]], { fill: '#5f86a8', seed: 92 });
    },
    barber(ctx) {
      A.rect(ctx, 214, 110, 12, 60, { fill: '#fff', r: 5, seed: 101 });
      for (let i = 0; i < 4; i++) A.line(ctx, [[215, 118 + i * 14], [225, 112 + i * 14]], { stroke: i % 2 ? '#3f5a91' : '#d9534f', lw: 4, seed: i });
    },
    furniture(ctx) {
      A.poly(ctx, [[44, 132], [56, 132], [60, 144], [40, 144]], { fill: '#f2c14e', seed: 111 });
      A.line(ctx, [[50, 144], [50, 156]], { lw: 2, seed: 2 });
      A.rect(ctx, 172, 140, 40, 14, { fill: '#c97a3a', r: 5, seed: 112 });
    },
    pets(ctx) {
      A.ellipse(ctx, 120, 40, 10, 9, { fill: '#7cbf55', seed: 121 });
      [[-12, -12], [0, -16], [12, -12]].forEach(([dx, dy], i) => A.ellipse(ctx, 120 + dx, 40 + dy, 4.5, 5, { fill: '#7cbf55', seed: 122 + i, lw: 2 }));
    },
  };
  OBJ.shop = {
    px: 8, pt: 46, seasonal: true, variant: o => o.shop,
    draw(ctx, o, season, id) {
      storeLike(ctx, season, G.SHOPS[id], 300 + id.length * 7);
      if (SHOP_EXTRA[id]) SHOP_EXTRA[id](ctx);
    },
  };
  OBJ.workshop = {
    px: 8, pt: 46, seasonal: true,
    draw(ctx, o, season) {
      storeLike(ctx, season, { name: 'Workshop', roof: '#8a5a33', wall: '#ead2a8' }, 410);
      A.ellipse(ctx, 120, 38, 14, 14, { fill: '#b3b6b0', seed: 411 });
      A.ellipse(ctx, 120, 38, 5, 5, { fill: '#8a5a33', seed: 412 });
      A.rect(ctx, 182, 162, 40, 26, { fill: '#b07b43', r: 3, seed: 413 });
    },
  };
  const HOUSE_COL = { mira: ['#f7d9e0', '#c9533d'], tom: ['#d6e4ea', '#3f5a91'], rosa: ['#e8f4e0', '#5c9e3f'], benny: ['#fbecc2', '#e8a13a'] };
  OBJ.townhouse = {
    px: 8, pt: 40, seasonal: true, variant: o => o.vid,
    draw(ctx, o, season, vid) {
      const [wall, roof] = HOUSE_COL[vid];
      A.shadow(ctx, 120, 190, 120, 10);
      A.rect(ctx, 12, 78, 216, 110, { fill: wall, r: 6, seed: 501 });
      A.poly(ctx, [[-6, 92], [120, -22], [246, 92]], { fill: roof, seed: 502, j: 2, sharp: true });
      if (season === 3) A.poly(ctx, [[30, 50], [120, -20], [210, 50], [150, 40], [90, 44]], { fill: '#f4f8fa', seed: 503, stroke: null });
      A.poly(ctx, [[-6, 92], [120, -22], [246, 92]], { fill: null, seed: 502, j: 2, sharp: true, lw: 3 });
      A.rect(ctx, 100, 120, 40, 70, { fill: '#8a5a33', r: 8, seed: 504 });
      A.dot(ctx, 131, 158, 2.5, '#f2c14e');
      windowPane(ctx, 36, 112, 36, 30, 505);
      windowPane(ctx, 168, 112, 36, 30, 506);
      A.rect(ctx, 66, 30, 108, 24, { fill: '#fff6e3', r: 5, seed: 507 });
      signText(ctx, `${G.VILLAGERS[vid].name}'s`, 120, 42, 16, A.shade(roof, -.3));
    },
  };
  OBJ.fountain = {
    px: 6, pt: 40,
    draw(ctx) {
      A.shadow(ctx, 48, 90, 46, 8);
      A.ellipse(ctx, 48, 66, 46, 22, { fill: '#c9c1b2', seed: 601 });
      A.ellipse(ctx, 48, 64, 38, 16, { fill: '#5fa8d3', seed: 602 });
      A.rect(ctx, 42, 10, 12, 52, { fill: '#d8d0c0', r: 4, seed: 603 });
      A.ellipse(ctx, 48, 14, 18, 7, { fill: '#c9c1b2', seed: 604 });
      for (let i = -1; i <= 1; i++) A.line(ctx, [[48, 6], [48 + i * 14, -6], [48 + i * 24, 12]], { stroke: '#a8d8ea', lw: 3, seed: i + 5 });
    },
  };
  OBJ.cart = {
    px: 8, pt: 40,
    draw(ctx) {
      A.shadow(ctx, 48, 46, 46, 6);
      A.ellipse(ctx, 18, 38, 10, 10, { fill: '#8a5a33', seed: 611 });
      A.ellipse(ctx, 78, 38, 10, 10, { fill: '#8a5a33', seed: 612 });
      A.rect(ctx, 4, 6, 88, 28, { fill: '#c97a3a', r: 4, seed: 613 });
      A.stick(ctx, [[8, 6], [8, -30]], '#8a5a33', 3, 1);
      A.stick(ctx, [[88, 6], [88, -30]], '#8a5a33', 3, 2);
      for (let i = 0; i < 6; i++) A.rect(ctx, -2 + i * 16.6, -38, 16.6, 12, { fill: i % 2 ? '#fff' : '#7a5a8a', r: 1, stroke: null, seed: i });
      A.line(ctx, [[-2, -38], [98, -38]], { lw: 3, seed: 3 });
      [['#e2434b', 20], ['#f2c14e', 36], ['#9ccf63', 52], ['#4b63c6', 68]].forEach(([c, x]) => A.dot(ctx, x, 6, 6, c));
    },
  };
  OBJ.lamppost = {
    px: 4, pt: 50,
    draw(ctx) {
      A.shadow(ctx, 24, 44, 10, 3);
      A.stick(ctx, [[24, 44], [24, -30]], '#3a3a42', 3, 1);
      A.poly(ctx, [[14, -30], [34, -30], [30, -46], [18, -46]], { fill: '#f7e2a0', seed: 621 });
      A.rect(ctx, 16, -50, 16, 6, { fill: '#3a3a42', r: 2, seed: 622 });
    },
  };
  OBJ.townbench = {
    px: 6, pt: 12,
    draw(ctx) {
      A.shadow(ctx, 24, 42, 22, 4);
      A.rect(ctx, 0, 18, 48, 10, { fill: '#b07b43', r: 3, seed: 631 });
      A.rect(ctx, 0, 4, 48, 8, { fill: '#9a6a3a', r: 3, seed: 632 });
      A.stick(ctx, [[6, 28], [6, 40]], '#3a3a42', 2, 1); A.stick(ctx, [[42, 28], [42, 40]], '#3a3a42', 2, 2);
    },
  };
  OBJ.umbrella = {
    px: 16, pt: 50,
    draw(ctx) {
      A.shadow(ctx, 24, 42, 24, 6);
      A.stick(ctx, [[24, 42], [24, -20]], '#f7f2e8', 2, 1);
      for (let i = 0; i < 4; i++) A.poly(ctx, [[24, -40], [-14 + i * 19, -16], [5 + i * 19, -16]], { fill: i % 2 ? '#fff' : '#e2554b', seed: 641 + i, lw: 2, sharp: true });
    },
  };
  OBJ.palm = {
    px: 30, pt: 70, variant: o => o.seed % 2,
    draw(ctx, o, s, v) {
      A.shadow(ctx, 24, 42, 16, 5);
      A.line(ctx, [[22, 42], [20, 10], [26 + v * 6, -30]], { stroke: INK, lw: 11, seed: 651 });
      A.line(ctx, [[22, 42], [20, 10], [26 + v * 6, -30]], { stroke: '#a8743f', lw: 7, seed: 651 });
      const cx = 26 + v * 6, cy = -32;
      [[-40, -8], [-30, 14], [40, -6], [32, 16], [0, -26]].forEach(([dx, dy], i) => A.poly(ctx, [[cx, cy], [cx + dx * .5, cy + dy - 8], [cx + dx, cy + dy], [cx + dx * .5, cy + dy + 4]], { fill: i % 2 ? '#5c9e3f' : '#6fb04c', seed: 652 + i, lw: 2 }));
      A.dot(ctx, cx - 4, cy + 4, 4, '#8a5a33'); A.dot(ctx, cx + 4, cy + 5, 4, '#8a5a33');
    },
  };
  OBJ.cave = {
    px: 8, pt: 30,
    draw(ctx) {
      A.cloud(ctx, [[48, 40, 50, 46], [144, 40, 50, 46], [96, 10, 60, 40]], ['#7f7a72', '#8f8a82'], 661);
      A.poly(ctx, [[66, 144], [70, 80], [96, 62], [122, 80], [126, 144]], { fill: '#1e1a18', seed: 662 });
      A.stick(ctx, [[64, 144], [64, 76]], '#8a5a33', 4, 1); A.stick(ctx, [[128, 144], [128, 76]], '#8a5a33', 4, 2);
      A.stick(ctx, [[58, 78], [134, 78]], '#8a5a33', 4, 3);
      A.rect(ctx, 70, 54, 52, 18, { fill: '#fff6e3', r: 4, seed: 663 });
      signText(ctx, 'MINE', 96, 63, 14, '#5a4636');
    },
  };
  OBJ.ladder = {
    px: 4, pt: 20,
    draw(ctx) {
      A.ellipse(ctx, 24, 30, 20, 12, { fill: '#2a2522', seed: 671 });
      A.stick(ctx, [[14, 40], [16, -16]], '#a8743f', 3, 1); A.stick(ctx, [[34, 40], [32, -16]], '#a8743f', 3, 2);
      for (let i = 0; i < 4; i++) A.line(ctx, [[15, -8 + i * 12], [33, -8 + i * 12]], { stroke: '#a8743f', lw: 3, seed: i });
    },
  };
  // farmhouse interior
  OBJ.bed = {
    px: 4, pt: 20,
    draw(ctx) {
      A.rect(ctx, 2, -12, 92, 30, { fill: '#8a5a33', r: 6, seed: 681 });
      A.rect(ctx, 6, 8, 84, 80, { fill: '#f7f3ea', r: 8, seed: 682 });
      A.rect(ctx, 14, 14, 30, 18, { fill: '#fff', r: 7, seed: 683 });
      A.rect(ctx, 52, 14, 30, 18, { fill: '#fff', r: 7, seed: 684 });
      A.rect(ctx, 6, 40, 84, 48, { fill: '#d9653b', r: 8, seed: 685 });
      for (let i = 0; i < 3; i++) A.line(ctx, [[10, 52 + i * 12], [86, 52 + i * 12]], { stroke: '#f2c14e', lw: 2, seed: i });
    },
  };
  OBJ.wardrobe = {
    px: 2, pt: 36,
    draw(ctx) {
      A.rect(ctx, 2, -32, 44, 78, { fill: '#a0663a', r: 5, seed: 691 });
      A.line(ctx, [[24, -28], [24, 42]], { lw: 2, seed: 1 });
      A.dot(ctx, 20, 6, 2.5, '#f2c14e'); A.dot(ctx, 28, 6, 2.5, '#f2c14e');
    },
  };
  OBJ.mirror = {
    px: 2, pt: 36,
    draw(ctx) {
      A.rect(ctx, 8, -30, 32, 60, { fill: '#a0663a', r: 14, seed: 701 });
      A.rect(ctx, 13, -24, 22, 48, { fill: '#cfe8f2', r: 10, seed: 702, lw: 2 });
      A.line(ctx, [[18, -16], [24, -20]], { stroke: '#fff', lw: 2.5, seed: 3 });
    },
  };
  OBJ.sink = {
    px: 2, pt: 22,
    draw(ctx) {
      OBJ.counter.draw(ctx, { x: 7 });
      A.ellipse(ctx, 24, 4, 14, 5, { fill: '#cfe8f2', seed: 711, lw: 2 });
      A.stick(ctx, [[30, 0], [30, -14], [22, -14]], '#b3b6b0', 2.5, 4);
    },
  };

  // ---------- resource nodes (forest trees, mine rocks) ----------
  const ORE_COL = { rock: null, copper: '#d98a4e', iron: '#d6dde2', gold: '#f2c14e', coal: '#2a2522', quartz: '#e8f6ff' };
  A.nodeSprite = function (type, v, season) {
    if (type === 'bigtree') {
      return A.sprite('node_tree' + season + v, T + 40, T + 90, 20, 90, ctx => {
        ctx.translate(20, 90);
        const canopy = [['#5ea64e', '#78b860'], ['#3f8a3c', '#559e48'], ['#d9772a', '#c45a28'], ['#dfe8ec', '#c9d7de']][season];
        A.shadow(ctx, 24, 42, 24, 7);
        A.rect(ctx, 16, 6, 16, 38, { fill: '#7a4f2e', r: 4, seed: v });
        A.cloud(ctx, [[24, -24, 30, 26], [6, -6, 18, 14], [42, -6, 18, 14], [24, -48, 20, 18]], canopy, 800 + v * 7);
        if (season === 3) A.ellipse(ctx, 18, -54, 12, 5, { fill: '#fff', stroke: null, seed: v });
      });
    }
    return A.sprite('node_' + type + v, T, T + 10, 0, 10, ctx => {
      ctx.translate(0, 10);
      A.shadow(ctx, 24, 40, 18, 5);
      A.ellipse(ctx, 24, 28, 16 + v, 13, { fill: type === 'rock' ? '#a39f97' : '#8f8a82', seed: 820 + v * 3, j: .14 });
      A.ellipse(ctx, 18, 22, 5, 3, { fill: 'rgba(255,255,255,.35)', stroke: null, seed: v });
      const c = ORE_COL[type];
      if (c) [[16, 28], [28, 22], [30, 33], [22, 35]].forEach(([x, y], i) => A.ellipse(ctx, x, y, 3.5, 2.8, { fill: c, seed: i + v, lw: 1.5, rot: i }));
    });
  };

  // ---------- item icons for new types ----------
  function fishIcon(ctx, id) {
    const f = G.FISH[id], col = f.color, d = A.shade(col, -.25);
    if (id === 'pufferfish') {
      A.ellipse(ctx, 20, 21, 13, 12, { fill: col, seed: 3 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; A.line(ctx, [[20 + Math.cos(a) * 12, 21 + Math.sin(a) * 11], [20 + Math.cos(a) * 16, 21 + Math.sin(a) * 15]], { lw: 1.6, seed: i }); }
      A.dot(ctx, 26, 18, 2, INK);
      return;
    }
    if (id === 'squid') {
      A.poly(ctx, [[20, 4], [30, 20], [10, 20]], { fill: col, seed: 4 });
      for (let i = 0; i < 4; i++) A.line(ctx, [[12 + i * 5, 20], [10 + i * 6, 34]], { stroke: d, lw: 3, seed: i });
      A.dot(ctx, 17, 16, 1.8, INK); A.dot(ctx, 23, 16, 1.8, INK);
      return;
    }
    const long = ['tuna', 'pike', 'salmon', 'trout', 'catfish', 'halibut'].includes(id) || f.long;
    A.poly(ctx, [[9, 20], [1, 12], [2, 28]], { fill: d, seed: 4 });
    A.ellipse(ctx, 21, 20, long ? 15 : 12, long ? 7 : 8, { fill: col, seed: 3 });
    A.line(ctx, [[14, 16], [13, 24]], { stroke: d, lw: 1.6, seed: 1 });
    if (id === 'trout') A.line(ctx, [[12, 20], [32, 20]], { stroke: '#e27b8f', lw: 2.5, seed: 2 });
    if (id === 'catfish') { A.line(ctx, [[33, 22], [38, 28]], { lw: 1.5, seed: 3 }); A.line(ctx, [[33, 22], [39, 22]], { lw: 1.5, seed: 4 }); }
    A.dot(ctx, 30, 18, 1.8, INK);
    A.poly(ctx, [[18, 13], [24, 9], [26, 14]], { fill: d, seed: 5, lw: 1.5 });
  }
  function jarIcon(ctx, fill, label) {
    A.rect(ctx, 10, 12, 20, 24, { fill, r: 5, seed: 2 });
    A.rect(ctx, 9, 6, 22, 7, { fill: '#c9a46b', r: 2, seed: 3 });
    A.rect(ctx, 13, 20, 14, 9, { fill: '#fff6e3', r: 2, seed: 4, lw: 1.5 });
    if (label) A.dot(ctx, 20, 24.5, 2.5, label);
  }
  function bottleIcon(ctx, fill) {
    A.rect(ctx, 17, 3, 6, 10, { fill, r: 2, seed: 1 });
    A.rect(ctx, 12, 12, 16, 24, { fill, r: 6, seed: 2 });
    A.rect(ctx, 14, 20, 12, 8, { fill: '#fff6e3', r: 2, seed: 3, lw: 1.5 });
  }
  A.iconExtra = function (ctx, id, it) {
    switch (it.type) {
      case 'ore': {
        if (id === 'coal') { A.ellipse(ctx, 20, 23, 12, 9, { fill: '#2f2b29', seed: 2 }); A.ellipse(ctx, 16, 19, 3, 2, { fill: '#6b6560', stroke: null }); return true; }
        if (id === 'quartz') { A.poly(ctx, [[20, 4], [28, 14], [24, 34], [16, 34], [12, 14]], { fill: '#e8f6ff', seed: 3, sharp: true }); A.line(ctx, [[20, 6], [20, 32]], { stroke: '#b9d9ea', lw: 1.5, seed: 1 }); return true; }
        A.ellipse(ctx, 20, 23, 13, 10, { fill: '#8f8a82', seed: 4 });
        [[14, 21], [24, 18], [22, 27]].forEach(([x, y], i) => A.ellipse(ctx, x, y, 3.5, 2.8, { fill: it.color, seed: i, lw: 1.5 }));
        return true;
      }
      case 'bar':
        A.poly(ctx, [[6, 30], [34, 30], [30, 16], [10, 16]], { fill: it.color, seed: 5, sharp: true });
        A.line(ctx, [[12, 19], [24, 19]], { stroke: 'rgba(255,255,255,.7)', lw: 2, seed: 2 });
        return true;
      case 'fish': fishIcon(ctx, id); return true;
      case 'forage': {
        const c = it.color;
        if (['mushroom', 'morel', 'chanterelle'].includes(id)) {
          A.rect(ctx, 16, 20, 8, 14, { fill: '#f3ede2', r: 3, seed: 2 });
          A.ellipse(ctx, 20, 18, 13, 8, { fill: c, seed: 3 });
          if (id === 'mushroom') { A.dot(ctx, 16, 16, 2, '#f7f2e8'); A.dot(ctx, 24, 15, 1.6, '#f7f2e8'); }
        } else if (id === 'shell') {
          A.poly(ctx, [[20, 8], [34, 22], [28, 32], [12, 32], [6, 22]], { fill: c, seed: 4 });
          for (let i = -2; i <= 2; i++) A.line(ctx, [[20, 10], [20 + i * 6, 31]], { stroke: '#c9b39a', lw: 1.5, seed: i });
        } else if (id === 'coral') {
          A.stick(ctx, [[20, 34], [20, 18], [12, 8]], c, 4, 1); A.stick(ctx, [[20, 22], [30, 10]], c, 4, 2);
        } else if (id === 'seaweed' || id === 'herbs') {
          for (let i = 0; i < 4; i++) A.line(ctx, [[12 + i * 5, 34], [10 + i * 6, 20], [14 + i * 5, 6]], { stroke: i % 2 ? c : A.shade(c, .2), lw: 4, seed: i });
        } else if (id === 'daffodil') {
          A.line(ctx, [[20, 34], [20, 16]], { stroke: '#5c9e3f', lw: 3, seed: 1 });
          for (let k = 0; k < 6; k++) A.ellipse(ctx, 20 + Math.cos(k) * 7, 13 + Math.sin(k) * 7, 4.5, 3, { fill: c, seed: k, lw: 1.5, rot: k });
          A.dot(ctx, 20, 13, 4, '#f2a93b');
        } else if (id === 'hazelnut') {
          A.ellipse(ctx, 20, 23, 10, 11, { fill: c, seed: 3 }); A.ellipse(ctx, 20, 13, 9, 4, { fill: '#7a5235', seed: 4, lw: 2 });
        } else if (id === 'wildberry') {
          [[14, 24], [24, 26], [19, 16], [27, 17]].forEach(([x, y], i) => A.ellipse(ctx, x, y, 5, 5, { fill: c, seed: i, lw: 2 }));
        } else {
          A.ellipse(ctx, 20, 22, 11, 12, { fill: c, seed: 6 });
          A.ellipse(ctx, 16, 17, 3, 3, { fill: 'rgba(255,255,255,.5)', stroke: null });
        }
        return true;
      }
      case 'artisan':
        if (id === 'jam') jarIcon(ctx, '#b8202e', '#e2434b');
        else if (id === 'pickles') jarIcon(ctx, '#9ccf63', '#5c9e3f');
        else bottleIcon(ctx, it.color);
        return true;
      case 'drink':
        if (id === 'water') bottleIcon(ctx, '#a8d8ea');
        else if (id === 'coffee') {
          A.rect(ctx, 9, 14, 20, 20, { fill: '#fff', r: 4, seed: 2 });
          A.ellipse(ctx, 19, 15, 10, 3, { fill: '#6b3e26', seed: 3, lw: 2 });
          A.line(ctx, [[29, 18], [34, 22], [29, 28]], { lw: 2.5, seed: 4 });
        } else if (id === 'medicine') {
          A.rect(ctx, 12, 10, 16, 26, { fill: '#fff', r: 4, seed: 2 });
          A.rect(ctx, 11, 5, 18, 7, { fill: '#e2554b', r: 2, seed: 3 });
          A.rect(ctx, 18, 17, 4, 12, { fill: '#e2554b', stroke: null, r: 1 }); A.rect(ctx, 14, 21, 12, 4, { fill: '#e2554b', stroke: null, r: 1 });
        } else {
          [[14, 18], [24, 22], [17, 28]].forEach(([x, y], i) => A.ellipse(ctx, x, y, 6, 4, { fill: '#f2c14e', seed: i, rot: i, lw: 2 }));
        }
        return true;
      case 'pet':
        if (id === 'pet_food') {
          A.poly(ctx, [[8, 12], [32, 12], [34, 36], [6, 36]], { fill: '#d9a066', seed: 4 });
          A.ellipse(ctx, 20, 24, 6, 5, { fill: '#8a5a33', seed: 5, lw: 2 });
        } else if (id === 'ball') { A.ellipse(ctx, 20, 21, 12, 12, { fill: '#e2554b', seed: 6 }); A.line(ctx, [[9, 18], [31, 24]], { stroke: '#fff', lw: 2.5, seed: 1 }); }
        else if (id === 'yarn') { A.ellipse(ctx, 20, 21, 12, 12, { fill: '#e27b8f', seed: 7 }); for (let i = 0; i < 3; i++) A.line(ctx, [[10, 14 + i * 6], [30, 18 + i * 6]], { stroke: '#c95a72', lw: 1.6, seed: i }); A.line(ctx, [[30, 28], [37, 36]], { stroke: '#e27b8f', lw: 2, seed: 9 }); }
        else A.produce(ctx, 'carrot', 20, 22, .9);
        return true;
      case 'furniture': A.furniture(ctx, id, 20, 30, .7); return true;
      case 'place': A.structIcon(ctx, id); return true;
    }
    if (id === 'rod') {
      A.stick(ctx, [[8, 36], [32, 4]], '#c9a46b', 2.5, 1);
      A.line(ctx, [[32, 4], [34, 26]], { stroke: '#6b6b6b', lw: 1, seed: 2 });
      A.ellipse(ctx, 14, 28, 4, 4, { fill: A.TOOL_METAL[(G.S && G.S.tools && G.S.tools.rod) || 0], seed: 3, lw: 2 });
      A.dot(ctx, 34, 27, 2.5, '#e2554b');
      return true;
    }
    return false;
  };
  const baseDrawItem = A.drawItem;
  A.drawItem = function (ctx, id) {
    const it = G.ITEMS[id];
    if (it && A.iconExtra(ctx, id, it)) return;
    baseDrawItem(ctx, id);
  };

  // ---------- structures (Structure Book) ----------
  const METAL = '#9aa4ab';
  function machineBox(ctx, body, seed) {
    A.shadow(ctx, 24, 44, 21, 5);
    A.rect(ctx, 4, 0, 40, 44, { fill: body, r: 6, seed });
  }
  A.struct = function (ctx, id, dir, on) {
    switch (id) {
      case 'wood_wall': case 'stone_wall': {
        const c = id === 'wood_wall' ? '#b07b43' : '#a39f97';
        A.rect(ctx, 0, -14, 48, 60, { fill: c, r: 3, seed: 901, j: .6 });
        A.rect(ctx, 0, -14, 48, 12, { fill: A.shade(c, .2), r: 3, seed: 902, j: .6 });
        if (id === 'wood_wall') for (let i = 1; i < 4; i++) A.line(ctx, [[i * 12, 0], [i * 12, 44]], { stroke: A.shade(c, -.25), lw: 1.5, seed: i });
        else for (let r = 0; r < 3; r++) A.line(ctx, [[2, 12 + r * 12], [46, 12 + r * 12]], { stroke: A.shade(c, -.25), lw: 1.5, seed: r });
        return;
      }
      case 'fence_wood':
        A.rect(ctx, -2, 12, 52, 6, { fill: '#c49a62', r: 2, seed: 911, lw: 2 });
        A.rect(ctx, -2, 24, 52, 6, { fill: '#c49a62', r: 2, seed: 912, lw: 2 });
        A.rect(ctx, 18, 2, 12, 34, { fill: '#b08452', r: 3, seed: 913 });
        return;
      case 'gate':
        A.rect(ctx, 0, 2, 8, 38, { fill: '#b08452', r: 3, seed: 921 }); A.rect(ctx, 40, 2, 8, 38, { fill: '#b08452', r: 3, seed: 922 });
        if (!on) { A.rect(ctx, 8, 10, 32, 6, { fill: '#c49a62', r: 2, seed: 923, lw: 2 }); A.rect(ctx, 8, 24, 32, 6, { fill: '#c49a62', r: 2, seed: 924, lw: 2 }); A.line(ctx, [[10, 28], [38, 12]], { stroke: '#a8743f', lw: 3, seed: 1 }); }
        else A.rect(ctx, 8, 6, 6, 30, { fill: '#c49a62', r: 2, seed: 925, lw: 2 });
        return;
      case 'sprinkler': case 'qsprinkler': case 'gsprinkler':
        ctx.save(); ctx.translate(4, 4);
        A.shadow(ctx, 20, 34, 15, 5);
        A.sprinklerIcon(ctx, id === 'gsprinkler' ? 'qsprinkler' : id);
        if (id === 'gsprinkler') A.dot(ctx, 20, 12, 4, '#f2c14e');
        ctx.restore();
        return;
      case 'scarecrow':
        A.stick(ctx, [[24, 44], [24, -20]], '#8a5a33', 3, 1);
        A.stick(ctx, [[4, 0], [44, 0]], '#8a5a33', 3, 2);
        A.rect(ctx, 12, -6, 24, 26, { fill: '#5f86a8', r: 5, seed: 931 });
        A.ellipse(ctx, 24, -20, 10, 10, { fill: '#e8c66a', seed: 932 });
        A.ellipse(ctx, 24, -28, 16, 4, { fill: '#c9a03a', seed: 933 });
        A.dot(ctx, 20, -20, 1.6, INK); A.dot(ctx, 28, -20, 1.6, INK);
        return;
      case 'chest':
        OBJ.chest.draw(ctx);
        return;
      case 'link':
        machineBox(ctx, '#7fb3c8', 941);
        A.rect(ctx, 12, 10, 24, 18, { fill: '#e6f1f4', r: 4, seed: 942, lw: 2 });
        A.line(ctx, [[17, 19], [31, 19]], { lw: 2, seed: 3 }); A.line(ctx, [[26, 14], [31, 19], [26, 24]], { lw: 2, seed: 4 });
        return;
      case 'extractor':
        machineBox(ctx, '#d98a4e', 951);
        A.ellipse(ctx, 24, 18, 11, 11, { fill: '#e6f1f4', seed: 952, lw: 2 });
        return;
      case 'furnace':
        A.shadow(ctx, 24, 44, 21, 5);
        A.poly(ctx, [[4, 44], [6, 4], [24, -8], [42, 4], [44, 44]], { fill: '#a39f97', seed: 961 });
        A.rect(ctx, 14, 20, 20, 18, { fill: on ? '#ef7d3a' : '#3a3434', r: 8, seed: 962 });
        if (on) A.ellipse(ctx, 24, 32, 6, 5, { fill: '#f2c14e', stroke: null, seed: 963 });
        return;
      case 'kiln':
        A.shadow(ctx, 24, 44, 21, 5);
        A.rect(ctx, 6, 4, 36, 40, { fill: '#b5654a', r: 10, seed: 971 });
        A.rect(ctx, 18, -10, 12, 16, { fill: '#8a4a36', r: 3, seed: 972 });
        A.rect(ctx, 15, 22, 18, 14, { fill: on ? '#ef7d3a' : '#3a3434', r: 5, seed: 973 });
        return;
      case 'jar':
        A.shadow(ctx, 24, 44, 16, 4);
        A.rect(ctx, 10, 6, 28, 38, { fill: '#cfe8f2', r: 9, seed: 981 });
        A.rect(ctx, 12, 20, 24, 22, { fill: on ? '#b8202e' : '#e6f1f4', r: 8, seed: 982, stroke: null });
        A.rect(ctx, 8, 0, 32, 9, { fill: '#c9a46b', r: 3, seed: 983 });
        return;
      case 'keg':
        A.shadow(ctx, 24, 44, 18, 5);
        A.ellipse(ctx, 24, 24, 18, 21, { fill: '#a0663a', seed: 991 });
        [10, 24, 38].forEach((y, i) => A.line(ctx, [[8, y], [40, y]], { stroke: '#5a5a62', lw: 3, seed: i }));
        A.rect(ctx, 20, 30, 8, 8, { fill: on ? '#7a1f3d' : '#5a5a62', r: 2, seed: 992, lw: 2 });
        return;
      case 'press':
        machineBox(ctx, '#c49a62', 1001);
        A.stick(ctx, [[24, 0], [24, -14]], '#5a5a62', 3, 1);
        A.rect(ctx, 10, 18, 28, 16, { fill: on ? '#f6c945' : '#f7f3ea', r: 4, seed: 1002, lw: 2 });
        return;
      case 'automill':
        machineBox(ctx, '#b8b3aa', 1011);
        A.ellipse(ctx, 24, 18, 14, 14, { fill: '#9b968e', seed: 1012 });
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + (on ? .4 : 0); A.line(ctx, [[24, 18], [24 + Math.cos(a) * 13, 18 + Math.sin(a) * 13]], { lw: 2, seed: i }); }
        return;
      case 'belt': {
        A.rect(ctx, 1, 4, 46, 40, { fill: '#4a4a52', r: 4, seed: 1021, j: .3, lw: 2 });
        ctx.fillStyle = '#5d5d66'; ctx.fillRect(6, 9, 36, 30);
        return;
      }
      case 'harvester':
        machineBox(ctx, '#e2554b', 1031);
        A.poly(ctx, [[10, 30], [38, 30], [34, 40], [14, 40]], { fill: '#b3b6b0', seed: 1032, lw: 2 });
        A.rect(ctx, 14, 6, 20, 14, { fill: '#a8d8ea', r: 4, seed: 1033, lw: 2 });
        return;
      case 'planter':
        machineBox(ctx, '#5c9e3f', 1041);
        A.rect(ctx, 12, 6, 24, 16, { fill: '#c9a46b', r: 3, seed: 1042, lw: 2 });
        A.produce(ctx, 'parsnip', 24, 34, .45);
        return;
      case 'tiller':
        machineBox(ctx, '#e8a13a', 1051);
        for (let i = 0; i < 3; i++) A.line(ctx, [[12 + i * 12, 30], [10 + i * 12, 42]], { stroke: '#5a5a62', lw: 3, seed: i });
        return;
      case 'collector':
        machineBox(ctx, '#f2c14e', 1061);
        A.ellipse(ctx, 18, 22, 6, 8, { fill: '#fbf1df', seed: 1062, lw: 2 });
        A.rect(ctx, 26, 14, 10, 16, { fill: '#fff', r: 3, seed: 1063, lw: 2 });
        return;
      case 'autocook':
        machineBox(ctx, '#7a7676', 1071);
        A.ellipse(ctx, 24, 4, 16, 6, { fill: '#9aa6ad', seed: 1072 });
        A.rect(ctx, 12, 18, 24, 16, { fill: on ? '#ef7d3a' : '#3b3838', r: 4, seed: 1073 });
        return;
      case 'lamp_post':
        OBJ.lamppost.draw(ctx);
        return;
      case 'flower_pot':
        A.shadow(ctx, 24, 44, 14, 4);
        A.cloud(ctx, [[16, 14, 9, 9], [32, 14, 9, 9], [24, 4, 9, 9]], ['#78b850'], 1081);
        [[16, 10], [30, 8], [24, 2]].forEach(([x, y], i) => A.dot(ctx, x, y, 3.5, ['#e2434b', '#f2c14e', '#f7b6c8'][i]));
        A.poly(ctx, [[12, 22], [36, 22], [32, 44], [16, 44]], { fill: '#c8673d', seed: 1082 });
        return;
      case 'bench':
        OBJ.townbench.draw(ctx);
        return;
    }
  };
  // floors are flat tiles under everything
  A.floorSprite = function (id) {
    return A.sprite('floor_' + id, T, T, 0, 0, ctx => {
      if (id === 'wood_floor') {
        ctx.fillStyle = '#c99a62'; ctx.fillRect(0, 0, T, T);
        ctx.strokeStyle = '#a8784a'; ctx.lineWidth = 1.5;
        for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(0, i * 12); ctx.lineTo(T, i * 12); ctx.stroke(); }
      } else if (id === 'stone_floor') {
        ctx.fillStyle = '#b8b1a3'; ctx.fillRect(0, 0, T, T);
        for (let i = 0; i < 4; i++) A.rect(ctx, (i % 2) * 24 + 2, Math.floor(i / 2) * 24 + 2, 20, 20, { fill: ['#d0c8b8', '#c6bdab'][i % 2], stroke: '#9a9282', lw: 1.5, r: 6, seed: i, j: 1 });
      } else {
        ctx.fillStyle = '#b8503d'; ctx.fillRect(0, 0, T, T);
        ctx.strokeStyle = '#e8d6b0'; ctx.lineWidth = 2;
        for (let r = 0; r < 4; r++) { ctx.beginPath(); ctx.moveTo(0, r * 12); ctx.lineTo(T, r * 12); ctx.stroke(); for (let c = 0; c < 2; c++) { const x = c * 24 + (r % 2) * 12; ctx.beginPath(); ctx.moveTo(x, r * 12); ctx.lineTo(x, r * 12 + 12); ctx.stroke(); } }
      }
    });
  };
  A.structSprite = function (id, on) {
    return A.sprite('st_' + id + (on ? '1' : '0'), T + 8, T + 40, 4, 36, ctx => { ctx.translate(4, 36); A.struct(ctx, id, null, on); });
  };
  A.structIcon = function (ctx, id) {
    const bp = G.BLUEPRINTS[id];
    ctx.save();
    if (bp.layer === 'floor') { ctx.translate(6, 6); ctx.scale(.58, .58); ctx.drawImage(A.floorSprite(id).c, 0, 0, T, T); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(0, 0, T, T); }
    else { ctx.translate(6, 14); ctx.scale(.58, .5); A.struct(ctx, id, 'right', false); if (id === 'belt') arrow(ctx, 24, 24, 'right'); }
    ctx.restore();
  };
  function arrow(ctx, x, y, dir) {
    const a = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[dir];
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(4, 0); ctx.lineTo(-6, 8);
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
  }
  A.arrow = arrow;

  // ---------- furniture ----------
  A.furniture = function (ctx, id, cx, by, s) {
    ctx.save(); ctx.translate(cx, by); ctx.scale(s, s); ctx.translate(-24, -44);
    switch (id) {
      case 'plant_big': A.cloud(ctx, [[14, 0, 12, 14], [34, 0, 12, 14], [24, -16, 12, 14]], ['#5c9e3f', '#78b850'], 1101); A.poly(ctx, [[12, 16], [36, 16], [32, 44], [16, 44]], { fill: '#c8673d', seed: 1102 }); break;
      case 'flower_vase': A.rect(ctx, 16, 20, 16, 24, { fill: '#5f86a8', r: 6, seed: 1111 }); [[18, 10], [28, 8], [23, 2]].forEach(([x, y], i) => { A.line(ctx, [[24, 22], [x, y]], { stroke: '#5c9e3f', lw: 2, seed: i }); A.dot(ctx, x, y, 4.5, ['#e2434b', '#f2c14e', '#f7b6c8'][i]); }); break;
      case 'lamp_floor': A.stick(ctx, [[24, 44], [24, -6]], '#5a4636', 2.5, 1); A.poly(ctx, [[12, -4], [36, -4], [30, -24], [18, -24]], { fill: '#f7e2a0', seed: 1121 }); break;
      case 'rug_red': case 'rug_blue': { const c = id === 'rug_red' ? '#c9533d' : '#5f86a8'; A.ellipse(ctx, 24, 30, 26, 14, { fill: c, seed: 1131 }); A.ellipse(ctx, 24, 30, 19, 9, { fill: null, stroke: '#f2c14e', lw: 2.5, seed: 1132 }); break; }
      case 'painting_sea': A.rect(ctx, 6, 4, 36, 28, { fill: '#b07b43', r: 2, seed: 1141 }); A.rect(ctx, 10, 8, 28, 20, { fill: '#a8d8ea', r: 1, seed: 1142, lw: 1.5 }); A.rect(ctx, 10, 20, 28, 8, { fill: '#3f8fc0', r: 1, stroke: null }); A.dot(ctx, 30, 14, 3.5, '#f2c14e'); break;
      case 'painting_fruit': A.rect(ctx, 6, 4, 36, 28, { fill: '#b07b43', r: 2, seed: 1151 }); A.rect(ctx, 10, 8, 28, 20, { fill: '#f7c59f', r: 1, seed: 1152, lw: 1.5 }); A.dot(ctx, 18, 20, 4, '#e2434b'); A.dot(ctx, 26, 20, 4, '#f2c14e'); A.dot(ctx, 22, 15, 4, '#9ccf63'); break;
      case 'clock': A.ellipse(ctx, 24, 18, 14, 14, { fill: '#fff6e3', seed: 1161 }); A.line(ctx, [[24, 18], [24, 9]], { lw: 2, seed: 1 }); A.line(ctx, [[24, 18], [31, 20]], { lw: 2, seed: 2 }); break;
      case 'bookshelf': A.rect(ctx, 4, -26, 40, 70, { fill: '#8a5a33', r: 3, seed: 1171 }); for (let r = 0; r < 3; r++) { A.line(ctx, [[6, -6 + r * 20], [42, -6 + r * 20]], { lw: 2, seed: r }); for (let b = 0; b < 5; b++) A.rect(ctx, 8 + b * 7, -22 + r * 20, 6, 15, { fill: ['#e2554b', '#5f86a8', '#f2c14e', '#5c9e3f', '#7a5a8a'][(b + r) % 5], stroke: null, r: 1 }); } break;
      case 'sofa': A.rect(ctx, 0, 8, 48, 26, { fill: '#7a5a8a', r: 8, seed: 1181 }); A.rect(ctx, 4, 20, 40, 18, { fill: '#9b7aab', r: 6, seed: 1182 }); A.rect(ctx, -2, 18, 10, 22, { fill: '#7a5a8a', r: 5, seed: 1183 }); A.rect(ctx, 40, 18, 10, 22, { fill: '#7a5a8a', r: 5, seed: 1184 }); break;
      case 'armchair': A.rect(ctx, 8, 8, 32, 24, { fill: '#5c9e3f', r: 8, seed: 1191 }); A.rect(ctx, 10, 22, 28, 18, { fill: '#78b850', r: 6, seed: 1192 }); break;
      case 'tv': A.rect(ctx, 6, 26, 36, 18, { fill: '#8a5a33', r: 3, seed: 1201 }); A.rect(ctx, 2, -4, 44, 30, { fill: '#3a3a42', r: 4, seed: 1202 }); A.rect(ctx, 6, 0, 36, 22, { fill: '#7fb3c8', r: 2, seed: 1203, lw: 1.5 }); break;
      case 'aquarium': A.rect(ctx, 0, 24, 48, 20, { fill: '#8a5a33', r: 3, seed: 1211 }); A.rect(ctx, 2, -6, 44, 32, { fill: '#8fd0f0', r: 3, seed: 1212 }); A.ellipse(ctx, 16, 8, 6, 3.5, { fill: '#f2a93b', seed: 1213, lw: 1.5 }); A.ellipse(ctx, 32, 16, 5, 3, { fill: '#e2554b', seed: 1214, lw: 1.5 }); A.line(ctx, [[8, 24], [10, 14]], { stroke: '#5c9e3f', lw: 2.5, seed: 1 }); break;
      case 'piano': A.rect(ctx, 0, -10, 48, 40, { fill: '#2f2f35', r: 4, seed: 1221 }); A.rect(ctx, 2, 18, 44, 10, { fill: '#fff', r: 1, seed: 1222, lw: 1.5 }); for (let i = 0; i < 6; i++) A.rect(ctx, 6 + i * 7, 18, 3, 6, { fill: '#2f2f35', stroke: null, r: 0 }); A.stick(ctx, [[4, 30], [4, 44]], '#2f2f35', 2, 1); A.stick(ctx, [[44, 30], [44, 44]], '#2f2f35', 2, 2); break;
      case 'espresso': A.rect(ctx, 8, 0, 32, 40, { fill: '#9aa6ad', r: 6, seed: 1231 }); A.rect(ctx, 12, 6, 24, 10, { fill: '#3a3a42', r: 3, seed: 1232 }); A.rect(ctx, 18, 26, 12, 10, { fill: '#fff', r: 2, seed: 1233, lw: 1.5 }); break;
      case 'spice_rack': A.rect(ctx, 2, 8, 44, 26, { fill: '#a0663a', r: 3, seed: 1241 }); for (let i = 0; i < 5; i++) A.rect(ctx, 5 + i * 8.5, 12, 7, 18, { fill: ['#e2554b', '#f2c14e', '#5c9e3f', '#d9a066', '#7a5a8a'][i], r: 2, lw: 1.5, seed: i }); break;
      case 'knife_block': A.poly(ctx, [[10, 44], [38, 44], [34, 14], [14, 18]], { fill: '#a0663a', seed: 1251 }); for (let i = 0; i < 3; i++) A.rect(ctx, 16 + i * 6, 4 + i * 2, 4, 14, { fill: '#3a3a42', r: 1, seed: i, lw: 1.5 }); break;
      case 'pet_bowl': A.ellipse(ctx, 24, 36, 16, 7, { fill: '#e2554b', seed: 1261 }); A.ellipse(ctx, 24, 33, 11, 4, { fill: '#8a5a33', seed: 1262, lw: 1.5 }); break;
      case 'pet_bed': A.ellipse(ctx, 24, 32, 22, 12, { fill: '#c9533d', seed: 1271 }); A.ellipse(ctx, 24, 31, 15, 7, { fill: '#f7e2c0', seed: 1272, lw: 2 }); break;
    }
    ctx.restore();
  };
  A.furnSprite = id => A.sprite('furn_' + id, T + 8, T + 40, 4, 36, ctx => { ctx.translate(4, 36); A.furniture(ctx, id, 24, 44, 1); });

  // ---------- pets ----------
  A.pet = function (ctx, x, y, kind, o) {
    const flip = o.dir === 'left' ? -1 : 1, bob = o.moving ? Math.abs(Math.sin(o.t * 12)) * 2 : 0, c = o.col, d = A.shade(c, -.2);
    ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1);
    A.shadow(ctx, 0, 0, 13, 4);
    if (kind === 'bunny') {
      A.ellipse(ctx, -2, -10 - bob, 11, 9, { fill: c, seed: 2 });
      A.ellipse(ctx, 8, -18 - bob, 7, 6, { fill: c, seed: 3 });
      A.ellipse(ctx, 6, -30 - bob, 2.5, 8, { fill: c, seed: 4, lw: 2, rot: -.2 });
      A.ellipse(ctx, 11, -30 - bob, 2.5, 8, { fill: c, seed: 5, lw: 2, rot: .2 });
      A.dot(ctx, -13, -10 - bob, 3.5, '#fff');
      A.dot(ctx, 11, -19 - bob, 1.5, INK);
    } else {
      const leg = o.moving ? Math.sin(o.t * 12) * 2 : 0;
      [[-8, leg], [-3, -leg], [5, leg], [9, -leg]].forEach(([lx, l], i) => A.rect(ctx, lx - 2, -10 + l, 4, 10 - l, { fill: d, r: 2, seed: i, lw: 1.5 }));
      A.rect(ctx, -12, -20 - bob, 24, 12, { fill: c, r: 6, seed: 6 });
      if (kind === 'dog') {
        A.line(ctx, [[-12, -16 - bob], [-18, -24 - bob + Math.sin(o.t * 15) * 3]], { stroke: INK, lw: 5, seed: 1 });
        A.line(ctx, [[-12, -16 - bob], [-18, -24 - bob + Math.sin(o.t * 15) * 3]], { stroke: c, lw: 2.5, seed: 1 });
        A.ellipse(ctx, 12, -24 - bob, 8, 7, { fill: c, seed: 7 });
        A.ellipse(ctx, 18, -21 - bob, 4, 3, { fill: c, seed: 8, lw: 1.5 });
        A.ellipse(ctx, 8, -24 - bob, 3, 6, { fill: d, seed: 9, lw: 1.5, rot: .3 });
        A.dot(ctx, 21, -22 - bob, 1.8, INK);
      } else {
        A.line(ctx, [[-12, -16 - bob], [-16, -28 - bob], [-12, -32 - bob]], { stroke: INK, lw: 5, seed: 2 });
        A.line(ctx, [[-12, -16 - bob], [-16, -28 - bob], [-12, -32 - bob]], { stroke: c, lw: 2.5, seed: 2 });
        A.ellipse(ctx, 11, -25 - bob, 8, 7, { fill: c, seed: 10 });
        A.poly(ctx, [[5, -29 - bob], [6, -37 - bob], [10, -31 - bob]], { fill: c, seed: 11, lw: 1.5, sharp: true });
        A.poly(ctx, [[12, -31 - bob], [16, -37 - bob], [17, -29 - bob]], { fill: c, seed: 12, lw: 1.5, sharp: true });
      }
      A.dot(ctx, 14, -26 - bob, 1.6, INK);
    }
    ctx.restore();
  };

  // ---------- hairstyles & extra hats ----------
  A.hair = function (ctx, x, hy, dir, p, seed) {
    const hs = p.hs || 'short', col = p.hair;
    if (hs === 'bald') return;
    if (hs === 'long') {
      if (dir === 'up') A.rect(ctx, x - 13, hy - 4, 26, 26, { fill: col, r: 8, seed: seed + 20 });
      else { A.rect(ctx, x - 14, hy - 4, 7, 22, { fill: col, r: 3, seed: seed + 21, lw: 2 }); A.rect(ctx, x + 7, hy - 4, 7, 22, { fill: col, r: 3, seed: seed + 22, lw: 2 }); }
    }
    if (dir === 'up') { A.ellipse(ctx, x, hy - 1, 13, 11.5, { fill: col, seed: seed + 6 }); }
    else if (hs === 'spiky') A.poly(ctx, [[x - 13, hy], [x - 12, hy - 12], [x - 7, hy - 9], [x - 4, hy - 17], [x, hy - 11], [x + 5, hy - 18], [x + 7, hy - 10], [x + 12, hy - 13], [x + 13, hy], [x + 5, hy - 6], [x - 5, hy - 6]], { fill: col, seed: seed + 6, lw: 2, sharp: true });
    else if (hs === 'bob') A.poly(ctx, [[x - 14, hy + 6], [x - 13, hy - 9], [x, hy - 14], [x + 13, hy - 9], [x + 14, hy + 6], [x + 9, hy + 4], [x + 8, hy - 5], [x - 8, hy - 5], [x - 9, hy + 4]], { fill: col, seed: seed + 6, lw: 2 });
    else A.poly(ctx, [[x - 13, hy], [x - 11, hy - 10], [x, hy - 14], [x + 11, hy - 10], [x + 13, hy], [x + 7, hy - 6], [x - 1, hy - 4], [x - 8, hy - 6]], { fill: col, seed: seed + 6, lw: 2 });
    if (hs === 'bun') A.ellipse(ctx, x, hy - 15, 6, 5, { fill: col, seed: seed + 7, lw: 2 });
  };
  A.extraHat = function (ctx, x, hy, dir, hat, seed) {
    switch (hat) {
      case 'beanie':
        A.ellipse(ctx, x, hy - 8, 13, 9, { fill: '#5f86a8', seed: seed + 30 });
        A.rect(ctx, x - 13, hy - 6, 26, 6, { fill: '#4a6d8f', r: 3, seed: seed + 31, lw: 2 });
        A.dot(ctx, x, hy - 18, 4, '#f7f2e8');
        return true;
      case 'bow':
        A.poly(ctx, [[x + 2, hy - 12], [x + 14, hy - 20], [x + 14, hy - 6]], { fill: '#e2554b', seed: seed + 32, lw: 2 });
        A.poly(ctx, [[x + 2, hy - 12], [x - 10, hy - 20], [x - 10, hy - 6]], { fill: '#e2554b', seed: seed + 33, lw: 2 });
        A.dot(ctx, x + 2, hy - 12, 3, '#b5453a');
        return true;
      case 'tophat':
        A.ellipse(ctx, x, hy - 9, 17, 4.5, { fill: '#2f2f35', seed: seed + 34 });
        A.rect(ctx, x - 9, hy - 30, 18, 22, { fill: '#2f2f35', r: 2, seed: seed + 35 });
        A.rect(ctx, x - 9, hy - 14, 18, 4, { fill: '#b5453a', r: 1, stroke: null });
        return true;
      case 'flower':
        for (let i = 0; i < 5; i++) A.dot(ctx, x - 12 + i * 6, hy - 11 - (i % 2) * 2, 3.8, ['#f7b6c8', '#fff3a6', '#e27b8f', '#fff', '#f2c14e'][i]);
        return true;
    }
    return false;
  };
})();
