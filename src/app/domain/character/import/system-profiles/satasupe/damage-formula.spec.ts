// サタスペのダメージの式の単体テスト。
// ダメージの取り込む値を、パレットの計算の行の括弧の中の式にする処理を確かめる。
import { damageFormulaOf } from '@axe/domain/character/import/system-profiles/satasupe/damage-formula';

/** ダメージの式の組。期待値と、ダメージの式にする関数へ渡す引数の並び */
interface DamageFormulaCase {
  readonly expected: string;
  readonly params: Parameters<typeof damageFormulaOf>;
}

describe('サタスペのダメージの式（サタスペの仕様書「武器のセクション」）', () => {
  it.each<DamageFormulaCase>([
    { expected: '+{破壊力}+1', params: ['破壊力+1'] },
    { expected: '+{破壊力}-1', params: ['破壊力-1'] },
    { expected: '+{破壊力}+2', params: ['+〔破壊力〕+2'] },
    { expected: '+{破壊力}-1', params: ['+〔破壊力〕-1'] },
    { expected: '+5', params: ['+5'] },
    { expected: '-1', params: ['-1'] },
    { expected: '+5', params: ['5'] },
  ])('ダメージ $params の式は $expected（代表的な値）', ({ expected, params }) => {
    const actual = damageFormulaOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<DamageFormulaCase>([
    { expected: '', params: [''] },
    { expected: '+{破壊力}', params: ['〔破壊力〕'] },
  ])('ダメージ $params の式は $expected（境界値）', ({ expected, params }) => {
    const actual = damageFormulaOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<DamageFormulaCase>([
    { expected: '+{破壊力}{破壊力}', params: ['破壊力破壊力'] },
    { expected: '+{破壊力}{破壊力}', params: ['〔破壊力〕〔破壊力〕'] },
    { expected: '+〔{破壊力}〕', params: ['〔〔破壊力〕〕'] },
  ])('ダメージ $params の式は $expected（特殊ケース）', ({ expected, params }) => {
    const actual = damageFormulaOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<DamageFormulaCase>([
    { expected: '+{破壊力}-1', params: ['+破壊力-1'] },
    { expected: '-{破壊力}', params: ['-破壊力'] },
  ])('ダメージ $params の式は $expected（間違えやすいケース）', ({ expected, params }) => {
    const actual = damageFormulaOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<DamageFormulaCase>([
    // 「〔〕で囲む」を破る（【】で囲む）
    { expected: '+【{破壊力}】+1', params: ['【破壊力】+1'] },
    // 「〔〕で囲む」を破る（() で囲む）
    { expected: '+({破壊力})+1', params: ['(破壊力)+1'] },
    // 「〔〕で囲む」の「〕で閉じる」を破る
    { expected: '+〔{破壊力}】+1', params: ['〔破壊力】+1'] },
    // 「+ か - で始まる」を破る（頭に空白）
    { expected: '+ -1', params: [' -1'] },
    // 「空の文字」を破る（空白だけ）
    { expected: '+ ', params: [' '] },
  ])('定義の外のダメージ $params の式は $expected（エラーケース）', ({ expected, params }) => {
    const actual = damageFormulaOf(...params);
    expect(actual).toBe(expected);
  });
});
