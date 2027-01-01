'use strict';
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// --- phone menu
{
  const burger = $('#burger'), drawer = $('#drawer');
  const set = open => {
    drawer.hidden = !open;
    burger.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => set(drawer.hidden));
  drawer.addEventListener('click', e => (e.target === drawer || e.target.closest('a')) && set(false));
  addEventListener('keydown', e => e.key === 'Escape' && set(false));
  matchMedia('(min-width: 600px)').addEventListener('change', () => set(false));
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

// --- name colors and tags, with the real items and prices from the server
if (typeof COSMETICS !== 'undefined') {
  const { colors, tags, ranks } = COSMETICS;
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
  // The sign, pixel by pixel as Minecraft draws it
  const sign = it => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS(svg.namespaceURI, 'path');
    svg.setAttribute('viewBox', `0 0 ${it.pixels[0].length} ${it.pixels.length}`);
    svg.setAttribute('class', 'sign');
    svg.style.setProperty('--h', it.h);
    svg.style.setProperty('--drop', it.drop);
    path.setAttribute('fill', it.colors[0]);
    path.setAttribute('d', it.pixels.flatMap((row, y) => [...row].map((c, x) => c === '#' ? `M${x} ${y}h1v1h-1z` : '')).join(''));
    svg.append(path);
    return svg;
  };
  // Same look as in the game: the rank in brackets of its own color, the name, then the tag
  const full = (name, color, rank, tag) => [...(rank ? [...paint(`[${rank.name}]`, rank.colors), ' '] : []),
    ...paint(name, color ? color.colors : ['#ffffff']), ...(tag ? [sign(tag)] : [])];
  all('[data-look]').forEach(el => {
    const [c, r, t] = el.dataset.look.split(',');
    el.replaceChildren(...full(el.textContent, colors[c], ranks[r], tags[t]));
  });
  if ($('#preview')) {
    const pick = { color: 'sky', tag: 'note' };
    const draw = () => {
      const color = colors[pick.color], tag = tags[pick.tag];
      $('#preview').replaceChildren(...full($('#name').value.trim() || 'Steve', color, ranks.regular, tag), grey(' \u00bb '), 'Hello Cubora!');
      const sum = [color, tag].reduce((n, it) => n + (it?.price || 0), 0);
      $('#total').textContent = sum ? `$${sum.toFixed(2)}` : 'Free';
      all('.chips button').forEach(b => b.setAttribute('aria-pressed', pick[b.dataset.kind] === b.dataset.id));
    };
    const chips = (box, kind, items) => {
      for (const [id, it] of [['', { name: 'None', colors: ['#ffffff'] }], ...Object.entries(items).filter(([, it]) => it.price)]) {
        const b = Object.assign(document.createElement('button'), { type: 'button' });
        Object.assign(b.dataset, { kind, id });
        b.append(...(it.pixels ? [sign(it), id] : paint(it.name, it.colors)));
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

// --- gallery: slides, arrows, dots and swipe
if ($('#gallery')) {
  const track = $('#track'), dots = all('#dots button');
  const at = () => Math.round(track.scrollLeft / track.clientWidth);
  const go = n => track.scrollTo({ left: (n + dots.length) % dots.length * track.clientWidth, behavior: still ? 'auto' : 'smooth' });
  const mark = () => dots.forEach((d, i) => d.setAttribute('aria-current', i === at()));
  $('.arrow.l').addEventListener('click', () => go(at() - 1));
  $('.arrow.r').addEventListener('click', () => go(at() + 1));
  dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
  track.addEventListener('scroll', mark, { passive: true });
  mark();
}
