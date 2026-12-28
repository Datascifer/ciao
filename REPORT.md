# Library proximity in New York City and Chicago

## Finding

This exploratory analysis measures straight-line distance from each 2020 Census tract reference point to the nearest listed public library. Population is assigned to its tract reference point. The population-weighted figure is a **tract proxy**, not the share of residents who can walk to a library.

| City | Tracts | Libraries | Tract points within 1.2 km | Population in those tracts | Share of selected population |
| --- | ---: | ---: | ---: | ---: | ---: |
| New York City | 2,327 | 226 | 2,115 (90.9%) | 8,202,035 | 93.2% |
| Chicago | 792 | 82 | 540 (68.2%) | 1,877,993 | 68.4% |

The city percentages should not be read as a service ranking. Tracts vary in size and shape, and a reference point may be far from many of its residents.

## Method and checks

New York City uses all 2020 tracts in the five borough counties. Chicago uses Cook County tracts whose 2020 Census reference point falls inside a Chicago community area. We selected NYC Facilities Database records classified as `PUBLIC LIBRARY` and Chicago Public Library branch records inside those areas. Distances use the Haversine great-circle formula. The 1.2 km cutoff is a proximity marker, not a walking-time estimate.

The pipeline retained 3,119 tracts and 308 library locations. It excluded 540 Cook County tract points outside Chicago community areas. All retained tracts matched a 2020 Census population record; 36 have zero population. No geocoding was needed.

The NYC tract populations sum to 8,804,190, the 2020 Census city total of 8,804,190. Chicago's selected tracts sum to 2,745,830, which is 558 below the 2020 Census city total of 2,746,388. This net difference does not rule out offsetting boundary misclassification.

## Threshold sensitivity

| City | Cutoff | Tract-point share | Population in qualifying tracts |
| --- | ---: | ---: | ---: |
| New York City | 0.6 km | 43.1% | 47.8% |
| New York City | 1.2 km | 90.9% | 93.2% |
| New York City | 2.0 km | 98.4% | 98.9% |
| Chicago | 0.6 km | 22.2% | 22.7% |
| Chicago | 1.2 km | 68.2% | 68.4% |
| Chicago | 2.0 km | 96.7% | 97.2% |

The threshold changes both measures substantially. In population mode, the dashboard lists the most populous tracts beyond the selected cutoff; in tract mode, it lists the farthest reference points. These are descriptive rankings, not estimates of unmet need.

## Limitations and next step

A tract reference point does not locate individual residents. Straight-line distance crosses barriers and ignores the walking network. The library inventories may differ in update date and inclusion rules. A resident-access study needs finer population locations and an archived routable walking network, followed by route checks and sensitivity analysis.

See `data/SOURCES.md` for source URLs, terms, snapshot checksums, and the population extract method.
