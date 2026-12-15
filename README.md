# Adewale Motors (demo)

A phone-first showroom site for a Lagos car dealer selling tokunbo and brand-new cars. Each car brakes into place over its year in huge type, and the whole site takes on that car's paint colour. Buyers contact the dealer on WhatsApp with the car already named in the message.

This is the free demo: a static site on Netlify, with the stock kept in one data file. The full version with a custom admin for the dealer comes later as a Django app.

## Pages

| Path | What it is |
| --- | --- |
| `/` | Swipe showcase of featured cars, colour dots for cars sold in several colours |
| `/cars/` | Every car, filtered by brand, condition and price |
| `/cars/<slug>/` | One page per car: specs, interior photos, WhatsApp button, its own link preview |
| `/visit/` | Address, hours, phone, map |
| any missing page | 404: a car drives off in a puff of smoke |

On every car: wheels roll as it drives, brake lights flash as it stops, a light sweeps over the paint (follows the mouse, finger or phone tilt), and tap hotspots show the engine, mileage and interior. Tapping WhatsApp blinks the headlights. A Night button switches the whole site to night, headlights on.

## Run it

```bash
python3 build.py              # writes the site to dist/
python3 -m http.server -d dist 8000
```

Open http://localhost:8000.

## Add or change a car

1. Put a side-on photo of the car with the background removed in `static/img/cars/` as a `.webp`, facing **left**.
2. Add the car to `data/cars.json`. Besides the colours, each photo needs `wheels` (where the wheel discs are cut from, so they can spin), `tail` and `head` (brake light and headlight spots) and `spots` (where the tap hotspots sit), all in % of the photo. Copy an existing car with a similar shape and adjust. The wheel discs themselves live in `static/img/wheels/<photo>-0.webp` (front) and `-1.webp` (rear). Each colour needs its page tones: `bg` (showcase band), `yr` (big year), `on` (text on the band), `page` (rest of the page), `deep` (Visit us band).
3. Make its link-preview image: `pip install pillow && python3 tools/make_og.py`
4. Commit and push. Netlify rebuilds in about a minute.

To mark a car sold, set `"sold_on": "2026-12-20"`. It shows a SOLD stamp for 7 days, then drops off the site at the next build.

## Deploy

Netlify reads `netlify.toml`: build command `python3 build.py`, publish folder `dist`. No packages are needed for the build.

## Credits

Car and interior photos: [Pexels](https://www.pexels.com) (free licence). The red and black Lexus NX are digitally repainted from the blue photo. Business name, address, number, stock and prices are placeholders.
