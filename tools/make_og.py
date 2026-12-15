#!/usr/bin/env python3
"""Make the 1200x630 link-preview image for each car (what WhatsApp shows when a car link is shared).

Needs Pillow:  pip install pillow
Run after adding a car:  python3 tools/make_og.py
"""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "data" / "cars.json").read_text(encoding="utf-8"))
OUT = ROOT / "static" / "img" / "og"
OUT.mkdir(parents=True, exist_ok=True)


def font(size, bold=True):
    for f in ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
              "/Library/Fonts/Arial Bold.ttf", "C:/Windows/Fonts/arialbd.ttf"]:
        if Path(f).exists():
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def naira(n):
    if not n:
        return "Call for price"
    return "₦" + (f"{n / 1e6:.1f}" if n % 1_000_000 else f"{n // 1_000_000}") + "m"


for car in DATA["cars"]:
    c = car["colours"][0]
    W, H = 1200, 630
    im = Image.new("RGB", (W, H), c["bg"])
    d = ImageDraw.Draw(im)
    # the year, huge, behind the car
    yf = font(360)
    d.text((W // 2, 165), str(car["year"]), font=yf, fill=c["yr"], anchor="mm")
    pic = Image.open(ROOT / "static" / "img" / "cars" / f'{c["img"]}.webp').convert("RGBA")
    pic.thumbnail((900, 300))
    x, y = (W - pic.width) // 2, 470 - pic.height
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse((x + 40, 455, x + pic.width - 40, 490), fill=(0, 0, 0, 90))
    im.paste(shadow.filter(ImageFilter.GaussianBlur(10)), (0, 0), shadow.filter(ImageFilter.GaussianBlur(10)))
    im.paste(pic, (x, y), pic)
    d.text((W // 2, 532), f'{car["year"]} {car["make"]} {car["model"]} {car["trim"]}'.strip(), font=font(44), fill=c["on"], anchor="mm")
    d.text((W // 2, 588), f'{car["cond"]} · {naira(car["price"])} · {DATA["settings"]["name"]}, Lagos', font=font(28, False), fill=c["on"], anchor="mm")
    im.save(OUT / f'{car["slug"]}.jpg', quality=84, optimize=False)
    print("made", car["slug"])
