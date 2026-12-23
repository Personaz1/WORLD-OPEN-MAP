#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
mkdir -p .civilization/ollama
chmod 700 .civilization .civilization/ollama
if command -v ollama >/dev/null && [[ -d "$HOME/.ollama/models" ]] && ! curl --noproxy '*' -fsS --max-time 1 127.0.0.1:11474/api/tags >/dev/null 2>&1; then
  OLLAMA_MODELS="$HOME/.ollama/models" HOME="$PWD/.civilization/ollama" \
    OLLAMA_HOST=127.0.0.1:11474 OLLAMA_NO_CLOUD=1 OLLAMA_NUM_PARALLEL=1 \
    OLLAMA_KEEP_ALIVE=1m ollama serve >.civilization/ollama/server.log 2>&1 &
  model_pid=$!
  trap 'kill "$model_pid" 2>/dev/null || true' EXIT
fi
python3 scripts/serve_atlas.py --port 0 --open-agents
