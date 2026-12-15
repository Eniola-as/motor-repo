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
    data() {
      const el = document.getElementById('am-data');
      return el ? JSON.parse(el.textContent) : null;
    }
  };
  window.AM = AM;
})();
