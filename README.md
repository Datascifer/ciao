# Ciao

A public-data dashboard of **public library proximity** in New York City and Chicago. It compares straight-line distance from 2020 Census block and tract reference points to the nearest listed public library. The maps show tract-point distances and population in farther blocks; readers can choose a 0.6, 1.2, or 2.0 km cutoff, switch between block population and tract counts, and inspect map marks by hover, focus, or tap.

**Source status:** Chicago's portal exposes both Chicago datasets publicly but does not link a reuse license in their metadata. Their redistribution terms remain unverified; see [sources and terms](data/SOURCES.md) before reusing the archived inputs.

**Current result:** At 1.2 km, qualifying blocks contain 93.4% of NYC's and 71.2% of Chicago's 2020 population. By comparison, 90.9% and 68.2% of tract reference points qualify. These are **reference-point proximity measures**, not walking times or the share of residents at known addresses. Read [the report](REPORT.md) before interpreting the comparison.

Choose a borough or Chicago community area on either map to outline it and zoom in. Use + and − to adjust the view, drag to pan, and Reset to return to the city. The maps zoom independently. Dashboard totals still cover the entire city.

## Run

Requirements: Python 3.10+, Rust/Cargo, Node.js 20+, npm.

```sh
bash scripts/build.sh
cd web
npm run dev
```

The dashboard is served at `http://localhost:5173`. The build reads archived inputs from `data/raw`, checks IDs and coordinates, calculates Haversine distances in Rust, writes the report, and builds the TypeScript/D3 app. `scripts/fetch.py` downloads only missing source snapshots. To refresh a snapshot, remove its local file deliberately and rerun the build; update [source checksums](data/SOURCES.md) and review the source terms first.

[Open the live dashboard](https://datascifer.github.io/ciao/). GitHub Actions publishes changes from `main`. It builds from archived processed results and regenerates map layers without refreshing upstream data.

For an independent aggregate check, install NumPy and SciPy and run `python3 scripts/verify.py` after the build. It recomputes nearest libraries with a spherical spatial tree and checks both cities' totals, cutoffs, and histograms against the Rust results.

## Figures

![Sensitivity to distance cutoff and geographic unit](docs/figures/sensitivity.png)

The figure compares the share of city population assigned to qualifying block points with the share of qualifying tract points. These are straight-line measures, not walking access. See the [NYC dashboard snapshot](docs/figures/nyc-dashboard.png), [Chicago dashboard snapshot](docs/figures/chicago-dashboard.png), or [vector figure](docs/figures/sensitivity.svg).

Population gap snapshots: [New York City](docs/figures/nyc-gap-map.png) and [Chicago](docs/figures/chicago-gap-map.png).

Zoom examples include [Brooklyn](docs/figures/brooklyn.png) and [Hyde Park](docs/figures/hyde-park.png).

Interaction examples: [library detail](docs/figures/nyc-map-detail.png) and [population gap detail](docs/figures/chicago-gap-detail.png).

The dashboard uses labeled distance bands in the Okabe–Ito blue, sky blue, orange, and vermilion palette. The city comparison uses blue and vermilion; neutral boundaries and direct labels keep the measures legible without a continuous heat surface.

The population gap map groups blocks beyond the selected cutoff in 0.01° grid cells. Vermilion circle area scales with the cell's farther population, and the citywide cell totals reconcile to the headline. Cell centers locate aggregates, not residents; the figure avoids a blurred heat surface that would suggest unsupported precision.

Regenerate the figure with `python3 scripts/plot_sensitivity.py` (Matplotlib). With the dashboard running, regenerate both screenshots with `python3 scripts/capture_dashboard.py http://localhost:5173/` (Playwright and Chromium).

## Layout

- `data/raw`: archived source snapshots, including bounded 2020 Census block and tract extracts; see [sources and terms](data/SOURCES.md).
- `scripts/extract_population.py`: regenerates both extracts from official PL 94-171 state archives.
- `scripts/prepare.py`: spatial selection and data-quality checks.
- `analysis`: Rust distance calculation and unit test.
- `scripts/report.py`: report figures from the same results as the dashboard.
- `web`: TypeScript/D3 dashboard.

GeoPy is unnecessary because both library datasets already provide coordinates. Haskell is deferred until eligibility or scoring rules need a separate, testable policy layer. Keeping those steps out avoids adding code that does no analytical work.

To regenerate the archived population extracts, download the New York and Illinois PL archives listed in [SOURCES.md](data/SOURCES.md), verify their upstream checksums, then run `python3 scripts/extract_population.py ny2020.pl.zip il2020.pl.zip data/raw/tract_population_2020.csv data/raw/block_population_2020.csv`.

## Interpretation

Chicago blocks use the Census city place code. Chicago tracts are selected when their reference point falls inside a published community area; NYC tracts use the five borough county codes. The proximity map displays tract-point distance; the gap map, population figures, and population histogram use block points. Block points still do not locate individual residents, and straight-line distance ignores barriers. A walking-access study would need a routable network and route checks.
