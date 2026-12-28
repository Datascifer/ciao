"""Archive the exact open-data inputs used by the analysis."""

import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
RAW.mkdir(parents=True, exist_ok=True)


def download(name, url):
    target = RAW / name
    if not target.exists() or target.read_bytes().lstrip().startswith(b"<html"):
        request = urllib.request.Request(url, headers={"User-Agent": "Ciao/0.1 (open data research)"})
        target.write_bytes(urllib.request.urlopen(request, timeout=90).read())
    return target


def socrata(host, dataset, where=None, limit=5000):
    params = {"$limit": limit}
    if where:
        params["$where"] = where
    return f"https://{host}/resource/{dataset}.json?{urllib.parse.urlencode(params)}"


download("nyc_libraries.json", socrata("data.cityofnewyork.us", "ji82-xba5", "factype='PUBLIC LIBRARY'"))
download("chicago_libraries.json", socrata("data.cityofchicago.org", "x8fc-8rcq"))
download("chicago_areas.geojson", "https://data.cityofchicago.org/resource/igwz-8jzy.geojson?$limit=100")
download("nyc_boroughs.geojson", "https://data.cityofnewyork.us/resource/gthc-hcne.geojson?$limit=10")
download("tracts_2020.zip", "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2020_Gazetteer/2020_Gaz_tracts_national.zip")
