"""Convert archived source files into one small, checked spatial input."""

import csv
import io
import json
import math
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "data" / "processed"
OUT.mkdir(parents=True, exist_ok=True)


def inside_ring(point, ring):
    x, y = point
    hit = False
    for a, b in zip(ring, ring[1:]):
        x1, y1 = a
        x2, y2 = b
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            hit = not hit
    return hit


def inside(point, geometry):
    polygons = [geometry["coordinates"]] if geometry["type"] == "Polygon" else geometry["coordinates"]
    return any(inside_ring(point, poly[0]) and not any(inside_ring(point, hole) for hole in poly[1:]) for poly in polygons)


areas = json.loads((RAW / "chicago_areas.geojson").read_text())["features"]
with zipfile.ZipFile(RAW / "tracts_2020.zip") as archive:
    gazetteer = [{key.strip(): value.strip() for key, value in row.items()} for row in csv.DictReader(io.TextIOWrapper(archive.open(archive.namelist()[0])), delimiter="\t")]
centers = {row["GEOID"]: [float(row["INTPTLONG"]), float(row["INTPTLAT"])] for row in gazetteer}
with (RAW / "tract_population_2020.csv").open() as source:
    population = {row["geoid"]: int(row["population"]) for row in csv.DictReader(source)}

tracts = []
quality = {"outside_chicago": 0, "unmatched_population": 0, "zero_population_tracts": 0, "zero_population_blocks": 0}
for geoid, point in centers.items():
    city = "New York City" if geoid[:5] in {"36005", "36047", "36061", "36081", "36085"} else "Chicago" if geoid[:5] == "17031" else None
    if not city:
        continue
    if city == "Chicago" and not any(inside(point, area["geometry"]) for area in areas):
        quality["outside_chicago"] += 1
        continue
    if geoid not in population:
        quality["unmatched_population"] += 1
        continue
    quality["zero_population_tracts"] += population[geoid] == 0
    tracts.append({"id": geoid, "name": f"Tract {geoid[5:]}", "city": city, "point": point, "population": population[geoid]})

blocks = []
seen_blocks = set()
with (RAW / "block_population_2020.csv").open() as source:
    for row in csv.DictReader(source):
        assert row["geoid"] not in seen_blocks
        seen_blocks.add(row["geoid"])
        people = int(row["population"])
        if people == 0:
            quality["zero_population_blocks"] += 1
            continue
        city = "New York City" if row["geoid"].startswith("36") else "Chicago"
        point = [float(row["longitude"]), float(row["latitude"])]
        assert all(math.isfinite(value) for value in point)
        west, south, east, north = (-75, 40, -73, 41.5) if city == "New York City" else (-88.2, 41.5, -87.3, 42.2)
        assert west < point[0] < east and south < point[1] < north
        blocks.append({"tract_id": row["geoid"][:11], "city": city, "point": point, "population": people})

libraries = []
for row in json.loads((RAW / "nyc_libraries.json").read_text()):
    try:
        point = [float(row["longitude"]), float(row["latitude"])]
        if -74.3 < point[0] < -73.6 and 40.45 < point[1] < 40.95:
            libraries.append({"id": row["uid"], "name": row["facname"], "city": "New York City", "point": point})
    except (KeyError, ValueError):
        pass

for row in json.loads((RAW / "chicago_libraries.json").read_text()):
    try:
        location = row["location"]
        point = [float(location["longitude"]), float(location["latitude"])]
        if any(inside(point, area["geometry"]) for area in areas):
            libraries.append({"id": row["website"]["url"], "name": row["branch_"], "city": "Chicago", "point": point})
    except (KeyError, ValueError):
        pass

locations = {}
for library in libraries:
    key = (library["city"], *library["point"])
    if key not in locations or "LEARNING CENTER" in locations[key]["name"] and "LEARNING CENTER" not in library["name"]:
        locations[key] = library
libraries = list(locations.values())

assert tracts and libraries
assert len({item["id"] for item in tracts}) == len(tracts)
assert len({item["id"] for item in libraries}) == len(libraries)
assert quality["unmatched_population"] == 0
assert sum(block["population"] for block in blocks if block["city"] == "New York City") == 8_804_190
assert sum(block["population"] for block in blocks if block["city"] == "Chicago") == 2_746_388
(OUT / "input.json").write_text(json.dumps({"tracts": tracts, "libraries": libraries, "blocks": blocks}, separators=(",", ":")))
(OUT / "quality.json").write_text(json.dumps({**quality, "tracts": len(tracts), "libraries": len(libraries), "populated_blocks": len(blocks)}, indent=2) + "\n")
print((OUT / "quality.json").read_text())
