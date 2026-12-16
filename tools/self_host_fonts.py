#!/usr/bin/env python3
"""Copy the site's fonts out of the Fontsource npm packages into static/fonts and write static/css/fonts.css.
The site then loads nothing from Google, which lets it send Cross-Origin-Embedder-Policy.

Usage: npm pack @fontsource/anton @fontsource/barlow @fontsource/barlow-condensed, unpack each .tgz,
then: python3 tools/self_host_fonts.py <folder holding the unpacked packages>"""
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1])
NEED = {"anton": [400], "barlow": [400, 500, 600, 700], "barlow-condensed": [600, 700]}
SUBSETS = ("latin", "latin-ext")   # latin-ext carries the naira sign (₦)

out_fonts = ROOT / "static" / "fonts"
out_fonts.mkdir(parents=True, exist_ok=True)
blocks = []
for pkg, weights in NEED.items():
    base = next(p for p in SRC.glob(f"fontsource-{pkg}-[0-9]*/package"))
    shutil.copy(base / "LICENSE", out_fonts / f"{pkg}-OFL.txt")
    for w in weights:
        css = (base / f"{w}.css").read_text(encoding="utf-8")
        for name, body in re.findall(r"/\* (\S+) \*/\s*(@font-face \{.*?\})", css, re.S):
            if not any(name == f"{pkg}-{s}-{w}-normal" for s in SUBSETS):
                continue
            woff2 = re.search(r"url\(\./files/([^)]+\.woff2)\)", body).group(1)
            shutil.copy(base / "files" / woff2, out_fonts / woff2)
            body = re.sub(r"src: [^;]+;", f"src: url(/fonts/{woff2}) format('woff2');", body)
            blocks.append(f"/* {name} */\n{body}")

(ROOT / "static" / "css" / "fonts.css").write_text(
    "/* Anton, Barlow and Barlow Condensed, served from this site. SIL Open Font License: see /fonts/*-OFL.txt */\n"
    + "\n".join(blocks) + "\n", encoding="utf-8")
print(len(blocks), "font faces,", len(list(out_fonts.glob("*.woff2"))), "files")
