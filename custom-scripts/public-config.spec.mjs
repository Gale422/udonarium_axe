/**
 * 公開用の設定ファイルの項目の名前が、設定ファイルの雛形と同じかのテスト。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * JSON のファイルを読む。
 * @param {string} path リポジトリの直下からの、ファイルの場所
 * @returns {unknown} 読んだ JSON の値
 * @throws ファイルがないとき、JSON として読めないとき
 */
function readJson(path) {
  return JSON.parse(readFileSync(resolve(import.meta.dirname, '..', path), 'utf8'));
}

/**
 * 入れ子の中も含めた、項目の名前の集まりを、「.」でつないだ名前の並びで返す。
 * 値が、キーと値の組（入れ子）でないものは、それ以上たどらない。
 * @param {unknown} value 調べる JSON の値
 * @param {string} [prefix] 親の項目の名前。親がなければ空
 * @returns {string[]} 名前の昇順に並べた、項目の名前
 */
function listKeyPaths(value, prefix = '') {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return [];
  return Object.entries(value)
    .flatMap(([key, child]) => {
      const path = prefix === '' ? key : `${prefix}.${key}`;
      return [path, ...listKeyPaths(child, path)];
    })
    .sort();
}

describe('公開用の設定ファイル', () => {
  it('雛形の項目の名前の集まりと、設定ファイルの項目の名前の集まりが同じ', () => {
    const template = readJson('src/assets/config.json.example');
    const config = readJson('src/assets/config.json');

    expect(listKeyPaths(config)).toEqual(listKeyPaths(template));
  });
});
