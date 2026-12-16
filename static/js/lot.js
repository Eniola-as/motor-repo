// Shared by All cars, car, saved and compare pages:
// saved cars, the compare list, recently viewed, the compare tray,
// and cards whose car rolls forward on hover and drives in as it scrolls into view.
(function () {
  const el = document.getElementById('am-lot');
  const cars = el ? JSON.parse(el.textContent) : [];
  const bySlug = Object.fromEntries(cars.map(c => [c.slug, c]));
  const MAX_CMP = 3;

  const read = k => { try { return (JSON.parse(localStorage.getItem(k)) || []).filter(s => bySlug[s]); } catch (e) { return []; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} sync(); document.dispatchEvent(new CustomEvent('am-change', { detail: k })); };

  const toastEl = document.getElementById('toast');
  let toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('on'), 2200);
  }

  const L = {
    cars, bySlug, toast,
    saved: () => read('am-saved'),
    compare: () => read('am-compare'),
    recent: () => read('am-recent'),
    setCompare: v => write('am-compare', v.slice(0, MAX_CMP)),
    toggleSave(slug) {
      const s = L.saved(), on = !s.includes(slug);
      write('am-saved', on ? [slug, ...s] : s.filter(x => x !== slug));
      const c = bySlug[slug];
      toast(on ? `${c.make} ${c.model} saved` : `${c.make} ${c.model} removed from saved`);
      if (on && navigator.vibrate) navigator.vibrate(12);
      return on;
    },
    toggleCompare(slug) {
      const s = L.compare();
      if (s.includes(slug)) { write('am-compare', s.filter(x => x !== slug)); return false; }
      if (s.length >= MAX_CMP) { toast('You can compare three cars at a time. Remove one first.'); return false; }
      write('am-compare', [...s, slug]);
      return true;
    },
    seen(slug) { write('am-recent', [slug, ...L.recent().filter(x => x !== slug)].slice(0, 8)); },

    // the same card the build makes, for lists drawn in the browser
    cardHTML(c) {
      const o = c.colours[0], esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
      const who = esc(`${c.make} ${c.model}`);
      const wheels = (o.wheels || []).map((b, k) =>
        `<img class="wheel" src="/img/wheels/${o.img}-${k}.webp" alt="" loading="lazy" style="left:${b[0]}%;top:${b[1]}%;width:${b[2]}%">`).join('');
      const t = o.tail;
      const extra = c.colours.length > 1 ? ` · ${c.colours.length} colours` : '';
      const dots = c.colours.length > 1 ? '<div class="tdots">' + c.colours.map((x, k) =>
        `<button type="button" data-i="${k}" style="--d:${x.dot}" aria-label="Show in ${esc(x.colour.toLowerCase())}" aria-pressed="${k === 0}"></button>`).join('') + '</div>' : '';
      const H = document.querySelector('.tbtn[data-save] svg, .mini[data-save] svg, .savedLink svg');
      const heart = H ? H.outerHTML : '♡';
      const S2 = document.querySelector('[data-cmp] svg');
      const scale = S2 ? S2.outerHTML : '⚖';
      return `<div class="tile card" data-slug="${c.slug}" style="--c-bg:${o.bg};--c-yr:${o.yr};--c-on:${o.on}">` +
        `<a class="tile-a" href="/cars/${c.slug}/"><span class="y" aria-hidden="true">${c.year}</span>` +
        (c._sold ? '<span class="sold">Sold</span>' : '') +
        `<div class="pic" data-r="${(o.wheels || []).map(w => w[3]).join(',')}" style="view-transition-name:car-${c.slug}"><div class="tilt">` +
        `<img class="body" src="/img/cars/${o.img}.webp" alt="" loading="lazy">${wheels}</div>` +
        `<i class="rear" style="left:${t[0]}%;top:${t[1]}%;width:${t[2]}%;height:${t[3]}%"></i></div>` +
        `<strong>${who}</strong><span class="meta">${c.year} · ${esc(c.cond)} · ${esc(c.km)} · ${AM.naira(c.price)}${extra}</span></a>` +
        `<div class="tools"><button type="button" class="tbtn" data-save="${c.slug}" aria-pressed="false" aria-label="Save ${who}">${heart}</button>` +
        `<button type="button" class="tbtn" data-cmp="${c.slug}" aria-pressed="false" aria-label="Compare ${who}">${scale}</button></div>${dots}</div>`;
    }
  };

  // ---------- the car on a card rolls ----------
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const radii = pic => (pic.dataset.r || '').split(',').filter(Boolean).map(Number);

  // move a card's car from x0 to x1 (fractions of its width), wheels turning to match
  function roll(pic, xs, opt) {
    const W = pic.getBoundingClientRect().width || 1, r = radii(pic);
    const off = opt.offsets || xs.map((_, i) => i / (xs.length - 1));
    pic.getAnimations().forEach(a => a.cancel());
    pic.animate(xs.map((x, i) => ({ transform: `translateX(${x * W}px)`, offset: off[i] })), opt);
    pic.querySelectorAll('.wheel').forEach((w, k) => {
      const R = Math.max(3, (r[k] || 8) / 100 * W);
      w.getAnimations().forEach(a => a.cancel());
      w.animate(xs.map((x, i) => ({ transform: `rotate(${x * W / R}rad)`, offset: off[i] })), opt);
    });
  }
  function brake(pic, delay) {
    const r = pic.querySelector('.rear');
    if (r) r.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 800, delay });
  }
  const nudged = new WeakMap();
  function hoverOn(tile) {
    const pic = tile.querySelector('.pic');
    if (!pic || nudged.get(pic)) return;
    nudged.set(pic, true);
    roll(pic, [0, -0.07, -0.055], { duration: 650, easing: 'cubic-bezier(.25,.8,.3,1)', fill: 'forwards', offsets: [0, 0.7, 1] });
    brake(pic, 380);
  }
  function hoverOff(tile) {
    const pic = tile.querySelector('.pic');
    if (!pic || !nudged.get(pic)) return;
    nudged.set(pic, false);
    roll(pic, [-0.055, 0], { duration: 500, easing: 'cubic-bezier(.4,0,.2,1)' });
  }

  // cards drive in from the right the first time they come into view
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    let n = 0;
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      io.unobserve(en.target);
      const pic = en.target.querySelector('.pic');
      if (!pic || document.documentElement.classList.contains('vt-skip')) continue;
      const delay = n++ * 90;
      roll(pic, [0.6, -0.04, 0], { duration: 900, delay, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards', offsets: [0, 0.7, 1] });
      pic.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay, fill: 'backwards' });
      brake(pic, delay + 560);
    }
  }, { threshold: 0.35 }) : null;

  L.wire = function (root = document) {
    root.querySelectorAll('.tile.card').forEach(t => {
      if (t.dataset.wired) return;
      t.dataset.wired = '1';
      if (fine) {
        t.addEventListener('mouseenter', () => hoverOn(t));
        t.addEventListener('mouseleave', () => hoverOff(t));
      }
      if (io) io.observe(t);
    });
    sync();
  };

  // colour dots on a card: show the car in that colour, and open the page in it
  function paintCard(tile, k) {
    const c = bySlug[tile.dataset.slug], o = c && c.colours[k];
    if (!o) return;
    tile.style.setProperty('--c-bg', o.bg); tile.style.setProperty('--c-yr', o.yr); tile.style.setProperty('--c-on', o.on);
    tile.querySelector('.body').src = `/img/cars/${o.img}.webp`;
    tile.querySelectorAll('.wheel').forEach((w, j) => { w.src = `/img/wheels/${o.img}-${j}.webp`; });
    tile.querySelector('.tile-a').href = `/cars/${c.slug}/${k ? '?c=' + k : ''}`;
    tile.querySelectorAll('.tdots button').forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)));
  }

  document.addEventListener('click', e => {
    const s = e.target.closest('[data-save]');
    if (s) { e.preventDefault(); L.toggleSave(s.dataset.save); pop(s); return; }
    const c = e.target.closest('[data-cmp]');
    if (c) { e.preventDefault(); L.toggleCompare(c.dataset.cmp); pop(c); return; }
    const d = e.target.closest('.tdots button');
    if (d) { e.preventDefault(); paintCard(d.closest('.tile'), +d.dataset.i); }
  });
  if (fine) document.addEventListener('mouseover', e => {
    const d = e.target.closest('.tdots button');
    if (d) paintCard(d.closest('.tile'), +d.dataset.i);
  });
  function pop(b) { b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' }); }

  // ---------- keep every button, the tray and the header count in step ----------
  const tray = document.getElementById('tray');
  function sync() {
    const saved = L.saved(), cmp = L.compare();
    document.querySelectorAll('[data-save]').forEach(b => {
      const on = saved.includes(b.dataset.save);
      b.setAttribute('aria-pressed', String(on));
      const t = b.querySelector('span'); if (t) t.textContent = on ? 'Saved' : 'Save';
    });
    document.querySelectorAll('[data-cmp]').forEach(b => {
      const on = cmp.includes(b.dataset.cmp);
      b.setAttribute('aria-pressed', String(on));
      const t = b.querySelector('span'); if (t) t.textContent = on ? 'Comparing' : 'Compare';
    });
    if (window.AM && AM.savedCount) AM.savedCount();
    if (!tray) return;
    tray.hidden = !cmp.length || location.pathname.startsWith('/compare');
    document.body.classList.toggle('has-tray', !tray.hidden);
    tray.innerHTML = '';
    if (tray.hidden) return;
    const list = document.createElement('div'); list.className = 'tray-cars';
    for (const slug of cmp) {
      const c = bySlug[slug], b = document.createElement('button');
      b.type = 'button'; b.className = 'tray-car'; b.setAttribute('aria-label', `Remove ${c.make} ${c.model} from compare`);
      b.style.setProperty('--c-bg', c.colours[0].bg);
      const img = document.createElement('img'); img.src = `/img/cars/${c.colours[0].img}.webp`; img.alt = '';
      const x = document.createElement('span'); x.textContent = '×';
      b.append(img, x);
      b.addEventListener('click', () => L.toggleCompare(slug));
      list.append(b);
    }
    const go = document.createElement('a');
    go.className = 'btn wa tray-go';
    if (cmp.length < 2) { go.removeAttribute('href'); go.setAttribute('aria-disabled', 'true'); go.textContent = 'Pick one more'; }
    else { go.href = `/compare/?cars=${cmp.join(',')}`; go.textContent = `Compare ${cmp.length}`; }
    tray.append(list, go);
  }
  L.sync = sync;
  addEventListener('storage', e => { if (e.key && e.key.startsWith('am-')) sync(); });

  window.AM = window.AM || {};
  AM.lot = L;
  document.addEventListener('DOMContentLoaded', () => {
    L.wire();
    // phones: keep the compare tray off the big car's buttons while they're on screen
    const acts = document.querySelector('.show[data-has-car] .acts');
    if (acts && 'IntersectionObserver' in window)
      new IntersectionObserver(([en]) => document.body.classList.toggle('hero-on', en.isIntersecting)).observe(acts);
  });
})();
