// Home page showcase: swipe between featured cars, each one brakes into place.
(function () {
  const D = AM.data(), S = D.settings, cars = D.cars;
  const $ = id => document.getElementById(id);
  const carEl = $('car'), yearEl = $('year');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i = 0, busy = false;
  const pickOf = new Array(cars.length).fill(0);
  const view = k => ({ ...cars[k], ...cars[k].colours[pickOf[k]] });

  const picHTML = c => `<div class="pic"><img src="/img/cars/${c.img}.webp" alt="" draggable="false" decoding="async"></div>`;

  function text(c) {
    const m = $('model');
    m.textContent = `${c.make} ${c.model}`;
    const s = document.createElement('span'); s.textContent = c.trim || c.colour; m.append(s);
    carEl.querySelector('img').alt = `${AM.name(c)}, ${c.colour.toLowerCase()}`;
    yearEl.textContent = c.year;
    const tags = $('tags'); tags.innerHTML = '';
    for (const t of [c.cond, c.km, c.trans]) { const b = document.createElement('b'); b.textContent = t; tags.append(b); }
    const p = $('price'); p.textContent = AM.naira(c.price);
    if (c.price) { const sm = document.createElement('small'); sm.textContent = 'Negotiable'; p.append(sm); }
    $('wa').href = AM.wa(S.phone_wa, c, c.colours.length > 1 ? c.colour : '');
    $('more').href = `/cars/${c.slug}/`;
    $('count').textContent = `${i + 1} of ${cars.length}`;
    swatches(c);
  }

  function swatches(c) {
    const sw = $('sw'); sw.innerHTML = ''; sw.hidden = c.colours.length < 2;
    if (sw.hidden) return;
    c.colours.forEach((o, k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.style.setProperty('--d', o.dot);
      b.setAttribute('aria-label', o.colour);
      b.setAttribute('aria-pressed', String(k === pickOf[i]));
      b.onclick = () => pick(k);
      sw.append(b);
    });
    const t = document.createElement('span'); t.textContent = c.colour; sw.append(t);
  }

  function pick(k) {
    if (pickOf[i] === k) return;
    pickOf[i] = k;
    const c = view(i), img = carEl.querySelector('img');
    const swap = () => { img.src = `/img/cars/${c.img}.webp`; };
    if (reduce || !window.gsap) swap();
    else gsap.to(img, { opacity: 0, duration: .22, onComplete: () => { swap(); gsap.to(img, { opacity: 1, duration: .35 }); } });
    AM.apply(c); text(c);
  }

  function go(n, dir) {
    if (busy) return;
    i = (n + cars.length) % cars.length;
    const c = view(i);
    if (reduce || !window.gsap) { carEl.innerHTML = picHTML(c); AM.apply(c); text(c); return; }
    busy = true;
    const vw = innerWidth, old = carEl.firstElementChild;
    const tl = gsap.timeline({ onComplete: () => { busy = false; } });
    const ghost = old.cloneNode(true);
    ghost.style.cssText = 'position:absolute;inset:0;width:100%';
    carEl.append(ghost); old.remove();
    tl.to(ghost, { x: -dir * vw * 1.1, duration: .55, ease: 'power2.in', onComplete: () => ghost.remove() }, 0)
      .to(yearEl, { x: -dir * vw * .25, opacity: 0, duration: .45, ease: 'power2.in' }, 0)
      .add(() => { AM.apply(c); text(c); }, .32);
    const holder = document.createElement('div'); holder.innerHTML = picHTML(c);
    const pic = holder.firstElementChild; carEl.prepend(pic);
    const body = pic.querySelector('img');
    gsap.set(pic, { x: dir * vw * 1.1 });
    // drive in, overshoot, dip the nose, settle
    tl.to(pic, { x: -dir * vw * .035, duration: .8, ease: 'power3.out' }, .32)
      .to(body, { rotation: -1.6 * dir, transformOrigin: dir > 0 ? '80% 100%' : '20% 100%', duration: .22, ease: 'power2.out' }, '-=.18')
      .to(pic, { x: 0, duration: .5, ease: 'power2.inOut' }, '<')
      .to(body, { rotation: 0, duration: .55, ease: 'back.out(3)' }, '<.12')
      .fromTo(yearEl, { x: dir * vw * .3, opacity: 0 }, { x: 0, opacity: 1, duration: 1.1, ease: 'power2.out' }, .4)
      .fromTo('.info>*', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .5, stagger: .05, ease: 'power2.out' }, .55);
  }

  $('next').onclick = () => go(i + 1, 1);
  $('prev').onclick = () => go(i - 1, -1);
  addEventListener('keydown', e => {
    if (e.target.closest('input,select,textarea')) return;
    if (e.key === 'ArrowRight') go(i + 1, 1);
    if (e.key === 'ArrowLeft') go(i - 1, -1);
  });
  let sx = null, sy = 0;
  $('stage').addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
  $('stage').addEventListener('pointerup', e => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? i + 1 : i - 1, dx < 0 ? 1 : -1);
  });

  // tiles below jump the showcase to that car
  document.querySelectorAll('[data-k]').forEach(t => t.addEventListener('click', e => {
    e.preventDefault();
    const k = +t.dataset.k;
    $('show').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    setTimeout(() => { if (k !== i) go(k, k > i ? 1 : -1); }, reduce ? 0 : 450);
  }));

  // the first car is already in the HTML; wire it up without animating
  const c0 = view(0); AM.apply(c0); text(c0);
})();
