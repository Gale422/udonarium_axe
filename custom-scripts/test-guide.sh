#!/usr/bin/env bash
# 利用ガイドと custom-scripts のテストを流す
set -euo pipefail
cd "$(dirname "$0")/.."

node custom-scripts/install-guide.mjs
(cd website && npm run prebuild)
npx vitest run --config custom-scripts/vitest.guide.config.mts
