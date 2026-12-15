// Car page: colour dots swap the photo and recolour the whole page.
(function () {
  const D = AM.data(), car = D.car, S = D.settings;
  const $ = id => document.getElementById(id);
  const reduce = false; // full animation on every device
  let pick = 0, first = true;

  function set(k) {
    pick = k;
    const c = { ...car, ...car.colours[k] };
    const img = document.querySelector('#car img');
    const swap = () => { img.src = `/img/cars/${c.img}.webp`; img.alt = `${AM.name(c)}, ${c.colour.toLowerCase()}`; };
    if (!img.complete || first) swap();
    else {
      const out = img.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
      out.finished.then(() => { swap(); out.cancel(); img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 }); });
    }
    AM.apply(c);
    document.querySelectorAll('#sw button').forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)));
    if ($('swName')) $('swName').textContent = c.colour;
    $('specColour').textContent = c.colour;
    const link = AM.wa(S.phone_wa, c, car.colours.length > 1 ? c.colour : '');
    document.querySelectorAll('.js-wa').forEach(a => { a.href = link; });
    $('repaint').hidden = !c.repainted;
  }

  document.querySelectorAll('#sw button').forEach((b, k) => b.addEventListener('click', () => { if (k !== pick) set(k); }));
  set(0); first = false;

  // the car drives in when the page opens
  const stage = document.querySelector('.stage'), carEl = $('car'), yearBox = document.querySelector('.year');
  const p = carEl.querySelector('.pic'), body = p.querySelector('img');
  if (!reduce) {
    AM.arrive(p, 1, 150, car.colours[0].tail);
    yearBox.firstElementChild.animate([{ opacity: 0, transform: 'translateX(12vw)' }, { opacity: 1, transform: 'none' }],
      { duration: 900, delay: 250, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
  } else {
    p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
  }
  // on a computer, the car and the year drift apart with the mouse
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    stage.addEventListener('mousemove', e => {
      const r = stage.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      carEl.style.translate = `${nx * 18}px ${ny * 8}px`;
      yearBox.style.translate = `${-nx * 34}px ${-ny * 12}px`;
    });
    stage.addEventListener('mouseleave', () => { carEl.style.translate = ''; yearBox.style.translate = ''; });
  }
})();
