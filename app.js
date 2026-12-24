'use strict';
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// --- animated block logo
{
  const font = {
    C: ['.###.', '#...#', '#....', '#....', '#...#', '.###.'], U: ['#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    B: ['####.', '#...#', '####.', '#...#', '#...#', '####.'], O: ['.###.', '#...#', '#...#', '#...#', '#...#', '.###.'],
    R: ['####.', '#...#', '#...#', '####.', '#..#.', '#...#'], A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#'],
  };
  let face = '', light = '';
  [...'CUBORA'].forEach((ch, i) => font[ch].forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== '#') return;
    face += `M${i * 6 + x} ${y}h1.02v1.02h-1.02z`;
    if (y === 0 || font[ch][y - 1][x] !== '#') light += `M${i * 6 + x} ${y}h1.02v.25h-1.02z`;
  })));
  const depth = [.8, .6, .4, .2].map(d => `<path d="${face}" transform="translate(0 ${d})" fill="#0f2a66"/>`).join('');
  all('.logo').forEach(el => {
    el.innerHTML = `<svg viewBox="-.4 -.4 35.8 7.7" aria-hidden="true"><defs><linearGradient id="lg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="36" y2="0" spreadMethod="repeat">
      <stop offset="0" stop-color="#00d5ff"/><stop offset=".33" stop-color="#2e7dff"/><stop offset=".66" stop-color="#a05cff"/><stop offset="1" stop-color="#00d5ff"/>
      ${still ? '' : '<animateTransform attributeName="gradientTransform" type="translate" from="0" to="36" dur="7s" repeatCount="indefinite"/>'}
      </linearGradient></defs><path d="${face}" fill="#050a18" stroke="#050a18" stroke-width=".7" transform="translate(0 .4)"/>${depth}
      <path d="${face}" fill="url(#lg)"/><path d="${light}" fill="#fff" fill-opacity=".55"/></svg>`;
  });
}

// --- phone menu
{
  const burger = $('#burger'), drawer = $('#drawer');
  const set = open => {
    drawer.hidden = !open;
    burger.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => set(drawer.hidden));
  drawer.addEventListener('click', e => e.target.closest('a') && set(false));
  addEventListener('keydown', e => e.key === 'Escape' && set(false));
  matchMedia('(min-width: 881px)').addEventListener('change', () => set(false));
}

// --- copy buttons
{
  const toast = $('#toast');
  let timer;
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    let done = true;
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
    } catch {
      done = false;
    }
    toast.textContent = done ? `Copied ${b.dataset.copy}` : `Copy it by hand: ${b.dataset.copy}`;
    toast.classList.add('on');
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove('on'), 2400);
  });
}

// --- opening hours in the visitor's own time (Istanbul is UTC+3 all year)
if ($('#hours')) {
  const show = () => {
    const now = new Date();
    const at = h => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), h - 3));
    const time = d => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    const open = now >= at(15) && now < at(23);
    $('#dot').classList.toggle('off', !open);
    $('#hours').textContent = `26.3 - 26.4.1 \u2022 ${open ? `Open until ${time(at(23))}` : `Opens at ${time(at(15))}`}`;
  };
  show();
  setInterval(show, 30000);
}

// --- name colors and tags, with the real items and prices from the server
if (typeof COSMETICS !== 'undefined') {
  const { colors, tags } = COSMETICS;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const paint = (text, list) => {
    const chars = [...text];
    return chars.map((ch, i) => {
      const span = document.createElement('span');
      const p = list.length < 2 || chars.length < 2 ? 0 : i / (chars.length - 1) * (list.length - 1);
      const from = Math.max(0, Math.min(Math.floor(p), list.length - 2));
      const a = rgb(list[from]), b = rgb(list[from + 1] || list[from]);
      span.style.color = `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * (p - from)))})`;
      span.textContent = ch;
      return span;
    });
  };
  const grey = t => Object.assign(document.createElement('span'), { className: 'g', textContent: t });
  const full = (name, color, tag) => [...(tag ? [grey('['), ...paint(tag.name, tag.colors), grey('] ')] : []),
    ...paint(name, color ? color.colors : ['#ffffff'])];
  all('[data-look]').forEach(el => {
    const [c, t] = el.dataset.look.split(',');
    el.replaceChildren(...full(el.textContent, colors[c], tags[t]));
  });
  if ($('#preview')) {
    const pick = { color: 'cubora', tag: 'explorer' };
    const draw = () => {
      const color = colors[pick.color], tag = tags[pick.tag];
      $('#preview').replaceChildren(...full($('#name').value.trim() || 'Steve', color, tag), grey(': '), 'Hello Cubora!');
      const sum = (color?.price || 0) + (tag?.price || 0);
      $('#total').textContent = sum ? `$${sum.toLocaleString('en-US')} of in-game money` : 'The free look everyone starts with';
      all('.chips button').forEach(b => b.setAttribute('aria-pressed', pick[b.dataset.kind] === b.dataset.id));
    };
    const chips = (box, kind, items) => {
      for (const [id, it] of [['', { name: 'None', colors: ['#ffffff'] }], ...Object.entries(items)]) {
        const b = Object.assign(document.createElement('button'), { type: 'button' });
        Object.assign(b.dataset, { kind, id });
        b.append(...paint(it.name, it.colors));
        if (it.price) b.append(Object.assign(document.createElement('small'), { textContent: `$${it.price.toLocaleString('en-US')}` }));
        b.addEventListener('click', () => { pick[kind] = id; draw(); });
        box.append(b);
      }
    };
    chips($('#colors'), 'color', colors);
    chips($('#tags'), 'tag', tags);
    $('#name').addEventListener('input', draw);
    draw();
  }
}

// --- block landscapes, drawn here from code: hero background and gallery
if ($('[data-scene]')) {
  const N = 60, M = 22, S = N + 2 * M; // scenes are planned on 0..N, with M more blocks around them
  // top, left, right; light comes from the upper left
  const skin = {
    grass: ['#79b956', '#7d5535', '#5f3f27'], sand: ['#e3d19b', '#cdb97f', '#ab9862'], path: ['#c9ad74', '#7d5535', '#5f3f27'], stone: ['#a3a9b1', '#878d96', '#666c75'],
    snow: ['#f6fbff', '#d5e2ee', '#b3c3d3'], water: ['#4aa3e8', '#3a86cc', '#2c6cab'], leaf: ['#4f9a43', '#3b7c36', '#2b5f2b'], pine: ['#3f7f56', '#2d6142', '#214a33'],
    log: ['#a87b4c', '#77522e', '#583a20'], plank: ['#dfb877', '#cda364', '#a88148'], white: ['#f3ede0', '#ddd5c5', '#b8af9e'], glow: ['#fff1ae', '#ffdf73', '#ffc845'],
    red: ['#d9574a', '#bd4339', '#93312b'], blue: ['#5a86d6', '#4069b8', '#304f8f'], dark: ['#6d5a4c', '#54443a', '#40332b'], teal: ['#46b3a4', '#339284', '#266f65'],
    wool: ['#fbfbfb', '#dcdfe4', '#b9bfc8'], gold: ['#f6cf52', '#dcb035', '#b38b22'], brick: ['#b9bdc4', '#9a9fa8', '#787d87'], crop: ['#d9c04b', '#b59b32', '#8f7a26'],
    pink: ['#f2a0c4', '#d980a8', '#b3638a'],
  };
  const noise = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); };
  const wave = (x, y, s) => { // smooth value noise
    const X = Math.floor(x / s), Y = Math.floor(y / s), f = t => t * t * (3 - 2 * t), u = f(x / s - X), v = f(y / s - Y);
    const mix = (a, b, t) => a + (b - a) * t;
    return mix(mix(noise(X, Y), noise(X + 1, Y), u), mix(noise(X, Y + 1), noise(X + 1, Y + 1), u), v);
  };

  const key = (x, y, z = 0) => ((z + 8) * S + x + M) * S + y + M;
  const inside = (x, y) => x >= -M && y >= -M && x < N + M && y < N + M;
  const each = f => { for (let x = -M; x < N + M; x++) for (let y = -M; y < N + M; y++) f(x, y); };
  const world = () => {
    const blocks = new Map(), h = [], w = {
      put: (x, y, z, k) => inside(x, y) && blocks.set(key(x, y, z), [x, y, z, k]),
      has: (x, y, z) => inside(x, y) && blocks.has(key(x, y, z)),
      top: (x, y) => h[key(Math.max(-M, Math.min(N + M - 1, x)), Math.max(-M, Math.min(N + M - 1, y)), -8)],
      busy: new Set(), blocks,
      land(height, kind) {
        each((x, y) => { h[key(x, y, -8)] = height(x, y); });
        each((x, y) => {
          const z = w.top(x, y), low = Math.min(z, w.top(x + 1, y), w.top(x, y + 1)), k = kind(x, y, z);
          for (let d = z; d >= low - (x === N + M - 1 || y === N + M - 1 ? 7 : 0); d--) w.put(x, y, d, d === z ? k : k === 'grass' || k === 'path' ? 'path' : k);
        });
      },
      claim: (x, y, a, b, pad = 1) => { for (let i = -pad; i < a + pad; i++) for (let j = -pad; j < b + pad; j++) w.busy.add(key(x + i, y + j)); },
      free: (x, y, r) => { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (w.busy.has(key(x + i, y + j))) return false; return true; },
      tree(x, y, kind = 'leaf') {
        const g = w.top(x, y), t = 3 + Math.floor(noise(x, y) * 2);
        if (kind === 'pine') {
          for (let d = 0; d < 7; d++) { const r = d === 6 ? 0 : d % 2 ? 1 : d < 3 ? 2 : 1; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.abs(i) + Math.abs(j) <= r + (r > 1 ? 1 : 0)) w.put(x + i, y + j, g + 2 + d, 'pine'); }
          for (let z = 1; z < 3; z++) w.put(x, y, g + z, 'log');
          return;
        }
        for (let d = 0; d < 4; d++) { const r = d < 2 ? 2 : 1; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (!(Math.abs(i) === r && Math.abs(j) === r && noise(x + i + d, y + j) > .3)) w.put(x + i, y + j, g + t - 1 + d, kind); }
        for (let z = 1; z < t; z++) w.put(x, y, g + z, 'log');
      },
      forest(chance, kind) {
        each((x, y) => { if (noise(x * 1.7, y * 2.3) < chance(x, y) && w.free(x, y, 2)) { const k = kind(x, y); if (k) { w.tree(x, y, k); w.claim(x, y, 1, 1, 2); } } });
      },
      house(x, y, a, b, roof, wall = 'plank', tall = 4) {
        const g = w.top(x + (a >> 1), y + (b >> 1));
        for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) for (let z = -1; z <= tall; z++) {
          const ex = i === 0 || i === a - 1, ey = j === 0 || j === b - 1;
          if (!ex && !ey) continue;
          const mid = ey ? i : j, door = j === b - 1 && i === a >> 1 && z > 0 && z < 3;
          w.put(x + i, y + j, g + z, z < 1 ? 'stone' : ex && ey ? 'log' : door ? 'dark' : z === 2 && mid % 2 === 0 ? 'glow' : z === tall ? 'log' : wall);
        }
        for (let k = 0; k <= b >> 1; k++) for (let i = -1; i <= a; i++) for (let j = k - 1; j <= b - k; j++) w.put(x + i, y + j, g + tall + 1 + k, roof);
        w.claim(x, y, a, b, 2);
      },
      stall(x, y, color) {
        const g = w.top(x, y);
        for (const [i, j] of [[0, 0], [4, 0], [0, 3], [4, 3]]) for (let z = 1; z < 4; z++) w.put(x + i, y + j, g + z, 'log');
        for (let i = 0; i < 5; i++) { w.put(x + i, y + 3, g + 1, i % 2 ? 'gold' : 'plank'); for (let j = -1; j < 5; j++) w.put(x + i, y + j, g + (j > 2 ? 4 : 5), i % 2 ? 'wool' : color); }
        w.claim(x, y, 5, 4, 1);
      },
    };
    return w;
  };

  const scenes = {
    village() {
      const w = world(), river = x => 39 + Math.sin(x / 7) * 4;
      const road = (x, y) => Math.abs(y - 26 - Math.sin(x / 9) * 2) < 1.4 || (Math.abs(x - 30) < 1.4 && y > 6);
      const d = (x, y) => Math.abs(y - river(x));
      w.land((x, y) => d(x, y) < 3.6 ? -1 : Math.min(Math.round(wave(x, y, 13) * 3.2), Math.floor(d(x, y) - 3.6)), (x, y, z) => d(x, y) < 3.6 ? 'water' : d(x, y) < 4.8 ? 'sand' : road(x, y) ? 'path' : 'grass');
      for (let x = 28; x < 33; x++) for (let y = 30; y < 50; y++) if (d(x, y) < 5) { w.put(x, y, 1, 'plank'); if (x === 28 || x === 32) w.put(x, y, 2, 'log'); }
      each((x, y) => { if (road(x, y) || d(x, y) < 5) w.busy.add(key(x, y)); });
      w.house(18, 15, 8, 7, 'red'); w.house(35, 13, 9, 7, 'blue', 'white', 5); w.house(6, 14, 7, 7, 'dark', 'white'); w.house(49, 14, 7, 7, 'red', 'plank');
      w.house(17, 47, 8, 7, 'teal', 'white'); w.house(38, 49, 8, 7, 'red', 'plank'); w.house(20, 3, 7, 7, 'dark'); w.house(37, 2, 7, 6, 'teal', 'white'); w.house(4, 48, 7, 7, 'blue');
      w.house(-9, 13, 8, 7, 'teal', 'white'); w.house(62, 12, 8, 7, 'dark', 'white'); w.house(7, 2, 8, 7, 'blue', 'white', 5); w.house(50, 1, 8, 7, 'red'); w.house(18, -10, 8, 7, 'red', 'white'); w.house(36, -9, 8, 7, 'dark');
      w.house(54, 48, 8, 7, 'dark', 'white'); w.house(27, 60, 8, 7, 'blue', 'white'); w.house(8, 61, 8, 7, 'red'); w.house(45, 62, 8, 7, 'teal'); w.house(-10, 47, 8, 7, 'red', 'white'); w.house(66, 28, 7, 8, 'red', 'white');
      for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const z = w.top(8 + i, 30 + j); if (w.free(8 + i, 30 + j, 0)) w.put(8 + i, 30 + j, z + 1, j === 2 ? 'path' : 'crop'); }
      w.claim(8, 30, 8, 5);
      w.forest((x, y) => .1 * wave(x + 40, y, 9), (x, y) => noise(y, x) > .9 ? 'pink' : 'leaf');
      return w;
    },
    market() {
      const w = world(), r = (x, y) => Math.max(Math.abs(x - 30), Math.abs(y - 30));
      w.land((x, y) => r(x, y) < 20 ? 0 : Math.min(Math.round(wave(x, y, 11) * 4), r(x, y) - 19), (x, y) => r(x, y) < 20 || Math.abs(x - 30) < 2 || Math.abs(y - 30) < 2 ? ((x + y) % 7 === 0 || noise(x, y) > .82 ? 'stone' : 'brick') : 'grass');
      w.claim(29, -M, 3, S, 1); w.claim(-M, 29, S, 3, 1);
      const c = ['red', 'blue', 'teal', 'gold', 'pink'];
      let k = 0;
      for (const y of [14, 22, 35, 43]) for (const x of [13, 21, 34, 42]) w.stall(x, y, c[k++ % 5]);
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const e = Math.max(Math.abs(i), Math.abs(j)); if (Math.abs(i) + Math.abs(j) < 6) w.put(30 + i, 30 + j, 1, e === 3 || Math.abs(i) + Math.abs(j) === 5 ? 'white' : 'water'); }
      for (let z = 1; z < 6; z++) w.put(30, 30, z, z === 5 ? 'gold' : 'white');
      for (const [x, y] of [[12, 12], [47, 12], [12, 48], [47, 48], [27, 12], [33, 48]]) { for (let z = 1; z < 5; z++) w.put(x, y, z, 'log'); w.put(x, y, 5, 'glow'); }
      w.house(2, 12, 7, 7, 'dark', 'white'); w.house(51, 13, 7, 7, 'red'); w.house(13, 2, 8, 6, 'teal', 'white'); w.house(37, 1, 8, 7, 'blue'); w.house(2, 38, 7, 7, 'red'); w.house(15, 52, 8, 6, 'dark', 'white'); w.house(36, 53, 8, 7, 'red', 'white'); w.house(52, 37, 7, 7, 'teal');
      w.house(-10, 14, 8, 7, 'blue', 'white'); w.house(62, 15, 7, 7, 'dark'); w.house(17, -9, 8, 7, 'red'); w.house(35, -11, 8, 7, 'dark', 'white'); w.house(-11, 38, 8, 7, 'teal'); w.house(20, 63, 7, 7, 'blue'); w.house(63, 38, 7, 7, 'blue', 'white'); w.house(38, 64, 7, 7, 'teal', 'white');
      w.claim(10, 10, 40, 40, 0);
      w.forest(() => .06, () => 'leaf');
      return w;
    },
    mountain() {
      const w = world(), lake = (x, y) => Math.hypot((x - 40) / 1.25, y - 38) + wave(x, y, 6) * 4;
      const peak = (x, y) => Math.max(0, 19 - Math.hypot(x - 15, y - 17) * .95) + Math.max(0, 11 - Math.hypot(x - 33, y - 9) * .9);
      w.land((x, y) => lake(x, y) < 13 ? 0 : Math.min(Math.round(1 + wave(x, y, 10) * 4 + peak(x, y) * (.75 + wave(x, y, 5) * .5)), Math.floor(lake(x, y) - 12)), (x, y, z) => lake(x, y) < 13 ? 'water' : lake(x, y) < 14.2 ? 'sand' : z > 13 ? 'snow' : z > 7 ? 'stone' : 'grass');
      w.house(20, 45, 8, 7, 'dark', 'plank');
      for (let y = 40; y < 46; y++) for (let x = 27; x < 30; x++) w.put(x, y, 1, 'plank');
      w.claim(26, 38, 5, 9);
      each((x, y) => { if (lake(x, y) < 15.5) w.busy.add(key(x, y)); });
      w.forest((x, y) => .16 * wave(x, y + 20, 8), (x, y) => w.top(x, y) > 8 ? null : 'pine');
      return w;
    },
  };

  const cache = {};
  const draw = cv => {
    const W = cv.clientWidth, H = cv.clientHeight, hero = 'hero' in cv.dataset;
    if (!W || !H) return;
    const dpr = hero ? 1 : Math.min(devicePixelRatio || 1, 2), w = cache[cv.dataset.scene] ||= scenes[cv.dataset.scene]();
    cv.width = W * dpr;
    cv.height = H * dpr;
    const c = cv.getContext('2d'), u = (W / 2 + H) / S * 1.16, v = u * .5, up = u * 1.05;
    c.setTransform(dpr, 0, 0, dpr, W / 2 * dpr, (H / 2 - N * v + u * 1.5) * dpr);
    c.lineWidth = .7;
    const face = (color, a, b, d, e, f, g, h, i) => {
      c.fillStyle = c.strokeStyle = color;
      c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.lineTo(f, g); c.lineTo(h, i); c.closePath(); c.fill(); c.stroke();
    };
    const list = [...w.blocks.values()].sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]) || a[2] - b[2]);
    for (const [x, y, z, k] of list) {
      const X = (x - y) * u, Y = (x + y) * v - z * up, [t, l, r] = skin[k];
      const ox = X + W / 2, oy = Y + H / 2 - N * v + u * 1.5;
      if (ox < -u * 2 || ox > W + u * 2 || oy < -u * 2 || oy > H + u * 3) continue;
      if (!w.has(x, y, z + 1)) {
        face(t, X, Y - v, X + u, Y, X, Y + v, X - u, Y);
        const n = noise(x * 3.1, y * 5.3 + z);
        if (n > .62 && k !== 'glow') face(n > .82 ? 'rgb(255 255 255 / .1)' : 'rgb(0 0 0 / .06)', X, Y - v, X + u, Y, X, Y + v, X - u, Y);
        if (w.has(x - 1, y, z + 1) || w.has(x, y - 1, z + 1)) face('rgb(8 20 45 / .2)', X, Y - v, X + u, Y, X, Y + v, X - u, Y);
      }
      if (!w.has(x, y + 1, z)) face(l, X - u, Y, X, Y + v, X, Y + v + up, X - u, Y + up);
      if (!w.has(x + 1, y, z)) face(r, X + u, Y, X, Y + v, X, Y + v + up, X + u, Y + up);
    }
  };
  const sizes = new ResizeObserver(list => list.forEach(e => {
    const key = `${e.target.clientWidth}x${e.target.clientHeight}`;
    if (e.target.dataset.drawn !== key) { e.target.dataset.drawn = key; draw(e.target); }
  }));
  all('[data-scene]').forEach(cv => sizes.observe(cv));
}

// --- gallery arrows
if ($('#gallery')) {
  const shots = all('#gallery figure');
  let at = 0;
  const go = step => {
    shots[at].hidden = true;
    at = (at + step + shots.length) % shots.length;
    shots[at].hidden = false;
  };
  $('.arrow.l').addEventListener('click', () => go(-1));
  $('.arrow.r').addEventListener('click', () => go(1));
}
