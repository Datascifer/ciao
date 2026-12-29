"""Export the cutoff sensitivity comparison as a standalone figure."""

import json
import os
from pathlib import Path

root = Path(__file__).resolve().parents[1]
os.environ.setdefault("MPLCONFIGDIR", str(root / ".mplconfig"))
os.environ.setdefault("XDG_CACHE_HOME", str(root / ".cache"))
import matplotlib.pyplot as plt
from matplotlib.ticker import PercentFormatter
plt.rcParams["svg.hashsalt"] = "ciao"

blocks = json.loads((root / "data/processed/block_summary.json").read_text())["cities"]
tracts = json.loads((root / "data/processed/results.json").read_text())
cutoffs = (0.6, 1.2, 2.0)
colors = {"New York City": "#0072b2", "Chicago": "#d55e00"}
label_colors = {"New York City": "#005885", "Chicago": "#9b4200"}

fig, axes = plt.subplots(1, 2, figsize=(10.8, 4.4), sharey=True, layout="constrained")
for ax, city in zip(axes, colors, strict=True):
    city_tracts = [row for row in tracts if row["city"] == city]
    total = blocks[city]["total_population"]
    block_share = [value / total for value in blocks[city]["qualifying_population"]]
    tract_share = [sum(row["nearest_km"] <= cutoff for row in city_tracts) / len(city_tracts) for cutoff in cutoffs]
    ax.plot(cutoffs, block_share, color=colors[city], linewidth=2.8, marker="o", label="Block population")
    ax.plot(cutoffs, tract_share, color=colors[city], linewidth=2, linestyle="--", marker="s", label="Tract points")
    ax.axvline(1.2, color="#b3bbb7", linewidth=1, linestyle=":")
    ax.set(title=city, xticks=cutoffs, xlim=(0.45, 2.15), ylim=(0, 1.05), xlabel="Straight-line cutoff (km)")
    ax.yaxis.set_major_formatter(PercentFormatter(1))
    ax.grid(axis="y", alpha=0.18)
    ax.spines[["top", "right"]].set_visible(False)
    ax.annotate(f"{block_share[1]:.1%}", (1.2, block_share[1]), xytext=(9, 9), textcoords="offset points", color=label_colors[city], weight="bold")
axes[0].set_ylabel("Share meeting cutoff")
axes[1].legend(frameon=False, loc="lower right")
fig.suptitle("Library proximity depends on cutoff and geographic unit", fontsize=15, weight="bold")
target = root / "docs/figures"
target.mkdir(parents=True, exist_ok=True)
fig.savefig(target / "sensitivity.png", dpi=180, facecolor="white")
svg = target / "sensitivity.svg"
fig.savefig(svg, facecolor="white", metadata={"Date": None})
svg.write_text("\n".join(line.rstrip() for line in svg.read_text().splitlines()) + "\n")
