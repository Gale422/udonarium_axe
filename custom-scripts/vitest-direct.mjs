/** Vitest を、シェルを通さずに Node.js で動かす。Windows のシェルは、長いコマンドを受け付けないため */
import { spawnSync } from 'node:child_process';

/** Windows のコマンドの長さの上限（32,767 字）から、プログラムのパスと引用符の分の余りを引いた字数 */
const COMMAND_ROOM = 32_000;

/**
 * Windows で、渡したテストのファイルだけを流す。
 * @param specs テストのファイルのパス
 * @param platform 動かす OS の名前
 * @returns 終了コード。Windows でないか、長さが上限を超える時は、流さずに null
 */
export function runVitestDirectly(specs, platform = process.platform) {
  const args = ['node_modules/vitest/vitest.mjs', 'run', ...specs];
  if (platform !== 'win32' || args.join(' ').length > COMMAND_ROOM) return null;
  return spawnSync(process.execPath, args, { stdio: 'inherit' }).status ?? 1;
}
