// Shared helpers: page colours, money, WhatsApp links.
(function () {
  const KEY = 'am-theme';
  const lum = hex => {
    const h = hex.replace('#', '');
    const [r, g, b] = [0, 2, 4].map(k => parseInt(h.substr(k, 2), 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const AM = {
    // t = one colour entry from data/cars.json
    apply(t) {
      const s = document.documentElement.style;
      const dark = lum(t.bg) < 0.4;
      const vars = {
        '--ground': t.bg, '--yr': t.yr, '--on': t.on, '--bg': t.page, '--ink': t.on, '--deep': t.deep,
        '--cta': dark ? '#f4f4f2' : '#111', '--cta-ink': dark ? '#111' : '#fff'
      };
      for (const [k, v] of Object.entries(vars)) s.setProperty(k, v);
      const meta = document.querySelector('meta[name=theme-color]');
      if (meta) meta.setAttribute('content', t.bg);
      try { sessionStorage.setItem(KEY, JSON.stringify(t)); } catch (e) {}
    },
    saved() {
      try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; }
    },
    naira(n) {
      return n ? '₦' + (n / 1e6).toFixed(n % 1e6 ? 1 : 0) + 'm' : 'Call for price';
    },
    name(c) { return `${c.year} ${c.make} ${c.model}`; },
    wa(phone, car, colour) {
      const what = `${AM.name(car)}${colour ? ' in ' + colour.toLowerCase() : ''}`;
      const text = `Hi, I'm interested in the ${what} (${car.cond.toLowerCase()}, ${AM.naira(car.price)}). Is it still available?`;
      return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    },
    // A car drives in from one side, runs a little past its spot, rolls back,
    // dips its nose and flashes its brake lights. dir: 1 = from the right, -1 = from the left.
    // Returns how long it takes in ms.
    arrive(pic, dir, delay = 0, tail = null, from = null) {
      const W = innerWidth, D = 950;
      const GLIDE = 'cubic-bezier(.2,.9,.3,1)';
      const start = from === null ? dir * W * 0.9 : from;
      pic.animate([
        { transform: `translateX(${start}px)`, easing: GLIDE },
        { transform: `translateX(${-dir * W * 0.06}px)`, offset: 0.62, easing: 'cubic-bezier(.45,0,.35,1)' },
        { transform: 'translateX(0)' }
      ], { duration: D, delay, fill: 'backwards' });
      pic.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, delay, easing: 'ease-out', fill: 'backwards' });
      const body = pic.querySelector('img');
      body.style.transformOrigin = dir > 0 ? '80% 100%' : '20% 100%';
      body.animate([
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(0deg)', offset: 0.5 },
        { transform: `rotate(${-2.5 * dir}deg)`, offset: 0.66 },
        { transform: `rotate(${0.6 * dir}deg)`, offset: 0.84 },
        { transform: 'rotate(0deg)' }
      ], { duration: D, delay, easing: 'ease-out', fill: 'backwards' });
      AM.brakeLights(pic, tail, delay + D * 0.5);
      return delay + D;
    },
    brakeLights(pic, tail, delay = 0) {
      if (!tail) return;
      pic.querySelectorAll('.tail').forEach(t => t.remove());
      const g = document.createElement('i');
      g.className = 'tail';
      const [x, y, w, h] = tail;
      g.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
      pic.append(g);
      g.animate([
        { opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }
      ], { duration: 900, delay, easing: 'ease-out', fill: 'backwards' }).finished.then(() => g.remove());
    },
    data() {
      const el = document.getElementById('am-data');
      return el ? JSON.parse(el.textContent) : null;
    }
  };
  window.AM = AM;
})();
