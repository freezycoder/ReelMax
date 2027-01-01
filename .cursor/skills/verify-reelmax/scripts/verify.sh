#!/usr/bin/env bash
# End-to-end verification for ReelMax. Safe for agents: preview data only, no live DB writes.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel)"
cd "$ROOT"

RUN_ID="${RUN_ID:-$(date -u +%Y%m%dT%H%M%SZ)}"
ARTIFACTS="$ROOT/verify-artifacts/$RUN_ID"
PORT="${PORT:-3000}"
BASE_URL="http://127.0.0.1:${PORT}"
SESSION="reelmax-verify-${RUN_ID}"
TMUX=(tmux -f /exec-daemon/tmux.portal.conf)

mkdir -p "$ARTIFACTS"

export_verify_env() {
  export VITE_SUPABASE_URL="${VITE_SUPABASE_URL:-https://example.supabase.co}"
  export VITE_SUPABASE_PUBLISHABLE_KEY="${VITE_SUPABASE_PUBLISHABLE_KEY:-sb_publishable_ci_placeholder}"
  export VITE_SUPABASE_PROJECT_ID="${VITE_SUPABASE_PROJECT_ID:-example}"
  export SUPABASE_URL="${SUPABASE_URL:-https://example.supabase.co}"
  export SUPABASE_PUBLISHABLE_KEY="${SUPABASE_PUBLISHABLE_KEY:-sb_publishable_ci_placeholder}"
  export VITE_ALLOW_UI_PREVIEW=1
  export PORT
}

cleanup() {
  if "${TMUX[@]}" has-session -t "=$SESSION" 2>/dev/null; then
    "${TMUX[@]}" kill-session -t "$SESSION" || true
  fi
}
trap cleanup EXIT

doctor() {
  {
    echo "run_id=$RUN_ID"
    echo "base_url=$BASE_URL"
    echo "artifacts=$ARTIFACTS"
    if curl -fsS -o /dev/null "$BASE_URL/"; then
      echo "http_ok=true"
    else
      echo "http_ok=false"
    fi
    if lsof -iTCP:"$PORT" -sTCP:LISTEN -t >/dev/null 2>&1; then
      echo "port_owner_pid=$(lsof -iTCP:"$PORT" -sTCP:LISTEN -t | head -1)"
    else
      echo "port_owner_pid="
    fi
  } | tee "$ARTIFACTS/doctor.txt"
}

echo "==> Unit tests (bun test src)"
bun test src 2>&1 | tee "$ARTIFACTS/bun-test.txt"

echo "==> Production build (Nitro node-server)"
export_verify_env
bun run build 2>&1 | tee "$ARTIFACTS/build.txt"

if "${TMUX[@]}" has-session -t "=$SESSION" 2>/dev/null; then
  echo "Refusing to start: tmux session $SESSION already exists" >&2
  exit 1
fi

echo "==> Start server ($BASE_URL)"
"${TMUX[@]}" new-session -d -s "$SESSION" -c "$ROOT" -- env \
  VITE_SUPABASE_URL="$VITE_SUPABASE_URL" \
  VITE_SUPABASE_PUBLISHABLE_KEY="$VITE_SUPABASE_PUBLISHABLE_KEY" \
  VITE_SUPABASE_PROJECT_ID="$VITE_SUPABASE_PROJECT_ID" \
  SUPABASE_URL="$SUPABASE_URL" \
  SUPABASE_PUBLISHABLE_KEY="$SUPABASE_PUBLISHABLE_KEY" \
  PORT="$PORT" \
  bun run start

ready=0
for _ in $(seq 1 60); do
  if curl -fsS -o /dev/null "$BASE_URL/"; then
    ready=1
    break
  fi
  sleep 1
done
if [[ "$ready" -ne 1 ]]; then
  echo "Server did not become ready at $BASE_URL" >&2
  "${TMUX[@]}" capture-pane -pt "$SESSION" >"$ARTIFACTS/server-log.txt" || true
  exit 1
fi

doctor

echo "==> Playwright (375x812, production server)"
export CI=true
export PLAYWRIGHT_BASE_URL="$BASE_URL"
bunx playwright test e2e/mobile-layout.spec.ts e2e/verify-film-page.spec.ts \
  --config=playwright.verify.config.ts 2>&1 | tee "$ARTIFACTS/playwright.txt"

echo "==> Screenshot /for-you?preview=1"
bunx playwright screenshot "${BASE_URL}/for-you?preview=1" "$ARTIFACTS/for-you-375.png" \
  --viewport-size=375,812 --wait-for-timeout=5000

echo "Verification complete. Proof artifacts: $ARTIFACTS"