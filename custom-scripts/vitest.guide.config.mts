/** 利用ガイドと custom-scripts のテストの設定 */
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

// 本番ビルドと同じ Vue を使わせる。ないと、開発用の Vue が警告を出す
process.env.NODE_ENV = 'production';

export default defineConfig({
  test: {
    root: resolve(import.meta.dirname, '..'),
    include: ['website/hosted-guide/**/*.spec.ts', 'custom-scripts/**/*.spec.mjs'],
    environment: 'node',
    globals: true,
  },
});
