#!/bin/zsh
set -eu
cd "${0:A:h}"
exec python3 scripts/serve_atlas.py --port 0 --open-evidence
