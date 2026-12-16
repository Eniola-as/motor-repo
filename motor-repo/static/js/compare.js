// Compare: two or three cars side by side. Rows that differ are marked,
// and the best value in a row (cheapest, newest, fewest km) is picked out.
(function () {
  const L = AM.lot, S = AM.data().settings;
  const $ = id => document.getElementById(id);
  const fromUrl = (new URLSearchParams(location.search).get('cars') || '').split(',').filter(s => L.bySlug[s]);
  let list = (fromUrl.length ? fromUrl : L.compare()).slice(0, 3);
  if (fromUrl.length) L.setCompare(list);

  const km = c => +String(c.km).replace(/\D/g, '');
  const ROWS = [
    ['Price', c => AM.naira(c.price), 'low', c => c.price || null],
    ['Year', c => c.year, 'high', c => c.year],
    ['Condition', c => c.cond],
    ['Mileage', c => c.km, 'low', c => km(c)],
    ['Engine', c => c.engine],
    ['Transmission', c => c.trans],
    ['Fuel', c => c.fuel],
    ['Colours', c => c.colours.map(o => o.colour).join(', ')],
    ['Trim', c => c.trim || '—']
  ];
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

  function draw() {
    const cars = list.map(s => L.bySlug[s]);
    $('cmpEmpty').hidden = cars.length >= 2;
    $('cmpWrap').hidden = cars.length < 2;
    document.querySelector('.onlyDiff').hidden = cars.length < 2;
    if (cars.length < 2) { $('cmpWrap').innerHTML = ''; return; }
    // the page takes the colour of the first car
    AM.apply(cars[0].colours[0]);
    history.replaceState(null, '', `?cars=${list.join(',')}`);

    const head = cars.map(c => {
      const o = c.colours[0];
      const wa = AM.wa(S.phone_wa, c, '');
      return `<th scope="col" style="--c-bg:${o.bg};--c-on:${o.on};--c-yr:${o.yr}">` +
        `<button type="button" class="cmpX" data-x="${c.slug}" aria-label="Remove ${esc(c.make + ' ' + c.model)}">×</button>` +
        `<a class="cmpCar" href="/cars/${c.slug}/"><span class="y">${c.year}</span>` +
        `<img src="/img/cars/${o.img}.webp" alt="" style="view-transition-name:car-${c.slug}">` +
        `<strong>${esc(c.make)} ${esc(c.model)}</strong></a>` +
        `<a class="btn wa sm" href="${esc(wa)}" rel="noopener">Ask about it</a></th>`;
    }).join('');

    const body = ROWS.map(([label, show, best, val]) => {
      const texts = cars.map(c => String(show(c)));
      const differs = new Set(texts).size > 1;
      let win = -1;
      if (best && differs) {
        const vals = cars.map(val);
        const ok = vals.filter(v => v !== null);
        if (ok.length) {
          const target = best === 'low' ? Math.min(...ok) : Math.max(...ok);
          if (vals.filter(v => v === target).length === 1) win = vals.indexOf(target);
        }
      }
      const cells = texts.map((t, i) => `<td${i === win ? ' class="best"' : ''}>${esc(t)}${i === win ? '<small>Best</small>' : ''}</td>`).join('');
      return `<tr class="${differs ? 'diff' : 'same'}"><th scope="row">${label}${differs ? '<span class="dmark" title="Different">•</span>' : ''}</th>${cells}</tr>`;
    }).join('');

    $('cmpWrap').innerHTML = `<table class="cmp cols${cars.length}"><thead><tr><td></td>${head}</tr></thead><tbody>${body}</tbody></table>`;
    $('cmpWrap').querySelectorAll('.cmpX').forEach(b => b.addEventListener('click', () => {
      list = list.filter(s => s !== b.dataset.x);
      L.setCompare(list);
      draw();
    }));
    $('cmpWrap').querySelectorAll('.cmpCar img').forEach((im, i) =>
      im.animate([{ opacity: 0, transform: 'translateX(40%)' }, { opacity: 1, transform: 'none' }],
        { duration: 700, delay: i * 110, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }));
  }

  $('onlyDiff').addEventListener('change', e => $('cmpWrap').classList.toggle('only', e.target.checked));
  draw();
})();
