"""Prepare display layers from archived inputs."""

import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
target = root / "web/public/data"
target.mkdir(parents=True, exist_ok=True)
inputs = json.loads((root / "data/processed/input.json").read_text())
(target / "libraries.json").write_text(json.dumps(inputs["libraries"], separators=(",", ":")))

for source, name in (("nyc_boroughs.geojson", "nyc_boundaries.geojson"), ("chicago_areas.geojson", "chicago_boundaries.geojson")):
    (target / name).write_bytes((root / "data/raw" / source).read_bytes())
