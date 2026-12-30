# 公開の設定

- 公開先とバックエンドのアドレスとプロジェクトの名前はこの文書に書かない
  - リポジトリは誰でも読めるため

## 公開の流れ

- Cloudflare Pages が custom-settings への送信のたびに本番ビルドをして公開する
- main などのほかのブランチを送信するとプレビューのビルドが走って失敗する
  - ビルドの手順が custom-settings にしかないため
  - 止めるには Cloudflare Pages の設定でプレビューのブランチを「なし」にする
- フォーク元の自動処理の GitHub Actions は custom-settings への送信では動かない
- バックエンドのアドレスは `src/assets/config.json` の `backend.url` に書く
  - バックエンドの側で公開先のアドレスからの接続を許可する

## Cloudflare Pages のビルドの設定

- プロダクションブランチ: `custom-settings`
- フレームワークプリセット: None
- ビルドコマンド: `bash custom-scripts/build-pages.sh`
  - 手順をリポジトリの中に置いて手順の直しも送信だけで公開に届くようにする
- ビルド出力ディレクトリ: `dist`
- ルートディレクトリ: 空
- 環境変数 `NODE_VERSION`: `26`
  - フォーク元がテストと公開に使う版に合わせる

## 本番ビルド

- フォーク元の本番ビルド `npm run build` をそのまま呼んでからこのフォークとの違いを直す
  - フォーク元がビルドに手順を足してもそのまま従うため
- アプリの設定ファイルを `src/assets/config.json` で上書きする
  - フォーク元のビルドは配布用の雛形 `src/assets/config.json.example` を置くため
  - 項目の名前は雛形と同じにする
    - 公開したサイトの設定が欠けないようにするため
    - 同じかは送信の前の自動確認が確かめる
- 配布用の圧縮ファイルを消す
  - Cloudflare Pages の 1 ファイルの上限の 25MB を超えるため
- 最後にこのサーバーの利用ガイドを作る
  - 設計は `custom-docs/hosted-guide/design.md`
