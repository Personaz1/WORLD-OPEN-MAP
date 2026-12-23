#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! curl --noproxy '*' -fsS --max-time 3 'http://127.0.0.1:8138/api/agents' >/dev/null 2>&1; then
  python3 scripts/council_service.py prepare
  python3 scripts/council_service.py install
  for i in {1..25}; do
    if curl --noproxy '*' -fsS --max-time 3 'http://127.0.0.1:8138/api/agents' >/dev/null 2>&1; then break; fi
    sleep 1
  done
fi
python3 scripts/council_service.py open
