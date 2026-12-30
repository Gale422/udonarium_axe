/**
 * 利用ガイド付きの開発サーバー。`npm start` の代わりに `node custom-scripts/start-with-guide.mjs` で動かす。
 * 後ろに書いた引数は、アプリの開発サーバー（ng serve）に渡す（例: `--port 4210`）。
 */
import './install-guide.mjs';

import { execSync, spawn } from 'node:child_process';

import { GUIDE_SERVER } from './guide-proxy.mjs';

const root = new URL('../', import.meta.url);
const website = new URL('website/', root);

execSync('npm run predev', { cwd: website, stdio: 'inherit' });

const guideArgs = `dev hosted-guide --host ${GUIDE_SERVER.host} --port ${GUIDE_SERVER.port} --strictPort`.split(' ');
const guide = spawn(process.execPath, ['node_modules/vitepress/bin/vitepress.js', ...guideArgs], {
  cwd: website,
  stdio: ['ignore', 'pipe', 'inherit'],
});
// じかに端末へ出すと、ページを直すたびに端末の画面が消え、アプリの開発サーバーのエラーが見えなくなる
guide.stdout.pipe(process.stdout);

const appArgs = ['serve', '--proxy-config', 'custom-scripts/guide-proxy.mjs', ...process.argv.slice(2)];
const app = spawn(process.execPath, ['node_modules/@angular/cli/bin/ng.js', ...appArgs], {
  cwd: root,
  stdio: 'inherit',
});

/** 2 つの開発サーバーを両方止める */
function stopServers() {
  guide.kill();
  app.kill();
}

// 片方だけが動き続けると、「マニュアル」のリンクが開けないことに気付きにくい
for (const server of [guide, app]) server.on('exit', stopServers);
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, stopServers);
