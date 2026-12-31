"""Write report figures from the same results used by the dashboard."""

import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
tracts = json.loads((root / "data/processed/results.json").read_text())
blocks = json.loads((root / "data/processed/block_summary.json").read_text())
inputs = json.loads((root / "data/processed/input.json").read_text())
quality = json.loads((root / "data/processed/quality.json").read_text())
cities = ("New York City", "Chicago")
cutoffs = (0.6, 1.2, 2.0)


def metrics(city, cutoff):
    city_tracts = [row for row in tracts if row["city"] == city]
    near_tracts = [row for row in city_tracts if row["nearest_km"] <= cutoff]
    block_totals = blocks["cities"][city]
    near_blocks = block_totals["qualifying_population"][cutoffs.index(cutoff)]
    return city_tracts, near_tracts, block_totals["total_population"], near_blocks


lines = [
    "# Library proximity in New York City and Chicago",
    "",
    "## Finding",
    "",
    "This analysis measures straight-line distance from each 2020 Census **block reference point** to the nearest listed public library. Each block's population is assigned to that point. The measure is a finer proximity proxy than tract centroids, but it is **not walking access or the share of residents at a known address**.",
    "",
    "| City | Populated blocks | Libraries | Population in qualifying blocks (1.2 km) | Share of 2020 population | Tract-point share |",
    "| :--- | ---: | ---: | ---: | ---: | ---: |",
]
for city in cities:
    city_tracts, near_tracts, total, near = metrics(city, 1.2)
    libraries = sum(item["city"] == city for item in inputs["libraries"])
    lines.append(f"| {city} | {blocks['cities'][city]['populated_blocks']:,} | {libraries} | {near:,} | {near/total:.1%} | {len(near_tracts)/len(city_tracts):.1%} |")

lines += [
    "",
    "The two percentages use different geographic units. The block measure weights by population; the tract-point measure weights every tract equally. Neither should be read as a city service ranking.",
    "",
    "## Method and checks",
    "",
    "We extracted 2020 block population and reference-point coordinates from the Census PL 94-171 geography files. New York City includes blocks in the five borough counties; Chicago includes blocks with the official Chicago place code. We selected NYC Facilities Database records classified as `PUBLIC LIBRARY` and Chicago Public Library branch records inside published community areas. Three NYC learning-center records share coordinates with a library and were counted once per location. Distances use the Haversine great-circle formula. The 1.2 km cutoff is a proximity marker, not a walking-time estimate.",
    "",
    f"The pipeline retained {quality['populated_blocks']:,} populated blocks and {quality['libraries']} library locations; {quality['zero_population_blocks']:,} zero-population blocks were omitted from distance calculations. Block populations reconcile exactly to the 2020 Census city counts: 8,804,190 for NYC and 2,746,388 for Chicago. No geocoding was needed.",
    "",
    f"For the map and tract comparison, {quality['tracts']:,} tract reference points were retained. Chicago tract selection excluded {quality['outside_chicago']} Cook County points outside community areas. Its selected tract population is 558 below the official Chicago city total, so block geography is used for the population headline.",
    "",
    "The population gap map sums residents in blocks beyond each cutoff into 0.01° longitude-by-latitude cells. Symbols sit at cell centers and their area scales with the summed population; they do not show residence locations. Grid totals reconcile to the citywide farther population counts.",
    "",
    "## Sensitivity to distance cutoff and geography",
    "",
    "| City | Cutoff | Block population share | Tract population proxy | Tract-point share |",
    "| --- | ---: | ---: | ---: | ---: |",
]
for city in cities:
    for cutoff in cutoffs:
        city_tracts, near_tracts, total, near = metrics(city, cutoff)
        tract_total = sum(row["population"] for row in city_tracts)
        tract_near = sum(row["population"] for row in near_tracts)
        lines.append(f"| {city} | {cutoff:.1f} km | {near/total:.1%} | {tract_near/tract_total:.1%} | {len(near_tracts)/len(city_tracts):.1%} |")

lines += [
    "",
    "At 1.2 km, Chicago's block estimate is 2.8 percentage points higher than its tract population proxy. Geographic resolution matters even before accounting for walking routes.",
    "",
    "## Limitations and next step",
    "",
    "A block reference point does not locate every resident in that block. Straight-line paths can cross rivers, highways, and other barriers. Library inventories and 2020 population have different reference dates. The map dots show **tract-point distance** even when the population view is selected; the histogram and population figures use block points. A resident-access study needs an archived walking network, route checks, and sensitivity analysis for population placement.",
    "",
    "See `data/SOURCES.md` for source URLs, terms, snapshot checksums, and extract instructions. Chicago source metadata does not link to a reuse license; confirm redistribution rights before releasing the archived inputs.",
    "",
]
report = "\n".join(lines)
(root / "REPORT.md").write_text(report)
(root / "web/public").mkdir(parents=True, exist_ok=True)
(root / "web/public/report.md").write_text(report)
