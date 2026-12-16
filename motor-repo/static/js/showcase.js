// Home page showcase. Works the same on phone, tablet and desktop:
// swipe or drag the car, use the arrows, the keyboard or a trackpad swipe.
// The full animation runs on every device, even with the system's
// "reduce motion" setting on (owner's choice).
(function () {
  const D = AM.data(), S = D.settings, cars = D.cars;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), carEl = $('car'), yearEl = $('year'), yearBox = yearEl.parentElement;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const OUT = 'cubic-bezier(.22,1,.36,1)', IN = 'cubic-bezier(.45,0,.85,.45)';
  let i = 0, busy = false, yearOut = null;
  const pickOf = new Array(cars.length).fill(0);
  const view = k => ({ ...cars[k], ...cars[k].colours[pickOf[k]] });
  const pic = () => carEl.querySelector('.pic');
  const toInside = () => { location.href = `/cars/${cars[i].slug}/#inside`; };

  function text(c) {
    const m = $('model');
    m.textContent = `${c.make} ${c.model}`;
    const s = document.createElement('span'); s.textContent = c.trim || c.colour; m.append(s);
    pic().querySelector('.body').alt = `${AM.name(c)}, ${c.colour.toLowerCase()}`;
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

  // another colour of the same car: crossfade the paint, it doesn't drive
  function pick(k) {
    if (pickOf[i] === k || busy) return;
    pickOf[i] = k;
    const c = view(i), p = pic(), tilt = p.querySelector('.tilt');
    const out = tilt.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    out.finished.then(() => {
      AM.repaint(p, c); out.cancel();
      tilt.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
      AM.glint(p, 150);
    });
    AM.apply(c); text(c); AM.spots(p, c, toInside);
  }

  function fadeUpInfo(delay) {
    document.querySelectorAll('.info > *').forEach((el, k) => el.animate(
      [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
      { duration: 450, delay: delay + k * 50, easing: OUT, fill: 'backwards' }));
  }

  // from: how far the car was dragged, so a drag hands over smoothly into the drive-off
  function go(n, dir, from = 0) {
    if (busy) return;
    busy = true;
    const prev = view(i);
    i = (n + cars.length) % cars.length;
    const c = view(i);
    const old = pic();

    // 1. the old car drives off and fades; its details fade with it
    old.style.cssText = 'position:absolute;inset:0;width:100%';
    carEl.append(old);
    AM.leave(old, prev, dir, from).then(() => old.remove());
    yearOut = yearEl.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-dir * 12}vw)` }],
      { duration: 260, easing: IN, fill: 'forwards' });
    const infoOut = [...document.querySelectorAll('.info > *')].map(el =>
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: IN, fill: 'forwards' }));

    // 2. the page colour starts crossfading while the old car is still leaving
    setTimeout(() => AM.apply(c), 120);

    // 3. the new car fades in as it drives in, then brakes; its details fade in with it
    const t0 = 240;
    const holder = document.createElement('div'); holder.innerHTML = AM.picHTML(c);
    const fresh = holder.firstElementChild;
    carEl.prepend(fresh);
    AM.spots(fresh, c, toInside);
    const end = AM.arrive(fresh, c, dir, t0);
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

  const next = from => go(i + 1, 1, from);
  const prev = from => go(i - 1, -1, from);
  $('next').onclick = () => next();
  $('prev').onclick = () => prev();
  addEventListener('keydown', e => {
    if (e.target.closest('input,select,textarea')) return;
    if (e.key === 'ArrowRight') next();
    if (e.key === 'ArrowLeft') prev();
  });

  // drag with a finger or a mouse: the car follows with its wheels turning,
  // then drives off or springs back
  let drag = null;
  stage.addEventListener('pointerdown', e => {
    if (busy || e.button > 0 || e.target.closest('.spot,.tip')) return;
    drag = { x: e.clientX, y: e.clientY, dx: 0, id: e.pointerId, live: false };
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.live) {
      if (Math.abs(dx) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }   // a vertical swipe scrolls the page
      drag.live = true; stage.setPointerCapture(e.pointerId); stage.classList.add('dragging');
      pic().classList.remove('parked');
    }
    drag.dx = dx;
    pic().style.transform = `translateX(${dx}px)`;
    AM.spinWheels(pic(), view(i), dx);
    yearBox.style.translate = `${dx * 0.3}px 0`;
  });
  const release = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { dx, live } = drag; drag = null;
    stage.classList.remove('dragging');
    if (!live) return;
    yearBox.style.translate = '';
    const p = pic(), c = view(i);
    if (Math.abs(dx) > Math.min(90, innerWidth * 0.15)) {
      p.style.transform = '';
      dx < 0 ? next(dx) : prev(dx);
    } else {
      const back = { duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)' };
      p.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], back);
      p.querySelectorAll('.wheel').forEach((w, k) =>
        w.animate([{ transform: `rotate(${dx / AM.radius(p, c, k)}rad)` }, { transform: 'none' }], back));
      p.style.transform = '';
      AM.spinWheels(p, c, 0);
      setTimeout(() => p.classList.add('parked'), 420);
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

  // the paint shine follows the mouse, finger or phone tilt
  AM.follow(stage, pic);

  // on a computer, the car and the year drift apart as the mouse moves: a little depth
  if (finePointer) {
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
    $('show').scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => { if (k !== i) go(k, k > i ? 1 : -1); }, 450);
  }));

  // the first car is already in the HTML: colour the page, then let it drive in once
  const c0 = view(0);
  AM.apply(c0); text(c0); AM.spots(pic(), c0, toInside);
  AM.arrive(pic(), c0, 1, 150);
})();
