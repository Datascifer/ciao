"""Independently check distance aggregates using a spherical nearest-neighbor tree."""

import json
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree

root = Path(__file__).resolve().parents[1]
inputs = json.loads((root / "data/processed/input.json").read_text())
summary = json.loads((root / "data/processed/block_summary.json").read_text())
tracts = json.loads((root / "data/processed/results.json").read_text())


def sphere(points):
    lon, lat = np.radians(np.asarray(points)).T
    return np.column_stack((np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)))


for city, expected in summary["cities"].items():
    blocks = [row for row in inputs["blocks"] if row["city"] == city]
    libraries = [row for row in inputs["libraries"] if row["city"] == city]
    chord, _ = cKDTree(sphere([row["point"] for row in libraries])).query(sphere([row["point"] for row in blocks]))
    distance = 6371.0088 * 2 * np.arcsin(np.minimum(chord / 2, 1))
    population = np.array([row["population"] for row in blocks], dtype=np.int64)
    assert len(blocks) == expected["populated_blocks"]
    assert population.sum() == expected["total_population"]
    assert [int(population[distance <= cutoff].sum()) for cutoff in (0.6, 1.2, 2.0)] == expected["qualifying_population"]
    histogram = np.bincount(np.floor(distance / 0.5).astype(int), weights=population).astype(np.int64).tolist()
    assert histogram == expected["histogram_0_5km"]
    cells = {(row["city"], round(row["point"][0] * 100 - 0.5), round(row["point"][1] * 100 - 0.5)): row for row in summary["grid"] if row["city"] == city}
    grid = {key: [0, 0, 0, 0] for key in cells}
    for block, km in zip(blocks, distance):
        key = (city, int(np.floor(block["point"][0] * 100)), int(np.floor(block["point"][1] * 100)))
        grid[key][0] += block["population"]
        for index, cutoff in enumerate((0.6, 1.2, 2.0), 1):
            if km > cutoff:
                grid[key][index] += block["population"]
    assert all(values == [cells[key]["population"], *cells[key]["farther_population"]] for key, values in grid.items())
    city_tracts = [row for row in tracts if row["city"] == city]
    tract_chord, nearest = cKDTree(sphere([row["point"] for row in libraries])).query(sphere([row["point"] for row in city_tracts]))
    tract_distance = 6371.0088 * 2 * np.arcsin(np.minimum(tract_chord / 2, 1))
    assert np.allclose(tract_distance, [row["nearest_km"] for row in city_tracts], atol=1e-7)
    assert all(libraries[index]["name"] == row["nearest_library"] for row, index in zip(city_tracts, nearest))
    print(f"{city}: {len(blocks):,} blocks, {len(city_tracts):,} tracts, {len(libraries)} libraries match")
