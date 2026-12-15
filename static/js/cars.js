// All cars page: filter by brand, condition and price.
(function () {
  const $ = id => document.getElementById(id);
  const tiles = [...document.querySelectorAll('.grid .tile')];
  const state = { brand: '', cond: '', price: '' };

  const priceOk = (p, band) => {
    p = +p;
    if (!band) return true;
    if (band === 'call') return p === 0;
    if (!p) return false;
    const [lo, hi] = band.split('-').map(Number);
    return p >= lo * 1e6 && (!hi || p < hi * 1e6);
  };

  function run() {
    let n = 0;
    for (const t of tiles) {
      const ok = (!state.brand || t.dataset.brand === state.brand)
        && (!state.cond || t.dataset.cond === state.cond)
        && priceOk(t.dataset.price, state.price);
      t.hidden = !ok; if (ok) n++;
    }
    $('count').textContent = n === 1 ? '1 car' : `${n} cars`;
    $('empty').hidden = n > 0;
  }

  $('brand').addEventListener('change', e => { state.brand = e.target.value; run(); });
  $('price').addEventListener('change', e => { state.price = e.target.value; run(); });
  document.querySelectorAll('#cond button').forEach(b => b.addEventListener('click', () => {
    state.cond = b.dataset.v;
    document.querySelectorAll('#cond button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    run();
  }));
  $('reset').addEventListener('click', () => {
    state.brand = state.cond = state.price = '';
    $('brand').value = ''; $('price').value = '';
    document.querySelectorAll('#cond button').forEach((x, k) => x.setAttribute('aria-pressed', String(k === 0)));
    run();
  });
  run();
})();
