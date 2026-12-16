#!/usr/bin/env python3
"""Build the Adewale Motors demo site into dist/.

Standard library only, so Netlify needs no extra packages.
Edit data/cars.json, then run:  python3 build.py
"""
import json
import os
import shutil
from datetime import date, datetime
from html import escape
from pathlib import Path

ROOT = Path(__file__).parent
DIST = ROOT / "dist"
DATA = json.loads((ROOT / "data" / "cars.json").read_text(encoding="utf-8"))
S = DATA["settings"]
BASE = os.environ.get("URL", "").rstrip("/")  # Netlify sets URL during a build
SOLD_DAYS = 7
WA_ICON = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4a.5.5 0 0 0 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2c0-.2-.2-.2-.4-.3Z"/></svg>')
e = lambda v: escape(str(v), quote=True)


# ---------- data helpers ----------

def sold_state(car, today):
    """Return (visible, sold). Sold cars stay up with a stamp for SOLD_DAYS, then drop off."""
    if not car.get("sold_on"):
        return True, False
    days = (today - datetime.strptime(car["sold_on"], "%Y-%m-%d").date()).days
    return days <= SOLD_DAYS, True


def naira(n):
    if not n:
        return "Call for price"
    return "₦" + (f"{n / 1e6:.1f}" if n % 1_000_000 else f"{n // 1_000_000}") + "m"


def name(c):
    return f'{c["year"]} {c["make"]} {c["model"]}'


def wa_link(car, colour=""):
    from urllib.parse import quote
    what = name(car) + (f" in {colour.lower()}" if colour else "")
    text = f"Hi, I'm interested in the {what} ({car['cond'].lower()}, {naira(car['price'])}). Is it still available?"
    return f"https://wa.me/{S['phone_wa']}?text={quote(text)}"


def lum(hex_):
    r, g, b = (int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def theme_css(t):
    dark = lum(t["bg"]) < 0.4
    return (f':root{{--ground:{t["bg"]};--yr:{t["yr"]};--on:{t["on"]};--bg:{t["page"]};--ink:{t["on"]};'
            f'--deep:{t["deep"]};--cta:{"#f4f4f2" if dark else "#111"};--cta-ink:{"#111" if dark else "#fff"}}}')


def as_json(obj):
    return json.dumps(obj, ensure_ascii=False).replace("</", "<\\/")


# ---------- shared pieces ----------

def head(title, desc, theme, path, og=None, keep_saved=False):
    url = f"{BASE}{path}" if BASE else path
    og_tags = ""
    if og:
        img = f"{BASE}/img/og/{og}.jpg" if BASE else f"/img/og/{og}.jpg"
        og_tags = (f'<meta property="og:image" content="{e(img)}">\n<meta property="og:image:width" content="1200">\n'
                   f'<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">\n')
    # pages without a car of their own keep the colour of the last car viewed
    saved = ("<script>try{var t=JSON.parse(sessionStorage.getItem('am-theme'));if(t){var s=document.documentElement.style,"
             "d=(function(h){var r=parseInt(h.substr(1,2),16)/255,g=parseInt(h.substr(3,2),16)/255,b=parseInt(h.substr(5,2),16)/255;"
             "return .2126*r+.7152*g+.0722*b<.4})(t.bg);s.setProperty('--ground',t.bg);s.setProperty('--yr',t.yr);"
             "s.setProperty('--on',t.on);s.setProperty('--bg',t.page);s.setProperty('--ink',t.on);s.setProperty('--deep',t.deep);"
             "s.setProperty('--cta',d?'#f4f4f2':'#111');s.setProperty('--cta-ink',d?'#111':'#fff')}}catch(x){}</script>\n") if keep_saved else ""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="theme-color" content="{theme['bg']}">
<link rel="canonical" href="{e(url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{e(S['name'])}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{e(url)}">
{og_tags}<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/anton-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/barlow-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/fonts.css">
<link rel="stylesheet" href="/css/site.css">
<style>{theme_css(theme)}</style>
<script>addEventListener('pagereveal',function(v){{if(v.viewTransition)document.documentElement.classList.add('vt')}})</script>
{saved}</head>
"""


def header(current):
    links = [("/cars/", "All cars"), ("/visit/", "Visit us")]
    nav = "".join(f'<a href="{h}"{" aria-current=page" if h == current else ""}>{t}</a>' for h, t in links)
    nav += (f'<a class="savedLink" href="/saved/"{" aria-current=page" if current == "/saved/" else ""} aria-label="Saved cars">'
            f'{HEART}<span class="lbl">Saved</span><b id="savedN" hidden></b></a>')
    night = f'<button class="nightBtn" id="nightBtn" type="button" aria-pressed="false" aria-label="Night mode">{MOON}<span>Night</span></button>'
    return (f'<a class="skip" href="#main">Skip to content</a>\n<header class="top">'
            f'<a class="mark" href="/">{e(S["name"])}<small>{e(S["tagline"])}</small></a><nav>{nav}{night}</nav></header>')


def visit_band(heading_tag="h2"):
    map_url = "https://www.google.com/maps/search/?api=1&query=" + S["map_query"].replace(" ", "+")
    return f"""<section class="visit" id="visit" aria-labelledby="visitH">
  <div class="in">
    <div>
      <{heading_tag} id="visitH">Come and see it in person</{heading_tag}>
      <p>Every car on this site is on the lot. Call or WhatsApp before you come so it's ready for a test drive.</p>
      <a class="btn wa" href="https://wa.me/{e(S['phone_wa'])}" rel="noopener">{WA_ICON}WhatsApp {e(S['phone_display'])}</a>
    </div>
    <dl>
      <div><dt>Address</dt><dd>{e(S['address'])}</dd></div>
      <div><dt>Open</dt><dd>{e(S['hours'])}</dd></div>
      <div><dt>Phone</dt><dd>{e(S['phone_display'])}</dd></div>
      <div><dt>Map</dt><dd><a href="{e(map_url)}" rel="noopener">Open in Google Maps</a></dd></div>
    </dl>
  </div>
  <p class="foot">{e(S['name'])} is a placeholder name. Address, hours, number, stock and prices are samples. Car photos from Pexels.</p>
</section>"""


def tile(car, sold, k=None):
    c0 = car["colours"][0]
    extra = f' · {len(car["colours"])} colours' if len(car["colours"]) > 1 else ""
    data_k = f' data-k="{k}"' if k is not None else ""
    return (f'<a class="tile" href="/cars/{car["slug"]}/"{data_k} data-brand="{e(car["make"])}" data-cond="{e(car["cond"])}" '
            f'data-price="{car["price"]}" style="--c-bg:{c0["bg"]};--c-yr:{c0["yr"]};--c-on:{c0["on"]}">'
            f'<span class="y" aria-hidden="true">{car["year"]}</span>'
            f'{"<span class=sold>Sold</span>" if sold else ""}'
            f'<div class="pic"><img src="/img/cars/{c0["img"]}.webp" alt="" loading="lazy" decoding="async"></div>'
            f'<strong>{e(car["make"])} {e(car["model"])}</strong>'
            f'<span>{car["year"]} · {e(car["cond"])} · {naira(car["price"])}{extra}</span></a>')


MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 14.5A8.5 8.5 0 0 1 9.5 3a8.5 8.5 0 1 0 11.5 11.5Z"/></svg>'
HEART = ('<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.6 4 7.2 4c2 0 3.4 1.1 4.8 2.8C13.4 5.1 14.8 4 16.8 4'
         'c3.6 0 5.8 3.6 4.5 7.1-1.8 4.8-9.3 9.4-9.3 9.4Z"/></svg>')
SCALE = ('<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M5 21h14M4 8h16M6 8l-3 7a3.5 3.5 0 0 0 6 0L6 8Zm12 0-3 7a3.5 3.5 0 0 0 6 0l-3-7Z"/></svg>')
SHARE = ('<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>')
KEY = ('<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="15" r="4.5"/><path d="M11.2 11.8 20 3m-4 4 3 3m-5.5-.5 2 2"/></svg>')


def km_num(c):
    return int("".join(ch for ch in c["km"] if ch.isdigit()) or 0)


def lot_json(cars):
    """Everything the browser needs to draw cards, saved lists and the compare table."""
    keep = ("slug", "make", "model", "trim", "year", "cond", "price", "km", "trans", "engine", "fuel", "colours", "_sold")
    return as_json([{k: c[k] for k in keep if k in c} for c in cars])


def card(car, sold, k=None):
    """A car tile for the All cars, car, saved and compare pages: the car on it can roll,
    plus save, compare and colour buttons that sit outside the link."""
    c0 = car["colours"][0]
    slug = car["slug"]
    extra = f' · {len(car["colours"])} colours' if len(car["colours"]) > 1 else ""
    wheels = "".join(f'<img class="wheel" src="/img/wheels/{c0["img"]}-{k}.webp" alt="" loading="lazy" '
                     f'style="left:{b[0]}%;top:{b[1]}%;width:{b[2]}%">' for k, b in enumerate(c0.get("wheels", [])))
    t = c0["tail"]
    radii = ",".join(str(w[3]) for w in c0.get("wheels", []))
    dots = ""
    if len(car["colours"]) > 1:
        dots = '<div class="tdots">' + "".join(
            f'<button type="button" data-i="{k}" style="--d:{o["dot"]}" aria-label="Show in {e(o["colour"].lower())}" '
            f'aria-pressed="{"true" if k == 0 else "false"}"></button>' for k, o in enumerate(car["colours"])) + "</div>"
    who = f'{car["make"]} {car["model"]}'
    dk = f' data-k="{k}"' if k is not None else ""
    return (f'<div class="tile card" data-slug="{slug}" data-brand="{e(car["make"])}" data-cond="{e(car["cond"])}" '
            f'data-price="{car["price"]}" data-year="{car["year"]}" data-km="{km_num(car)}" '
            f'data-colours="{e("|".join(o["colour"] for o in car["colours"]))}" '
            f'style="--c-bg:{c0["bg"]};--c-yr:{c0["yr"]};--c-on:{c0["on"]}">'
            f'<a class="tile-a" href="/cars/{slug}/"{dk}>'
            f'<span class="y" aria-hidden="true">{car["year"]}</span>'
            f'{"<span class=sold>Sold</span>" if sold else ""}'
            f'<div class="pic" data-r="{radii}" style="view-transition-name:car-{slug}"><div class="tilt">'
            f'<img class="body" src="/img/cars/{c0["img"]}.webp" alt="" loading="lazy" decoding="async">{wheels}</div>'
            f'<i class="rear" style="left:{t[0]}%;top:{t[1]}%;width:{t[2]}%;height:{t[3]}%"></i></div>'
            f'<strong>{e(who)}</strong>'
            f'<span class="meta">{car["year"]} · {e(car["cond"])} · {e(car["km"])} · {naira(car["price"])}{extra}</span></a>'
            f'<div class="tools">'
            f'<button type="button" class="tbtn" data-save="{slug}" aria-pressed="false" aria-label="Save {e(who)}">{HEART}</button>'
            f'<button type="button" class="tbtn" data-cmp="{slug}" aria-pressed="false" aria-label="Compare {e(who)}">{SCALE}</button>'
            f'</div>{dots}</div>')


def dock(ctabar=""):
    """Fixed bottom area: the compare tray, and on car pages the phone price bar."""
    return (f'<div class="dock" id="dock"><div class="tray" id="tray" hidden aria-label="Cars to compare"></div>{ctabar}</div>'
            '<div class="toast" id="toast" role="status" aria-live="polite"></div>')


def pic_html(c, alt="", vt=""):
    """The car picture: body, rolling wheels, paint shine, lights, hotspot layer. Mirrors AM.picHTML."""
    src = f"/img/cars/{c['img']}.webp"
    wheels = "".join(f'<img class="wheel" src="/img/wheels/{c["img"]}-{k}.webp" alt="" draggable="false" '
                     f'style="left:{b[0]}%;top:{b[1]}%;width:{b[2]}%">' for k, b in enumerate(c.get("wheels", [])))
    hx, hy = c["head"]
    t = c["tail"]
    vt_style = f' style="view-transition-name:{vt}"' if vt else ""
    return (f'<div class="pic"{vt_style}><div class="tilt"><img class="body" src="{src}" alt="{e(alt)}" draggable="false" fetchpriority="high">{wheels}'
            f'<i class="sheen" style="-webkit-mask-image:url({src});mask-image:url({src})"></i></div>'
            f'<i class="beam" style="left:{hx}%;top:{hy}%"></i><i class="head" style="left:{hx}%;top:{hy}%"></i>'
            f'<i class="rear" style="left:{t[0]}%;top:{t[1]}%;width:{t[2]}%;height:{t[3]}%"></i><div class="spots"></div></div>')


def page(path, html):
    out = DIST / path.strip("/") / "index.html" if not path.endswith(".html") else DIST / path.strip("/")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")


# ---------- pages ----------

def build_home(cars):
    feat = [c for c in cars if c.get("featured")] or cars
    c = {**feat[0], **feat[0]["colours"][0]}
    tags = "".join(f"<b>{e(t)}</b>" for t in (c["cond"], c["km"], c["trans"]))
    price = naira(c["price"]) + ('<small>Negotiable</small>' if c["price"] else "")
    data = {"settings": {"phone_wa": S["phone_wa"]}, "cars": feat}
    desc = f"{S['name']}: tokunbo and brand-new cars in Lagos. Swipe through the lot, then WhatsApp us about the one you like."
    return head(f"{S['name']} · Tokunbo and brand-new cars in Lagos", desc, feat[0]["colours"][0], "/", og=feat[0]["slug"]) + f"""<body>
<section class="show" id="show" data-has-car aria-roledescription="carousel" aria-label="Featured cars">
{header("/")}
<main id="main">
  <div class="stage" id="stage">
    <div class="year" aria-hidden="true"><span id="year">{c['year']}</span></div>
    <h1 class="model" id="model">{e(c['make'])} {e(c['model'])}<span>{e(c['trim'] or c['colour'])}</span></h1>
    <div class="car" id="car">{pic_html(c, name(c) + ', ' + c['colour'].lower())}</div>
  </div>
  <div class="info">
    <div class="sw" id="sw" hidden></div>
    <div class="tags" id="tags">{tags}</div>
    <div class="price" id="price">{price}</div>
    <div class="acts">
      <a class="btn wa" id="wa" href="{e(wa_link(c))}" rel="noopener">{WA_ICON}WhatsApp us about this car</a>
      <a class="btn ghost" id="more" href="/cars/{c['slug']}/">Details</a>
    </div>
    <div class="nav2">
      <button class="arrow" id="prev" type="button" aria-label="Previous car">←</button>
      <span id="count" aria-live="polite">1 of {len(feat)}</span>
      <button class="arrow" id="next" type="button" aria-label="Next car">→</button>
    </div>
    <p class="sample">{e(S['sample_note'])}</p>
  </div>
</main>
</section>
<section class="wrap" aria-labelledby="lotH">
  <h2 id="lotH">Every car on the lot</h2>
  <p class="lead">Tap one to bring it to the front, or <a href="/cars/">see them all with filters</a>.</p>
  <div class="grid">{"".join(card(x, x.get("_sold"), k) for k, x in enumerate(feat))}</div>
</section>
{visit_band()}
{dock()}
<script type="application/json" id="am-lot">{lot_json(cars)}</script>
<script type="application/json" id="am-data">{as_json(data)}</script>
<script src="/js/theme.js" defer></script>
<script src="/js/lot.js" defer></script>
<script src="/js/showcase.js" defer></script>
</body>
</html>
"""


def build_cars(cars):
    brands = sorted({c["make"] for c in cars})
    conds = [x for x in ("Brand new", "Tokunbo", "Nigerian used") if any(c["cond"] == x for c in cars)]
    dots = {}
    for c in cars:
        for o in c["colours"]:
            dots.setdefault(o["colour"], o["dot"])

    def group(key, label, values, dot=False):
        btns = "".join(f'<button type="button" data-v="{e(v)}" aria-pressed="false">'
                       f'{f"<i style=--d:{dots[v]}></i>" if dot else ""}{e(v)}</button>' for v in values)
        return f'<fieldset class="fgroup"><legend>{label}</legend><div class="chips" data-key="{key}">{btns}</div></fieldset>'

    desc = f"All {len(cars)} cars at {S['name']}, Lagos: filter by brand, condition, colour and price, then save or compare."
    return head(f"All cars · {S['name']}", desc, cars[0]["colours"][0], "/cars/", og=cars[0]["slug"], keep_saved=True) + f"""<body>
<div class="show">{header("/cars/")}</div>
<main id="main" class="wrap">
  <h1>All cars</h1>
  <p class="lead">Tokunbo and brand new, all on the lot in Lagos. Prices are negotiable unless marked "Call for price".
  Tap ♡ to save a car, or the scales to compare up to three.</p>
  <div class="fbar" id="fbar">
    <p class="count" id="count" aria-live="polite">{len(cars)} cars</p>
    <div class="applied" id="applied" aria-label="Filters in use"></div>
    <button class="btn ghost fopen" id="fopen" type="button" aria-controls="filters" aria-expanded="false">Filter &amp; sort<b id="fn" hidden></b></button>
  </div>
  <div class="filters" id="filters">
    <div class="fhead"><strong>Filter &amp; sort</strong><button type="button" class="x" id="fclose" aria-label="Close">×</button></div>
    <div class="fbody">
      <label class="fsel">Sort<select id="sort">
        <option value="">Featured</option><option value="price-asc">Price, low to high</option><option value="price-desc">Price, high to low</option>
        <option value="year">Newest first</option><option value="km">Lowest mileage</option></select></label>
      <label class="fsel">Price<select id="price">
        <option value="">Any price</option><option value="0-20">Under ₦20m</option><option value="20-50">₦20m to ₦50m</option>
        <option value="50-">Over ₦50m</option><option value="call">Call for price</option></select></label>
      {group("brand", "Brand", brands)}
      {group("cond", "Condition", conds)}
      {group("colour", "Colour", sorted(dots), dot=True)}
    </div>
    <div class="ffoot"><button type="button" class="btn ghost" id="fclear">Clear all</button><button type="button" class="btn wa" id="fshow">Show cars</button></div>
  </div>
  <div class="grid" id="grid">{"".join(card(x, x.get("_sold")) for x in cars)}</div>
  <div class="empty" id="empty" hidden>No car matches those filters. <button class="btn ghost" id="reset" type="button">Clear filters</button></div>
  <p class="sample">{e(S['sample_note'])}</p>
</main>
{visit_band()}
{dock()}
<script type="application/json" id="am-lot">{lot_json(cars)}</script>
<script src="/js/theme.js" defer></script>
<script src="/js/lot.js" defer></script>
<script src="/js/cars.js" defer></script>
</body>
</html>
"""


def build_car(car, cars):
    c = {**car, **car["colours"][0]}
    many = len(car["colours"]) > 1
    sw = ""
    if many:
        dots = "".join(f'<button type="button" style="--d:{o["dot"]}" aria-label="{e(o["colour"])}" aria-pressed="{"true" if k == 0 else "false"}"></button>'
                       for k, o in enumerate(car["colours"]))
        sw = f'<div class="sw" id="sw">{dots}<span id="swName">{e(c["colour"])}</span></div>'
    tags = "".join(f"<b>{e(t)}</b>" for t in (c["cond"], c["km"], c["trans"]))
    price = naira(c["price"]) + ('<small>Negotiable</small>' if c["price"] else "")
    specs = [("Year", c["year"]), ("Mileage", c["km"]), ("Condition", c["cond"]), ("Transmission", c["trans"]),
             ("Engine", c["engine"]), ("Fuel", c["fuel"]), ("Colour", c["colour"]), ("Location", "Lagos")]
    spec_html = "".join(f'<div><dt>{k}</dt><dd{" id=specColour" if k == "Colour" else ""}>{e(v)}</dd></div>' for k, v in specs)
    who = f"{c['make']} {c['model']}"

    # condition report and features
    marks = {"ok": ("✓", "Checked"), "warn": ("!", "Worth knowing")}
    report = "".join(f'<li class="r-{s}"><span class="mk" aria-label="{marks[s][1]}">{marks[s][0]}</span>'
                     f'<div><strong>{e(lbl)}</strong><span>{e(txt)}</span></div></li>' for lbl, s, txt in car.get("report", []))
    feats = "".join(f'<div class="fcol"><h3>{e(g)}</h3><ul>{"".join(f"<li>{e(x)}</li>" for x in items)}</ul></div>'
                    for g, items in car.get("features", {}).items())

    # photos: the car itself, then the interior shots
    photos = [{"src": f"/img/cars/{c['img']}.webp", "alt": f"{name(c)}, side view", "label": "Outside", "ext": True}] + [
        {"src": f"/img/interior/{s['img']}.webp", "alt": s["label"], "label": s["label"]} for s in S["interiors"]]
    gal = "".join(f'<button type="button" class="g{" g-ext" if p.get("ext") else ""}" data-i="{k}" aria-label="Open photo: {e(p["label"])}">'
                  f'<img src="{p["src"]}" alt="{e(p["alt"])}" loading="lazy"{"" if p.get("ext") else " width=800 height=600"}>'
                  f'<span>{e(p["label"])}</span></button>' for k, p in enumerate(photos))
    thumbs = "".join(f'<button type="button" data-i="{k}" aria-label="Photo {k + 1}: {e(p["label"])}"><img src="{p["src"]}" alt=""></button>'
                     for k, p in enumerate(photos))

    # similar cars: same make or condition and a close price score highest
    def score(x):
        s = (3 if x["make"] == car["make"] else 0) + (2 if x["cond"] == car["cond"] else 0)
        if x["price"] and car["price"]:
            s += max(0, 2 - abs(x["price"] - car["price"]) / car["price"] * 2)
        return s
    similar = sorted((x for x in cars if x["slug"] != car["slug"]), key=score, reverse=True)[:3]

    stamp = '<div class="stamp" aria-label="Sold">SOLD</div>' if car.get("_sold") else ""
    data = {"settings": {"phone_wa": S["phone_wa"], "name": S["name"]}, "car": car}
    title = f"{name(c)}{' ' + c['trim'] if c['trim'] else ''} for sale in Lagos · {S['name']}"
    desc = f"{name(c)} {c['trim']}, {c['cond'].lower()}, {c['km']}, {c['trans'].lower()}. {naira(c['price'])}. WhatsApp {S['name']} in Lagos."
    wa = e(wa_link(c, c['colour'] if many else ''))
    ctabar = (f'<div class="ctabar" id="ctabar" aria-hidden="true"><div><strong>{e(who)}</strong><span>{naira(c["price"])}</span></div>'
              f'<a class="btn wa js-wa" href="{wa}" rel="noopener" tabindex="-1">{WA_ICON}Still available?</a></div>')
    return head(title, desc, car["colours"][0], f"/cars/{car['slug']}/", og=car["slug"]) + f"""<body>
<section class="show" id="show" data-has-car>
{header("")}
<main id="main">
  <div class="stage">
    <div class="year" aria-hidden="true"><span>{c['year']}</span></div>
    <h1 class="model">{e(c['make'])} {e(c['model'])}<span>{e(c['trim'] or c['colour'])}</span></h1>
    <div class="car" id="car">{pic_html(c, name(c) + ', ' + c['colour'].lower(), vt="car-" + car["slug"])}</div>
    {stamp}
  </div>
  <div class="info">
    {sw}
    <div class="tags">{tags}</div>
    <div class="price">{price}</div>
    <div class="acts" id="acts">
      <a class="btn wa js-wa" href="{wa}" rel="noopener">{WA_ICON}Is it still available?</a>
      <button class="btn ghost" id="tdOpen" type="button">{KEY}Book a test drive</button>
    </div>
    <div class="minis">
      <button type="button" class="mini" data-save="{car['slug']}" aria-pressed="false">{HEART}<span>Save</span></button>
      <button type="button" class="mini" data-cmp="{car['slug']}" aria-pressed="false">{SCALE}<span>Compare</span></button>
      <button type="button" class="mini" id="share">{SHARE}<span>Share</span></button>
    </div>
    <p class="sample" id="repaint"{'' if car['colours'][0].get('repainted') else ' hidden'}>This colour is a digitally repainted stock photo.</p>
  </div>
</main>
</section>
<section class="wrap" aria-labelledby="specH">
  <a class="back" href="/cars/">← All cars</a>
  <h2 id="specH">The details</h2>
  <dl class="specs">{spec_html}</dl>
  <div class="two">
    <div>
      <h2 id="reportH">Condition report</h2>
      <ul class="report">{report}</ul>
      <p class="sample">Sample report. Each real car gets its own after our mechanic checks it.</p>
    </div>
    <div>
      <h2 id="featH">What it comes with</h2>
      <div class="feats">{feats}</div>
      <p class="sample">Sample list. Ask us to confirm any feature on the actual car.</p>
    </div>
  </div>
  <h2 id="inside">Photos</h2>
  <p class="lead">Tap a photo to see it full screen and zoom in. Interior shots are stock photos shared by every sample car.</p>
  <div class="gallery" id="gallery">{gal}</div>
</section>
<section class="wrap" aria-labelledby="simH" style="padding-top:0">
  <h2 id="simH">Similar cars</h2>
  <div class="grid">{"".join(card(x, x.get("_sold")) for x in similar)}</div>
</section>
<section class="wrap" id="recentBox" aria-labelledby="recH" style="padding-top:0" hidden>
  <h2 id="recH">You looked at</h2>
  <div class="grid" id="recent"></div>
</section>
{visit_band()}
{dock(ctabar)}
<dialog class="sheetd" id="td" aria-labelledby="tdH">
  <div class="fhead"><strong id="tdH">Book a test drive</strong><button type="button" class="x" id="tdClose" aria-label="Close">×</button></div>
  <p>Pick a day and a time. We reply on WhatsApp to confirm. We're open {e(S['hours'])}.</p>
  <fieldset class="fgroup"><legend>Day</legend><div class="chips" id="tdDay"></div></fieldset>
  <fieldset class="fgroup"><legend>Time</legend><div class="chips" id="tdTime">
    <button type="button" data-v="in the morning" aria-pressed="true">Morning</button>
    <button type="button" data-v="around midday" aria-pressed="false">Midday</button>
    <button type="button" data-v="in the afternoon" aria-pressed="false">Afternoon</button></div></fieldset>
  <a class="btn wa" id="tdGo" href="#" rel="noopener">{WA_ICON}Send on WhatsApp</a>
</dialog>
<dialog class="lb" id="lb" aria-label="Photos">
  <div class="lb-top"><span id="lbN"></span><span class="lb-hint">Pinch or double-tap to zoom</span><button type="button" class="x" id="lbX" aria-label="Close photos">×</button></div>
  <div class="lb-view" id="lbView"><div class="lb-track" id="lbTrack"></div></div>
  <button type="button" class="lb-nav lb-prev" id="lbPrev" aria-label="Previous photo">‹</button>
  <button type="button" class="lb-nav lb-next" id="lbNext" aria-label="Next photo">›</button>
  <div class="lb-thumbs" id="lbThumbs">{thumbs}</div>
</dialog>
<script type="application/json" id="am-data">{as_json(data)}</script>
<script type="application/json" id="am-lot">{lot_json(cars)}</script>
<script src="/js/theme.js" defer></script>
<script src="/js/lot.js" defer></script>
<script src="/js/car.js" defer></script>
</body>
</html>
"""


def build_saved(cars):
    desc = f"The cars you saved at {S['name']}. Send the list to us on WhatsApp or compare them."
    return head(f"Saved cars · {S['name']}", desc, cars[0]["colours"][0], "/saved/", keep_saved=True) + f"""<body>
<div class="show">{header("/saved/")}</div>
<main id="main" class="wrap">
  <h1>Saved cars</h1>
  <p class="lead" id="savedLead">Cars you tap ♡ on stay here on this phone or computer.</p>
  <div class="acts left" id="savedActs" hidden>
    <a class="btn wa" id="savedWa" href="#" rel="noopener">{WA_ICON}Send my list on WhatsApp</a>
    <button class="btn ghost" id="savedCmp" type="button">{SCALE}Compare these</button>
  </div>
  <div class="grid" id="savedGrid"></div>
  <div class="empty" id="savedEmpty" hidden>Nothing saved yet. Tap ♡ on any car to keep it here. <a class="btn ghost" href="/cars/">See all cars</a></div>
</main>
{visit_band()}
{dock()}
<script type="application/json" id="am-lot">{lot_json(cars)}</script>
<script type="application/json" id="am-data">{as_json({"settings": {"phone_wa": S["phone_wa"]}})}</script>
<script src="/js/theme.js" defer></script>
<script src="/js/lot.js" defer></script>
<script src="/js/saved.js" defer></script>
</body>
</html>
"""


def build_compare(cars):
    desc = f"Compare up to three cars from {S['name']} side by side."
    return head(f"Compare cars · {S['name']}", desc, cars[0]["colours"][0], "/compare/", keep_saved=True) + f"""<body>
<div class="show">{header("")}</div>
<main id="main" class="wrap">
  <h1>Compare</h1>
  <p class="lead" id="cmpLead">Up to three cars side by side. Rows where they differ are marked.</p>
  <label class="onlyDiff"><input type="checkbox" id="onlyDiff"> Show only the differences</label>
  <div class="cmpWrap" id="cmpWrap"></div>
  <div class="empty" id="cmpEmpty" hidden>Pick two or three cars to compare. Tap the scales on any car. <a class="btn ghost" href="/cars/">See all cars</a></div>
</main>
{visit_band()}
<script type="application/json" id="am-lot">{lot_json(cars)}</script>
<script type="application/json" id="am-data">{as_json({"settings": {"phone_wa": S["phone_wa"]}})}</script>
<script src="/js/theme.js" defer></script>
<script src="/js/lot.js" defer></script>
<script src="/js/compare.js" defer></script>
</body>
</html>
"""


def build_visit(cars):
    desc = f"Visit {S['name']} in Lagos: {S['address']}. {S['hours']}."
    return head(f"Visit us · {S['name']}", desc, cars[0]["colours"][0], "/visit/", keep_saved=True) + f"""<body>
<div class="show">{header("/visit/")}</div>
<main id="main">
{visit_band("h1")}
<section class="wrap">
  <h2>Before you come</h2>
  <p class="lead">Send us the car you want on WhatsApp and we'll have it washed, parked at the front and ready to drive.
  Bring a valid ID for the test drive. <a href="/cars/">See every car on the lot.</a></p>
</section>
</main>
<script src="/js/theme.js" defer></script>
</body>
</html>
"""


def build_404(cars):
    data = {"cars": cars}
    return head(f"Page not found · {S['name']}", "This page doesn't exist.", cars[0]["colours"][0], "/404.html", keep_saved=True) + f"""<body>
<section class="show" data-has-car>
{header("")}
<main id="main">
  <div class="stage" style="min-height:min(46vw,420px)"><div class="car" id="car" style="margin-top:6%"></div></div>
  <div class="info lost-text">
    <h1>That car has left the lot</h1>
    <p>The page you wanted isn't here. It may have been sold.</p>
    <a class="btn wa" href="/cars/">See the cars still here</a>
  </div>
</main>
</section>
<script type="application/json" id="am-data">{as_json(data)}</script>
<script src="/js/theme.js" defer></script>
<script src="/js/lost.js" defer></script>
</body>
</html>
"""


def sitemap(cars):
    if not BASE:
        return
    urls = ["/", "/cars/", "/visit/"] + [f"/cars/{c['slug']}/" for c in cars]
    body = "".join(f"<url><loc>{BASE}{u}</loc></url>" for u in urls)
    (DIST / "sitemap.xml").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{body}</urlset>')
    (DIST / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n")


def security_headers():
    """Write dist/_headers for Netlify. The content policy allows only this site's own scripts plus the
    exact inline scripts the build wrote (by hash), so a script slipped into a page would not run."""
    import base64, hashlib, re
    inline = set()
    for f in DIST.rglob("*.html"):
        for attrs, body in re.findall(r"<script([^>]*)>(.*?)</script>", f.read_text(encoding="utf-8"), re.S):
            if "src=" not in attrs and "application/json" not in attrs and body.strip():
                inline.add("'sha256-" + base64.b64encode(hashlib.sha256(body.encode()).digest()).decode() + "'")
    csp = "; ".join([
        "default-src 'self'",
        "script-src 'self' " + " ".join(sorted(inline)),
        "style-src 'self' 'unsafe-inline'",   # per-car colours are set inline
        "font-src 'self'",
        "img-src 'self' data:",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'self'",
        "upgrade-insecure-requests",
    ])
    rules = {
        "Content-Security-Policy": csp,
        "X-Frame-Options": "SAMEORIGIN",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), "
                              "accelerometer=(), gyroscope=(), magnetometer=(), browsing-topics=()",
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Resource-Policy": "same-site",
        "Cross-Origin-Embedder-Policy": "require-corp",   # fine: fonts, images and scripts all come from this site
    }
    (DIST / "_headers").write_text("/*\n" + "".join(f"  {k}: {v}\n" for k, v in rules.items()), encoding="utf-8")


def main():
    today = date.fromisoformat(os.environ["BUILD_DATE"]) if os.environ.get("BUILD_DATE") else date.today()
    cars = []
    for car in DATA["cars"]:
        visible, sold = sold_state(car, today)
        if visible:
            cars.append({**car, "_sold": sold})
    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(ROOT / "static", DIST)
    page("/", build_home(cars))
    page("/cars/", build_cars(cars))
    for car in cars:
        page(f"/cars/{car['slug']}/", build_car(car, cars))
    page("/visit/", build_visit(cars))
    page("/saved/", build_saved(cars))
    page("/compare/", build_compare(cars))
    page("/404.html", build_404(cars))
    sitemap(cars)
    security_headers()
    print(f"Built {len(cars)} car pages into {DIST}")


if __name__ == "__main__":
    main()
