# Ciao

An open-data dashboard of **public library proximity** in New York City and Chicago. It compares the straight-line distance from each 2023 US Census tract reference point to its nearest listed public library. The map shows city boundaries, tract reference points, and library locations; readers can choose a 0.6, 1.2, or 2.0 km cutoff.

**Current result:** 90.9% of NYC tract reference points and 68.2% of Chicago tract reference points are within 1.2 km of a listed library. These are shares of tracts, **not residents**. Distance is not walking time. Read [the report](REPORT.md) before interpreting the comparison.

## Run

Requirements: Python 3.10+, Rust/Cargo, Node.js 20+, npm.

```sh
bash scripts/build.sh
cd web
npm run dev
```

The dashboard is served at `http://localhost:5173`. The build reads archived inputs from `data/raw`, checks IDs and coordinates, calculates Haversine distances in Rust, writes the report, and builds the TypeScript/D3 app. `scripts/fetch.py` downloads only missing source snapshots. To refresh a snapshot, remove its local file deliberately and rerun the build; update [source checksums](data/SOURCES.md) and review the source terms first.

## Layout

- `data/raw`: archived source snapshots; see [sources and terms](data/SOURCES.md).
- `scripts/prepare.py`: spatial selection and data-quality checks.
- `analysis`: Rust distance calculation and unit test.
- `scripts/report.py`: report figures from the same results as the dashboard.
- `web`: TypeScript/D3 dashboard.

GeoPy is unnecessary because both library datasets already provide coordinates. Haskell is deferred until eligibility or scoring rules need a separate, testable policy layer. Keeping those steps out avoids adding code that does no analytical work.

## Interpretation

Chicago tracts are selected when their Census reference point falls inside a published community area. NYC tracts are selected by the five borough county codes. Tracts differ in area and population, so the city percentages are **descriptive proximity indicators**, not service-equity scores. A later resident-access study would need archived population locations and a routable walking network.
