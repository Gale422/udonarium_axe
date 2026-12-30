/** アプリの開発サーバーの中継の設定のテスト */
import proxy from './guide-proxy.mjs';

describe('このサーバーの利用ガイドの手元での確認', () => {
  it('利用ガイドのパスへの問い合わせと、ページの自動の読み直しの接続を、利用ガイドの開発サーバーへつなぐ', () => {
    expect(proxy).toEqual({ '/docs/': { target: 'http://127.0.0.1:4299', ws: true, changeOrigin: true } });
  });
});
