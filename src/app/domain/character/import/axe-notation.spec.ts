import { markedName, pathReferenceTo, TARGET_NUMBER } from '@axe/domain/character/import/axe-notation';
import { paletteWords } from '@axe/domain/character/import/imported-character';
import { isTargetNumberReference } from '@axe/domain/chat/target-number';

describe('アックスの記法（設計書「アックスの記法」）', () => {
  it('パスで書く参照は、名前の中の / と \\ の前に \\ を付けて書く', () => {
    expect(pathReferenceTo('スキル', 'アタック/ブレイク\\改')).toBe('{スキル/アタック\\/ブレイク\\\\改}');
  });

  it('目標値の参照は、アックスがチャットから取った目標値に置き換える参照', () => {
    expect(isTargetNumberReference(TARGET_NUMBER.slice(1, -1))).toBe(true);
  });

  it('名前は、アックスの取り込みがパレットの行に書く形にして ≪≫ で囲む', () => {
    const written = ' 試しの{技}\n\t弐 ';
    expect(markedName(written)).toBe(`≪${paletteWords(written)}≫`);
    expect(markedName(written)).not.toContain('{');
    expect(markedName('ヒール')).toBe('≪ヒール≫');
  });
});
