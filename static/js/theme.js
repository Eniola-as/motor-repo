// Shared by every page: page colours, day/night, the car picture with its
// rolling wheels, paint shine, lights and tap hotspots, and the drive-in.
(function () {
  const KEY = 'am-theme', NIGHT = 'am-night';
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    sget(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } },
    sset(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
  const lum = h => { const [r, g, b] = hex(h).map(v => v / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
  const DARK = '#07090d';
  let acted = false;
  addEventListener('pointerdown', () => { acted = true; }, { once: true, capture: true });
  addEventListener('keydown', () => { acted = true; }, { once: true, capture: true });

  const AM = {
    current: null,
    night: store.get(NIGHT) === '1',

    // t = one colour entry from data/cars.json
    apply(t) {
      if (!t) return;
      AM.current = t;
      store.sset(KEY, t);
      const n = AM.night;
      const v = n
        ? { bg: mix(t.bg, DARK, 0.82), yr: mix(t.yr, DARK, 0.62), on: '#ecebe8', page: mix(t.page, DARK, 0.9), deep: '#030405' }
        : { bg: t.bg, yr: t.yr, on: t.on, page: t.page, deep: t.deep };
      const dark = lum(v.bg) < 0.4;
      const s = document.documentElement.style;
      const vars = { '--ground': v.bg, '--yr': v.yr, '--on': v.on, '--bg': v.page, '--ink': v.on, '--deep': v.deep,
        '--cta': dark ? '#f4f4f2' : '#111', '--cta-ink': dark ? '#111' : '#fff' };
      for (const [k, val] of Object.entries(vars)) s.setProperty(k, val);
      const meta = document.querySelector('meta[name=theme-color]');
      if (meta) meta.setAttribute('content', v.bg);
    },
    saved() { return store.sget(KEY); },

    setNight(on) {
      AM.night = on;
      store.set(NIGHT, on ? '1' : '0');
      document.documentElement.classList.toggle('night', on);
      const b = document.getElementById('nightBtn');
      if (b) { b.setAttribute('aria-pressed', String(on)); b.querySelector('span').textContent = on ? 'Day' : 'Night'; }
      AM.apply(AM.current || AM.saved());
    },

    // the number of saved cars, next to "Saved" in the header
    savedCount() {
      const b = document.getElementById('savedN');
      if (!b) return;
      let n = 0;
      try { n = (JSON.parse(localStorage.getItem('am-saved')) || []).length; } catch (e) {}
      if (AM.lot) n = AM.lot.saved().length;
      b.hidden = !n; b.textContent = n;
      b.parentElement.setAttribute('aria-label', n ? `Saved cars: ${n}` : 'Saved cars');
    },

    naira(n) { return n ? '₦' + (n / 1e6).toFixed(n % 1e6 ? 1 : 0) + 'm' : 'Call for price'; },
    name(c) { return `${c.year} ${c.make} ${c.model}`; },
    wa(phone, car, colour) {
      const what = `${AM.name(car)}${colour ? ' in ' + colour.toLowerCase() : ''}`;
      const text = `Hi, I'm interested in the ${what} (${car.cond.toLowerCase()}, ${AM.naira(car.price)}). Is it still available?`;
      return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    },
    data() {
      const el = document.getElementById('am-data');
      return el ? JSON.parse(el.textContent) : null;
    },

    // ---------- the car picture ----------
    // body, wheels and shine sit inside .tilt so the brake dip moves them together;
    // lights and hotspots sit outside it.
    picHTML(c) {
      const src = `/img/cars/${c.img}.webp`;
      const wheels = (c.wheels || []).map((b, k) =>
        `<img class="wheel" src="/img/wheels/${c.img}-${k}.webp" alt="" draggable="false" style="left:${b[0]}%;top:${b[1]}%;width:${b[2]}%">`).join('');
      const head = c.head ? `<i class="beam" style="left:${c.head[0]}%;top:${c.head[1]}%"></i><i class="head" style="left:${c.head[0]}%;top:${c.head[1]}%"></i>` : '';
      const rear = c.tail ? `<i class="rear" style="left:${c.tail[0]}%;top:${c.tail[1]}%;width:${c.tail[2]}%;height:${c.tail[3]}%"></i>` : '';
      return `<div class="pic"><div class="tilt"><img class="body" src="${src}" alt="" draggable="false" decoding="async">${wheels}` +
        `<i class="sheen" style="-webkit-mask-image:url(${src});mask-image:url(${src})"></i></div>${head}${rear}<div class="spots"></div></div>`;
    },
    // swap a parked car to another colour of the same model
    repaint(pic, c) {
      const src = `/img/cars/${c.img}.webp`;
      pic.querySelector('.body').src = src;
      pic.querySelectorAll('.wheel').forEach((w, k) => { w.src = `/img/wheels/${c.img}-${k}.webp`; });
      const sh = pic.querySelector('.sheen');
      sh.style.webkitMaskImage = sh.style.maskImage = `url(${src})`;
    },
    radius(pic, c, k) {   // tyre radius on screen, in px
      return Math.max(4, (c.wheels[k][3] / 100) * pic.getBoundingClientRect().width);
    },
    spinWheels(pic, c, x) {   // wheels turned to match a sideways offset of x px
      pic.querySelectorAll('.wheel').forEach((w, k) => { w.style.transform = `rotate(${x / AM.radius(pic, c, k)}rad)`; });
    },

    // A car drives in from one side, runs a little past its spot, rolls back,
    // dips its nose and flashes its brake lights; the wheels turn with it.
    // dir: 1 = from the right, -1 = from the left. Returns when it ends, in ms.
    arrive(pic, c, dir, delay = 0, from = null) {
      const W = innerWidth, D = 950;
      const GLIDE = 'cubic-bezier(.2,.9,.3,1)', ROLL = 'cubic-bezier(.45,0,.35,1)';
      const xs = [from === null ? dir * W * 0.9 : from, -dir * W * 0.06, 0];
      const frames = f => [{ ...f(xs[0]), easing: GLIDE }, { ...f(xs[1]), offset: 0.62, easing: ROLL }, f(xs[2])];
      pic.animate(frames(x => ({ transform: `translateX(${x}px)` })), { duration: D, delay, fill: 'backwards' });
      pic.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, delay, easing: 'ease-out', fill: 'backwards' });
      pic.querySelectorAll('.wheel').forEach((w, k) => {
        const R = AM.radius(pic, c, k);
        w.style.transform = '';
        w.animate(frames(x => ({ transform: `rotate(${x / R}rad)` })), { duration: D, delay, fill: 'backwards' });
      });
      const tilt = pic.querySelector('.tilt');
      tilt.style.transformOrigin = dir > 0 ? '80% 100%' : '20% 100%';
      tilt.animate([
        { transform: 'rotate(0deg)' }, { transform: 'rotate(0deg)', offset: 0.5 },
        { transform: `rotate(${-2.5 * dir}deg)`, offset: 0.66 }, { transform: `rotate(${0.6 * dir}deg)`, offset: 0.84 },
        { transform: 'rotate(0deg)' }
      ], { duration: D, delay, easing: 'ease-out', fill: 'backwards' });
      AM.brakeLights(pic, c.tail, delay + D * 0.5);
      setTimeout(() => { if (acted && navigator.vibrate) navigator.vibrate(25); }, delay + D * 0.62);
      AM.glint(pic, delay + D * 0.7);
      pic.classList.remove('parked');
      setTimeout(() => pic.classList.add('parked'), delay + D);
      return delay + D;
    },
    // the old car drives away; wheels keep turning
    leave(pic, c, dir, from = 0) {
      const W = innerWidth;
      const xs = [from, from - dir * W * 0.25, -dir * W * 0.5];
      const opt = { duration: 420, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' };
      pic.classList.remove('parked');
      pic.querySelectorAll('.wheel').forEach((w, k) => {
        const R = AM.radius(pic, c, k);
        w.animate(xs.map((x, i) => ({ transform: `rotate(${x / R}rad)`, offset: [0, 0.6, 1][i] })), opt);
      });
      return pic.animate([
        { transform: `translateX(${xs[0]}px)`, opacity: 1 },
        { transform: `translateX(${xs[1]}px)`, opacity: 0.15, offset: 0.6 },
        { transform: `translateX(${xs[2]}px)`, opacity: 0 }], opt).finished;
    },

    brakeLights(pic, tail, delay = 0) {
      if (!tail) return;
      pic.querySelectorAll('.tail').forEach(t => t.remove());
      const g = document.createElement('i');
      g.className = 'tail';
      const [x, y, w, h] = tail;
      g.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
      pic.append(g);
      g.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }],
        { duration: 900, delay, easing: 'ease-out', fill: 'backwards' }).finished.then(() => g.remove(), () => g.remove());
    },
    // headlights blink twice (used when someone taps WhatsApp)
    flash(pic) {
      const h = pic && pic.querySelector('.head');
      if (!h) return;
      h.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0.1 }, { opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'linear' });
    },
    // a band of light runs across the paint once, then fades away
    glint(pic, delay = 0) {
      const s = pic.querySelector('.sheen');
      if (!s) return;
      s.animate([{ '--lx': 1.3, opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { '--lx': -0.3, opacity: 0 }],
        { duration: 900, delay, easing: 'cubic-bezier(.4,0,.2,1)' });
    },

    // the shine only shows while the mouse is over the car, or a finger is on it
    follow(stage, getPic) {
      const inside = (p, e) => { const r = p.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
      const move = e => {
        const p = getPic(); if (!p) return;
        if (e.pointerType === 'mouse') p.classList.toggle('lit', inside(p, e));
        const r = p.getBoundingClientRect();
        p.style.setProperty('--lx', Math.max(-0.2, Math.min(1.2, (e.clientX - r.left) / r.width)).toFixed(3));
      };
      stage.addEventListener('pointermove', move);
      stage.addEventListener('pointerdown', e => { const p = getPic(); if (p && e.pointerType !== 'mouse' && inside(p, e)) { p.classList.add('lit'); move(e); } });
      const off = () => { stage.querySelectorAll('.pic.lit').forEach(p => p.classList.remove('lit')); };
      stage.addEventListener('pointerleave', off);
      stage.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') off(); });
      stage.addEventListener('pointercancel', off);
    },

    // tap hotspots on the car
    spots(pic, c, onInside) {
      const box = pic.querySelector('.spots');
      if (!box || !c.spots) return;
      box.innerHTML = '';
      const items = [
        { at: c.spots.engine, label: 'Engine', text: `${c.engine}, ${c.fuel.toLowerCase()}` },
        { at: c.spots.inside, label: 'See inside', text: 'Dashboard, seats and boot photos', go: onInside },
        { at: c.spots.wheel, label: 'Mileage', text: `${c.cond} · ${c.km}` }
      ];
      if (c.note) items.push({ at: c.note.at, label: 'Condition', text: c.note.text });
      const close = () => box.querySelectorAll('.tip').forEach(t => t.remove());
      for (const it of items) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'spot';
        b.style.left = it.at[0] + '%'; b.style.top = it.at[1] + '%';
        b.setAttribute('aria-label', `${it.label}: ${it.text}`);
        b.addEventListener('pointerdown', e => e.stopPropagation());
        b.addEventListener('click', e => {
          e.stopPropagation();
          const open = box.querySelector(`.tip[data-for="${it.label}"]`);
          close();
          if (open) return;
          const t = document.createElement('div');
          t.className = 'tip'; t.dataset.for = it.label;
          t.style.left = Math.min(78, Math.max(22, it.at[0])) + '%';
          t.style.top = it.at[1] + '%';
          const s = document.createElement('strong'); s.textContent = it.label;
          const p = document.createElement('span'); p.textContent = it.text;
          t.append(s, p);
          if (it.go) {
            const a = document.createElement('button'); a.type = 'button'; a.className = 'tip-go'; a.textContent = 'Open';
            a.addEventListener('click', ev => { ev.stopPropagation(); close(); it.go(); });
            t.append(a);
          }
          box.append(t);
        });
        box.append(b);
      }
      document.addEventListener('click', close);
    }
  };

  // day / night switch in the header, on every page
  document.documentElement.classList.toggle('night', AM.night);
  document.addEventListener('DOMContentLoaded', () => {
    const b = document.getElementById('nightBtn');
    if (b) {
      b.setAttribute('aria-pressed', String(AM.night));
      b.querySelector('span').textContent = AM.night ? 'Day' : 'Night';
      b.addEventListener('click', () => AM.setNight(!AM.night));
    }
    AM.savedCount();
    // pages without a car of their own keep the colour of the last car viewed
    if (!document.querySelector('[data-has-car]')) AM.apply(AM.saved());
    // tapping WhatsApp blinks the headlights first
    document.addEventListener('click', e => {
      const a = e.target.closest('a.wa');
      const pic = document.querySelector('#car .pic');
      if (!a || !pic || !a.href.includes('wa.me') || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      AM.flash(pic);
      if (acted && navigator.vibrate) navigator.vibrate(15);
      setTimeout(() => { location.href = a.href; }, 480);
    });
  });
  window.AM = AM;   // theme.js loads first on every page; lot.js adds AM.lot
})();
