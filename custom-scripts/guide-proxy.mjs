/** アプリの開発サーバーの中継の設定。利用ガイドのパスを、利用ガイドの開発サーバーへつなぐ */
import { GUIDE_PATH } from '../website/hosted-guide/guide-path.mjs';

/** 利用ガイドの開発サーバーの番地 */
export const GUIDE_SERVER = { host: '127.0.0.1', port: 4299 };

export default {
  // 送り先の名前を中継の先に合わせないと、アプリを端末の名前で開いた時に、利用ガイドの開発サーバーが拒む
  [GUIDE_PATH]: { target: `http://${GUIDE_SERVER.host}:${GUIDE_SERVER.port}`, ws: true, changeOrigin: true },
};
