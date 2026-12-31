#!/usr/bin/env bash
set -euo pipefail

# Harness verification script for Metas 2027 Bot
# Usage: ./init.sh [--with-e2e]

WITH_E2E=false
if [[ "${1:-}" == "--with-e2e" ]]; then
  WITH_E2E=true
fi

echo "==> Checking runtime"
node -v
npm -v

if [[ ! -f ".env" ]]; then
  echo "WARN: .env not found (expected before running Telegram bot or migrations)."
fi

echo "==> Running lint"
npm run lint

echo "==> Running build"
npm run build

echo "==> Running unit tests (Vitest)"
npm test

if [[ "$WITH_E2E" == true ]]; then
  echo "==> Running e2e tests"
  npm run test:e2e
fi

echo "==> Harness verification passed"
echo ""
echo "Next steps:"
echo "1. Read feature_list.json to see current feature state"
echo "2. Pick ONE unfinished feature (activeFeature) to work on"
echo "3. Implement only that feature"
echo "4. Re-run verification before claiming done"
