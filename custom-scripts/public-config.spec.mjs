/** アプリの設定ファイルのテスト */
import { readFileSync } from 'node:fs';

/**
 * JSON のファイルから、入れ子の中も含めた項目の名前を読む。
 * @param path ファイルのパス
 * @returns 文字コードの小さい順の、項目の名前
 */
function itemNamesOf(path) {
  const namesOf = (value, prefix = '') =>
    Object.entries(value).flatMap(([key, child]) => {
      const nested = typeof child === 'object' && child !== null && !Array.isArray(child);
      return [`${prefix}${key}`, ...(nested ? namesOf(child, `${prefix}${key}.`) : [])];
    });
  return namesOf(JSON.parse(readFileSync(path, 'utf8'))).sort();
}

describe('アプリの設定ファイル', () => {
  it('項目の名前は、フォーク元の雛形と同じ', () => {
    expect(itemNamesOf('src/assets/config.json')).toEqual(itemNamesOf('src/assets/config.json.example'));
  });
});
