// 404 page: a car starts up, its brake lights go off, and it drives away in a puff of smoke.
(function () {
  const cars = AM.data().cars;
  const car = cars[Math.floor(Math.random() * cars.length)];
  const c = { ...car, ...car.colours[0] };
  const carEl = document.getElementById('car'), stage = carEl.parentElement;
  AM.apply(c);
  carEl.innerHTML = AM.picHTML(c);
  const pic = carEl.querySelector('.pic');
  pic.querySelector('.body').alt = '';
  AM.brakeLights(pic, c.tail, 100);

  function puff(k) {
    const r = pic.getBoundingClientRect(), s = stage.getBoundingClientRect();
    const p = document.createElement('i');
    p.className = 'puff';
    p.style.left = (r.left - s.left + r.width * 0.97 - 30) + 'px';
    p.style.top = (r.top - s.top + r.height * 0.8 - 30) + 'px';
    stage.append(p);
    const dx = 60 + Math.random() * 90, dy = -20 - Math.random() * 50;
    p.animate([
      { transform: 'scale(.3)', opacity: 0.8 },
      { transform: `translate(${dx}px,${dy}px) scale(${1.8 + Math.random()})`, opacity: 0 }
    ], { duration: 1100 + k * 40, easing: 'ease-out', fill: 'forwards' }).finished.then(() => p.remove());
  }

  setTimeout(() => {
    for (let k = 0; k < 10; k++) setTimeout(() => puff(k), k * 70);
    const W = innerWidth;
    const opt = { duration: 1100, delay: 250, easing: 'cubic-bezier(.55,0,.9,.4)', fill: 'forwards' };
    pic.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-W * 1.2}px)` }], opt);
    pic.querySelectorAll('.wheel').forEach((w, k) => {
      const R = AM.radius(pic, c, k);
      w.animate([{ transform: 'rotate(0rad)' }, { transform: `rotate(${(-W * 1.2) / R}rad)` }], opt);
    });
    document.querySelectorAll('.lost-text > *').forEach((el, k) =>
      el.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
        { duration: 500, delay: 1100 + k * 90, fill: 'backwards', easing: 'ease-out' }));
  }, 700);
})();
