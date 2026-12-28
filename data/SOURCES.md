# Archived inputs

Snapshots were downloaded on 2026-12-28. The repository retains the exact files used to build the dashboard. Source terms should be reviewed again before redistributing new versions.

| File | Source | Terms | SHA-256 |
| --- | --- | --- | --- |
| `raw/nyc_libraries.json` | [NYC Facilities Database](https://data.cityofnewyork.us/d/ji82-xba5), filtered to `factype='PUBLIC LIBRARY'` | [NYC Open Data terms](https://opendata.cityofnewyork.us/overview/#termsofuse) | `31308a7bc23d0e70ae2b0fa3c1443c0a452a0166b4ed2033c054c3dafdc0ec76` |
| `raw/chicago_libraries.json` | [Chicago Public Library locations](https://data.cityofchicago.org/d/x8fc-8rcq) | Dataset metadata points to Chicago's Terms of Use | `b01d90b8f4a4dacc503c7751fb79ccf691c73848cdb58cedc38a35489c77e40f` |
| `raw/chicago_areas.geojson` | [Chicago community areas](https://data.cityofchicago.org/d/igwz-8jzy) | Chicago Data Portal terms | `3468ac30bd813fa17d755b12a911a43c44f251465604bbe8e1ca1b1b540dca66` |
| `raw/nyc_boroughs.geojson` | [NYC Borough Boundaries](https://data.cityofnewyork.us/d/gthc-hcne) | [NYC Open Data terms](https://opendata.cityofnewyork.us/overview/#termsofuse) | `be770a4463b68c2bacc0b0443380fe77936be0fb9c1835b5e9de53ff21effc34` |
| `raw/tracts.zip` | [US Census 2023 tract Gazetteer](https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2023_Gazetteer/2023_Gaz_tracts_national.zip) | US federal public data | `d97f27a434fb9f7b9994ec15ea5bbe41f7b7f4c2aabb3dfe437448bf4e1bc93c` |

The Chicago portal labels its library dataset license **“See Terms of Use”** rather than naming a standard open-data license in the API. The snapshots are included for reproducibility with attribution; check those terms before external redistribution.
