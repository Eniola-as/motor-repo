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
FONTS = "https://fonts.googleapis.com/css2?family=Anton&family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@600;700&display=swap"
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
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="{FONTS}" rel="stylesheet">
<link rel="stylesheet" href="/css/site.css">
<style>{theme_css(theme)}</style>
{saved}</head>
"""


def header(current):
    links = [("/cars/", "All cars"), ("/visit/", "Visit us")]
    nav = "".join(f'<a href="{h}"{" aria-current=page" if h == current else ""}>{t}</a>' for h, t in links)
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


def pic_html(c, alt=""):
    """The car picture: body, rolling wheels, paint shine, lights, hotspot layer. Mirrors AM.picHTML."""
    src = f"/img/cars/{c['img']}.webp"
    wheels = "".join(f'<img class="wheel" src="/img/wheels/{c["img"]}-{k}.webp" alt="" draggable="false" '
                     f'style="left:{b[0]}%;top:{b[1]}%;width:{b[2]}%">' for k, b in enumerate(c.get("wheels", [])))
    hx, hy = c["head"]
    t = c["tail"]
    return (f'<div class="pic"><div class="tilt"><img class="body" src="{src}" alt="{e(alt)}" draggable="false" fetchpriority="high">{wheels}'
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
  <div class="grid">{"".join(tile(x, x.get("_sold"), k) for k, x in enumerate(feat))}</div>
</section>
{visit_band()}
<script type="application/json" id="am-data">{as_json(data)}</script>
<script src="/js/theme.js" defer></script>
<script src="/js/showcase.js" defer></script>
</body>
</html>
"""


def build_cars(cars):
    brands = sorted({c["make"] for c in cars})
    conds = [x for x in ("Brand new", "Tokunbo", "Nigerian used") if any(c["cond"] == x for c in cars)]
    opts = "".join(f'<option value="{e(b)}">{e(b)}</option>' for b in brands)
    chips = '<button type="button" data-v="" aria-pressed="true">All</button>' + "".join(
        f'<button type="button" data-v="{e(x)}" aria-pressed="false">{e(x)}</button>' for x in conds)
    desc = f"All {len(cars)} cars at {S['name']}, Lagos: filter by brand, condition and price."
    return head(f"All cars · {S['name']}", desc, cars[0]["colours"][0], "/cars/", og=cars[0]["slug"], keep_saved=True) + f"""<body>
<div class="show">{header("/cars/")}</div>
<main id="main" class="wrap">
  <h1>All cars</h1>
  <p class="lead">Tokunbo and brand new, all on the lot in Lagos. Prices are negotiable unless marked "Call for price".</p>
  <div class="filters">
    <label>Brand<select id="brand"><option value="">All brands</option>{opts}</select></label>
    <label>Price<select id="price">
      <option value="">Any price</option><option value="0-20">Under ₦20m</option><option value="20-50">₦20m to ₦50m</option>
      <option value="50-">Over ₦50m</option><option value="call">Call for price</option></select></label>
    <div class="chips" id="cond" role="group" aria-label="Condition">{chips}</div>
  </div>
  <p class="count" id="count" aria-live="polite">{len(cars)} cars</p>
  <div class="grid">{"".join(tile(x, x.get("_sold")) for x in cars)}</div>
  <div class="empty" id="empty" hidden>No car matches those filters. <button class="btn ghost" id="reset" type="button">Clear filters</button></div>
  <p class="sample">{e(S['sample_note'])}</p>
</main>
{visit_band()}
<script src="/js/theme.js" defer></script>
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
    shots = "".join(f'<figure><img src="/img/interior/{s["img"]}.webp" alt="{e(s["label"])}" loading="lazy" width="800" height="600">'
                    f'<figcaption>{e(s["label"])}</figcaption></figure>' for s in S["interiors"])
    others = [x for x in cars if x["slug"] != car["slug"]][:3]
    stamp = '<div class="stamp" aria-label="Sold">SOLD</div>' if car.get("_sold") else ""
    repaint_note = any(o.get("repainted") for o in car["colours"])
    data = {"settings": {"phone_wa": S["phone_wa"]}, "car": car}
    title = f"{name(c)}{' ' + c['trim'] if c['trim'] else ''} for sale in Lagos · {S['name']}"
    desc = f"{name(c)} {c['trim']}, {c['cond'].lower()}, {c['km']}, {c['trans'].lower()}. {naira(c['price'])}. WhatsApp {S['name']} in Lagos."
    return head(title, desc, car["colours"][0], f"/cars/{car['slug']}/", og=car["slug"]) + f"""<body>
<section class="show" id="show" data-has-car>
{header("")}
<main id="main">
  <div class="stage">
    <div class="year" aria-hidden="true"><span>{c['year']}</span></div>
    <h1 class="model">{e(c['make'])} {e(c['model'])}<span>{e(c['trim'] or c['colour'])}</span></h1>
    <div class="car" id="car">{pic_html(c, name(c) + ', ' + c['colour'].lower())}</div>
    {stamp}
  </div>
  <div class="info">
    {sw}
    <div class="tags">{tags}</div>
    <div class="price">{price}</div>
    <div class="acts">
      <a class="btn wa js-wa" href="{e(wa_link(c, c['colour'] if many else ''))}" rel="noopener">{WA_ICON}WhatsApp us about this car</a>
      <a class="btn ghost" href="/cars/">All cars</a>
    </div>
    <p class="sample" id="repaint"{'' if car['colours'][0].get('repainted') else ' hidden'}>This colour is a digitally repainted stock photo.</p>
  </div>
</main>
</section>
<section class="wrap" aria-labelledby="specH">
  <a class="back" href="/cars/">← All cars</a>
  <h2 id="specH">The details</h2>
  <dl class="specs">{spec_html}</dl>
  <h2 id="inside">Inside</h2>
  <p class="lead">Interior photos are stock shots shared by every sample car; each real car gets its own.</p>
  <div class="shots">{shots}</div>
</section>
<section class="wrap" aria-labelledby="moreH" style="padding-top:0">
  <h2 id="moreH">More on the lot</h2>
  <div class="grid">{"".join(tile(x, x.get("_sold")) for x in others)}</div>
</section>
{visit_band()}
<script type="application/json" id="am-data">{as_json(data)}</script>
<script src="/js/theme.js" defer></script>
<script src="/js/car.js" defer></script>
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
    page("/404.html", build_404(cars))
    sitemap(cars)
    print(f"Built {len(cars)} car pages into {DIST}")


if __name__ == "__main__":
    main()
