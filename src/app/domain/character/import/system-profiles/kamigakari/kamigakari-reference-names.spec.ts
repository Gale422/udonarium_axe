// 神我狩の参照の名前の単体テスト。
// 能力値の並びと項目の名前と、生命燃焼時の生命力と武器のグループの項目と特性とタレントの説明の項目までの道が、
// アックスの参照で読めることを確かめる。
import {
  abilityFieldNames,
  KAMIGAKARI_ABILITIES,
  KAMIGAKARI_FIELD_NAMES as N,
  kamigakariTalentDescriptionPathOf,
  kamigakariWeaponFieldPathOf,
  LIFE_BURN_PATH,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-reference-names';

describe('能力値の並びと項目の名前（神我狩の仕様書「能力値のセクション」）', () => {
  it('能力値は体力、敏捷、知性、精神、幸運の順で、判定値はルールの名前、能力基本値は後ろに「基本値」を付けた名前', () => {
    expect(KAMIGAKARI_ABILITIES.map(abilityFieldNames)).toEqual([
      { base: '体力基本値', check: '体力' },
      { base: '敏捷基本値', check: '敏捷' },
      { base: '知性基本値', check: '知性' },
      { base: '精神基本値', check: '精神' },
      { base: '幸運基本値', check: '幸運' },
    ]);
  });
});

describe('名前だけの参照で読む項目の名前（神我狩の仕様書「チャットパレット」）', () => {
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

describe('生命燃焼時の生命力の道（神我狩の仕様書「リソース操作の見出し」）', () => {
  it('生命燃焼時の生命力の道は、戦闘能力値のセクションのグループ「基本」の項目', () => {
    expect(LIFE_BURN_PATH).toEqual(['戦闘能力値', '基本', '生命燃焼時の生命力']);
  });
});

describe('武器のグループの項目までの道（神我狩の仕様書「攻撃の武器ごとの行」）', () => {
  it.each<{ expected: string[]; params: [string, string] }>([
    { expected: ['武器', '試しの剣', '命中値'], params: ['試しの剣', N.weaponAccuracy] },
    { expected: ['武器', '試しの剣', 'ダメージ値'], params: ['試しの剣', N.weaponDamage] },
  ])(
    '武器のグループの名前が $params.0 で項目の名前が $params.1 なら、道は武器のセクションとグループと項目の名前を並べた $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = kamigakariWeaponFieldPathOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<{ expected: string[]; params: [string, string] }>([
    // 番号を付けたグループの名前も、そのまま 1 つの段にする
    { expected: ['武器', '試しの剣(2)', '命中値'], params: ['試しの剣(2)', N.weaponAccuracy] },
    // 「/」を含むグループの名前も、分けずに 1 つの段にする
    { expected: ['武器', '合成/試しの牙', 'ダメージ値'], params: ['合成/試しの牙', N.weaponDamage] },
  ])(
    '武器のグループの名前が $params.0 で項目の名前が $params.1 なら、道は $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = kamigakariWeaponFieldPathOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('特性とタレントの説明の項目までの道（神我狩の仕様書「特性とタレントの見出し」）', () => {
  it.each<{ expected: string[]; params: [string] }>([
    { expected: ['特性とタレント', '基本', '試しの技'], params: ['試しの技'] },
  ])(
    '特性とタレントの行の名前が $params.0 なら、道は特性とタレントのセクションとグループ「基本」と行の名前を並べた $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = kamigakariTalentDescriptionPathOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<{ expected: string[]; params: [string] }>([
    // 「/」を含む行の名前も、分けずに 1 つの段にする
    { expected: ['特性とタレント', '基本', '試しの/技'], params: ['試しの/技'] },
  ])('特性とタレントの行の名前が $params.0 なら、道は $expected（間違えやすいケース）', ({ expected, params }) => {
    const actual = kamigakariTalentDescriptionPathOf(...params);
    expect(actual).toEqual(expected);
  });
});
