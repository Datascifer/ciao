# Ciao

An open-data dashboard of **public library proximity** in New York City and Chicago. It compares the straight-line distance from each 2020 US Census tract reference point to its nearest listed public library. The map shows city boundaries, tract reference points, and library locations; readers can choose a 0.6, 1.2, or 2.0 km cutoff and switch between tract counts and a population-weighted tract proxy.

**Current result:** At 1.2 km, 90.9% of NYC tract points and 68.2% of Chicago tract points qualify. Those tracts contain 93.2% and 68.4% of the selected 2020 populations, respectively. This **does not** mean those shares of residents live within 1.2 km: every tract's population is assigned to one reference point. Distance is not walking time. Read [the report](REPORT.md) before interpreting the comparison.

## Run

Requirements: Python 3.10+, Rust/Cargo, Node.js 20+, npm.

```sh
bash scripts/build.sh
cd web
npm run dev
```

The dashboard is served at `http://localhost:5173`. The build reads archived inputs from `data/raw`, checks IDs and coordinates, calculates Haversine distances in Rust, writes the report, and builds the TypeScript/D3 app. `scripts/fetch.py` downloads only missing source snapshots. To refresh a snapshot, remove its local file deliberately and rerun the build; update [source checksums](data/SOURCES.md) and review the source terms first.

## Layout

- `data/raw`: archived source snapshots, including a bounded 2020 Census population extract; see [sources and terms](data/SOURCES.md).
- `scripts/extract_population.py`: regenerates that extract from official PL 94-171 state archives.
- `scripts/prepare.py`: spatial selection and data-quality checks.
- `analysis`: Rust distance calculation and unit test.
- `scripts/report.py`: report figures from the same results as the dashboard.
- `web`: TypeScript/D3 dashboard.

GeoPy is unnecessary because both library datasets already provide coordinates. Haskell is deferred until eligibility or scoring rules need a separate, testable policy layer. Keeping those steps out avoids adding code that does no analytical work.

To regenerate the archived population extract, download the New York and Illinois PL archives listed in [SOURCES.md](data/SOURCES.md), verify their upstream checksums, then run `python3 scripts/extract_population.py ny2020.pl.zip il2020.pl.zip data/raw/tract_population_2020.csv`.

## Interpretation

Chicago tracts are selected when their Census reference point falls inside a published community area. NYC tracts are selected by the five borough county codes. The selected Chicago tract population differs from the Census city total by 558 people because this is a point-based city selection. Tracts differ in area and population, so both dashboard measures are **descriptive proximity indicators**, not resident-access or service-equity scores. A later resident-access study would need finer population locations and a routable walking network.
