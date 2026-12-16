// All cars page: filter by brand, condition, colour and price (pick as many as you like),
// sort, filters shown as chips you can tap off, a filter sheet on phones,
// and cards that slide to their new places instead of jumping.
(function () {
  const $ = id => document.getElementById(id);
  const grid = $('grid');
  const tiles = [...grid.querySelectorAll('.tile')];
  const home = tiles.slice();              // the featured order
  const groups = ['brand', 'cond', 'colour'];
  const st = { brand: [], cond: [], colour: [], price: '', sort: '' };
  const PRICE = { '0-20': 'Under ₦20m', '20-50': '₦20m to ₦50m', '50-': 'Over ₦50m', call: 'Call for price' };
  const SORT = { 'price-asc': 'Price, low to high', 'price-desc': 'Price, high to low', year: 'Newest first', km: 'Lowest mileage' };

  const priceOk = (p, band) => {
    p = +p;
    if (!band) return true;
    if (band === 'call') return p === 0;
    if (!p) return false;
    const [lo, hi] = band.split('-').map(Number);
    return p >= lo * 1e6 && (!hi || p < hi * 1e6);
  };
  const match = t => (!st.brand.length || st.brand.includes(t.dataset.brand))
    && (!st.cond.length || st.cond.includes(t.dataset.cond))
    && (!st.colour.length || t.dataset.colours.split('|').some(c => st.colour.includes(c)))
    && priceOk(t.dataset.price, st.price);

  const num = (t, k) => +t.dataset[k];
  const SORTERS = {
    'price-asc': (a, b) => (num(a, 'price') || 1e15) - (num(b, 'price') || 1e15),
    'price-desc': (a, b) => num(b, 'price') - num(a, 'price'),
    year: (a, b) => num(b, 'year') - num(a, 'year'),
    km: (a, b) => num(a, 'km') - num(b, 'km')
  };

  // FLIP: note where each visible card is, change the grid, then slide them from old to new places
  function run(animate = true) {
    const before = new Map();
    if (animate) tiles.forEach(t => { if (!t.hidden) before.set(t, t.getBoundingClientRect()); });

    const order = st.sort ? home.slice().sort(SORTERS[st.sort]) : home;
    order.forEach(t => grid.append(t));
    let n = 0;
    tiles.forEach(t => { const ok = match(t); t.hidden = !ok; if (ok) n++; });

    if (animate) tiles.forEach(t => {
      if (t.hidden) return;
      const a = before.get(t), b = t.getBoundingClientRect();
      if (a) {
        const dx = a.left - b.left, dy = a.top - b.top;
        if (dx || dy) t.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }],
          { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
      } else {
        t.animate([{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }],
          { duration: 380, delay: 120, easing: 'ease-out', fill: 'backwards' });
      }
    });

    $('count').textContent = n === 1 ? '1 car' : `${n} cars`;
    $('fshow').textContent = n === 1 ? 'Show 1 car' : `Show ${n} cars`;
    $('empty').hidden = n > 0;
    chips();
    save();
  }

  // the filters in use, as chips you can tap to remove
  function chips() {
    const box = $('applied');
    box.innerHTML = '';
    const add = (label, off) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'achip';
      b.setAttribute('aria-label', `Remove filter: ${label}`);
      b.textContent = label;
      const x = document.createElement('span'); x.textContent = '×'; x.setAttribute('aria-hidden', 'true');
      b.append(x);
      b.addEventListener('click', () => { off(); paint(); run(); });
      box.append(b);
    };
    groups.forEach(g => st[g].forEach(v => add(v, () => { st[g] = st[g].filter(x => x !== v); })));
    if (st.price) add(PRICE[st.price], () => { st.price = ''; });
    if (st.sort) add(SORT[st.sort], () => { st.sort = ''; });
    const used = groups.reduce((s, g) => s + st[g].length, 0) + (st.price ? 1 : 0) + (st.sort ? 1 : 0);
    if (used > 1) {
      const c = document.createElement('button');
      c.type = 'button'; c.className = 'aclear'; c.textContent = 'Clear all';
      c.addEventListener('click', clear);
      box.append(c);
    }
    $('fn').hidden = !used; $('fn').textContent = used;
  }

  // keep the controls showing the state
  function paint() {
    document.querySelectorAll('.chips[data-key]').forEach(box => {
      const k = box.dataset.key;
      box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(st[k].includes(b.dataset.v))));
    });
    $('price').value = st.price; $('sort').value = st.sort;
  }

  // the filters live in the address, so back works and a filtered list can be shared
  function save() {
    const q = new URLSearchParams();
    groups.forEach(g => { if (st[g].length) q.set(g, st[g].join(',')); });
    if (st.price) q.set('price', st.price);
    if (st.sort) q.set('sort', st.sort);
    const s = q.toString();
    history.replaceState(null, '', location.pathname + (s ? '?' + s : ''));
  }
  function load() {
    const q = new URLSearchParams(location.search);
    groups.forEach(g => { st[g] = (q.get(g) || '').split(',').filter(Boolean); });
    st.price = PRICE[q.get('price')] ? q.get('price') : '';
    st.sort = SORT[q.get('sort')] ? q.get('sort') : '';
  }

  function clear() {
    groups.forEach(g => { st[g] = []; });
    st.price = st.sort = '';
    paint(); run();
  }

  document.querySelectorAll('.chips[data-key] button').forEach(b => b.addEventListener('click', () => {
    const k = b.parentElement.dataset.key, v = b.dataset.v;
    st[k] = st[k].includes(v) ? st[k].filter(x => x !== v) : [...st[k], v];
    paint(); run();
  }));
  $('price').addEventListener('change', e => { st.price = e.target.value; run(); });
  $('sort').addEventListener('change', e => { st.sort = e.target.value; run(); });
  $('reset').addEventListener('click', clear);
  $('fclear').addEventListener('click', clear);

  // phones: the filters open as a sheet from the bottom; the bar with the button stays at the top
  const sheet = $('filters'), openBtn = $('fopen');
  const setOpen = on => {
    sheet.classList.toggle('open', on);
    document.body.classList.toggle('sheet-open', on);
    openBtn.setAttribute('aria-expanded', String(on));
    if (on) $('fclose').focus(); else openBtn.focus({ preventScroll: true });
  };
  openBtn.addEventListener('click', () => setOpen(true));
  $('fclose').addEventListener('click', () => setOpen(false));
  $('fshow').addEventListener('click', () => {
    setOpen(false);
    grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.classList.contains('open')) setOpen(false); });

  // the bar gets a shadow once it sticks
  const bar = $('fbar'), probe = document.createElement('div');
  bar.before(probe);
  new IntersectionObserver(([en]) => bar.classList.toggle('stuck', !en.isIntersecting)).observe(probe);

  load(); paint(); run(false);
})();
