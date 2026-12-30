/** 利用ガイドの部品を入れる。入れた後に部品の一覧が変わっていなければ、何もしない */
import { execSync } from 'node:child_process';
import { statSync } from 'node:fs';

const website = new URL('../website/', import.meta.url);
/**
 * `website/` の中のファイルが、最後に変わった時刻を読む。
 * @param file `website/` からのパス
 * @returns 時刻（ミリ秒）。ファイルがなければ 0
 */
const changedAt = (file) => statSync(new URL(file, website), { throwIfNoEntry: false })?.mtimeMs ?? 0;

if (changedAt('node_modules/.package-lock.json') < changedAt('package-lock.json')) {
  execSync('npm ci --no-audit --no-fund', { cwd: website, stdio: 'inherit' });
}
