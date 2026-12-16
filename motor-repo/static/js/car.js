// Car page: the car drives in (or grows out of the card you tapped), colour dots repaint it,
// hotspots, a scroll effect, test drive booking, share, a full-screen photo viewer,
// a price bar on phones and the cars you looked at before.
(function () {
  const D = AM.data(), car = D.car, S = D.settings, L = AM.lot;
  const $ = id => document.getElementById(id);
  const stage = document.querySelector('.stage'), carEl = $('car'), yearBox = document.querySelector('.year');
  const pic = () => carEl.querySelector('.pic');
  const toInside = () => $('inside').scrollIntoView({ behavior: 'smooth' });
  const many = car.colours.length > 1;
  let pick = 0, cur = { ...car, ...car.colours[0] };

  function details(c) {
    pic().querySelector('.body').alt = `${AM.name(c)}, ${c.colour.toLowerCase()}`;
    document.querySelectorAll('#sw button').forEach((b, j) => b.setAttribute('aria-pressed', String(j === pick)));
    if ($('swName')) $('swName').textContent = c.colour;
    $('specColour').textContent = c.colour;
    const link = AM.wa(S.phone_wa, c, many ? c.colour : '');
    document.querySelectorAll('.js-wa').forEach(a => { a.href = link; });
    $('repaint').hidden = !c.repainted;
    const g = document.querySelector('#gallery .g-ext img');
    if (g) g.src = `/img/cars/${c.img}.webp`;
    AM.spots(pic(), c, toInside);
    tdLink();
  }

  function set(k, quiet) {
    if (k === pick || !car.colours[k]) return;
    pick = k;
    const c = cur = { ...car, ...car.colours[k] }, p = pic(), tilt = p.querySelector('.tilt');
    if (quiet) { AM.repaint(p, c); }
    else {
      const out = tilt.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
      out.finished.then(() => {
        AM.repaint(p, c); out.cancel();
        tilt.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
        AM.glint(p, 150);
      });
    }
    AM.apply(c); details(c);
    const u = new URL(location.href);
    if (k) u.searchParams.set('c', k); else u.searchParams.delete('c');
    history.replaceState(null, '', u);
  }
  document.querySelectorAll('#sw button').forEach((b, k) => b.addEventListener('click', () => set(k)));

  // ---------- arriving ----------
  // A card on the last page can grow into this car (a view transition). Then the car
  // is already in place, so it only flashes its brake lights; otherwise it drives in.
  AM.apply(cur); details(cur);
  const k0 = +new URLSearchParams(location.search).get('c') || 0;
  if (k0) set(k0, true);
  const morphed = () => document.documentElement.classList.contains('vt');
  function settle() {
    const p = pic();
    p.getAnimations({ subtree: true }).forEach(a => a.cancel());
    yearBox.firstElementChild.getAnimations().forEach(a => a.cancel());
    p.classList.add('parked');
    AM.brakeLights(p, cur.tail, 250);
    AM.glint(p, 350);
  }
  if (morphed()) settle();
  else {
    AM.arrive(pic(), cur, 1, 150);
    yearBox.firstElementChild.animate([{ opacity: 0, transform: 'translateX(12vw)' }, { opacity: 1, transform: 'none' }],
      { duration: 900, delay: 250, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    addEventListener('pagereveal', e => { if (e.viewTransition) settle(); }, { once: true });
  }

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

  // ---------- scrolling: the car pulls away and the year shrinks back ----------
  const show = $('show');
  let ticking = false;
  function onScroll() {
    ticking = false;
    const h = show.offsetHeight || 1;
    const p = Math.min(1, Math.max(0, scrollY / (h * 0.8)));
    stage.style.setProperty('--sp', p.toFixed(3));
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // ---------- price bar on phones, once the main buttons scroll away ----------
  const bar = $('ctabar');
  if (bar && 'IntersectionObserver' in window) {
    let actsGone = false, visitOn = false;
    const upd = () => {
      const on = actsGone && !visitOn;
      document.body.classList.toggle('hero-on', !actsGone);
      bar.classList.toggle('on', on);
      bar.setAttribute('aria-hidden', String(!on));
      bar.querySelector('a').tabIndex = on ? 0 : -1;
    };
    new IntersectionObserver(([en]) => { actsGone = !en.isIntersecting && en.boundingClientRect.top < 0; upd(); }).observe($('acts'));
    new IntersectionObserver(([en]) => { visitOn = en.isIntersecting; upd(); }).observe($('visit'));
  }

  // ---------- book a test drive ----------
  const td = $('td');
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayBox = $('tdDay');
  for (let d = new Date(), n = 0; n < 6;) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() === 0) continue;   // closed on Sundays
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.v = `${n === 0 && d.getDate() === new Date(Date.now() + 864e5).getDate() ? 'tomorrow, ' : ''}${LONG[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
    b.innerHTML = `<small>${DAYS[d.getDay()]}</small>${d.getDate()} ${MON[d.getMonth()]}`;
    b.setAttribute('aria-pressed', String(n === 0));
    dayBox.append(b); n++;
  }
  const pickIn = box => box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    tdLink();
  }));
  pickIn(dayBox); pickIn($('tdTime'));
  function tdLink() {
    const day = $('tdDay').querySelector('[aria-pressed=true]'), time = $('tdTime').querySelector('[aria-pressed=true]');
    if (!day || !time) return;
    const what = `${AM.name(cur)}${many ? ' in ' + cur.colour.toLowerCase() : ''}`;
    const text = `Hi, I'd like to test drive the ${what} (${AM.naira(car.price)}) on ${day.dataset.v} ${time.dataset.v}. Does that work?`;
    $('tdGo').href = `https://wa.me/${S.phone_wa}?text=${encodeURIComponent(text)}`;
  }
  tdLink();
  $('tdOpen').addEventListener('click', () => td.showModal());
  $('tdClose').addEventListener('click', () => td.close());
  td.addEventListener('click', e => { if (e.target === td) td.close(); });

  // ---------- share ----------
  $('share').addEventListener('click', async () => {
    const url = location.origin + location.pathname + (pick ? '?c=' + pick : '');
    const data = { title: `${AM.name(cur)} · ${S.name}`, text: `${AM.name(cur)}, ${car.cond.toLowerCase()}, ${AM.naira(car.price)}`, url };
    if (navigator.share) { try { await navigator.share(data); } catch (e) {} return; }
    try { await navigator.clipboard.writeText(url); L.toast('Link copied'); }
    catch (e) { L.toast(url); }
  });

  // ---------- photos, full screen: swipe, pinch or double-tap to zoom, drag to look around ----------
  const lb = $('lb'), track = $('lbTrack'), view = $('lbView');
  const srcs = [...document.querySelectorAll('#gallery .g')];
  let at = 0, z = { s: 1, x: 0, y: 0 };
  srcs.forEach((g, k) => {
    const f = document.createElement('figure');
    if (k === 0) f.className = 'ext';
    const img = document.createElement('img');
    img.alt = g.querySelector('img').alt; img.draggable = false;
    f.append(img); track.append(f);
    g.addEventListener('click', () => open(k));
  });
  const slides = [...track.children], thumbs = [...$('lbThumbs').children];
  thumbs.forEach((t, k) => t.addEventListener('click', () => goTo(k)));

  function open(k) {
    slides.forEach((f, j) => { f.firstChild.src = srcs[j].querySelector('img').src; });
    lb.showModal();
    goTo(k, false);
  }
  function apply(img) { img.style.transform = `translate(${z.x}px,${z.y}px) scale(${z.s})`; }
  function resetZoom() {
    z = { s: 1, x: 0, y: 0 };
    slides.forEach(f => { f.firstChild.style.transform = ''; });
    lb.classList.remove('zoomed');
  }
  function goTo(k, smooth = true) {
    at = Math.max(0, Math.min(slides.length - 1, k));
    resetZoom();
    track.style.transition = smooth ? 'transform .38s cubic-bezier(.2,.8,.2,1)' : 'none';
    track.style.transform = `translateX(${-at * 100}%)`;
    $('lbN').textContent = `${at + 1} / ${slides.length}`;
    thumbs.forEach((t, j) => t.setAttribute('aria-current', String(j === at)));
    thumbs[at].scrollIntoView({ block: 'nearest', inline: 'center' });
    $('lbPrev').disabled = at === 0; $('lbNext').disabled = at === slides.length - 1;
  }
  $('lbPrev').addEventListener('click', () => goTo(at - 1));
  $('lbNext').addEventListener('click', () => goTo(at + 1));
  $('lbX').addEventListener('click', () => lb.close());
  lb.addEventListener('close', resetZoom);
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') goTo(at + 1);
    if (e.key === 'ArrowLeft') goTo(at - 1);
  });

  const img = () => slides[at].firstChild;
  // keep a zoomed photo from being dragged off the screen
  function clamp() {
    const r = view.getBoundingClientRect(), i = img();
    const w = i.offsetWidth * z.s, h = i.offsetHeight * z.s;
    const mx = Math.max(0, (w - r.width) / 2), my = Math.max(0, (h - r.height) / 2);
    z.x = Math.max(-mx, Math.min(mx, z.x)); z.y = Math.max(-my, Math.min(my, z.y));
  }
  // zoom to s, keeping the point (cx, cy) on screen where it is
  function zoomAt(s, cx, cy) {
    const r = view.getBoundingClientRect();
    const px = cx - (r.left + r.width / 2), py = cy - (r.top + r.height / 2);
    s = Math.max(1, Math.min(4, s));
    z.x = px - (px - z.x) * (s / z.s); z.y = py - (py - z.y) * (s / z.s); z.s = s;
    if (s === 1) { z.x = z.y = 0; }
    clamp(); apply(img());
    lb.classList.toggle('zoomed', z.s > 1);
  }

  const pts = new Map();
  let drag = null, pinch = null, lastTap = 0;
  view.addEventListener('pointerdown', e => {
    view.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: z.s };
      drag = null;
    } else if (pts.size === 1) {
      drag = { x: e.clientX, y: e.clientY, zx: z.x, zy: z.y, t: Date.now(), moved: false };
      track.style.transition = 'none';
      img().style.transition = 'none';
    }
  });
  view.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) {
      const [a, b] = [...pts.values()];
      zoomAt(pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
    if (z.s > 1) { z.x = drag.zx + dx; z.y = drag.zy + dy; clamp(); apply(img()); }
    else {
      const edge = (at === 0 && dx > 0) || (at === slides.length - 1 && dx < 0) ? 0.3 : 1;
      track.style.transform = `translateX(calc(${-at * 100}% + ${dx * edge}px))`;
    }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pinch) { if (pts.size < 2) pinch = null; drag = null; return; }
    if (!drag) return;
    const dx = e.clientX - drag.x, fast = Date.now() - drag.t < 300;
    img().style.transition = '';
    if (z.s === 1) {
      const w = view.offsetWidth;
      if (dx < -w * 0.18 || (fast && dx < -40)) goTo(at + 1);
      else if (dx > w * 0.18 || (fast && dx > 40)) goTo(at - 1);
      else goTo(at);
    }
    if (!drag.moved) {   // a tap: two quick taps zoom in or back out
      const now = Date.now();
      if (now - lastTap < 300) { img().style.transition = 'transform .3s ease'; zoomAt(z.s > 1 ? 1 : 2.5, e.clientX, e.clientY); lastTap = 0; }
      else lastTap = now;
    }
    drag = null;
  };
  view.addEventListener('pointerup', up);
  view.addEventListener('pointercancel', up);
  view.addEventListener('wheel', e => {   // trackpad pinch and ctrl + scroll
    if (!e.ctrlKey) return;
    e.preventDefault();
    img().style.transition = 'none';
    zoomAt(z.s * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
  }, { passive: false });

  // ---------- cars you looked at before ----------
  const before = L.recent().filter(s => s !== car.slug).slice(0, 4);
  if (before.length) {
    $('recent').innerHTML = before.map(s => L.cardHTML(L.bySlug[s])).join('');
    $('recentBox').hidden = false;
    L.wire($('recentBox'));
  }
  L.seen(car.slug);
})();
