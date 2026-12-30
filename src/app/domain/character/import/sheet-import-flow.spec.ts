import { sheetImportOf } from '@axe/domain/character/import/sheet-import-flow';
import { basicSectionOf } from '@axe/domain/character/import/sheet-import-piece-contents';
import { noteField, numberField } from '@axe/domain/character/import/sheet-import-piece-field';
import { YtsheetRecord } from '@axe/domain/character/import/ytsheet-record';

describe('シートの取り込みの流れ（仕様書「シートの取り込みの仕様書」）', () => {
  /** 体力とメモだけを持つ架空のゲームの取り込み */
  const importSheet = sheetImportOf({
    sourceFormat: 'ytsheet',
    recordOf: (parsed) => new YtsheetRecord(parsed),
    recognizes: (record) => record.text('game') === '架空',
    read: (record) => ({ power: record.text('power'), memo: record.text('memo') }),
    build: ({ power, memo }) => ({
      dicebot: 'DiceBot',
      gameData: [basicSectionOf('能力', [numberField('体力', power), noteField('メモ', memo)])],
      paletteHeadings: [],
    }),
  });

  /** シートを取り込んで、体力とメモの値を返す */
  const valuesOf = (sheet: Record<string, string>) =>
    importSheet({ game: '架空', ...sheet })?.sections[0].groups[0].fields.map((field) => field.value);

  it('ゲームの値は、アックスが半角に読み替える文字だけを半角にし、半角にした値で数かを見る', () => {
    expect(valuesOf({ power: '１２', memo: '！Ａｚ～　｟ア' })).toEqual(['12', '!Az~　｟ア']);
    expect(valuesOf({ power: '１２点' })).toEqual(['', '']);
  });

  it('値の中の改行と、アックスの記法とぶつかる文字は、書かれたまま残す', () => {
    const written = '《ファイアボルト》で{体力}点 :HP-1 &恐怖 t:MP-1\r\n2 行目';
    expect(valuesOf({ memo: written })).toEqual(['', written]);
  });

  it('名前と発言の色は、半角にしない', () => {
    const imported = importSheet({ game: '架空', characterName: ' Ｔａｒｏ ', nameColor: '＃１２３' });
    expect([imported?.name, imported?.color]).toEqual([' Ｔａｒｏ ', '＃１２３']);
  });

  it('対象のシートでなければ取り込まない', () => {
    expect(importSheet({ game: 'ほか' })).toBeNull();
  });
});
