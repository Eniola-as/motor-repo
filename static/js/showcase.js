// Home page showcase. Works the same on phone, tablet and desktop:
// swipe or drag the car, use the arrows, the keyboard or a trackpad swipe.
// Each car drives in, overshoots, dips its nose and settles.
// Uses the browser's own Web Animations API, so there is no library to load.
(function () {
  const D = AM.data(), S = D.settings, cars = D.cars;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), carEl = $('car'), yearEl = $('year'), yearBox = yearEl.parentElement;
  let yearOut = null;
  // People who turn animations off in their system settings still get movement,
  // just a short, gentle one with no long slides.
  // The full animation runs on every device, even when the system's
  // "reduce motion" / "animation effects" setting is switched off (owner's choice).
  const calm = false;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let i = 0, busy = false;
  const pickOf = new Array(cars.length).fill(0);
  const view = k => ({ ...cars[k], ...cars[k].colours[pickOf[k]] });
  const vw = () => innerWidth;
  const OUT = 'cubic-bezier(.22,1,.36,1)';   // fast start, soft stop
  const IN = 'cubic-bezier(.45,0,.85,.45)';  // moves at once, speeds up as it leaves

  const picHTML = c => `<div class="pic"><img src="/img/cars/${c.img}.webp" alt="" draggable="false" decoding="async"></div>`;
  const pic = () => carEl.querySelector('.pic');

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
    if (pickOf[i] === k || busy) return;
    pickOf[i] = k;
    const c = view(i), img = carEl.querySelector('img');
    const next = new Image(); next.src = `/img/cars/${c.img}.webp`;
    const out = img.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    out.finished.then(() => {
      img.src = next.src;
      out.cancel();
      img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
    });
    AM.apply(c); text(c);
  }

  function fadeUpInfo(delay) {
    document.querySelectorAll('.info > *').forEach((el, k) => el.animate(
      [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
      { duration: 450, delay: delay + k * 50, easing: OUT, fill: 'backwards' }));
  }

  // from: the dragged offset in px, so a drag hands over smoothly into the drive-off
  function go(n, dir, from = 0) {
    if (busy) return;
    busy = true;
    i = (n + cars.length) % cars.length;
    const c = view(i);
    const old = pic();
    const holder = document.createElement('div'); holder.innerHTML = picHTML(c);
    const fresh = holder.firstElementChild;

    if (calm) {
      old.remove(); carEl.prepend(fresh);
      AM.apply(c); text(c);
      fresh.animate([{ opacity: 0, transform: `translateX(${dir * 24}px)` }, { opacity: 1, transform: 'none' }],
        { duration: 320, easing: OUT });
      yearEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320 });
      setTimeout(() => { busy = false; }, 330);
      return;
    }

    // 1. the old car drives off and fades; its details fade with it
    old.style.cssText = 'position:absolute;inset:0;width:100%';
    carEl.append(old);
    old.animate([{ transform: `translateX(${from}px)`, opacity: 1 },
                 { transform: `translateX(${from - dir * vw() * 0.25}px)`, opacity: 0.15, offset: 0.6 },
                 { transform: `translateX(${-dir * vw() * 0.5}px)`, opacity: 0 }],
      { duration: 420, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).finished.then(() => old.remove());
    yearOut = yearEl.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-dir * 12}vw)` }],
      { duration: 260, easing: IN, fill: 'forwards' });
    const infoOut = [...document.querySelectorAll('.info > *')].map(el =>
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: IN, fill: 'forwards' }));

    // 2. the page colour starts crossfading while the old car is still leaving
    setTimeout(() => AM.apply(c), 120);

    // 3. the new car fades in as it drives in, then brakes; its details fade in with it
    const t0 = 240;
    carEl.prepend(fresh);
    const end = AM.arrive(fresh, dir, t0, c.tail);
    setTimeout(() => {
      text(c);
      infoOut.forEach(a => a.cancel());
      if (yearOut) { yearOut.cancel(); yearOut = null; }
      yearEl.animate([{ opacity: 0, transform: `translateX(${dir * 12}vw)` }, { opacity: 1, transform: 'none' }],
        { duration: 800, easing: OUT });
      fadeUpInfo(60);
    }, t0);
    setTimeout(() => { busy = false; }, end);
  }

  const next = (from) => go(i + 1, 1, from);
  const prev = (from) => go(i - 1, -1, from);
  $('next').onclick = () => next();
  $('prev').onclick = () => prev();
  addEventListener('keydown', e => {
    if (e.target.closest('input,select,textarea')) return;
    if (e.key === 'ArrowRight') next();
    if (e.key === 'ArrowLeft') prev();
  });

  // drag with a finger or a mouse: the car follows, then drives off or springs back
  let drag = null;
  stage.addEventListener('pointerdown', e => {
    if (busy || e.button > 0) return;
    drag = { x: e.clientX, y: e.clientY, dx: 0, id: e.pointerId, live: false };
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.live) {
      if (Math.abs(dx) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }   // a vertical swipe scrolls the page
      drag.live = true; stage.setPointerCapture(e.pointerId); stage.classList.add('dragging');
    }
    drag.dx = dx;
    pic().style.transform = `translateX(${dx}px) rotate(${dx * 0.004}deg)`;
    yearBox.style.translate = `${dx * 0.3}px 0`;
  });
  const release = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { dx, live } = drag; drag = null;
    stage.classList.remove('dragging');
    if (!live) return;
    yearBox.style.translate = '';
    const p = pic();
    if (Math.abs(dx) > Math.min(90, vw() * 0.15)) {
      p.style.transform = '';
      dx < 0 ? next(dx) : prev(dx);
    } else {
      p.animate([{ transform: p.style.transform }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      p.style.transform = '';
    }
  };
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);

  // two-finger sideways swipe on a laptop trackpad
  let wheelLock = 0;
  stage.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (busy || Date.now() < wheelLock || Math.abs(e.deltaX) < 25) return;
    wheelLock = Date.now() + 1200;
    e.deltaX > 0 ? next() : prev();
  }, { passive: false });

  // on a computer, the car and the year drift apart as the mouse moves: a little depth
  if (finePointer && !calm) {
    stage.addEventListener('mousemove', e => {
      if (drag || busy) return;
      const r = stage.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      carEl.style.translate = `${nx * 18}px ${ny * 8}px`;
      yearBox.style.translate = `${-nx * 34}px ${-ny * 12}px`;
    });
    stage.addEventListener('mouseleave', () => { carEl.style.translate = ''; yearBox.style.translate = ''; });
  }

  // tiles below bring that car to the front
  document.querySelectorAll('[data-k]').forEach(t => t.addEventListener('click', e => {
    e.preventDefault();
    const k = +t.dataset.k;
    $('show').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    setTimeout(() => { if (k !== i) go(k, k > i ? 1 : -1); }, calm ? 0 : 450);
  }));

  // the first car is already in the HTML: colour the page, then let it drive in once
  const c0 = view(0); AM.apply(c0); text(c0);
  if (!calm) AM.arrive(pic(), 1, 150, c0.tail);
})();
