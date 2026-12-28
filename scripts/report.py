"""Write report figures from the same results used by the dashboard."""

import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
rows = json.loads((root / "data/processed/results.json").read_text())
inputs = json.loads((root / "data/processed/input.json").read_text())
quality = json.loads((root / "data/processed/quality.json").read_text())
cities = ("New York City", "Chicago")


def metrics(city, cutoff):
    tracts = [row for row in rows if row["city"] == city]
    near = [row for row in tracts if row["nearest_km"] <= cutoff]
    total_population = sum(row["population"] for row in tracts)
    near_population = sum(row["population"] for row in near)
    return tracts, near, total_population, near_population


lines = [
    "# Library proximity in New York City and Chicago",
    "",
    "## Finding",
    "",
    "This exploratory analysis measures straight-line distance from each 2020 Census tract reference point to the nearest listed public library. Population is assigned to its tract reference point. The population-weighted figure is a **tract proxy**, not the share of residents who can walk to a library.",
    "",
    "| City | Tracts | Libraries | Tract points within 1.2 km | Population in those tracts | Share of selected population |",
    "| --- | ---: | ---: | ---: | ---: | ---: |",
]
for city in cities:
    tracts, near, total, near_total = metrics(city, 1.2)
    libraries = sum(item["city"] == city for item in inputs["libraries"])
    lines.append(f"| {city} | {len(tracts):,} | {libraries} | {len(near):,} ({len(near)/len(tracts):.1%}) | {near_total:,} | {near_total/total:.1%} |")

lines += [
    "",
    "The city percentages should not be read as a service ranking. Tracts vary in size and shape, and a reference point may be far from many of its residents.",
    "",
    "## Method and checks",
    "",
    "New York City uses all 2020 tracts in the five borough counties. Chicago uses Cook County tracts whose 2020 Census reference point falls inside a Chicago community area. We selected NYC Facilities Database records classified as `PUBLIC LIBRARY` and Chicago Public Library branch records inside those areas. Distances use the Haversine great-circle formula. The 1.2 km cutoff is a proximity marker, not a walking-time estimate.",
    "",
    f"The pipeline retained {quality['tracts']:,} tracts and {quality['libraries']} library locations. It excluded {quality['outside_chicago']} Cook County tract points outside Chicago community areas. All retained tracts matched a 2020 Census population record; {quality['zero_population_tracts']} have zero population. No geocoding was needed.",
    "",
    f"The NYC tract populations sum to {metrics('New York City', 1.2)[2]:,}, the 2020 Census city total of 8,804,190. Chicago's selected tracts sum to {metrics('Chicago', 1.2)[2]:,}, which is {2_746_388 - metrics('Chicago', 1.2)[2]:,} below the 2020 Census city total of 2,746,388. This net difference does not rule out offsetting boundary misclassification.",
    "",
    "## Threshold sensitivity",
    "",
    "| City | Cutoff | Tract-point share | Population in qualifying tracts |",
    "| --- | ---: | ---: | ---: |",
]
for city in cities:
    for cutoff in (0.6, 1.2, 2.0):
        tracts, near, total, near_total = metrics(city, cutoff)
        lines.append(f"| {city} | {cutoff:.1f} km | {len(near)/len(tracts):.1%} | {near_total/total:.1%} |")

lines += [
    "",
    "The threshold changes both measures substantially. In population mode, the dashboard lists the most populous tracts beyond the selected cutoff; in tract mode, it lists the farthest reference points. These are descriptive rankings, not estimates of unmet need.",
    "",
    "## Limitations and next step",
    "",
    "A tract reference point does not locate individual residents. Straight-line distance crosses barriers and ignores the walking network. The library inventories may differ in update date and inclusion rules. A resident-access study needs finer population locations and an archived routable walking network, followed by route checks and sensitivity analysis.",
    "",
    "See `data/SOURCES.md` for source URLs, terms, snapshot checksums, and the population extract method.",
    "",
]
report = "\n".join(lines)
(root / "REPORT.md").write_text(report)
(root / "web/public").mkdir(parents=True, exist_ok=True)
(root / "web/public/report.md").write_text(report)
