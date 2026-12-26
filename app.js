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
  drawer.addEventListener('click', e => e.target.closest('a') && set(false));
  addEventListener('keydown', e => e.key === 'Escape' && set(false));
  matchMedia('(min-width: 768px)').addEventListener('change', () => set(false));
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
  const bold = parts => { const b = document.createElement('b'); b.append(...parts); return b; };
  // Same look as in the game: a bold rank or tag in dark grey brackets, then the name
  const full = (name, color, tag) => [...(tag ? [...paint('[', ['#555555']), bold(paint(tag.name, tag.colors)), ...paint(']', ['#555555']), ' '] : []),
    ...paint(name, color ? color.colors : ['#ffffff'])];
  all('[data-look]').forEach(el => {
    const [c, t] = el.dataset.look.split(',');
    el.replaceChildren(...full(el.textContent, colors[c], tags[t] || ranks[t]));
  });
  if ($('#preview')) {
    const pick = { color: 'cubora', tag: 'explorer' };
    const usd = n => `$${n.toFixed(2)}`;
    const draw = () => {
      const color = colors[pick.color], tag = tags[pick.tag];
      $('#preview').replaceChildren(...full($('#name').value.trim() || 'Steve', color, tag), grey(': '), 'Hello Cubora!');
      const sum = (color?.price || 0) + (tag?.price || 0);
      const free = [color, tag].filter(it => it?.unlock).map(it => `${it.name}: ${it.unlock}`);
      $('#total').textContent = [...(sum ? [usd(sum)] : []), ...free].join(' + ') || 'The free look everyone starts with';
      all('.chips button').forEach(b => b.setAttribute('aria-pressed', pick[b.dataset.kind] === b.dataset.id));
    };
    const chips = (box, kind, items) => {
      for (const [id, it] of [['', { name: 'None', colors: ['#ffffff'] }], ...Object.entries(items)]) {
        const b = Object.assign(document.createElement('button'), { type: 'button' });
        Object.assign(b.dataset, { kind, id });
        b.append(...paint(it.name, it.colors));
        if (it.price) b.append(Object.assign(document.createElement('small'), { textContent: usd(it.price) }));
        if (it.unlock) b.append(Object.assign(document.createElement('small'), { textContent: it.unlock }));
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
