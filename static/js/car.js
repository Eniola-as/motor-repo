// Car page: colour dots swap the photo and recolour the whole page.
(function () {
  const D = AM.data(), car = D.car, S = D.settings;
  const $ = id => document.getElementById(id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pick = 0;

  function set(k) {
    pick = k;
    const c = { ...car, ...car.colours[k] };
    const img = document.querySelector('#car img');
    const swap = () => { img.src = `/img/cars/${c.img}.webp`; img.alt = `${AM.name(c)}, ${c.colour.toLowerCase()}`; };
    if (reduce || !window.gsap || !img.complete) swap();
    else gsap.to(img, { opacity: 0, duration: .22, onComplete: () => { swap(); gsap.to(img, { opacity: 1, duration: .35 }); } });
    AM.apply(c);
    document.querySelectorAll('#sw button').forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)));
    if ($('swName')) $('swName').textContent = c.colour;
    $('specColour').textContent = c.colour;
    const link = AM.wa(S.phone_wa, c, car.colours.length > 1 ? c.colour : '');
    document.querySelectorAll('.js-wa').forEach(a => { a.href = link; });
    $('repaint').hidden = !c.repainted;
  }

  document.querySelectorAll('#sw button').forEach((b, k) => b.addEventListener('click', () => { if (k !== pick) set(k); }));
  set(0);
})();
