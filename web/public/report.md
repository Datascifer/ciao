# Library proximity in New York City and Chicago

## Finding

This analysis measures straight-line distance from each 2020 Census **block reference point** to the nearest listed public library. Each block's population is assigned to that point. The measure is a finer proximity proxy than tract centroids, but it is **not walking access or the share of residents at a known address**.

| City | Populated blocks | Libraries | Population in qualifying blocks (1.2 km) | Share of 2020 population | Tract-point share |
| --- | ---: | ---: | ---: | ---: | ---: |
| New York City | 30,696 | 223 | 8,226,720 | 93.4% | 90.9% |
| Chicago | 33,801 | 82 | 1,955,220 | 71.2% | 68.2% |

The two percentages use different geographic units. The block measure weights by population; the tract-point measure weights every tract equally. Neither should be read as a city service ranking.

## Method and checks

We extracted 2020 block population and reference-point coordinates from the Census PL 94-171 geography files. New York City includes blocks in the five borough counties; Chicago includes blocks with the official Chicago place code. We selected NYC Facilities Database records classified as `PUBLIC LIBRARY` and Chicago Public Library branch records inside published community areas. Three NYC learning-center records share coordinates with a library and were counted once per location. Distances use the Haversine great-circle formula. The 1.2 km cutoff is a proximity marker, not a walking-time estimate.

The pipeline retained 64,497 populated blocks and 305 library locations; 12,291 zero-population blocks were omitted from distance calculations. Block populations reconcile exactly to the 2020 Census city counts: 8,804,190 for NYC and 2,746,388 for Chicago. No geocoding was needed.

For the map and tract comparison, 3,119 tract reference points were retained. Chicago tract selection excluded 540 Cook County points outside community areas. Its selected tract population is 558 below the official Chicago city total, so block geography is used for the population headline.
The population gap map sums residents in blocks beyond each cutoff into 0.01° longitude-by-latitude cells. Symbols sit at cell centers and their area scales with the summed population; they do not show residence locations. Grid totals reconcile to the citywide farther population counts.

## Sensitivity to distance cutoff and geography

| City | Cutoff | Block population share | Tract population proxy | Tract-point share |
| --- | ---: | ---: | ---: | ---: | ---: |
| New York City | 0.6 km | 50.5% | 47.8% | 43.1% |
| New York City | 1.2 km | 93.4% | 93.2% | 90.9% |
| New York City | 2.0 km | 99.0% | 98.9% | 98.4% |
| Chicago | 0.6 km | 22.8% | 22.7% | 22.2% |
| Chicago | 1.2 km | 71.2% | 68.4% | 68.2% |
| Chicago | 2.0 km | 97.2% | 97.2% | 96.7% |

At 1.2 km, Chicago's block estimate is 2.8 percentage points higher than its tract population proxy. Geographic resolution matters even before accounting for walking routes.

## Limitations and next step

A block reference point does not locate every resident in that block. Straight-line paths can cross rivers, highways, and other barriers. Library inventories and 2020 population have different reference dates. The map dots show **tract-point distance** even when the population view is selected; the histogram and population figures use block points. A resident-access study needs an archived walking network, route checks, and sensitivity analysis for population placement.

See `data/SOURCES.md` for source URLs, terms, snapshot checksums, and extract instructions. Chicago source metadata does not link to a reuse license; confirm redistribution rights before releasing the archived inputs.
