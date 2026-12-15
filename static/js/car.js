// Car page: the car drives in, colour dots repaint it and recolour the page,
// hotspots on the car, shine that follows the mouse, finger or tilt.
(function () {
  const D = AM.data(), car = D.car, S = D.settings;
  const $ = id => document.getElementById(id);
  const stage = document.querySelector('.stage'), carEl = $('car'), yearBox = document.querySelector('.year');
  const pic = () => carEl.querySelector('.pic');
  const toInside = () => $('inside').scrollIntoView({ behavior: 'smooth' });
  let pick = 0;

  function details(c) {
    pic().querySelector('.body').alt = `${AM.name(c)}, ${c.colour.toLowerCase()}`;
    document.querySelectorAll('#sw button').forEach((b, j) => b.setAttribute('aria-pressed', String(j === pick)));
    if ($('swName')) $('swName').textContent = c.colour;
    $('specColour').textContent = c.colour;
    const link = AM.wa(S.phone_wa, c, car.colours.length > 1 ? c.colour : '');
    document.querySelectorAll('.js-wa').forEach(a => { a.href = link; });
    $('repaint').hidden = !c.repainted;
    AM.spots(pic(), c, toInside);
  }

  function set(k) {
    if (k === pick) return;
    pick = k;
    const c = { ...car, ...car.colours[k] }, p = pic(), tilt = p.querySelector('.tilt');
    const out = tilt.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    out.finished.then(() => {
      AM.repaint(p, c); out.cancel();
      tilt.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
      AM.glint(p, 150);
    });
    AM.apply(c); details(c);
  }
  document.querySelectorAll('#sw button').forEach((b, k) => b.addEventListener('click', () => set(k)));

  const c0 = { ...car, ...car.colours[0] };
  AM.apply(c0); details(c0);

  // the car drives in when the page opens
  AM.arrive(pic(), c0, 1, 150);
  yearBox.firstElementChild.animate([{ opacity: 0, transform: 'translateX(12vw)' }, { opacity: 1, transform: 'none' }],
    { duration: 900, delay: 250, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });

  AM.follow(stage, pic);
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    stage.addEventListener('mousemove', e => {
      const r = stage.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      carEl.style.translate = `${nx * 18}px ${ny * 8}px`;
      yearBox.style.translate = `${-nx * 34}px ${-ny * 12}px`;
    });
    stage.addEventListener('mouseleave', () => { carEl.style.translate = ''; yearBox.style.translate = ''; });
  }
  if (location.hash === '#inside') setTimeout(toInside, 1300);
})();
