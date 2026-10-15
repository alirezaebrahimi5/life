// Hand-drawn flat art, generated entirely in code.
// Every shape gets a seeded wobble + thick ink outline so it reads like a marker drawing.
(function () {
  const A = G.art = {};
  const T = G.TILE;
  const INK = A.INK = '#3a2a22';
  A.RS = 2; // sprite cache resolution multiplier

  // ---------- utilities ----------
  A.hash = function (str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  A.rng = function (seed) {
    let s = ((seed >>> 0) ^ 0x9e3779b9) | 0;
    if (!s) s = 1;
    return function () {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      return (s >>> 0) / 4294967296;
    };
  };
  function rgb(hex) {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    return [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)];
  }
  function toHex(r, g, b) {
    return '#' + ((1 << 24) + (Math.round(r) << 16) + (Math.round(g) << 8) + Math.round(b)).toString(16).slice(1);
  }
  A.shade = function (hex, amt) {
    const [r, g, b] = rgb(hex), t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    return toHex((t - r) * p + r, (t - g) * p + g, (t - b) * p + b);
  };
  A.mix = function (a, b, t) {
    const x = rgb(a), y = rgb(b);
    return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
  };
  A.avg = function (cols) {
    let r = 0, g = 0, b = 0;
    cols.forEach(c => { const v = rgb(c); r += v[0]; g += v[1]; b += v[2]; });
    const n = cols.length || 1;
    return toHex(r / n, g / n, b / n);
  };

  // ---------- primitive hand-drawn shapes ----------
  function smoothClosed(ctx, pts) {
    const n = pts.length;
    ctx.beginPath();
    ctx.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    ctx.closePath();
  }
  function paint(ctx, o) {
    if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
    if (o.stroke !== null) {
      ctx.strokeStyle = o.stroke || INK;
      ctx.lineWidth = o.lw || 2.5;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  A.poly = function (ctx, pts, o = {}) {
    const R = A.rng(o.seed || 7), j = o.j ?? 1;
    const p = pts.map(q => [q[0] + (R() - .5) * 2 * j, q[1] + (R() - .5) * 2 * j]);
    if (o.sharp) {
      ctx.beginPath();
      p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]));
      ctx.closePath();
    } else smoothClosed(ctx, p);
    paint(ctx, o);
  };
  A.rect = function (ctx, x, y, w, h, o = {}) {
    const r = Math.min(o.r ?? 6, w / 2, h / 2);
    const raw = [[x + r, y], [x + w / 2, y], [x + w - r, y], [x + w, y], [x + w, y + r], [x + w, y + h / 2], [x + w, y + h - r], [x + w, y + h],
      [x + w - r, y + h], [x + w / 2, y + h], [x + r, y + h], [x, y + h], [x, y + h - r], [x, y + h / 2], [x, y + r], [x, y]];
    A.poly(ctx, raw, Object.assign({ j: 1.1 }, o));
  };
  A.ellipse = function (ctx, cx, cy, rx, ry, o = {}) {
    const R = A.rng(o.seed || 1), n = o.n || 14, j = o.j ?? .06, rot = o.rot || 0;
    const c = Math.cos(rot), s = Math.sin(rot), pts = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, k = 1 + (R() - .5) * 2 * j;
      const px = Math.cos(a) * rx * k * 1.04, py = Math.sin(a) * ry * k * 1.04;
      pts.push([cx + px * c - py * s, cy + px * s + py * c]);
    }
    smoothClosed(ctx, pts);
    paint(ctx, o);
  };
  A.line = function (ctx, pts, o = {}) {
    const R = A.rng(o.seed || 3), j = o.j ?? .8;
    const p = pts.map(q => [q[0] + (R() - .5) * 2 * j, q[1] + (R() - .5) * 2 * j]);
    ctx.beginPath();
    ctx.moveTo(p[0][0], p[0][1]);
    if (p.length === 2) {
      const mx = (p[0][0] + p[1][0]) / 2 + (R() - .5) * 2 * j, my = (p[0][1] + p[1][1]) / 2 + (R() - .5) * 2 * j;
      ctx.quadraticCurveTo(mx, my, p[1][0], p[1][1]);
    } else {
      for (let i = 1; i < p.length - 1; i++) {
        ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
      }
      ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
    }
    ctx.strokeStyle = o.stroke || INK; ctx.lineWidth = o.lw || 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.stroke();
  };
  // outlined stick (handles, stems)
  A.stick = function (ctx, pts, col, w, seed) {
    A.line(ctx, pts, { stroke: INK, lw: w + 3, j: .3, seed: seed || 5 });
    A.line(ctx, pts, { stroke: col, lw: w, j: .3, seed: seed || 5 });
  };
  A.dot = function (ctx, x, y, r, fill) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
  };
  A.shadow = function (ctx, x, y, rx, ry) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(50,30,15,.2)'; ctx.fill();
  };
  // a cluster of blobs sharing a single merged outline (tree canopies, bushes)
  A.cloud = function (ctx, blobs, fills, seed) {
    blobs.forEach((b, i) => A.ellipse(ctx, b[0], b[1], b[2], b[3], { stroke: INK, lw: 5, seed: seed + i, j: .1 }));
    blobs.forEach((b, i) => A.ellipse(ctx, b[0], b[1], b[2], b[3], { fill: fills[i % fills.length], stroke: null, seed: seed + i, j: .1 }));
  };

  // ---------- sprite cache ----------
  const cache = {};
  A.sprite = function (key, w, h, ox, oy, fn) {
    let s = cache[key];
    if (!s) {
      const c = document.createElement('canvas');
      c.width = Math.ceil(w * A.RS); c.height = Math.ceil(h * A.RS);
      const x = c.getContext('2d');
      x.scale(A.RS, A.RS); x.lineCap = 'round'; x.lineJoin = 'round';
      fn(x);
      s = cache[key] = { c, w, h, ox, oy };
    }
    return s;
  };
  A.draw = function (ctx, s, x, y) { ctx.drawImage(s.c, x - s.ox, y - s.oy, s.w, s.h); };

  // ---------- produce ----------
  const LEAF = '#5c9e3f', LEAF2 = '#78b850';
  A.produce = function (ctx, id, cx, cy, s = 1) {
    const c = G.CROPS[id], col = c.color, dark = A.shade(col, -.35), seed = A.hash(id);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    switch (id) {
      case 'parsnip': case 'carrot': case 'yam': {
        A.ellipse(ctx, -4, -12, 3, 7, { fill: LEAF, seed, rot: -.4 });
        A.ellipse(ctx, 4, -12, 3, 7, { fill: LEAF, seed: seed + 1, rot: .4 });
        A.ellipse(ctx, 0, -14, 3, 8, { fill: LEAF2, seed: seed + 2 });
        if (id === 'yam') A.ellipse(ctx, 0, 2, 7, 11, { fill: col, seed, rot: .4 });
        else A.poly(ctx, [[-8, -7], [8, -7], [6, 0], [1, 14], [-1, 14], [-6, 0]], { fill: col, seed });
        A.line(ctx, [[-4, -1], [0, 0]], { lw: 1.5, stroke: dark, seed: 2 });
        A.line(ctx, [[2, 5], [-1, 6]], { lw: 1.5, stroke: dark, seed: 4 });
        break;
      }
      case 'potato': {
        A.ellipse(ctx, 0, 2, 12, 9, { fill: col, seed, rot: .2 });
        [[-5, 0], [3, -2], [5, 5], [-2, 6]].forEach(p => A.dot(ctx, p[0], p[1], 1.4, dark));
        break;
      }
      case 'tomato': case 'beet': {
        if (id === 'beet') {
          A.ellipse(ctx, -4, -13, 3, 7, { fill: '#6f9e43', seed, rot: -.3 });
          A.ellipse(ctx, 4, -13, 3, 7, { fill: '#6f9e43', seed: seed + 1, rot: .3 });
        }
        A.ellipse(ctx, 0, 2, 11, 10, { fill: col, seed });
        A.ellipse(ctx, -4, -2, 3, 2, { fill: 'rgba(255,255,255,.45)', stroke: null, seed });
        if (id === 'tomato') A.poly(ctx, [[-6, -8], [0, -12], [6, -8], [2, -6], [0, -9], [-2, -6]], { fill: LEAF, seed });
        else A.poly(ctx, [[-2, 10], [0, 16], [2, 10]], { fill: col, seed });
        break;
      }
      case 'cauliflower': {
        A.ellipse(ctx, -9, 4, 7, 5, { fill: LEAF, seed, rot: -.5 });
        A.ellipse(ctx, 9, 4, 7, 5, { fill: LEAF, seed: seed + 1, rot: .5 });
        A.cloud(ctx, [[-5, -1, 6, 6], [5, -1, 6, 6], [0, -6, 6, 5], [0, 3, 7, 5]], [col], seed);
        break;
      }
      case 'pumpkin': {
        A.rect(ctx, -2, -14, 5, 7, { fill: '#7a5a2a', r: 2, seed });
        A.ellipse(ctx, 0, 2, 14, 11, { fill: col, seed });
        A.line(ctx, [[-5, -8], [-7, 2], [-5, 12]], { stroke: dark, lw: 1.8, seed: 3 });
        A.line(ctx, [[5, -8], [7, 2], [5, 12]], { stroke: dark, lw: 1.8, seed: 4 });
        break;
      }
      case 'melon': {
        A.ellipse(ctx, 0, 2, 14, 11, { fill: col, seed });
        for (let i = -2; i <= 2; i++) A.line(ctx, [[i * 4.5, -8], [i * 5.2, 2], [i * 4.5, 12]], { stroke: '#5f9a3c', lw: 2, seed: i + 9 });
        break;
      }
      case 'corn': {
        A.ellipse(ctx, 0, 0, 6, 13, { fill: col, seed, rot: .5 });
        for (let i = -2; i <= 2; i++) A.line(ctx, [[i * 2.5 - 4, -8 + i * 2], [i * 2.5 + 4, 6 + i * 2]], { stroke: '#d8a920', lw: 1.2, seed: i });
        A.poly(ctx, [[2, 4], [12, 14], [-4, 12]], { fill: LEAF2, seed });
        A.poly(ctx, [[-2, 4], [-10, 15], [4, 13]], { fill: LEAF, seed: seed + 3 });
        break;
      }
      case 'pepper': {
        A.poly(ctx, [[-6, -8], [2, -10], [6, -4], [4, 6], [-2, 13], [-3, 4]], { fill: col, seed });
        A.rect(ctx, -6, -14, 8, 6, { fill: LEAF, r: 3, seed });
        break;
      }
      case 'eggplant': {
        A.ellipse(ctx, 1, 3, 7, 12, { fill: col, seed, rot: -.4 });
        A.ellipse(ctx, -2, -4, 2, 3, { fill: 'rgba(255,255,255,.35)', stroke: null, seed });
        A.poly(ctx, [[-8, -10], [0, -14], [6, -11], [2, -7], [-4, -7]], { fill: LEAF, seed });
        break;
      }
      case 'leek': {
        A.rect(ctx, -4, -2, 8, 16, { fill: col, r: 3, seed });
        A.poly(ctx, [[-4, -2], [-10, -15], [-5, -14], [0, -4]], { fill: LEAF, seed });
        A.poly(ctx, [[0, -2], [4, -17], [8, -14], [4, -2]], { fill: LEAF2, seed: seed + 1 });
        break;
      }
      case 'strawberry': {
        A.poly(ctx, [[-10, -4], [0, -8], [10, -4], [6, 6], [0, 13], [-6, 6]], { fill: col, seed });
        [[-4, -1], [3, -2], [0, 4], [-3, 7], [4, 5]].forEach(p => A.dot(ctx, p[0], p[1], 1.1, '#ffe08a'));
        A.poly(ctx, [[-8, -7], [0, -11], [8, -7], [3, -5], [0, -8], [-3, -5]], { fill: LEAF, seed });
        break;
      }
      case 'blueberry': case 'cranberry': {
        A.ellipse(ctx, -5, 4, 6, 6, { fill: col, seed });
        A.ellipse(ctx, 5, 4, 6, 6, { fill: A.shade(col, -.1), seed: seed + 1 });
        A.ellipse(ctx, 0, -4, 6, 6, { fill: A.shade(col, .1), seed: seed + 2 });
        A.ellipse(ctx, 6, -10, 5, 2.5, { fill: LEAF, seed, rot: -.6 });
        break;
      }
      case 'garlic': {
        A.poly(ctx, [[0, -12], [3, -6], [10, 2], [8, 10], [0, 12], [-8, 10], [-10, 2], [-3, -6]], { fill: col, seed });
        A.line(ctx, [[0, -6], [-2, 10]], { stroke: '#cbbda6', lw: 1.5, seed: 1 });
        A.line(ctx, [[4, -2], [5, 10]], { stroke: '#cbbda6', lw: 1.5, seed: 2 });
        break;
      }
      case 'bokchoy': {
        A.rect(ctx, -6, 0, 12, 13, { fill: '#eef5df', r: 4, seed });
        A.ellipse(ctx, -6, -6, 6, 9, { fill: col, seed, rot: -.3 });
        A.ellipse(ctx, 6, -6, 6, 9, { fill: col, seed: seed + 1, rot: .3 });
        A.ellipse(ctx, 0, -9, 6, 9, { fill: A.shade(col, .1), seed: seed + 2 });
        break;
      }
      case 'cabbage': {
        A.ellipse(ctx, 0, 2, 13, 11, { fill: A.shade(col, -.1), seed });
        A.ellipse(ctx, 0, 1, 9, 8, { fill: col, seed: seed + 1 });
        A.line(ctx, [[-3, -4], [0, 2], [4, -3]], { stroke: A.shade(col, -.3), lw: 1.5, seed: 3 });
        break;
      }
      case 'wheat': {
        [-5, 0, 5].forEach((dx, i) => {
          A.line(ctx, [[dx * .4, 14], [dx, -4]], { stroke: '#a88b3a', lw: 2, seed: i });
          A.ellipse(ctx, dx, -8, 3, 6, { fill: col, seed: seed + i, rot: dx * .05 });
        });
        break;
      }
      default:
        A.ellipse(ctx, 0, 0, 10, 10, { fill: col, seed });
    }
    ctx.restore();
  };

  // ---------- item icons (40x40 space) ----------
  A.TOOL_METAL = ['#b3b6b0', '#d98a4e', '#cfe3f0'];
  A.tool = function (ctx, id) {
    const lvl = (G.S && G.S.tools && G.S.tools[id]) || 0;
    const wood = '#b07b43', metal = A.TOOL_METAL[lvl];
    switch (id) {
      case 'hoe':
        A.stick(ctx, [[9, 35], [27, 9]], wood, 3.5);
        A.poly(ctx, [[23, 6], [35, 8], [34, 15], [27, 13]], { fill: metal, seed: 4 });
        break;
      case 'can':
        A.poly(ctx, [[26, 22], [37, 11], [39, 14], [29, 28]], { fill: lvl ? A.shade(metal, -.15) : '#4e93a6', seed: 3 });
        A.rect(ctx, 6, 15, 23, 19, { fill: lvl ? metal : '#5fa9bd', r: 6, seed: 2 });
        A.line(ctx, [[10, 15], [17, 7], [25, 15]], { lw: 3, seed: 6 });
        A.line(ctx, [[8, 22], [27, 22]], { stroke: '#3f7f91', lw: 2, seed: 8 });
        break;
      case 'axe':
        A.stick(ctx, [[10, 36], [25, 8]], wood, 3.5);
        A.poly(ctx, [[20, 5], [33, 3], [35, 15], [23, 15]], { fill: metal, seed: 2 });
        break;
      case 'pick':
        A.stick(ctx, [[20, 37], [20, 10]], wood, 3.5);
        A.line(ctx, [[5, 15], [20, 7], [35, 15]], { stroke: INK, lw: 8, j: .3, seed: 7 });
        A.line(ctx, [[5, 15], [20, 7], [35, 15]], { stroke: metal, lw: 5, j: .3, seed: 7 });
        break;
      case 'scythe':
        A.stick(ctx, [[12, 37], [22, 6]], wood, 3.5);
        A.poly(ctx, [[20, 5], [37, 8], [34, 13], [24, 11]], { fill: metal, seed: 9 });
        break;
    }
  };
  A.pantry = function (ctx, id) {
    switch (id) {
      case 'egg':
        A.ellipse(ctx, 20, 21, 9, 12, { fill: '#fbf1df', seed: 5 });
        A.ellipse(ctx, 17, 16, 2.5, 3.5, { fill: '#fff', stroke: null });
        break;
      case 'milk':
        A.rect(ctx, 15, 6, 10, 10, { fill: '#fff', r: 3, seed: 2 });
        A.rect(ctx, 11, 13, 18, 23, { fill: '#fff', r: 6, seed: 1 });
        A.rect(ctx, 14, 3, 12, 5, { fill: '#5b8ed6', r: 2, seed: 3 });
        A.rect(ctx, 11, 21, 18, 7, { fill: '#5b8ed6', r: 1, stroke: null, seed: 4 });
        break;
      case 'cheese':
        A.poly(ctx, [[5, 30], [35, 30], [35, 17], [10, 12]], { fill: '#f6c945', seed: 3, sharp: true });
        A.dot(ctx, 15, 22, 2.5, '#d9a62a'); A.dot(ctx, 26, 25, 3, '#d9a62a'); A.dot(ctx, 29, 19, 1.8, '#d9a62a');
        break;
      case 'flour': case 'rice': {
        const fill = id === 'flour' ? '#efe3c8' : '#f7f3ea';
        A.poly(ctx, [[10, 14], [30, 14], [34, 35], [6, 35]], { fill, seed: 6 });
        A.ellipse(ctx, 20, 11, 7, 4, { fill, seed: 7 });
        A.line(ctx, [[13, 15], [27, 15]], { stroke: '#b5784a', lw: 2.5, seed: 8 });
        if (id === 'flour') A.line(ctx, [[20, 31], [20, 20]], { stroke: '#c9a24b', lw: 2, seed: 3 }), A.ellipse(ctx, 20, 21, 2.5, 4, { fill: '#e2c068', stroke: null });
        else [[16, 26], [21, 24], [24, 29], [18, 31]].forEach(p => A.ellipse(ctx, p[0], p[1], 1.4, 2.5, { fill: '#d9d2c0', stroke: null, rot: .5 }));
        break;
      }
      case 'sugar':
        A.rect(ctx, 6, 19, 13, 13, { fill: '#fff', r: 2, seed: 2 });
        A.rect(ctx, 20, 21, 13, 13, { fill: '#f3f7ff', r: 2, seed: 3 });
        A.rect(ctx, 13, 7, 13, 13, { fill: '#fdfdfd', r: 2, seed: 4 });
        break;
      case 'oil':
        A.rect(ctx, 17, 4, 6, 10, { fill: '#f2c84b', r: 2, seed: 1 });
        A.rect(ctx, 16, 2, 8, 4, { fill: '#8a5a2b', r: 1, seed: 2 });
        A.rect(ctx, 12, 12, 16, 24, { fill: '#f2c84b', r: 6, seed: 3 });
        A.ellipse(ctx, 17, 20, 2, 5, { fill: 'rgba(255,255,255,.5)', stroke: null });
        break;
      case 'fish':
        A.poly(ctx, [[10, 20], [2, 12], [3, 28]], { fill: '#6a93b8', seed: 4 });
        A.ellipse(ctx, 21, 20, 14, 8, { fill: '#7fa7c9', seed: 3 });
        A.dot(ctx, 29, 18, 1.8, INK);
        A.line(ctx, [[17, 15], [15, 25]], { stroke: '#5f86a8', lw: 2, seed: 1 });
        break;
    }
  };
  A.resource = function (ctx, id) {
    switch (id) {
      case 'wood':
        A.rect(ctx, 5, 14, 27, 14, { fill: '#a0703c', r: 6, seed: 2 });
        A.ellipse(ctx, 31, 21, 5, 7, { fill: '#e0b47c', seed: 3 });
        A.ellipse(ctx, 31, 21, 2, 3, { fill: null, stroke: '#a0703c', lw: 1.5 });
        break;
      case 'stone':
        A.ellipse(ctx, 20, 22, 13, 10, { fill: '#a7a39b', seed: 3 });
        A.ellipse(ctx, 16, 18, 4, 2.5, { fill: '#c9c6c0', stroke: null });
        break;
      case 'fiber':
        for (let i = 0; i < 4; i++) A.line(ctx, [[10 + i * 6, 34], [12 + i * 5, 20], [8 + i * 7, 6]], { stroke: i % 2 ? '#6fa84a' : '#8bc061', lw: 3, seed: i });
        break;
      case 'hay':
        A.rect(ctx, 6, 14, 28, 20, { fill: '#e6c45c', r: 5, seed: 4 });
        for (let i = 0; i < 5; i++) A.line(ctx, [[9 + i * 5, 16], [11 + i * 5, 32]], { stroke: '#c9a03a', lw: 1.6, seed: i });
        A.line(ctx, [[6, 24], [34, 24]], { stroke: '#b5453a', lw: 2.5, seed: 9 });
        break;
    }
  };
  A.dish = function (ctx, d, cx, cy, s = 1) {
    if (!d) return;
    const R = A.rng(A.hash(d.id)), cols = d.colors.length ? d.colors : ['#e0b060'], mixc = A.avg(cols);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    const plate = () => {
      A.ellipse(ctx, 0, 4, 18, 9, { fill: '#fbfbf7', seed: 2 });
      A.ellipse(ctx, 0, 4, 13, 6, { fill: null, stroke: '#d9d5cc', lw: 1.5, seed: 3 });
    };
    switch (d.method) {
      case 'boil': {
        A.ellipse(ctx, 0, -2, 17, 6.5, { fill: '#e8eef0', seed: 1 });
        A.ellipse(ctx, 0, -2, 13.5, 4.5, { fill: mixc, stroke: null, seed: 4 });
        cols.forEach((c, i) => A.dot(ctx, (R() - .5) * 18, -2 + (R() - .5) * 5, 2.2, A.shade(c, -.1)));
        A.poly(ctx, [[-17, -2], [17, -2], [13, 8], [6, 12], [-6, 12], [-13, 8]], { fill: '#7fb3c8', seed: 5 });
        A.line(ctx, [[-14, 3], [14, 3]], { stroke: '#fff', lw: 2, seed: 6 });
        break;
      }
      case 'fry': {
        plate();
        cols.forEach((c, i) => {
          const fc = A.mix(c, '#d9a441', .3);
          A.ellipse(ctx, (i - (cols.length - 1) / 2) * 8 + (R() - .5) * 3, 1 + (R() - .5) * 4, 7, 4.5, { fill: fc, seed: i + 7, lw: 2, rot: (R() - .5) });
        });
        break;
      }
      case 'bake': {
        A.ellipse(ctx, 0, 3, 17, 9, { fill: '#b97a45', seed: 1 });
        A.ellipse(ctx, 0, 1, 14, 7, { fill: mixc, seed: 2, lw: 2 });
        for (let i = -1; i <= 1; i++) {
          A.line(ctx, [[i * 7 - 4, -5], [i * 7 + 4, 7]], { stroke: '#e9b965', lw: 3, seed: i + 3, j: .3 });
          A.line(ctx, [[i * 7 + 4, -5], [i * 7 - 4, 7]], { stroke: '#e9b965', lw: 3, seed: i + 9, j: .3 });
        }
        A.ellipse(ctx, 0, 1, 14, 7, { fill: null, stroke: '#d79c4c', lw: 3, seed: 2 });
        break;
      }
      case 'grill': {
        plate();
        A.line(ctx, [[-17, 7], [17, -3]], { stroke: '#8a5a2b', lw: 2, seed: 4 });
        for (let i = 0; i < 4; i++) {
          const c = cols[i % cols.length], x = -10 + i * 7, y = 4 - i * 2;
          A.rect(ctx, x - 3.5, y - 4, 7, 7, { fill: A.mix(c, '#b87a3a', .25), r: 2, lw: 1.8, seed: i + 11 });
          A.line(ctx, [[x - 2, y - 2], [x + 2, y + 2]], { stroke: '#4a2e1c', lw: 1.2, seed: i });
        }
        break;
      }
      case 'mix': {
        if (d.sweet) {
          A.poly(ctx, [[-9, -13], [9, -13], [6, 13], [-6, 13]], { fill: mixc, seed: 3, sharp: true });
          A.ellipse(ctx, 0, -13, 9, 3, { fill: A.shade(mixc, .3), seed: 4, lw: 2 });
          A.line(ctx, [[3, -13], [8, -21]], { stroke: '#e2434b', lw: 3, seed: 5, j: .2 });
          A.dot(ctx, -3, -14, 3, cols[0]);
        } else {
          cols.forEach((c, i) => A.ellipse(ctx, (i - (cols.length - 1) / 2) * 7, -4 + (R() - .5) * 4, 7, 5, { fill: c, seed: i + 2, lw: 2, rot: R() }));
          A.poly(ctx, [[-17, -1], [17, -1], [12, 10], [-12, 10]], { fill: '#c58a4f', seed: 5 });
        }
        break;
      }
    }
    ctx.restore();
  };

  A.drawItem = function (ctx, id) {
    const it = G.ITEMS[id];
    if (!it) return;
    switch (it.type) {
      case 'tool': A.tool(ctx, id); break;
      case 'seed':
        A.rect(ctx, 9, 4, 22, 31, { fill: '#ead8b0', r: 3, seed: 2 });
        A.rect(ctx, 9, 4, 22, 7, { fill: '#c9a46b', r: 2, seed: 3 });
        A.produce(ctx, it.crop, 20, 24, .55);
        break;
      case 'crop': A.produce(ctx, id, 20, 22, 1); break;
      case 'pantry': A.pantry(ctx, id); break;
      case 'resource': A.resource(ctx, id); break;
      case 'place': A.sprinklerIcon(ctx, id); break;
      case 'dish': A.dish(ctx, G.cook.get(it.dish), 20, 23, 1); break;
    }
  };
  const iconCache = {}, urlCache = {};
  A.icon = function (id) {
    if (iconCache[id]) return iconCache[id];
    const c = document.createElement('canvas');
    c.width = c.height = 80;
    const x = c.getContext('2d');
    x.scale(2, 2); x.lineCap = 'round'; x.lineJoin = 'round';
    A.drawItem(x, id);
    return (iconCache[id] = c);
  };
  A.iconURL = id => urlCache[id] || (urlCache[id] = A.icon(id).toDataURL());
  A.forgetIcon = id => { delete iconCache[id]; delete urlCache[id]; };

  // ---------- farm tiles ----------
  A.soilSprite = function (wet, v) {
    return A.sprite('soil' + (wet ? 'W' : 'D') + v, T, T, 0, 0, ctx => {
      const base = wet ? '#6b4a2f' : '#9c6d45', edge = wet ? '#4c321f' : '#7a5233';
      A.rect(ctx, 3, 3, T - 6, T - 6, { fill: base, stroke: edge, r: 10, j: 1.6, seed: v * 13 + 1, lw: 2.5 });
      for (let i = 0; i < 3; i++) A.line(ctx, [[11, 14 + i * 10], [37, 14 + i * 10]], { stroke: edge, lw: 2, seed: v * 7 + i, j: 1.2 });
    });
  };

  // stage 0 seeds, 1 sprout, 2 small, 3 grown, 4 mature
  A.cropSprite = function (id, stage, dead) {
    const pad = 40;
    return A.sprite('crop_' + id + stage + (dead ? 'x' : ''), T, T + pad, 0, pad, ctx => {
      ctx.translate(0, pad);
      const c = G.CROPS[id], seed = A.hash(id) + stage, bx = 24, by = 32;
      if (dead) {
        A.stick(ctx, [[bx - 3, by], [bx - 5, by - 16], [bx + 6, by - 20], [bx + 10, by - 12]], '#9a7a4a', 2.5, seed);
        A.stick(ctx, [[bx + 4, by], [bx + 6, by - 10], [bx + 14, by - 8]], '#9a7a4a', 2.5, seed + 1);
        A.ellipse(ctx, bx - 9, by - 9, 6, 3, { fill: '#b89a62', seed, lw: 2, rot: .8 });
        A.ellipse(ctx, bx + 11, by - 4, 5, 2.6, { fill: '#a8875a', seed: seed + 1, lw: 2, rot: -.6 });
        A.ellipse(ctx, bx + 1, by - 23, 4.5, 2.6, { fill: '#b89a62', seed: seed + 2, lw: 2, rot: .3 });
        return;
      }
      if (stage === 0) {
        [[-6, 2], [0, -3], [6, 3]].forEach(p => A.dot(ctx, bx + p[0], by - 6 + p[1], 2, '#3a2416'));
        return;
      }
      const tall = id === 'corn' || id === 'wheat' || c.shape === 'tall';
      if (stage === 1) {
        A.line(ctx, [[bx, by], [bx, by - 9]], { stroke: '#4c8a34', lw: 2.5, seed });
        A.ellipse(ctx, bx - 5, by - 10, 5, 2.6, { fill: LEAF2, seed, rot: -.5, lw: 2 });
        A.ellipse(ctx, bx + 5, by - 10, 5, 2.6, { fill: LEAF2, seed: seed + 1, rot: .5, lw: 2 });
        return;
      }
      if (tall) {
        const h = stage === 2 ? 22 : stage === 3 ? 38 : 44;
        const stalk = (id === 'wheat' || c.gen) && stage === 4 ? '#c9a443' : '#5c9e3f';
        [-8, 0, 8].forEach((dx, i) => {
          A.line(ctx, [[bx + dx * .5, by], [bx + dx, by - h]], { stroke: INK, lw: 5.5, seed: seed + i, j: .5 });
          A.line(ctx, [[bx + dx * .5, by], [bx + dx, by - h]], { stroke: stalk, lw: 3, seed: seed + i, j: .5 });
          if (stage >= 3) A.ellipse(ctx, bx + dx + (dx < 0 ? -4 : 4), by - h * .5, 6, 2.5, { fill: id === 'wheat' && stage === 4 ? '#d9b85a' : LEAF, seed: seed + i, rot: dx < 0 ? .5 : -.5, lw: 2 });
        });
        if (stage === 4) {
          if (id === 'wheat' || c.gen) [-8, 0, 8].forEach((dx, i) => A.ellipse(ctx, bx + dx, by - h - 4, 3.5, 7, { fill: c.color, seed: i + 3, lw: 2 }));
          else { A.produce(ctx, 'corn', bx + 9, by - 26, .7); }
        }
        return;
      }
      // leafy body
      const big = stage === 2 ? .65 : 1;
      if (c.shape === 'leaf' && stage === 4) { A.produce(ctx, id, bx, by - 10, 1.05); return; }
      if (c.shape === 'big' && stage === 4) {
        A.ellipse(ctx, bx - 12, by - 6, 9, 5, { fill: LEAF, seed, rot: -.3 });
        A.ellipse(ctx, bx + 12, by - 6, 9, 5, { fill: LEAF, seed: seed + 1, rot: .3 });
        A.produce(ctx, id, bx, by - 10, 1.1);
        return;
      }
      const leaves = c.shape === 'leaf' ? [c.color, A.shade(c.color, -.1)] : [LEAF, LEAF2];
      A.cloud(ctx, [[bx - 7 * big, by - 9 * big, 8 * big, 5.5 * big], [bx + 7 * big, by - 9 * big, 8 * big, 5.5 * big], [bx, by - 17 * big, 6 * big, 9 * big]], leaves, seed);
      if (stage === 4) {
        switch (c.shape) {
          case 'root': case 'bulb':
            A.ellipse(ctx, bx, by - 1, 8, 4.5, { fill: c.color, seed, lw: 2 });
            break;
          case 'round':
            if (id === 'tomato' || (c.gen && c.cat === 'fruit')) [[-7, -10], [6, -12], [0, -19]].forEach(p => A.produce(ctx, id, bx + p[0], by + p[1], .45));
            else A.ellipse(ctx, bx, by - 1, 9, 5, { fill: c.color, seed, lw: 2 });
            break;
          case 'long':
            if (id === 'leek') A.produce(ctx, id, bx, by - 12, .9);
            else { A.produce(ctx, id, bx - 7, by - 6, .55); A.produce(ctx, id, bx + 8, by - 10, .55); }
            break;
          case 'berry':
            [[-8, -9], [7, -11], [0, -18], [-2, -6], [9, -4]].forEach((p, i) => A.ellipse(ctx, bx + p[0], by + p[1], 3.2, 3.2, { fill: c.color, seed: i, lw: 1.8 }));
            break;
        }
      }
    });
  };

  A.debrisSprite = function (type, v) {
    const pad = 12;
    return A.sprite('deb_' + type + v, T, T + pad, 0, pad, ctx => {
      ctx.translate(0, pad);
      const s = v * 17 + 3;
      switch (type) {
        case 'rock':
          A.shadow(ctx, 24, 38, 16, 5);
          A.ellipse(ctx, 24, 28, 15 + v, 11, { fill: '#a39f97', seed: s, j: .12 });
          A.ellipse(ctx, 19, 23, 5, 3, { fill: '#c7c3bc', stroke: null, seed: s });
          A.line(ctx, [[27, 22], [30, 29], [28, 34]], { lw: 1.6, stroke: '#7b776f', seed: s });
          break;
        case 'weed':
          for (let i = 0; i < 5; i++) {
            const dx = (i - 2) * 5;
            A.poly(ctx, [[24 + dx - 3, 36], [24 + dx * 1.6, 14 + Math.abs(dx) * .6], [24 + dx + 3, 36]], { fill: i % 2 ? '#5c9e3f' : '#6fb04c', seed: s + i, lw: 2 });
          }
          break;
        case 'twig':
          A.stick(ctx, [[10, 34], [24, 28], [38, 30]], '#9a6a3a', 3, s);
          A.stick(ctx, [[16, 24], [30, 36]], '#a8773f', 3, s + 1);
          break;
        case 'stump':
          A.shadow(ctx, 24, 40, 17, 5);
          A.rect(ctx, 9, 18, 30, 20, { fill: '#8a5a33', r: 6, seed: s });
          A.ellipse(ctx, 24, 18, 15, 6, { fill: '#d4a06a', seed: s + 1 });
          A.ellipse(ctx, 24, 18, 7, 2.6, { fill: null, stroke: '#a8743f', lw: 1.6, seed: s + 2 });
          break;
      }
    });
  };

  // ---------- objects ----------
  const CANOPY = [['#6db35a', '#86c56b'], ['#4f9a45', '#67b25a'], ['#e0862e', '#cf6a2a'], ['#e9f1f3', '#d3e2e8']];
  function windowPane(ctx, x, y, w, h, seed) {
    A.rect(ctx, x, y, w, h, { fill: '#a8d8ea', r: 3, seed });
    A.line(ctx, [[x + w / 2, y + 2], [x + w / 2, y + h - 2]], { lw: 2, seed: seed + 1 });
    A.line(ctx, [[x + 2, y + h / 2], [x + w - 2, y + h / 2]], { lw: 2, seed: seed + 2 });
    A.line(ctx, [[x + 5, y + 5], [x + 10, y + 3]], { stroke: '#fff', lw: 2, seed });
  }
  function signText(ctx, text, x, y, size, color) {
    ctx.font = `${size}px 'Patrick Hand', cursive`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color || INK;
    ctx.fillText(text, x, y);
  }
  A.signText = signText;

  // def: px = horizontal pad, pt = top pad, draw(ctx, o, season, variant)
  const OBJ = {
    tree: {
      px: 10, pt: 58, seasonal: true, variant: o => o.seed % 3,
      draw(ctx, o, season, v) {
        const R = A.rng(v * 99 + 1), cx = 24;
        A.shadow(ctx, cx, 42, 20, 6);
        A.rect(ctx, cx - 6, 14, 12, 30, { fill: '#8a5a33', r: 4, seed: v });
        const blobs = [[cx, -4, 23, 19], [cx - 13, 7, 13, 11], [cx + 13, 7, 13, 11], [cx + (R() - .5) * 6, -20, 15, 13]];
        A.cloud(ctx, blobs, CANOPY[season], v * 7);
        if (season === 0) for (let i = 0; i < 7; i++) A.dot(ctx, cx + (R() - .5) * 40, -10 + (R() - .5) * 30, 2.2, '#f7b6c8');
        if (season === 2) for (let i = 0; i < 5; i++) A.dot(ctx, cx + (R() - .5) * 40, -6 + (R() - .5) * 28, 2.4, '#f2c14e');
        if (season === 3) for (let i = 0; i < 5; i++) A.dot(ctx, cx + (R() - .5) * 36, -6 + (R() - .5) * 24, 2, '#a9c2cc');
        A.ellipse(ctx, cx - 7, -14, 6, 3.5, { fill: 'rgba(255,255,255,.25)', stroke: null, seed: v });
      },
    },
    bush: {
      px: 6, pt: 14, seasonal: true,
      draw(ctx, o, season) {
        A.shadow(ctx, 24, 42, 20, 5);
        A.cloud(ctx, [[14, 30, 12, 10], [32, 30, 12, 10], [24, 20, 12, 11]], CANOPY[season], 31);
        if (season === 1) [[16, 26], [30, 22], [26, 33]].forEach(p => A.dot(ctx, p[0], p[1], 2.5, '#e2434b'));
      },
    },
    house: {
      px: 8, pt: 40, seasonal: true,
      draw(ctx, o, season) {
        A.shadow(ctx, 120, 190, 120, 10);
        A.rect(ctx, 168, -20, 22, 50, { fill: '#a39a90', r: 3, seed: 3 });
        A.rect(ctx, 12, 78, 216, 110, { fill: '#f2dfba', r: 6, seed: 11 });
        for (let y = 98; y < 182; y += 18) A.line(ctx, [[16, y], [224, y]], { stroke: 'rgba(58,42,34,.22)', lw: 2, seed: y });
        A.poly(ctx, [[-6, 92], [120, -22], [246, 92]], { fill: '#c8553d', seed: 12, j: 2, sharp: true });
        for (let i = 1; i < 4; i++) A.line(ctx, [[-6 + i * 26, 92 - i * 24], [246 - i * 26, 92 - i * 24]], { stroke: '#a8432f', lw: 2, seed: i + 30 });
        if (season === 3) A.poly(ctx, [[30, 50], [120, -20], [210, 50], [180, 40], [150, 48], [120, 38], [90, 48], [60, 40]], { fill: '#f4f8fa', seed: 77, stroke: null });
        A.poly(ctx, [[-6, 92], [120, -22], [246, 92]], { fill: null, seed: 12, j: 2, sharp: true, lw: 3 });
        A.rect(ctx, 100, 120, 40, 70, { fill: '#8a5a33', r: 8, seed: 5 });
        A.dot(ctx, 131, 158, 2.5, '#f2c14e');
        windowPane(ctx, 36, 112, 36, 30, 40);
        windowPane(ctx, 168, 112, 36, 30, 50);
        A.rect(ctx, 30, 144, 48, 10, { fill: '#9a6a3a', r: 3, seed: 8 });
        [[38, 140], [50, 138], [64, 140]].forEach((p, i) => A.dot(ctx, p[0], p[1], 4, ['#e2434b', '#f2c14e', '#f7b6c8'][i]));
      },
    },
    restaurant: {
      px: 8, pt: 46, seasonal: true,
      draw(ctx, o, season) {
        A.shadow(ctx, 120, 190, 120, 10);
        A.rect(ctx, 8, 60, 224, 130, { fill: '#f7d9a8', r: 6, seed: 21 });
        A.poly(ctx, [[-6, 70], [24, 6], [216, 6], [246, 70]], { fill: '#3f8f86', seed: 22, j: 1.5, sharp: true });
        if (season === 3) A.poly(ctx, [[24, 6], [216, 6], [226, 24], [14, 24]], { fill: '#f4f8fa', seed: 23, stroke: null, sharp: true });
        A.rect(ctx, 50, -34, 140, 34, { fill: '#fff6e3', r: 6, seed: 24 });
        signText(ctx, 'Hearth Kitchen', 120, -17, 22, '#b5453a');
        A.line(ctx, [[70, 0], [70, 8]], { lw: 3, seed: 1 }); A.line(ctx, [[170, 0], [170, 8]], { lw: 3, seed: 2 });
        // awning
        for (let i = 0; i < 12; i++) {
          A.rect(ctx, 10 + i * 18.3, 70, 18.3, 16, { fill: i % 2 ? '#fff' : '#d9534f', r: 1, stroke: null, seed: i });
          ctx.beginPath(); ctx.arc(19 + i * 18.3, 86, 9.15, 0, Math.PI); ctx.fillStyle = i % 2 ? '#fff' : '#d9534f'; ctx.fill();
        }
        A.line(ctx, [[8, 70], [232, 70]], { lw: 3, seed: 5 });
        windowPane(ctx, 22, 108, 54, 40, 60);
        windowPane(ctx, 164, 108, 54, 40, 61);
        A.rect(ctx, 52, 112, 40, 76, { fill: '#9b6b3e', r: 8, seed: 26 });
        A.rect(ctx, 59, 120, 26, 28, { fill: '#a8d8ea', r: 5, seed: 27 });
        A.dot(ctx, 84, 160, 2.5, '#f2c14e');
        A.rect(ctx, 104, 140, 40, 46, { fill: '#2f4a3a', r: 3, seed: 28 });
        signText(ctx, 'Today', 124, 152, 14, '#fff');
        A.line(ctx, [[112, 166], [136, 166]], { stroke: '#f7f3ea', lw: 1.5, seed: 4 });
        A.line(ctx, [[112, 174], [132, 174]], { stroke: '#f7f3ea', lw: 1.5, seed: 6 });
      },
    },
    store: {
      px: 8, pt: 46, seasonal: true,
      draw(ctx, o, season) {
        A.shadow(ctx, 120, 190, 120, 10);
        A.rect(ctx, 10, 66, 220, 124, { fill: '#e9dcc4', r: 6, seed: 31 });
        A.poly(ctx, [[-6, 78], [20, 0], [220, 0], [246, 78]], { fill: '#5d76b0', seed: 32, j: 1.5, sharp: true });
        for (let i = 1; i < 3; i++) A.line(ctx, [[-6 + i * 9, 78 - i * 26], [246 - i * 9, 78 - i * 26]], { stroke: '#4a5f93', lw: 2, seed: i + 40 });
        if (season === 3) A.poly(ctx, [[20, 0], [220, 0], [228, 22], [12, 22]], { fill: '#f4f8fa', seed: 33, stroke: null, sharp: true });
        A.rect(ctx, 56, 84, 128, 28, { fill: '#fff6e3', r: 5, seed: 34 });
        signText(ctx, 'General Store', 120, 98, 20, '#3f5a91');
        A.rect(ctx, 100, 122, 40, 66, { fill: '#7b5a3c', r: 6, seed: 35 });
        A.rect(ctx, 106, 128, 28, 24, { fill: '#a8d8ea', r: 4, seed: 36 });
        windowPane(ctx, 22, 122, 56, 36, 70);
        windowPane(ctx, 162, 122, 56, 36, 71);
        // produce crates
        A.rect(ctx, 20, 164, 34, 24, { fill: '#b98a55', r: 3, seed: 37 });
        [['#e4513b', 28], ['#f3cd3a', 37], ['#ef8a2c', 46]].forEach(([c, x], i) => A.dot(ctx, x, 164, 5, c));
        A.rect(ctx, 186, 164, 34, 24, { fill: '#b98a55', r: 3, seed: 38 });
        [['#9ccf63', 194], ['#e2434b', 203], ['#6b3b8c', 212]].forEach(([c, x]) => A.dot(ctx, x, 164, 5, c));
      },
    },
    bin: {
      px: 4, pt: 12,
      draw(ctx) {
        A.shadow(ctx, 24, 44, 22, 5);
        A.rect(ctx, 3, 14, 42, 30, { fill: '#b57d47', r: 4, seed: 41 });
        A.line(ctx, [[5, 26], [43, 26]], { stroke: '#8f5e33', lw: 2, seed: 1 });
        A.line(ctx, [[5, 35], [43, 35]], { stroke: '#8f5e33', lw: 2, seed: 2 });
        A.rect(ctx, 0, 4, 48, 13, { fill: '#94603a', r: 4, seed: 42 });
        signText(ctx, '$', 24, 31, 16, '#fff6e3');
      },
    },
    chest: {
      px: 4, pt: 12,
      draw(ctx) {
        A.shadow(ctx, 24, 44, 20, 5);
        A.rect(ctx, 5, 18, 38, 26, { fill: '#a0663a', r: 4, seed: 51 });
        A.rect(ctx, 4, 6, 40, 16, { fill: '#b47546', r: 8, seed: 52 });
        A.line(ctx, [[12, 7], [12, 43]], { stroke: '#e3b04b', lw: 3, seed: 3 });
        A.line(ctx, [[36, 7], [36, 43]], { stroke: '#e3b04b', lw: 3, seed: 4 });
        A.rect(ctx, 20, 17, 8, 9, { fill: '#e3b04b', r: 2, seed: 53, lw: 2 });
      },
    },
    well: {
      px: 6, pt: 40,
      draw(ctx) {
        A.shadow(ctx, 24, 44, 22, 6);
        A.stick(ctx, [[8, 34], [8, -20]], '#8a5a33', 3, 1);
        A.stick(ctx, [[40, 34], [40, -20]], '#8a5a33', 3, 2);
        A.poly(ctx, [[-4, -16], [24, -36], [52, -16]], { fill: '#c8553d', seed: 61, sharp: true });
        A.ellipse(ctx, 24, 32, 21, 11, { fill: '#a8a39b', seed: 62 });
        A.ellipse(ctx, 24, 29, 14, 6, { fill: '#3d6f8a', seed: 63 });
        A.line(ctx, [[24, -16], [24, 8]], { lw: 1.5, seed: 6 });
        A.rect(ctx, 19, 6, 10, 9, { fill: '#9a6a3a', r: 2, seed: 64, lw: 2 });
      },
    },
    // restaurant interior
    counter: {
      px: 2, pt: 10,
      draw(ctx, o) {
        A.rect(ctx, 0, 6, 48, 40, { fill: '#c08a55', r: 3, seed: 71 + o.x });
        A.rect(ctx, -1, -2, 50, 12, { fill: '#e8d9bf', r: 3, seed: 72 + o.x });
      },
    },
    stove: {
      px: 2, pt: 10,
      draw(ctx) {
        A.rect(ctx, 0, 6, 48, 40, { fill: '#5d5a5a', r: 3, seed: 81 });
        A.rect(ctx, 8, 18, 32, 20, { fill: '#3b3838', r: 3, seed: 82, stroke: '#2a2626' });
        A.rect(ctx, 12, 22, 24, 10, { fill: '#e89a4a', r: 2, seed: 83, stroke: null });
        A.rect(ctx, -1, -2, 50, 12, { fill: '#7a7676', r: 3, seed: 84 });
        A.ellipse(ctx, 14, 3, 7, 3, { fill: '#3b3838', seed: 85, lw: 2 });
        A.ellipse(ctx, 34, 3, 7, 3, { fill: '#3b3838', seed: 86, lw: 2 });
        A.ellipse(ctx, 24, -6, 11, 6, { fill: '#9aa6ad', seed: 87 });
      },
    },
    fridge: {
      px: 2, pt: 34,
      draw(ctx) {
        A.rect(ctx, 2, -30, 44, 76, { fill: '#e6f1f4', r: 8, seed: 91 });
        A.line(ctx, [[4, -2], [44, -2]], { lw: 2, seed: 1 });
        A.line(ctx, [[38, -22], [38, -10]], { lw: 3, seed: 2 });
        A.line(ctx, [[38, 6], [38, 24]], { lw: 3, seed: 3 });
        A.dot(ctx, 12, -20, 3, '#e2434b'); A.dot(ctx, 20, -16, 3, '#f3cd3a');
      },
    },
    mill: {
      px: 2, pt: 22,
      draw(ctx) {
        OBJ.counter.draw(ctx, { x: 9 });
        A.ellipse(ctx, 24, 2, 17, 7, { fill: '#9b968e', seed: 101 });
        A.ellipse(ctx, 24, -5, 15, 6, { fill: '#b8b3aa', seed: 102 });
        A.stick(ctx, [[34, -6], [36, -18]], '#8a5a33', 3, 4);
        A.ellipse(ctx, 24, -6, 3, 1.5, { fill: '#e2c068', stroke: null });
      },
    },
    book: {
      px: 2, pt: 16,
      draw(ctx) {
        OBJ.counter.draw(ctx, { x: 7 });
        A.poly(ctx, [[6, -10], [24, -6], [24, 6], [6, 2]], { fill: '#fffaf0', seed: 111, sharp: true, lw: 2 });
        A.poly(ctx, [[24, -6], [42, -10], [42, 2], [24, 6]], { fill: '#fffaf0', seed: 112, sharp: true, lw: 2 });
        A.line(ctx, [[10, -4], [20, -2]], { stroke: '#b5a58c', lw: 1.5, seed: 3 });
        A.line(ctx, [[28, -2], [38, -4]], { stroke: '#b5a58c', lw: 1.5, seed: 4 });
        A.line(ctx, [[6, 4], [24, 8], [42, 4]], { stroke: '#b5453a', lw: 3, seed: 5 });
      },
    },
    board: {
      px: 4, pt: 30,
      draw(ctx) {
        A.stick(ctx, [[10, 44], [14, -10]], '#9a6a3a', 3, 1);
        A.stick(ctx, [[38, 44], [34, -10]], '#9a6a3a', 3, 2);
        A.rect(ctx, 2, -26, 44, 38, { fill: '#2f4a3a', r: 4, seed: 121, lw: 3.5, stroke: '#7a5235' });
        signText(ctx, 'MENU', 24, -15, 15, '#fff');
        A.line(ctx, [[10, -4], [38, -4]], { stroke: '#e8e2d0', lw: 1.5, seed: 2 });
        A.line(ctx, [[10, 3], [32, 3]], { stroke: '#e8e2d0', lw: 1.5, seed: 4 });
      },
    },
    plant: {
      px: 6, pt: 26,
      draw(ctx) {
        A.shadow(ctx, 24, 44, 14, 4);
        A.cloud(ctx, [[16, 4, 11, 13], [32, 4, 11, 13], [24, -10, 10, 13]], ['#5c9e3f', '#78b850'], 131);
        A.poly(ctx, [[12, 18], [36, 18], [32, 42], [16, 42]], { fill: '#c8673d', seed: 132 });
      },
    },
    table: {
      px: 6, pt: 10,
      draw(ctx) {
        A.shadow(ctx, 24, 42, 20, 5);
        A.stick(ctx, [[24, 26], [24, 42]], '#8a5a33', 4, 1);
        A.ellipse(ctx, 24, 22, 23, 15, { fill: '#f7f3ea', seed: 141 });
        A.ellipse(ctx, 24, 22, 17, 10, { fill: null, stroke: '#d9534f', lw: 2, seed: 142 });
        A.rect(ctx, 21, 8, 6, 10, { fill: '#a8d8ea', r: 2, seed: 143, lw: 2 });
        A.dot(ctx, 24, 6, 3.5, '#f7b6c8');
      },
    },
    chair: {
      px: 4, pt: 18, variant: o => o.face,
      draw(ctx, o, season, face) {
        const back = face === 'left' ? 34 : 8;
        A.rect(ctx, 10, 20, 28, 18, { fill: '#b07b43', r: 4, seed: 151 });
        A.stick(ctx, [[14, 38], [14, 46]], '#8a5a33', 2.5, 2);
        A.stick(ctx, [[34, 38], [34, 46]], '#8a5a33', 2.5, 3);
        A.rect(ctx, back, -6, 7, 40, { fill: '#9a6a3a', r: 3, seed: 152 });
      },
    },
  };
  A.OBJ = OBJ;
  A.objSprite = function (o, season) {
    const d = OBJ[o.type];
    if (!d) return null;
    const v = d.variant ? d.variant(o) : '';
    const key = 'obj_' + o.type + '_' + (d.seasonal ? season : '') + '_' + v;
    return A.sprite(key, o.w * T + d.px * 2, o.h * T + d.pt, d.px, d.pt, ctx => {
      ctx.translate(d.px, d.pt);
      d.draw(ctx, o, season, v);
    });
  };

  // ---------- ground layer (cached per map + season) ----------
  const GRASS = ['#8cc56b', '#79b85a', '#c7b161', '#eef3f5'];
  const GRASS_D = ['#6fae52', '#5f9f45', '#a8913f', '#c9d7de'];
  A.renderGround = function (m, season) {
    if (m.id !== 'farm' && m.id !== 'rest') return A.renderGround2(m, season);
    const c = document.createElement('canvas');
    const RS = 2;
    c.width = m.w * T * RS; c.height = m.h * T * RS;
    const ctx = c.getContext('2d');
    ctx.scale(RS, RS); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (m.id === 'farm') {
      ctx.fillStyle = GRASS[season];
      ctx.fillRect(0, 0, m.w * T, m.h * T);
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        const R = A.rng(x * 7349 + y * 1931 + 11), g = m.ground[y * m.w + x], px = x * T, py = y * T;
        if (g === 'grass') {
          for (let i = 0; i < 2; i++) {
            const tx = px + 6 + R() * 36, ty = py + 10 + R() * 32;
            A.line(ctx, [[tx - 3, ty - 5], [tx, ty], [tx + 3, ty - 6]], { stroke: GRASS_D[season], lw: 2, seed: x * 31 + y + i, j: .5 });
          }
          const r = R();
          if (season === 0 && r < .1) {
            const fx = px + 10 + R() * 28, fy = py + 10 + R() * 28, fc = ['#f7b6c8', '#fff3a6', '#ffffff'][Math.floor(R() * 3)];
            for (let k = 0; k < 5; k++) A.dot(ctx, fx + Math.cos(k * 1.256) * 3, fy + Math.sin(k * 1.256) * 3, 2.2, fc);
            A.dot(ctx, fx, fy, 1.6, '#f2a93b');
          } else if (season === 2 && r < .18) {
            A.ellipse(ctx, px + 10 + R() * 28, py + 10 + R() * 28, 3.5, 2, { fill: ['#d9652b', '#e8a13a', '#b8432a'][Math.floor(R() * 3)], stroke: null, rot: R() * 3 });
          }
        }
      }
      // paths
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        if (m.ground[y * m.w + x] !== 'path') continue;
        A.rect(ctx, x * T - 3, y * T - 3, T + 6, T + 6, { fill: season === 3 ? '#e3d8c6' : '#dcc08f', stroke: null, r: 12, j: 2.5, seed: x * 13 + y });
      }
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        if (m.ground[y * m.w + x] !== 'path') continue;
        const R = A.rng(x * 911 + y * 37);
        for (let i = 0; i < 2; i++) A.ellipse(ctx, x * T + 8 + R() * 32, y * T + 8 + R() * 32, 2.5, 1.8, { fill: '#b89a6c', stroke: null, seed: i });
      }
      // pond
      const p = m.pond;
      A.ellipse(ctx, p.x * T, p.y * T, p.rx * T + 8, p.ry * T + 8, { fill: season === 3 ? '#e6e0d2' : '#d9c38e', stroke: null, seed: 5, j: .04, n: 22 });
      A.ellipse(ctx, p.x * T, p.y * T, p.rx * T, p.ry * T, { fill: season === 3 ? '#bfe0ee' : '#5fa8d3', seed: 6, j: .04, n: 22, lw: 3 });
      A.ellipse(ctx, p.x * T - 10, p.y * T - 8, p.rx * T * .6, p.ry * T * .5, { fill: season === 3 ? '#d6edf6' : '#79bde0', stroke: null, seed: 7, n: 18 });
      if (season !== 3) {
        A.ellipse(ctx, p.x * T + 40, p.y * T + 30, 12, 6, { fill: '#5c9e3f', seed: 8, lw: 2 });
        A.dot(ctx, p.x * T + 44, p.y * T + 28, 3, '#f7b6c8');
      }
    } else {
      // restaurant interior
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        const g = m.ground[y * m.w + x], px = x * T, py = y * T;
        if (g === 'floor' || g === 'door') {
          ctx.fillStyle = (x + y) % 2 ? '#d7a466' : '#d39f60';
          ctx.fillRect(px, py, T, T);
          ctx.strokeStyle = '#b9874f'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(px, py + 16); ctx.lineTo(px + T, py + 16); ctx.moveTo(px, py + 32); ctx.lineTo(px + T, py + 32); ctx.stroke();
          const off = (y * 17 + x * 11) % 40;
          ctx.beginPath(); ctx.moveTo(px + off, py); ctx.lineTo(px + off, py + 16); ctx.stroke();
        }
      }
      A.ellipse(ctx, 8.5 * T, 6.9 * T, 6.3 * T, 3.3 * T, { fill: '#c9694a', seed: 9, j: .03, n: 24 });
      A.ellipse(ctx, 8.5 * T, 6.9 * T, 5.8 * T, 2.9 * T, { fill: null, stroke: '#f2c14e', lw: 3, seed: 10, j: .03, n: 24 });
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        const g = m.ground[y * m.w + x], px = x * T, py = y * T;
        if (g === 'wall') {
          if (y === 0 && x > 0 && x < m.w - 1) {
            ctx.fillStyle = '#f1d2a4'; ctx.fillRect(px, py, T, T);
            ctx.fillStyle = '#ebc28f';
            for (let k = 0; k < 4; k++) ctx.fillRect(px + 4 + k * 12, py, 5, T - 14);
            ctx.fillStyle = '#9c6b42'; ctx.fillRect(px, py + T - 14, T, 14);
            ctx.fillStyle = '#7a5235'; ctx.fillRect(px, py + T - 16, T, 3);
          } else {
            ctx.fillStyle = '#6f4b32'; ctx.fillRect(px, py, T, T);
            ctx.fillStyle = '#86603f'; ctx.fillRect(px, py, T, 6);
          }
        }
        if (g === 'door') A.rect(ctx, px + 4, py + 8, T - 8, T - 14, { fill: '#b5453a', r: 6, seed: 3 });
      }
      windowPane(ctx, 12 * T + 6, 4, 36, 26, 90);
      windowPane(ctx, 13 * T + 6, 4, 36, 26, 91);
    }
    return c;
  };

  // ---------- characters ----------
  A.person = function (ctx, x, y, o) {
    const p = o.pal, dir = o.dir || 'down', seed = p.seed || 1;
    const ph = o.moving ? o.t * 11 : 0, bob = o.moving ? Math.abs(Math.sin(ph)) * 2.2 : 0;
    A.shadow(ctx, x, y, 13, 5);
    if (!o.sit) {
      const l = o.moving ? Math.sin(ph) * 3 : 0;
      A.rect(ctx, x - 8, y - 14 - Math.max(0, l), 7, 13, { fill: p.pants, r: 3, seed, lw: 2 });
      A.rect(ctx, x + 1, y - 14 - Math.max(0, -l), 7, 13, { fill: p.pants, r: 3, seed: seed + 1, lw: 2 });
    }
    const by = y - 12 - bob - (o.sit ? 6 : 0);
    const sw = o.moving ? Math.sin(ph) * 3 : 0;
    if (dir === 'up') {
      A.ellipse(ctx, x + 12, by - 10 + sw, 4, 7, { fill: p.shirt, seed: seed + 3, lw: 2 });
      A.ellipse(ctx, x - 12, by - 10 - sw, 4, 7, { fill: p.shirt, seed: seed + 4, lw: 2 });
    }
    A.rect(ctx, x - 11, by - 20, 22, 21, { fill: p.shirt, r: 8, seed: seed + 2 });
    if (p.apron) A.rect(ctx, x - 7, by - 14, 14, 14, { fill: '#fff', r: 3, seed: seed + 9, lw: 2 });
    if (dir !== 'up') {
      if (dir !== 'left') A.ellipse(ctx, x + 12, by - 10 + sw, 4, 7, { fill: p.shirt, seed: seed + 3, lw: 2 });
      if (dir !== 'right') A.ellipse(ctx, x - 12, by - 10 - sw, 4, 7, { fill: p.shirt, seed: seed + 4, lw: 2 });
    }
    const hy = by - 30;
    A.ellipse(ctx, x, hy, 12.5, 12, { fill: p.skin, seed: seed + 5 });
    if (dir === 'up') A.hair(ctx, x, hy, dir, p, seed);
    else {
      A.hair(ctx, x, hy, dir, p, seed);
      const ex = dir === 'left' ? -5 : dir === 'right' ? 5 : 0;
      if (dir === 'down') {
        A.dot(ctx, x - 4.5, hy + 2, 1.9, INK); A.dot(ctx, x + 4.5, hy + 2, 1.9, INK);
        A.dot(ctx, x - 7, hy + 6, 2.2, 'rgba(240,120,120,.45)'); A.dot(ctx, x + 7, hy + 6, 2.2, 'rgba(240,120,120,.45)');
        if (o.mood === 'angry') A.line(ctx, [[x - 3, hy + 8], [x + 3, hy + 8]], { lw: 1.6, seed: 2 });
        else { ctx.beginPath(); ctx.arc(x, hy + 6, 3, .2, Math.PI - .2); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke(); }
      } else {
        A.dot(ctx, x + ex, hy + 2, 1.9, INK);
        A.dot(ctx, x + ex * 1.3, hy + 6, 2.2, 'rgba(240,120,120,.45)');
      }
    }
    if (A.extraHat && A.extraHat(ctx, x, hy, dir, p.hat, seed)) { /* drawn */ }
    else if (p.hat === 'straw') {
      A.ellipse(ctx, x, hy - 7, 19, 5.5, { fill: '#e8c66a', seed: seed + 7 });
      A.ellipse(ctx, x, hy - 12, 10, 7, { fill: '#e8c66a', seed: seed + 8 });
      A.line(ctx, [[x - 9, hy - 9], [x + 9, hy - 9]], { stroke: '#c8553d', lw: 3, seed: 3 });
    } else if (p.hat === 'cap' || p.hat === 'cap2') {
      const hc = p.hat === 'cap' ? '#3f5a91' : '#d9534f';
      A.ellipse(ctx, x, hy - 8, 12.5, 7, { fill: hc, seed: seed + 7 });
      const bx = dir === 'left' ? -10 : dir === 'right' ? 10 : 0;
      if (dir !== 'up') A.ellipse(ctx, x + bx, hy - 3, dir === 'down' ? 11 : 7, 3, { fill: A.shade(hc, -.15), seed: seed + 8, lw: 2 });
    } else if (p.hat === 'bun') {
      A.ellipse(ctx, x, hy - 15, 6, 5, { fill: p.hair, seed: seed + 7, lw: 2 });
    } else if (p.hat === 'chef') {
      A.rect(ctx, x - 9, hy - 18, 18, 9, { fill: '#fff', r: 2, seed: seed + 7, lw: 2 });
      A.cloud(ctx, [[x - 6, hy - 22, 7, 6], [x + 6, hy - 22, 7, 6], [x, hy - 26, 7, 6]], ['#fff'], seed);
    }
  };

  // ---------- sprinklers ----------
  A.sprinklerIcon = function (ctx, id) {
    const q = id === 'qsprinkler', metal = q ? '#e3b04b' : '#b3b6b0';
    A.ellipse(ctx, 20, 30, 14, 6, { fill: A.shade(metal, -.2), seed: 3 });
    A.rect(ctx, 16, 14, 8, 16, { fill: metal, r: 2, seed: 4 });
    A.ellipse(ctx, 20, 13, 9, 4, { fill: metal, seed: 5 });
    A.dot(ctx, 20, 12, 2, '#5fa8d3');
    if (q) [[8, 8], [32, 8], [6, 18], [34, 18]].forEach(p => A.dot(ctx, p[0], p[1], 1.8, '#8fd0f0'));
  };
  A.sprinklerSprite = function (id) {
    return A.sprite('spr_' + id, T, T + 10, 0, 10, ctx => {
      ctx.translate(4, 10);
      A.shadow(ctx, 20, 34, 15, 5);
      A.sprinklerIcon(ctx, id);
    });
  };

  // ---------- animals ----------
  A.animal = function (ctx, x, y, kind, o) {
    const flip = o.dir === 'left' ? -1 : 1, bob = o.moving ? Math.abs(Math.sin(o.t * 9)) * 1.5 : 0, seed = o.seed || 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1);
    if (kind === 'chicken') {
      A.shadow(ctx, 0, 0, 11, 4);
      A.line(ctx, [[-3, -6], [-3, 0]], { stroke: '#e3a21a', lw: 2, seed });
      A.line(ctx, [[3, -6], [3, 0]], { stroke: '#e3a21a', lw: 2, seed: seed + 1 });
      A.ellipse(ctx, -1, -14 - bob, 11, 9, { fill: o.col || '#fbfbf6', seed });
      A.poly(ctx, [[-12, -18 - bob], [-17, -24 - bob], [-14, -12 - bob]], { fill: o.col || '#fbfbf6', seed: seed + 2, lw: 2 });
      A.ellipse(ctx, 8, -24 - bob, 6, 6, { fill: o.col || '#fbfbf6', seed: seed + 3 });
      A.poly(ctx, [[6, -30 - bob], [9, -33 - bob], [11, -29 - bob]], { fill: '#e2434b', seed: seed + 4, lw: 1.5 });
      A.poly(ctx, [[13, -25 - bob], [18, -23 - bob], [13, -21 - bob]], { fill: '#f2a93b', seed: seed + 5, lw: 1.5, sharp: true });
      A.dot(ctx, 10, -25 - bob, 1.4, INK);
      A.ellipse(ctx, -3, -13 - bob, 5, 3, { fill: A.shade(o.col || '#fbfbf6', -.08), seed: seed + 6, lw: 1.5 });
    } else {
      A.shadow(ctx, 0, 0, 22, 6);
      const lg = o.moving ? Math.sin(o.t * 9) * 2 : 0;
      [[-14, lg], [-7, -lg], [8, lg], [15, -lg]].forEach(([lx, d], i) => A.rect(ctx, lx - 3, -14 + d, 6, 14 - d, { fill: '#f3ede2', r: 2, seed: seed + i, lw: 2 }));
      A.rect(ctx, -22, -34 - bob, 42, 24, { fill: '#f7f2e8', r: 11, seed });
      A.ellipse(ctx, -8, -26 - bob, 7, 5, { fill: '#5a4636', stroke: null, seed: seed + 5 });
      A.ellipse(ctx, 8, -30 - bob, 5, 4, { fill: '#5a4636', stroke: null, seed: seed + 6 });
      A.line(ctx, [[-22, -28 - bob], [-27, -18 - bob]], { lw: 2, seed: seed + 7 });
      A.ellipse(ctx, 22, -36 - bob, 10, 9, { fill: '#f7f2e8', seed: seed + 8 });
      A.ellipse(ctx, 28, -32 - bob, 6, 5, { fill: '#f2b5b5', seed: seed + 9, lw: 2 });
      A.ellipse(ctx, 17, -45 - bob, 5, 2.5, { fill: '#5a4636', seed: seed + 10, lw: 1.5, rot: -.5 });
      A.ellipse(ctx, 27, -45 - bob, 2, 4, { fill: '#e8dcc0', seed: seed + 11, lw: 1.5 });
      A.dot(ctx, 22, -38 - bob, 1.6, INK);
      A.rect(ctx, 16, -24 - bob, 6, 5, { fill: '#e3b04b', r: 2, seed: seed + 12, lw: 1.5 });
    }
    ctx.restore();
  };

  // ---------- extra objects ----------
  Object.assign(OBJ, {
    coop: {
      px: 8, pt: 40, seasonal: true,
      draw(ctx, o, season) {
        A.shadow(ctx, 72, 94, 72, 8);
        A.rect(ctx, 8, 30, 128, 64, { fill: '#e8c79a', r: 5, seed: 201 });
        for (let x = 24; x < 130; x += 16) A.line(ctx, [[x, 34], [x, 90]], { stroke: 'rgba(58,42,34,.2)', lw: 2, seed: x });
        A.poly(ctx, [[-4, 38], [72, -24], [148, 38]], { fill: '#b5453a', seed: 202, sharp: true, j: 1.5 });
        if (season === 3) A.poly(ctx, [[20, 18], [72, -22], [124, 18], [96, 10], [72, 16], [48, 10]], { fill: '#f4f8fa', stroke: null, seed: 203 });
        A.rect(ctx, 56, 52, 32, 42, { fill: '#8a5a33', r: 14, seed: 204 });
        A.rect(ctx, 64, 60, 16, 12, { fill: '#3a2a22', r: 6, seed: 205, stroke: null });
        windowPane(ctx, 18, 48, 26, 22, 206);
        windowPane(ctx, 100, 48, 26, 22, 207);
        A.poly(ctx, [[86, 94], [104, 70], [108, 74], [92, 96]], { fill: '#b07b43', seed: 208, lw: 2 });
      },
    },
    barn: {
      px: 8, pt: 60, seasonal: true,
      draw(ctx, o, season) {
        A.shadow(ctx, 96, 142, 96, 10);
        A.rect(ctx, 6, 40, 180, 102, { fill: '#c0503d', r: 5, seed: 211 });
        for (let x = 22; x < 180; x += 18) A.line(ctx, [[x, 46], [x, 138]], { stroke: 'rgba(58,42,34,.18)', lw: 2, seed: x });
        A.poly(ctx, [[-6, 50], [20, -6], [96, -40], [172, -6], [198, 50]], { fill: '#5d4a3a', seed: 212, sharp: true, j: 1.5 });
        if (season === 3) A.poly(ctx, [[20, -6], [96, -40], [172, -6], [150, -2], [96, -26], [42, -2]], { fill: '#f4f8fa', stroke: null, seed: 213 });
        A.rect(ctx, 76, 4, 40, 30, { fill: '#f7f2e8', r: 4, seed: 214 });
        A.line(ctx, [[96, 6], [96, 32]], { lw: 2, seed: 1 });
        A.rect(ctx, 60, 76, 72, 66, { fill: '#f7f2e8', r: 4, seed: 215 });
        A.line(ctx, [[62, 78], [130, 140]], { stroke: '#c0503d', lw: 5, seed: 2 });
        A.line(ctx, [[130, 78], [62, 140]], { stroke: '#c0503d', lw: 5, seed: 3 });
        A.line(ctx, [[96, 78], [96, 140]], { lw: 2.5, seed: 4 });
      },
    },
    fence: {
      px: 4, pt: 10, seasonal: true, variant: o => o.ori,
      draw(ctx, o, season, ori) {
        const wood = '#c49a62';
        const corner = ori.length === 2;
        if (ori === 'h' || corner) {
          const x0 = corner ? (ori[1] === 'l' ? 24 : -2) : -2, w = corner ? 26 : 52;
          A.rect(ctx, x0, 12, w, 6, { fill: wood, r: 2, seed: 221, lw: 2 });
          A.rect(ctx, x0, 24, w, 6, { fill: wood, r: 2, seed: 222, lw: 2 });
        }
        if (ori === 'v' || corner) {
          const y0 = corner ? (ori[0] === 't' ? 20 : -4) : -4, h = corner ? 28 : 52;
          A.rect(ctx, 21, y0, 6, h, { fill: wood, r: 2, seed: 223, lw: 2 });
        }
        A.rect(ctx, 18, 2, 12, 34, { fill: '#b08452', r: 3, seed: 224 });
        if (season === 3) A.ellipse(ctx, 24, 2, 7, 3, { fill: '#f4f8fa', seed: 225, lw: 1.5 });
      },
    },
    plot: {
      px: 4, pt: 20,
      draw(ctx) {
        A.stick(ctx, [[24, 46], [24, 10]], '#9a6a3a', 3, 1);
        A.rect(ctx, 4, -12, 40, 26, { fill: '#fff6e3', r: 4, seed: 231 });
        signText(ctx, 'BUILD', 24, 1, 13, '#b5453a');
      },
    },
    notice: {
      px: 6, pt: 34,
      draw(ctx) {
        A.shadow(ctx, 24, 44, 20, 5);
        A.stick(ctx, [[8, 44], [8, -10]], '#8a5a33', 3, 1);
        A.stick(ctx, [[40, 44], [40, -10]], '#8a5a33', 3, 2);
        A.rect(ctx, -2, -28, 52, 44, { fill: '#b07b43', r: 4, seed: 241 });
        A.rect(ctx, 4, -22, 18, 16, { fill: '#fffaf0', r: 1, seed: 242, lw: 1.8 });
        A.rect(ctx, 26, -20, 18, 20, { fill: '#fff3c4', r: 1, seed: 243, lw: 1.8 });
        A.rect(ctx, 6, -3, 16, 14, { fill: '#e8f4ff', r: 1, seed: 244, lw: 1.8 });
        A.dot(ctx, 13, -21, 2, '#e2434b'); A.dot(ctx, 35, -19, 2, '#3f5a91'); A.dot(ctx, 14, -2, 2, '#5c9e3f');
      },
    },
    painting: {
      px: 2, pt: 0, variant: o => o.v,
      draw(ctx, o, season, v) {
        const sky = ['#a8d8ea', '#f7c59f', '#cde8b5'][v];
        A.rect(ctx, 8, 4, 32, 26, { fill: '#b07b43', r: 2, seed: 251 + v });
        A.rect(ctx, 12, 8, 24, 18, { fill: sky, r: 1, seed: 254 + v, lw: 1.5 });
        if (v === 0) A.ellipse(ctx, 24, 22, 10, 5, { fill: '#5c9e3f', seed: 257, lw: 1.5 });
        if (v === 1) A.produce(ctx, 'pumpkin', 24, 18, .45);
        if (v === 2) A.dish(ctx, G.cook.recipes.pizza, 24, 17, .45);
      },
    },
    lamp: {
      px: 4, pt: 40,
      draw(ctx) {
        A.shadow(ctx, 24, 44, 10, 3);
        A.stick(ctx, [[24, 44], [24, -8]], '#5a4636', 2.5, 1);
        A.poly(ctx, [[12, -6], [36, -6], [30, -26], [18, -26]], { fill: '#f2c14e', seed: 261 });
        A.dot(ctx, 24, -2, 5, 'rgba(255,230,150,.6)');
      },
    },
  });

  // villager portrait for dialogue
  A.portrait = function (vid) {
    const v = G.VILLAGERS[vid], c = document.createElement('canvas');
    c.width = c.height = 160;
    const x = c.getContext('2d');
    x.scale(2, 2); x.lineCap = 'round'; x.lineJoin = 'round';
    x.translate(40, 112); x.scale(1.6, 1.6); x.translate(-40, -112);
    A.person(x, 40, 112, { pal: Object.assign({ seed: A.hash(vid) % 100 }, v.pal), dir: 'down', t: 0 });
    return c.toDataURL();
  };
})();
