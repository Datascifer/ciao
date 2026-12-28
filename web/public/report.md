# Library proximity in New York City and Chicago

## Finding

This exploratory analysis measures straight-line distance from each 2023 Census tract reference point to the nearest listed public library. It does not estimate walking time or resident coverage.

| City | Tracts | Library locations | Within 1.2 km | Median distance |
| --- | ---: | ---: | ---: | ---: |
| New York City | 2,327 | 226 | 2,116 (90.9%) | 0.65 km |
| Chicago | 792 | 82 | 540 (68.2%) | 0.96 km |

The city percentages describe tract reference points, not people. Differences between cities can reflect tract size and shape as well as library placement; they should not be read as a service ranking.

## Method

New York City uses tracts in the five borough counties. Chicago uses Cook County tracts whose reference point falls within a Chicago community area. We selected NYC Facilities Database records classified as `PUBLIC LIBRARY` and Chicago Public Library branch records inside those areas. Distance is the Haversine great-circle distance. The 1.2 km threshold is a proximity marker, not a 15-minute walk estimate.

The preparation stage retained 3,119 tracts and 308 library locations; it excluded 540 Cook County tract reference points outside Chicago community areas. Both source coordinate fields were checked for valid numeric values and plausible city bounds. No geocoding was needed.

## Threshold sensitivity

| City | Within 0.6 km | Within 1.2 km | Within 2.0 km |
| --- | ---: | ---: | ---: |
| New York City | 43.1% | 90.9% | 98.4% |
| Chicago | 22.2% | 68.2% | 96.7% |

The threshold changes the reported share substantially. The ranking of individual tracts may also be affected by reference-point placement; it is not used to infer service need.

## Limitations and next step

Tract reference points do not locate residents, and some tracts may have few or no residents. Straight-line paths cross barriers and ignore street layout. City library inventories may differ in update date and inclusion rules. The next defensible access measure needs an archived walking network and population locations, followed by route checks and sensitivity analysis. Until then, the results are descriptive proximity indicators only.

See `data/SOURCES.md` for source URLs, terms, and snapshot checksums.
