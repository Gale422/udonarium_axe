// 神我狩の参照の名前の単体テスト。
// 項目の名前と、生命燃焼時の生命力の道が、アックスの参照で読めることを確かめる。
import { KAMIGAKARI_ABILITIES } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-catalog';
import {
  abilityFieldNames,
  KAMIGAKARI_FIELD_NAMES as N,
  LIFE_BURN_PATH,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-reference-names';

describe('神我狩の能力値の項目の名前（仕様書「神我狩の能力値の欄」）', () => {
  it('判定値はルールの名前、能力基本値は後ろに「基本値」を付けた名前', () => {
    expect(KAMIGAKARI_ABILITIES.map(abilityFieldNames)).toEqual([
      { base: '体力基本値', check: '体力' },
      { base: '敏捷基本値', check: '敏捷' },
      { base: '知性基本値', check: '知性' },
      { base: '精神基本値', check: '精神' },
      { base: '幸運基本値', check: '幸運' },
    ]);
  });
});

describe('神我狩の武器の欄の列の名前（仕様書「神我狩の武器の欄」）', () => {
  /** パレットが名前だけの参照で読む項目 */
  const NAME_REFERENCED = [
    N.life,
    N.spiritMarks,
    ...KAMIGAKARI_ABILITIES.map((ability) => abilityFieldNames(ability).check),
    N.accuracy,
    N.evasion,
    N.activation,
    N.resistance,
    N.insight,
    N.physicalDamage,
    N.magicalDamage,
    N.armor,
    N.barrier,
    N.dualAccuracy,
    N.dualDamage,
  ];

  it('名前だけの参照で読む項目の名前は、ほかの決まった項目と、表の列の名前と重ならない', () => {
    const allNames = [
      ...Object.values(N),
      ...KAMIGAKARI_ABILITIES.flatMap((ability) => Object.values(abilityFieldNames(ability))),
    ];
    for (const name of NAME_REFERENCED)
      expect(
        allNames.filter((other) => other === name),
        name
      ).toHaveLength(1);
  });
});

describe('神我狩の生命燃焼時の生命力の道（仕様書「神我狩のリソース操作の見出しのかたまり」）', () => {
  it('生命燃焼時の生命力の道は、戦闘能力値の欄の中の見出し「基本」の項目', () => {
    expect(LIFE_BURN_PATH).toEqual(['戦闘能力値', '基本', '生命燃焼時の生命力']);
  });
});
