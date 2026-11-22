// ダメージの式の単体テスト。
// シートのダメージの文字を、パレットの計算の行の式にする処理を確かめる。
import {
  DAMAGE_BRACKET_PAIRS,
  damageFormulaOf,
} from '@axe/domain/character/import/system-profiles/satasupe/damage-formula';

/** 仕様書「サタスペのダメージの式」の、対になる括弧（半角にした後の文字） */
const SPEC_BRACKET_PAIRS: readonly (readonly [string, string])[] = [
  ['〔', '〕'],
  ['【', '】'],
  ['〈', '〉'],
  ['《', '》'],
  ['≪', '≫'],
  ['「', '」'],
  ['『', '』'],
  ['(', ')'],
  ['[', ']'],
  ['{', '}'],
];

/** 半角にすると、仕様書の括弧になる全角の括弧 */
const FULL_WIDTH_BRACKET_PAIRS: readonly (readonly [string, string])[] = [
  ['（', '）'],
  ['［', '］'],
  ['｛', '｝'],
];

describe('サタスペのダメージの式（仕様書「サタスペのダメージの式」）', () => {
  it.each([
    ['+5', '+5'],
    ['6', '+6'],
    ['-1', '-1'],
    ['５', '+5'],
    ['+８', '+8'],
    ['+〔破壊力〕+2', '+{破壊力}+2'],
    ['+〔破壊力〕-1', '+{破壊力}-1'],
    ['破壊力＋2+1', '+{破壊力}+2+1'],
    ['破壊力-1', '+{破壊力}-1'],
    ['+破壊力-1', '+{破壊力}-1'],
    ['破壊力+1', '+{破壊力}+1'],
    [' 6 ', '+6'],
    ['*6', '+*6'],
  ])('見本の書き方 %s は、式 %s になる', (damage, expected) => {
    expect(damageFormulaOf(damage)).toBe(expected);
  });

  it.each([[''], [' '], ['　'], ['\n']])('前後の空白を除いて空のダメージ %j は、空の式になる', (damage) => {
    expect(damageFormulaOf(damage)).toBe('');
  });

  it.each([...SPEC_BRACKET_PAIRS, ...FULL_WIDTH_BRACKET_PAIRS])(
    '対になる括弧 %s%s で囲んだ破壊力は、括弧ごと破壊力の参照にする（全角の括弧は半角にしてから見る）',
    (open, close) => {
      expect(damageFormulaOf(`${open}破壊力${close}+1`)).toBe('+{破壊力}+1');
    }
  );

  it('対になる括弧の一覧は、仕様書の 10 組とちょうど同じ', () => {
    expect(DAMAGE_BRACKET_PAIRS).toEqual(SPEC_BRACKET_PAIRS);
    expect(SPEC_BRACKET_PAIRS).toHaveLength(10);
  });

  it.each([
    ['〔破壊力】+1', '+〔{破壊力}】+1'],
    ['(破壊力+1', '+({破壊力}+1'],
    ['破壊力破壊力', '+{破壊力}{破壊力}'],
  ])('対にならない括弧は残し、破壊力の語だけを参照にする: %s → %s', (damage, expected) => {
    expect(damageFormulaOf(damage)).toBe(expected);
  });

  it('全角のマイナス（−）は半角にならず、書かれたまま残る', () => {
    expect(damageFormulaOf('−1')).toBe('+−1');
  });
});
