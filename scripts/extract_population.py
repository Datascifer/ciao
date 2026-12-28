"""Extract 2020 tract population from official PL 94-171 state archives."""

import csv
import sys
import zipfile
from pathlib import Path

counties = {"36005", "36047", "36061", "36081", "36085", "17031"}
SUMMARY_LEVEL, GEOID, POP100 = 2, 9, 90
rows = []
for state, path in zip(("ny", "il"), sys.argv[1:3], strict=True):
    with zipfile.ZipFile(path) as archive:
        for line in archive.open(f"{state}geo2020.pl"):
            fields = line.decode().strip().split("|")
            if fields[SUMMARY_LEVEL] == "140" and fields[GEOID][:5] in counties:
                rows.append((fields[GEOID], int(fields[POP100])))

assert sum(pop for geoid, pop in rows if geoid.startswith("36")) == 8_804_190
assert sum(pop for geoid, pop in rows if geoid.startswith("17")) == 5_275_541
with Path(sys.argv[3]).open("w", newline="") as target:
    writer = csv.writer(target, lineterminator="\n")
    writer.writerow(("geoid", "population"))
    writer.writerows(sorted(rows))
