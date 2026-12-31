"""Check the shape of every project Markdown table."""

import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
paths = (root / "REPORT.md", root / "web/public/report.md", root / "data/SOURCES.md")

for path in paths:
    lines = path.read_text().splitlines()
    groups = []
    table = []
    for line in [*lines, ""]:
        if line.startswith("|"):
            table.append([cell.strip() for cell in line.strip()[1:-1].split("|")])
        elif table:
            width = len(table[0])
            assert len(table) >= 2 and all(len(row) == width for row in table), f"{path}: uneven table"
            assert all(re.fullmatch(r":?-{3,}:?", cell) for cell in table[1]), f"{path}: invalid separator"
            groups.append(width)
            table = []
    print(f"{path.relative_to(root)}: {len(groups)} tables checked")

assert (root / "REPORT.md").read_bytes() == (root / "web/public/report.md").read_bytes()
