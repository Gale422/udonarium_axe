#!/usr/bin/env bash
# 公開するサイトの本番ビルド。アプリと、このサーバーの利用ガイドを作る
set -euo pipefail
cd "$(dirname "$0")/.."

npm run build
# フォーク元のビルドは、設定ファイルの雛形を置く
cp src/assets/config.json dist/assets/config.json
# フォーク元のビルドが作るリリース用の圧縮ファイルは、Cloudflare Pages の 1 ファイルの大きさの上限を超える
rm -f dist/axe_*.zip

bash custom-scripts/build-guide.sh
