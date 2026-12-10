// 名前の並びでの並べ方の単体テスト。
// 物を名前の並びの順に並べる決まりを確かめる。
import { orderedByNames } from '@axe/domain/character/import/ordered-by-names';

/**
 * 名前そのものを、物の名前として返す。
 *
 * @param name 名前
 * @returns 同じ名前
 */
const itself = (name: string): string => name;

describe('名前の並びでの並べ方（共通の仕様書「取り込んだコマの中身の並びの設定」）', () => {
  it('並びに書いた名前の順に並べる', () => {
    expect(orderedByNames(['ウ', 'ア', 'イ'], itself, ['ア', 'イ', 'ウ'])).toEqual(['ア', 'イ', 'ウ']);
  });

  it('作らなかったものの名前は、飛ばす', () => {
    expect(orderedByNames(['ウ', 'ア'], itself, ['ア', 'イ', 'ウ'])).toEqual(['ア', 'ウ']);
  });

  it('並びにない名前のものは、書いた名前のものの後に、元の順で並べる', () => {
    expect(orderedByNames(['ク', 'イ', 'キ', 'ア'], itself, ['ア', 'イ'])).toEqual(['ア', 'イ', 'ク', 'キ']);
  });

  it('並べる前の物の並びは変えない', () => {
    const items = ['イ', 'ア'];
    orderedByNames(items, itself, ['ア', 'イ']);
    expect(items).toEqual(['イ', 'ア']);
  });
});
