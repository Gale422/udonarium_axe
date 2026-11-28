// アックスの書き方の単体テスト。
// 参照で読める名前と、参照や操作の行の形を確かめる。
import {
  atOrBelowFormula,
  BUFF_EXAMPLE_LINES,
  buffExampleLinesWith,
  damageOverTimeDebuffCommand,
  debuffCommand,
  distinctPathNamesOf,
  headingEntriesOf,
  headingNameOf,
  headingNamesOf,
  markedName,
  maxPathReferenceTo,
  paletteHeadingLine,
  paletteVariableLine,
  pathReferenceTo,
  referableNameOf,
  referenceTo,
  removeBuffCommand,
  resourceCommand,
  singleLineTextOf,
  TARGET_NUMBER,
} from '@axe/domain/character/import/axe-notation';
import { paletteVariableSite } from '@axe/domain/chat/chat-palette';
import { readReferenceName } from '@axe/domain/chat/chat-reference';
import { DataElement } from '@axe/domain/data/data-element';
import { evalCalcFormula } from '@axe/domain/data/data-element-calc';

describe('アックスの参照で読める名前（仕様書「シートのデータから作る名前」）', () => {
  it('全角の英数字と記号を半角にする', () => {
    expect(referableNameOf('トレーニング：精神')).toBe('トレーニング:精神');
    expect(referableNameOf('ＤＲの直後')).toBe('DRの直後');
  });

  it('全角の名前を半角にすると、アックスの参照の名前の読み方で読んだ名前と同じになる', () => {
    const name = referableNameOf('トレーニング：精神');
    expect(readReferenceName('トレーニング：精神')).toEqual({ name, useMax: false });
  });

  it('ほかは直さない。変な名前も書かれたまま', () => {
    for (const name of ['{秘技}', ' 全力^ ', '^', '目標値', 'toString', '|魔剣《まけん》', 'A\nB']) {
      expect(referableNameOf(name), name).toBe(name);
    }
  });
});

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

  it('リソース操作には、いつも LZ を付ける', () => {
    expect(resourceCommand('MP', '-4')).toBe(':MP-4LZ');
  });

  it('名前の囲みは ≪≫', () => {
    expect(markedName('ヒール')).toBe('≪ヒール≫');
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

describe('パレットの 1 行に書ける文字（仕様書「サタスペのコマに載せる文字」）', () => {
  it.each([
    ['85式狙撃歩槍\n(SVD)', '85式狙撃歩槍 (SVD)'],
    ['a\r\nb', 'a b'],
    ['a\rb', 'a b'],
    ['a\n\nb', 'a  b'],
    ['\n', ' '],
    ['改行なし　全角の空白', '改行なし　全角の空白'],
  ])('%j を %j にする（改行を 1 つずつ半角の空白にし、ほかは直さない）', (text, expected) => {
    expect(singleLineTextOf(text)).toBe(expected);
  });
});

/**
 * 見出しをたどる参照の中身を作る。
 *
 * @param names 名前の並び
 * @returns 参照の中身（`{}` の中の文字）
 */
const pathOfReference = (names: readonly string[]): string => pathReferenceTo(names).slice(1, -1);

describe('見出しをたどる参照で 1 つずつ読める名前の並び（仕様書「サタスペのシートのデータから作る見出しの名前」）', () => {
  it.each([
    ['名前がない', [], []],
    ['重ならない名前は、そのまま', ['拳銃', 'バット'], ['拳銃', 'バット']],
    ['前の名前と同じ名前に、(2) を付ける', ['トカレフ', 'トカレフ'], ['トカレフ', 'トカレフ(2)']],
    ['3 つ目には (3) を付ける', ['トカレフ', 'トカレフ', 'トカレフ'], ['トカレフ', 'トカレフ(2)', 'トカレフ(3)']],
    ['間にほかの名前があっても、同じ名前に番号を付ける', ['A', 'B', 'A'], ['A', 'B', 'A(2)']],
    ['前後の空白だけが違う名前は同じとみなし、空白を除いた名前に番号を付ける', ['A', ' A　'], ['A', 'A(2)']],
    ['付ける名前がほかの名前と重なるなら、次の番号にする', ['A', 'A', 'A(2)'], ['A', 'A(3)', 'A(2)']],
    ['後ろに並ぶ名前とも重ならない番号にする', ['A', 'A(2)', 'A'], ['A', 'A(2)', 'A(3)']],
    ['空の名前と空白だけの名前は、重なっても直さない', ['', '', ' '], ['', '', ' ']],
  ])('%s', (_case, names, expected) => {
    expect(distinctPathNamesOf(names)).toEqual(expected);
  });

  it('作った名前の見出しは、空の名前のほかは、アックスの見出しをたどる参照で 1 つずつ読める', () => {
    const names = distinctPathNamesOf(['A', 'A', 'A(2)', ' A', 'A(3)', '', '', 'A(2)']);
    const root = DataElement.create('detail');
    const section = DataElement.create('武器');
    root.appendChild(section);
    const cells = names.map((name) => {
      const row = DataElement.create(name);
      const cell = DataElement.create('命中', name);
      section.appendChild(row);
      row.appendChild(cell);
      return cell;
    });
    names.forEach((name, index) => {
      if (name.trim() === '') return;
      expect(DataElement.findElementByReference(root, pathOfReference(['武器', name, '命中'])), name).toBe(
        cells[index]
      );
    });
  });
});

describe('参照で読める見出しの名前（仕様書「サタスペのシートのデータから作る見出しの名前」「神我狩のシートのデータから作る見出しの名前」）', () => {
  it.each([
    ['改行を半角の空白にする', '85式狙撃歩槍\r\n(SVD)', '85式狙撃歩槍 (SVD)'],
    ['全角の英数字と記号を半角にする', 'Ｍ１９１１：改', 'M1911:改'],
    ['前後の空白と全角の空白は直さない', ' 刀　', ' 刀　'],
    ['ほかは直さない', '神秘の刃/改', '神秘の刃/改'],
  ])('%s', (_case, name, expected) => {
    expect(headingNameOf(name)).toBe(expected);
  });

  it.each([
    ['名前がない', [], []],
    ['直した名前が前の名前と同じなら番号を付ける', ['■種族', '■種族', '■種族'], ['■種族', '■種族(2)', '■種族(3)']],
    ['全角と半角だけが違う名前も、直すと同じなので番号を付ける', ['Ａ', 'A'], ['A', 'A(2)']],
    ['改行の違いだけの名前も、直すと同じなので番号を付ける', ['刀\n改', '刀 改'], ['刀 改', '刀 改(2)']],
    ['前後の空白だけが違う名前も、番号を付ける', ['刀', '刀　'], ['刀', '刀(2)']],
    ['空白だけの名前は、そのまま', ['　'], ['　']],
    ['重ならない名前は、直すだけ', ['刀', '短刀'], ['刀', '短刀']],
  ])('名前の並び: %s', (_case, names, expected) => {
    expect(headingNamesOf(names)).toEqual(expected);
  });

  it('名前のある中身の並びに、見出しの名前の並びを、同じ順で組にする', () => {
    const values = [
      { name: '刀', id: 1 },
      { name: '盾', id: 2 },
      { name: '刀', id: 3 },
    ];
    expect(headingEntriesOf(values)).toEqual([
      { value: values[0], headingName: '刀' },
      { value: values[1], headingName: '盾' },
      { value: values[2], headingName: '刀(2)' },
    ]);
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
