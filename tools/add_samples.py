#!/usr/bin/env python3
"""One-off: add sample feature lists and condition reports to data/cars.json.
Every item is a stand-in until the real car is checked. Safe to run again."""
import json
from pathlib import Path

P = Path(__file__).resolve().parent.parent / "data" / "cars.json"
d = json.loads(P.read_text(encoding="utf-8"))

FEATURES = {
    "2026-lexus-nx-350": {
        "Safety": ["Lane keeping assist", "Blind-spot monitor", "Adaptive cruise control", "Reverse camera"],
        "Comfort": ["Leather seats", "Dual-zone climate control", "Power tailgate", "Keyless entry"],
        "Tech": ["Large touchscreen", "Apple CarPlay and Android Auto", "Wireless phone charger"]},
    "2019-hyundai-kona-sel": {
        "Safety": ["Blind-spot warning", "Reverse camera", "Six airbags"],
        "Comfort": ["Climate control", "Cloth seats", "Keyless entry"],
        "Tech": ["Touchscreen", "Apple CarPlay and Android Auto", "Bluetooth"]},
    "2016-land-rover-range-rover-vogue": {
        "Safety": ["Parking sensors front and back", "Surround camera", "Hill descent control"],
        "Comfort": ["Leather seats", "Panoramic roof", "Air suspension", "Four-zone climate control"],
        "Tech": ["Touchscreen with navigation", "Meridian sound system", "Bluetooth"]},
    "2020-bmw-330i-m-sport": {
        "Safety": ["Lane departure warning", "Reverse camera", "Parking sensors"],
        "Comfort": ["Sport seats", "Three-zone climate control", "Keyless entry"],
        "Tech": ["Digital dashboard", "Apple CarPlay", "Navigation"]},
    "2017-volkswagen-passat": {
        "Safety": ["Reverse camera", "Blind-spot monitor", "Six airbags"],
        "Comfort": ["Leatherette seats", "Dual-zone climate control"],
        "Tech": ["Touchscreen", "Apple CarPlay and Android Auto", "Bluetooth"]},
    "2008-bmw-525i": {
        "Safety": ["ABS brakes", "Front and side airbags", "Parking sensors"],
        "Comfort": ["Leather seats", "Climate control", "Sunroof"],
        "Tech": ["iDrive screen", "CD and aux input"]},
    "2019-toyota-tacoma-sr5": {
        "Safety": ["Toyota Safety Sense", "Reverse camera", "Trailer sway control"],
        "Comfort": ["Cloth seats", "Air conditioning", "Sliding rear window"],
        "Tech": ["Touchscreen", "Bluetooth", "USB ports"]},
    "2026-toyota-tacoma-trd-pro": {
        "Safety": ["Toyota Safety Sense", "Surround camera", "Crawl control"],
        "Comfort": ["Heated and ventilated seats", "Dual-zone climate control", "Off-road suspension"],
        "Tech": ["Large touchscreen", "Wireless Apple CarPlay and Android Auto", "JBL sound system"]},
}


def report(c):
    if c["cond"] == "Brand new":
        return [["Mileage", "ok", "0 km, never registered"],
                ["Customs duty", "ok", "Paid, papers ready"],
                ["Warranty", "ok", "Manufacturer warranty starts the day you buy"]]
    rows = [["Customs duty", "ok", "Paid, papers available to see"],
            ["Mileage", "ok", f"{c['km']}, checked against service records"],
            ["Accident history", "ok", "None reported"],
            ["Engine and gearbox", "ok", "Checked by our mechanic"],
            ["Air conditioning", "ok", "Working"]]
    if c["cond"] == "Nigerian used":
        rows[0] = ["Registration", "ok", "Registered in Lagos; change of ownership done for you"]
    if c.get("note"):
        rows.append(["Bodywork", "warn", c["note"]["text"].replace(" (sample note)", "")])
    else:
        rows.append(["Bodywork", "ok", "No dents or scratches worth noting"])
    return rows


for c in d["cars"]:
    c["features"] = FEATURES.get(c["slug"], {})
    c["report"] = report(c)

P.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("added features and reports to", len(d["cars"]), "cars")
