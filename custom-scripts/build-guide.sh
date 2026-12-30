#!/usr/bin/env bash
# このサーバーの利用ガイドを、アプリのビルドの出力の中に作る
set -euo pipefail
cd "$(dirname "$0")/.."

node custom-scripts/install-guide.mjs
cd website
npm run prebuild
npx vitepress build hosted-guide
