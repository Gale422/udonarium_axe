// アックスの書き方の単体テスト。
// 参照や操作の行の形を確かめる。
import {
  atOrBelowFormula,
  BUFF_EXAMPLE_LINES,
  buffExampleLinesWith,
  clampedResourceCommand,
  damageOverTimeDebuffCommand,
  debuffCommand,
  markedName,
  maxPathReferenceTo,
  paletteHeadingLine,
  paletteSubheadingLine,
  paletteVariableLine,
  pathReferenceTo,
  referenceTo,
  removeBuffCommand,
  resourceCommand,
  TARGET_NUMBER,
} from '@axe/domain/character/import/axe-notation';
import { paletteWords } from '@axe/domain/character/import/imported-character';
import { paletteVariableSite } from '@axe/domain/chat/chat-palette';
import { readReferenceName } from '@axe/domain/chat/chat-reference';
import { DataElement } from '@axe/domain/data/data-element';
import { evalCalcFormula } from '@axe/domain/data/data-element-calc';
import { resourceCommandParts } from '@axe/domain/data/resource-command-words';
import { parseResourceEditOption } from '@axe/domain/data/resource-edit-helpers';

describe('アックスの参照の形（仕様書「取り込んだコマのチャットパレット」「アリアンロッド2E のスキルの説明の行」）', () => {
  it('名前だけの参照、目標値の参照', () => {
    expect(referenceTo('HP')).toBe('{HP}');
    expect(TARGET_NUMBER).toBe('{目標値}');
  });

  it('見出しをたどる最大値の参照は、終わりに ^ を付け、アックスの読み方で最大値の印と道に戻る', () => {
    const reference = maxPathReferenceTo(['リソース', '基本', 'HP']);
    expect(reference).toBe('{リソース/基本/HP^}');
    expect(readReferenceName(reference.slice(1, -1))).toEqual({ name: 'リソース/基本/HP', useMax: true });
  });

  it('見出しをたどる参照は、名前の中の / と \\ を逃がし、アックスの読み方で元の名前に戻る', () => {
    const reference = pathReferenceTo(['スキル', 'メジャー', 'アタック/ブレイク\\改']);
    expect(reference).toBe('{スキル/メジャー/アタック\\/ブレイク\\\\改}');

    const root = DataElement.create('detail');
    const section = DataElement.create('スキル');
    const group = DataElement.create('メジャー');
    const field = DataElement.create('アタック/ブレイク\\改', 'x');
    root.appendChild(section);
    section.appendChild(group);
    group.appendChild(field);
    expect(DataElement.findElementByReference(root, reference.slice(1, -1))).toBe(field);
  });
});

describe('アックスのパレットの書き方（仕様書「取り込んだコマのチャットパレット」「アックスに載せる文字」「アリアンロッド2E のバッドステータスの行」）', () => {
  it('見出しの行', () => {
    expect(paletteHeadingLine('判定')).toBe('//--- 判定');
  });

  it('小見出しの行', () => {
    expect(paletteSubheadingLine('【開始】')).toBe('■【開始】');
  });

  it.each([
    { change: '-D6', amount: 'D6' },
    { change: '-2D6', amount: '2D6' },
    { change: '-4', amount: '4' },
  ])(
    '印のないリソース操作 :霊紋$change は、アックスの読み方で量 $amount と印なしに分かれる（代表的な値）',
    ({ change, amount }) => {
      const command = resourceCommand('霊紋', change);
      expect(command).toBe(`:霊紋${change}`);
      const parts = resourceCommandParts(command);
      expect(parts).toMatchObject({ name: '霊紋', operator: '-', amount });
      expect(parseResourceEditOption(parts?.amount ?? '')).toEqual({
        limitMinMax: false,
        zeroLimit: false,
        isErr: false,
      });
    }
  );

  it('0 と最大値の範囲に収めるリソース操作は、印のない操作の後ろに LZ を付け、アックスの読み方で L と Z の印になる', () => {
    const command = clampedResourceCommand('MP', '-4');
    expect(command).toBe(':MP-4LZ');
    const parts = resourceCommandParts(command);
    expect(parseResourceEditOption(parts?.amount ?? '')).toEqual({ limitMinMax: true, zeroLimit: true, isErr: false });
  });

  it('名前の囲みは ≪≫', () => {
    expect(markedName('ヒール')).toBe('≪ヒール≫');
  });

  it('囲む名前は、アックスの取り込みがパレットの行に書く名前と同じ形にする', () => {
    const written = ' 試しの{技}\n\t弐 ';
    const marked = markedName(written);
    expect(marked).toBe(`≪${paletteWords(written)}≫`);
    // 期待値をフォーク元の部品で作るので、書かれたままの名前とは違う形になることも見張る
    expect(marked).not.toBe(`≪${written}≫`);
  });

  it('バッドステータスのバフは、効果を空にし、デバフの区分を付ける', () => {
    expect(debuffCommand('放心', { rounds: 1, timing: 'ラウンド終了' })).toBe('&放心//1/ラウンド終了/デバフ');
    expect(debuffCommand('縛鎖', 'lasting')).toBe('&縛鎖//none/デバフ');
    expect(damageOverTimeDebuffCommand('毒', 'HP', '-(n*5)', 'ラウンド終了')).toBe(
      '&!毒/:HP/+/0~-(n*5)/none/発生:ラウンド終了/デバフ'
    );
    expect(damageOverTimeDebuffCommand('衰弱', 'HP', '-(n*5)', '手番終了')).toBe(
      '&!衰弱/:HP/+/0~-(n*5)/none/発生:手番終了/デバフ'
    );
    expect(removeBuffCommand('毒')).toBe('&毒-');
  });
});

describe('アックスのパレットの変数の行（仕様書「サタスペの変数の見出しのかたまり」）', () => {
  it('//名前=値 の形で、アックスのパレットが、その名前と値の変数として読む', () => {
    const line = paletteVariableLine('重傷', '-{肉体重傷}-{精神重傷}');
    expect(line).toBe('//重傷=-{肉体重傷}-{精神重傷}');
    expect(paletteVariableSite(line)).toMatchObject({ name: '重傷', value: '-{肉体重傷}-{精神重傷}' });
  });
});

describe('アックスの計算の欄の「境以下なら 1」の式（仕様書「サタスペの重傷の計算の欄」）', () => {
  it('式の形', () => {
    expect(atOrBelowFormula('肉体点', 5)).toBe('min(1,max(0,6-肉体点))');
  });

  it.each([
    [10, 0],
    [7, 0],
    [6, 0],
    [5, 1],
    [4, 1],
    [1, 1],
    [0, 1],
    [-1, 1],
  ])('アックスの計算の欄で、値 %i なら %i になる（境の両側と、0 より下）', (value, expected) => {
    expect(evalCalcFormula(atOrBelowFormula('肉体点', 5), { 肉体点: value })).toBe(expected);
  });
});

describe('アックスのバフの書き方の例の行（仕様書「バフ操作の書き方の例の行」）', () => {
  it('既定: 自分用の行とバフをすべて外す行、空の行、対象用の行', () => {
    expect(BUFF_EXAMPLE_LINES).toEqual([
      '&!バフ名/項目/+/量/R数 値を動かすバフ',
      '&バフ名/効果/R数 覚え書きのバフ',
      '&バフ名- バフを外す',
      '&*- バフをすべて外す',
      '',
      't&!バフ名/項目/+/量/R数 対象に値を動かすバフ',
      't&バフ名/効果/R数 対象に覚え書きのバフ',
      't&バフ名- 対象のバフを外す',
    ]);
  });

  it.each([
    { name: '1 行', removeAllLines: ['&*a- a'] },
    { name: '2 行', removeAllLines: ['&*a- a', '&*b- b'] },
  ])('まとめて外す行を指定すると、自分用の外す行の後に、その行をその順に置く（$name）', ({ removeAllLines }) => {
    expect(buffExampleLinesWith(removeAllLines)).toEqual([
      '&!バフ名/項目/+/量/R数 値を動かすバフ',
      '&バフ名/効果/R数 覚え書きのバフ',
      '&バフ名- バフを外す',
      ...removeAllLines,
      '',
      't&!バフ名/項目/+/量/R数 対象に値を動かすバフ',
      't&バフ名/効果/R数 対象に覚え書きのバフ',
      't&バフ名- 対象のバフを外す',
    ]);
  });
});
