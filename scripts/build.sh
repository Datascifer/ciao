#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export NPM_CONFIG_CACHE="$PWD/.npm"
python3 scripts/fetch.py
sha256sum -c data/SHA256SUMS
python3 scripts/prepare.py
cargo test --manifest-path analysis/Cargo.toml
cargo run --quiet --manifest-path analysis/Cargo.toml -- data/processed/input.json data/processed/results.json
python3 scripts/report.py
mkdir -p web/public/data
cp data/processed/results.json web/public/data/results.json
python3 scripts/map_data.py
cd web
npm ci
npm run build
