"""Write the same figures used by the dashboard to a short methods report."""

import json
import statistics
from pathlib import Path

root = Path(__file__).resolve().parents[1]
rows = json.loads((root / "data/processed/results.json").read_text())
quality = json.loads((root / "data/processed/quality.json").read_text())
lines = [
    "# Library proximity in New York City and Chicago",
    "",
    "## Finding",
    "",
    "This exploratory analysis measures straight-line distance from each 2023 Census tract reference point to the nearest listed public library. It does not estimate walking time or resident coverage.",
    "",
    "| City | Tracts | Library locations | Within 1.2 km | Median distance |",
    "| --- | ---: | ---: | ---: | ---: |",
]
inputs = json.loads((root / "data/processed/input.json").read_text())
for city in ["New York City", "Chicago"]:
    city_rows = [row for row in rows if row["city"] == city]
    libraries = sum(item["city"] == city for item in inputs["libraries"])
    near = sum(row["within_1_2km"] for row in city_rows)
    lines.append(f"| {city} | {len(city_rows):,} | {libraries} | {near:,} ({near/len(city_rows):.1%}) | {statistics.median(row['nearest_km'] for row in city_rows):.2f} km |")
lines += [
    "",
    "The city percentages describe tract reference points, not people. Differences between cities can reflect tract size and shape as well as library placement; they should not be read as a service ranking.",
    "",
    "## Method",
    "",
    "New York City uses tracts in the five borough counties. Chicago uses Cook County tracts whose reference point falls within a Chicago community area. We selected NYC Facilities Database records classified as `PUBLIC LIBRARY` and Chicago Public Library branch records inside those areas. Distance is the Haversine great-circle distance. The 1.2 km threshold is a proximity marker, not a 15-minute walk estimate.",
    "",
    f"The preparation stage retained {quality['tracts']:,} tracts and {quality['libraries']} library locations; it excluded {quality['outside_chicago']} Cook County tract reference points outside Chicago community areas. Both source coordinate fields were checked for valid numeric values and plausible city bounds. No geocoding was needed.",
    "",
]
lines += [
    "## Threshold sensitivity",
    "",
    "| City | Within 0.6 km | Within 1.2 km | Within 2.0 km |",
    "| --- | ---: | ---: | ---: |",
]
for city in ["New York City", "Chicago"]:
    distances = [row["nearest_km"] for row in rows if row["city"] == city]
    shares = [f"{sum(distance <= limit for distance in distances) / len(distances):.1%}" for limit in (0.6, 1.2, 2.0)]
    lines.append(f"| {city} | {' | '.join(shares)} |")
lines += [
    "",
    "The threshold changes the reported share substantially. The ranking of individual tracts may also be affected by reference-point placement; it is not used to infer service need.",
    "",
]
lines += [
    "## Limitations and next step",
    "",
    "Tract reference points do not locate residents, and some tracts may have few or no residents. Straight-line paths cross barriers and ignore street layout. City library inventories may differ in update date and inclusion rules. The next defensible access measure needs an archived walking network and population locations, followed by route checks and sensitivity analysis. Until then, the results are descriptive proximity indicators only.",
    "",
    "See `data/SOURCES.md` for source URLs, terms, and snapshot checksums.",
    "",
]
report = "\n".join(lines)
(root / "REPORT.md").write_text(report)
(root / "web/public").mkdir(parents=True, exist_ok=True)
(root / "web/public/report.md").write_text(report)
