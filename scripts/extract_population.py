"""Extract 2020 tract and block population from official PL state archives."""

import csv
import sys
import zipfile
from pathlib import Path

counties = {"36005", "36047", "36061", "36081", "36085", "17031"}
SUMMARY_LEVEL, GEOID, COUNTY, PLACE, POP100, LAT, LON = 2, 9, 14, 17, 90, 92, 93
rows = []
blocks = []
for state, path in zip(("ny", "il"), sys.argv[1:3], strict=True):
    with zipfile.ZipFile(path) as archive:
        for line in archive.open(f"{state}geo2020.pl"):
            fields = line.decode().strip().split("|")
            if fields[SUMMARY_LEVEL] == "140" and fields[GEOID][:5] in counties:
                rows.append((fields[GEOID], int(fields[POP100])))
            if fields[SUMMARY_LEVEL] == "750" and (
                (state == "ny" and fields[GEOID][:5] in counties)
                or (state == "il" and fields[COUNTY] == "031" and fields[PLACE] == "14000")
            ):
                blocks.append((fields[GEOID], int(fields[POP100]), fields[LAT], fields[LON]))

assert sum(pop for geoid, pop in rows if geoid.startswith("36")) == 8_804_190
assert sum(pop for geoid, pop in rows if geoid.startswith("17")) == 5_275_541
assert sum(pop for geoid, pop, _, _ in blocks if geoid.startswith("36")) == 8_804_190
assert sum(pop for geoid, pop, _, _ in blocks if geoid.startswith("17")) == 2_746_388
with Path(sys.argv[3]).open("w", newline="") as target:
    writer = csv.writer(target, lineterminator="\n")
    writer.writerow(("geoid", "population"))
    writer.writerows(sorted(rows))
with Path(sys.argv[4]).open("w", newline="") as target:
    writer = csv.writer(target, lineterminator="\n")
    writer.writerow(("geoid", "population", "latitude", "longitude"))
    writer.writerows(sorted(blocks))
