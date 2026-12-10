// アリアンロッド2E の参照の名前の単体テスト。
// 能力値と判定の並びとその項目の名前と、行の手ごとの命中と攻撃力の項目の名前と、
// リソースの項目とスキルの説明の項目までの道を確かめる。
import type { Ar2eAbilityId, Ar2eCheckId } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import type { AttackHand } from '@axe/domain/character/import/system-profiles/ar2e/attack-plan';
import {
  abilityFieldNames,
  AR2E_ABILITIES,
  AR2E_CHECKS,
  AR2E_FIELD_NAMES,
  ar2eAbilityOf,
  type Ar2eCheckKind,
  ar2eSkillDescriptionPathOf,
  handFieldNames,
  resourceFieldPath,
} from '@axe/domain/character/import/system-profiles/ar2e/reference-names';

describe('能力値のセクション（アリアンロッド2E の仕様書「能力値のセクション」）', () => {
  /** 能力値を識別子で引く組 */
  interface AbilityCase {
    /** 引いた能力値の識別子と名前と、〇〇基本値と〇〇の項目の名前 */
    readonly expected: { id: Ar2eAbilityId; name: string; base: string; bonus: string };
    /** 能力値の識別子 */
    readonly params: readonly [Ar2eAbilityId];
  }

  /** 仕様書の能力値の行（仕様書の順） */
  const ABILITY_CASES: AbilityCase[] = [
    { expected: { id: 'str', name: '筋力', base: '筋力基本値', bonus: '筋力' }, params: ['str'] },
    { expected: { id: 'dex', name: '器用', base: '器用基本値', bonus: '器用' }, params: ['dex'] },
    { expected: { id: 'agi', name: '敏捷', base: '敏捷基本値', bonus: '敏捷' }, params: ['agi'] },
    { expected: { id: 'int', name: '知力', base: '知力基本値', bonus: '知力' }, params: ['int'] },
    { expected: { id: 'sen', name: '感知', base: '感知基本値', bonus: '感知' }, params: ['sen'] },
    { expected: { id: 'mnd', name: '精神', base: '精神基本値', bonus: '精神' }, params: ['mnd'] },
    { expected: { id: 'luk', name: '幸運', base: '幸運基本値', bonus: '幸運' }, params: ['luk'] },
  ];

  /**
   * 能力値を識別子で引き、その識別子と名前と、基本値と能力値の項目の名前を並べる。
   *
   * @param id 能力値の識別子
   * @returns 能力値の識別子と名前と、基本値と能力値の項目の名前
   */
  const abilityNamesOf = (id: Ar2eAbilityId) => {
    const ability = ar2eAbilityOf(id);
    return { id: ability.id, name: ability.name, ...abilityFieldNames(ability) };
  };

  it('能力値の並びは、仕様書の 7 つの能力値と同じ識別子の並び', () => {
    expect(AR2E_ABILITIES.map((ability) => ability.id)).toEqual(ABILITY_CASES.map(({ params: [id] }) => id));
  });

  it.each(ABILITY_CASES)(
    '識別子 $params.0 の能力値は $expected.name で、項目の名前は $expected.base と $expected.bonus（代表的な値）',
    ({ expected, params }) => {
      const actual = abilityNamesOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('判定のセクション（アリアンロッド2E の仕様書「判定のセクション」）', () => {
  /** 判定の並びの 1 つを見る組 */
  interface CheckCase {
    /** 判定の識別子と種類と、〇〇と〇〇ダイスの項目の名前と、元の能力値の名前 */
    readonly expected: readonly [Ar2eCheckId, Ar2eCheckKind, string, string, string];
    /** 判定の並びの中の位置 */
    readonly params: readonly [number];
  }

  /** 仕様書の判定の行（仕様書の順）。能力値判定の 7 つの後に、特殊な判定の 8 つ */
  const CHECK_CASES: CheckCase[] = [
    { expected: ['str', 'ability', '筋力判定', '筋力判定ダイス', '筋力'], params: [0] },
    { expected: ['dex', 'ability', '器用判定', '器用判定ダイス', '器用'], params: [1] },
    { expected: ['agi', 'ability', '敏捷判定', '敏捷判定ダイス', '敏捷'], params: [2] },
    { expected: ['int', 'ability', '知力判定', '知力判定ダイス', '知力'], params: [3] },
    { expected: ['sen', 'ability', '感知判定', '感知判定ダイス', '感知'], params: [4] },
    { expected: ['mnd', 'ability', '精神判定', '精神判定ダイス', '精神'], params: [5] },
    { expected: ['luk', 'ability', '幸運判定', '幸運判定ダイス', '幸運'], params: [6] },
    { expected: ['trapDetect', 'special', 'トラップ探知', 'トラップ探知ダイス', '感知'], params: [7] },
    { expected: ['trapRelease', 'special', 'トラップ解除', 'トラップ解除ダイス', '器用'], params: [8] },
    { expected: ['dangerDetect', 'special', '危険感知', '危険感知ダイス', '感知'], params: [9] },
    { expected: ['enemyLore', 'special', 'エネミー識別', 'エネミー識別ダイス', '知力'], params: [10] },
    { expected: ['appraisal', 'special', 'アイテム鑑定', 'アイテム鑑定ダイス', '知力'], params: [11] },
    { expected: ['magic', 'special', '魔術判定', '魔術判定ダイス', '知力'], params: [12] },
    { expected: ['song', 'special', '呪歌判定', '呪歌判定ダイス', '精神'], params: [13] },
    { expected: ['alchemy', 'special', '錬金術判定', '錬金術判定ダイス', '器用'], params: [14] },
  ];

  /**
   * 判定の並びの位置の判定の、識別子と種類と、〇〇と〇〇ダイスの項目の名前と、元の能力値の名前を並べる。
   *
   * @param index 判定の並びの中の位置
   * @returns 判定の識別子と種類と、〇〇と〇〇ダイスの項目の名前と、元の能力値の名前
   */
  const checkNamesAt = (index: number) => {
    const check = AR2E_CHECKS[index];
    return [check.id, check.kind, check.name, check.diceName, check.ability.name];
  };

  it('判定の並びは、仕様書の行と同じ 15 個', () => {
    expect(AR2E_CHECKS).toHaveLength(CHECK_CASES.length);
  });

  it.each(CHECK_CASES)(
    '並びの位置 $params.0 の判定は $expected.2 で、識別子と種類と〇〇ダイスの項目の名前と元の能力値が仕様書の行のとおり（代表的な値）',
    ({ expected, params }) => {
      const actual = checkNamesAt(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('能動判定の見出し（アリアンロッド2E の仕様書「能動判定の見出し」）', () => {
  /** 行の手の項目の名前を見る組 */
  interface HandCase {
    /** 命中と攻撃力の項目の名前 */
    readonly expected: { accuracy: string; attack: string };
    /** 行の手 */
    readonly params: readonly [AttackHand];
  }

  /** 仕様書の行の手の行（仕様書の順） */
  const HAND_CASES: HandCase[] = [
    { expected: { accuracy: '右手命中', attack: '右手攻撃力' }, params: ['right'] },
    { expected: { accuracy: '左手命中', attack: '左手攻撃力' }, params: ['left'] },
    { expected: { accuracy: '命中', attack: '攻撃力' }, params: ['total'] },
  ];

  it('当てる行の手は、仕様書の行と同じ 3 つ', () => {
    expect(HAND_CASES).toHaveLength(3);
  });

  it.each(HAND_CASES)(
    '行の手 $params.0 の命中と攻撃力の項目の名前は $expected.accuracy と $expected.attack（代表的な値）',
    ({ expected, params }) => {
      const actual = handFieldNames(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('スキル一覧の見出し（アリアンロッド2E の仕様書「スキル一覧の見出し」）', () => {
  /** スキルの説明の項目までの道を見る組 */
  interface SkillPathCase {
    /** スキルのセクションとタイミングの名前のグループとスキル名の項目の名前の並び */
    readonly expected: readonly string[];
    /** スキルのタイミングの名前とスキル名 */
    readonly params: readonly [string, string];
  }

  it.each<SkillPathCase>([{ expected: ['スキル', 'メジャー', '試しの術'], params: ['メジャー', '試しの術'] }])(
    'タイミングの名前が $params.0 のスキル $params.1 の説明の項目までの道は $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = ar2eSkillDescriptionPathOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<SkillPathCase>([
    // 名前の中の「/」は道の区切りにせず、書かれたまま 1 つの名前にする
    { expected: ['スキル', '試しの時/試しの後', '試し/の術'], params: ['試しの時/試しの後', '試し/の術'] },
  ])(
    'タイミングの名前が $params.0 のスキル $params.1 の説明の項目までの道は $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = ar2eSkillDescriptionPathOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('リソース操作の見出し（アリアンロッド2E の仕様書「リソース操作の見出し」）', () => {
  /** リソースの項目までの道を見る組 */
  interface ResourcePathCase {
    /** リソースのセクションとグループと項目の名前の並び */
    readonly expected: readonly string[];
    /** リソースの項目の名前 */
    readonly params: readonly [string];
  }

  it.each<ResourcePathCase>([
    { expected: ['リソース', '基本', 'HP'], params: [AR2E_FIELD_NAMES.hp] },
    { expected: ['リソース', '基本', 'MP'], params: [AR2E_FIELD_NAMES.mp] },
  ])('リソースの項目 $params.0 までの道は $expected（代表的な値）', ({ expected, params }) => {
    const actual = resourceFieldPath(...params);
    expect(actual).toEqual(expected);
  });
});
