// アリアンロッド2E の手の組み合わせの単体テスト。
// 右手と左手に持つものと合計の仕方から、能動判定の命中判定とダメージの行の手と武器の名前を決める処理を確かめる。
import type {
  Ar2eHand,
  Ar2eHandedness,
  Ar2eHands,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { type AttackPlan, planAttacks } from '@axe/domain/character/import/system-profiles/ar2e/attack-plan';
import { ar2eHand } from '@axe/testing/ar2e/ar2e-character-fixtures';

/** 命中判定とダメージの行を、行ごとに `手:武器の名前,武器の名前` の文字にしたもの */
interface ShownPlan {
  readonly accuracy: string[];
  readonly damage: string[];
}

/** 行の組の組。期待値と、行の組を決める関数へ渡す引数の並び */
interface PlanCase {
  readonly name: string;
  readonly expected: ShownPlan;
  readonly params: Parameters<typeof planAttacks>;
}

/** 仕様書の合計の仕方の 4 つの言葉（仕様書の順） */
const HANDEDNESS_WORDS: readonly Ar2eHandedness[] = ['合計しない', '両手を合計', '命中のみ合計', '全部表示'];

/** 武器を持つ手（試しの剣） */
const SWORD = ar2eHand({ name: '試しの剣', type: '片手剣', attack: '6' });

/** 武器を持つ手（試しの短剣） */
const DAGGER = ar2eHand({ name: '試しの短剣', type: '短剣', attack: '2' });

/** 名前があり、武器を持たない手（試しの盾） */
const SHIELD = ar2eHand({ name: '試しの盾', type: '盾', attack: '1' });

/** 名前の空の手 */
const NAMELESS = ar2eHand({});

/**
 * 命中判定とダメージの行の組を、行ごとに `手:武器の名前,武器の名前` の文字にする。
 *
 * @param plan 命中判定とダメージの行の組
 * @returns 命中判定とダメージの、行の文字
 */
const shown = (plan: AttackPlan): ShownPlan => ({
  accuracy: plan.accuracy.map((line) => `${line.hand}:${line.weapons.join(',')}`),
  damage: plan.damage.map((line) => `${line.hand}:${line.weapons.join(',')}`),
});

/**
 * 命中判定とダメージが同じ行の組を作る。
 *
 * @param lines 行の文字
 * @returns 命中判定とダメージの、行の文字
 */
const sameLines = (lines: string[]): ShownPlan => ({ accuracy: lines, damage: lines });

describe('武器を持つ手（アリアンロッド2E の仕様書「武器を持つ手」）', () => {
  /** 武器を持つ手の組。期待値と、右手に持たせる見る手 */
  interface ArmedCase {
    readonly name: string;
    readonly expected: ShownPlan;
    readonly params: [Ar2eHand];
  }

  /**
   * 見る手を右手に、試しの盾を左手に持たせ、合計しないときの行の組を決める。
   *
   * @param hand 見る手
   * @returns 命中判定とダメージの、行の文字
   */
  const separatePlanOf = (hand: Ar2eHand): ShownPlan => shown(planAttacks({ right: hand, left: SHIELD }, '合計しない'));

  /**
   * 見る手が武器を持つときの行の組を作る。右手の 1 行で、武器の名前は見る手の名前。
   *
   * @param name 見る手の名前
   * @returns 命中判定とダメージの、行の文字
   */
  const armedPlan = (name: string): ShownPlan => sameLines([`right:${name}`]);

  /** 見る手が武器を持たないときの行の組。どちらの手も武器を持たないので、武器の名前のない合計の 1 行 */
  const NO_WEAPON_PLAN = sameLines(['total:']);

  it.each<ArmedCase>([
    { name: '名前があり種別が盾でない手', expected: armedPlan('試しの剣'), params: [SWORD] },
    {
      name: '名前があり種別が空で攻撃力が 7 の手',
      expected: armedPlan('試しの拳'),
      params: [ar2eHand({ name: '試しの拳', attack: '7' })],
    },
  ])('$name は武器を持つ（代表的な値）', ({ expected, params }) => {
    const actual = separatePlanOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<ArmedCase>([
    {
      name: '種別が盾でなく攻撃力が空の手',
      expected: armedPlan('試しの杖'),
      params: [ar2eHand({ name: '試しの杖', type: '杖' })],
    },
    {
      name: '種別が盾でなく攻撃力が 0 の手',
      expected: armedPlan('試しの杖'),
      params: [ar2eHand({ name: '試しの杖', type: '杖', attack: '0' })],
    },
    {
      name: '種別が空で攻撃力が 0.5 の手',
      expected: armedPlan('試しの枝'),
      params: [ar2eHand({ name: '試しの枝', attack: '0.5' })],
    },
    {
      name: '種別が空で攻撃力が -1 の手',
      expected: armedPlan('試しの枝'),
      params: [ar2eHand({ name: '試しの枝', attack: '-1' })],
    },
  ])('$name は武器を持つ（境界値）', ({ expected, params }) => {
    const actual = separatePlanOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<ArmedCase>([
    {
      name: '種別が空で攻撃力が符号の付いた +3 の手',
      expected: armedPlan('試しの拳'),
      params: [ar2eHand({ name: '試しの拳', attack: '+3' })],
    },
    {
      name: '種別が空で攻撃力が前後に空白のある 2 の手',
      expected: armedPlan('試しの拳'),
      params: [ar2eHand({ name: '試しの拳', attack: ' 2 ' })],
    },
  ])('$name は武器を持つ（特殊ケース）', ({ expected, params }) => {
    const actual = separatePlanOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<ArmedCase>([
    {
      name: '種別が「―」の手',
      expected: armedPlan('試しの拳'),
      params: [ar2eHand({ name: '試しの拳', type: '―', attack: '2' })],
    },
    {
      name: '種別が「ー」の手',
      expected: armedPlan('試しの拳'),
      params: [ar2eHand({ name: '試しの拳', type: 'ー', attack: '2' })],
    },
    {
      name: '種別が「-」の手',
      expected: armedPlan('試しの拳'),
      params: [ar2eHand({ name: '試しの拳', type: '-', attack: '2' })],
    },
    {
      name: '種別が「―」で攻撃力が空の手',
      expected: armedPlan('試しのお守り'),
      params: [ar2eHand({ name: '試しのお守り', type: '―' })],
    },
    {
      name: '名前が「―」の手',
      expected: armedPlan('―'),
      params: [ar2eHand({ name: '―', type: '片手剣', attack: '6' })],
    },
    {
      name: '名前が「ー」の手',
      expected: armedPlan('ー'),
      params: [ar2eHand({ name: 'ー', type: '片手剣', attack: '6' })],
    },
    {
      name: '名前が「-」の手',
      expected: armedPlan('-'),
      params: [ar2eHand({ name: '-', type: '片手剣', attack: '6' })],
    },
    {
      name: '名前が「盾」で種別が盾でない手',
      expected: armedPlan('盾'),
      params: [ar2eHand({ name: '盾', type: '片手剣', attack: '3' })],
    },
    {
      name: '種別が後ろに空白のある「盾 」の手',
      expected: armedPlan('試しの小盾'),
      params: [ar2eHand({ name: '試しの小盾', type: '盾 ', attack: '1' })],
    },
  ])('$name は、名前と種別を書かれたまま見るので武器を持つ（間違えやすいケース）', ({ expected, params }) => {
    const actual = separatePlanOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<ArmedCase>([
    // 「名前が空でない」を破る（どの値も空）
    { name: '何も持たない手', expected: NO_WEAPON_PLAN, params: [NAMELESS] },
    // 「名前が空でない」を破る（種別と攻撃力はある）
    {
      name: '名前が空で種別が片手剣の手',
      expected: NO_WEAPON_PLAN,
      params: [ar2eHand({ type: '片手剣', attack: '6' })],
    },
    // 「種別が盾でない」を破る
    {
      name: '種別が盾の手',
      expected: NO_WEAPON_PLAN,
      params: [ar2eHand({ name: '試しの小盾', type: '盾', attack: '1' })],
    },
    // 「種別が空なら攻撃力が 0 でない数」を破る（0）
    {
      name: '種別が空で攻撃力が 0 の手',
      expected: NO_WEAPON_PLAN,
      params: [ar2eHand({ name: '試しのお守り', attack: '0' })],
    },
    // 「種別が空なら攻撃力が 0 でない数」を破る（小数点のある 0）
    {
      name: '種別が空で攻撃力が 0.0 の手',
      expected: NO_WEAPON_PLAN,
      params: [ar2eHand({ name: '試しのお守り', attack: '0.0' })],
    },
    // 「種別が空なら攻撃力が 0 でない数」を破る（符号の付いた 0）
    {
      name: '種別が空で攻撃力が -0 の手',
      expected: NO_WEAPON_PLAN,
      params: [ar2eHand({ name: '試しのお守り', attack: '-0' })],
    },
    // 「種別が空なら攻撃力が 0 でない数」を破る（攻撃力が空）
    { name: '種別も攻撃力も空の手', expected: NO_WEAPON_PLAN, params: [ar2eHand({ name: '試しのお守り' })] },
    // 「種別が空なら攻撃力が 0 でない数」を破る（数でない）
    {
      name: '種別が空で攻撃力が数でない手',
      expected: NO_WEAPON_PLAN,
      params: [ar2eHand({ name: '試しのお守り', attack: '試し' })],
    },
  ])('定義の外の $name は武器を持たない（エラーケース）', ({ expected, params }) => {
    const actual = separatePlanOf(...params);
    expect(actual).toEqual(expected);
  });
});

describe('手の組み合わせ（アリアンロッド2E の仕様書「手の組み合わせ」）', () => {
  /** 手の持ち方。素手にならないように、武器を持たない手にも名前のある盾を持たせる */
  const HOLDINGS: readonly { readonly name: string; readonly hands: Ar2eHands }[] = [
    { name: '両手に武器', hands: { right: SWORD, left: DAGGER } },
    { name: '右手だけに武器', hands: { right: SWORD, left: SHIELD } },
    { name: '左手だけに武器', hands: { right: SHIELD, left: DAGGER } },
    { name: '両手に盾', hands: { right: SHIELD, left: SHIELD } },
  ];

  /** 仕様書の合計の仕方ごとの表から書いた、手の持ち方ごとの行（HOLDINGS と同じ順） */
  const SPEC_PLANS: Readonly<Record<Ar2eHandedness, readonly ShownPlan[]>> = {
    合計しない: [
      sameLines(['right:試しの剣', 'left:試しの短剣']),
      sameLines(['right:試しの剣']),
      sameLines(['left:試しの短剣']),
      sameLines(['total:']),
    ],
    両手を合計: [
      sameLines(['total:試しの剣,試しの短剣']),
      sameLines(['total:試しの剣']),
      sameLines(['total:試しの短剣']),
      sameLines(['total:']),
    ],
    命中のみ合計: [
      { accuracy: ['total:試しの剣,試しの短剣'], damage: ['right:試しの剣', 'left:試しの短剣'] },
      { accuracy: ['total:試しの剣'], damage: ['right:試しの剣', 'left:'] },
      { accuracy: ['total:試しの短剣'], damage: ['right:', 'left:試しの短剣'] },
      { accuracy: ['total:'], damage: ['right:', 'left:'] },
    ],
    全部表示: [
      sameLines(['right:試しの剣', 'left:試しの短剣', 'total:試しの剣,試しの短剣']),
      sameLines(['right:試しの剣', 'left:', 'total:試しの剣']),
      sameLines(['right:', 'left:試しの短剣', 'total:試しの短剣']),
      sameLines(['right:', 'left:', 'total:']),
    ],
  };

  /** 合計の仕方と手の持ち方の組ごとの、期待値と引数の並び */
  const COMBINATION_CASES: PlanCase[] = HANDEDNESS_WORDS.flatMap((handedness) =>
    HOLDINGS.map((holding, index): PlanCase => ({
      name: `合計の仕方が「${handedness}」で${holding.name}`,
      expected: SPEC_PLANS[handedness][index],
      params: [holding.hands, handedness],
    }))
  );

  it('当てる組は、合計の仕方の 4 つの言葉と手の持ち方の 4 つの 16 通り', () => {
    expect(COMBINATION_CASES).toHaveLength(16);
  });

  it.each<PlanCase>(COMBINATION_CASES)(
    '$name の行は、命中判定もダメージも仕様書の表の手を右手、左手、合計の順に並べたもの（代表的な値）',
    ({ expected, params }) => {
      const actual = shown(planAttacks(...params));
      expect(actual).toEqual(expected);
    }
  );
});

describe('素手（アリアンロッド2E の仕様書「素手」）', () => {
  /** 素手の行の組。命中判定もダメージも、武器の名前が素手の合計の 1 行 */
  const BARE_HANDED_PLAN = sameLines(['total:素手']);

  /** 両手とも名前が空の手を、合計の仕方の 4 つの言葉ごとに当てる組 */
  const BARE_HANDED_CASES: PlanCase[] = HANDEDNESS_WORDS.map((handedness): PlanCase => ({
    name: `両手とも名前が空で合計の仕方が「${handedness}」`,
    expected: BARE_HANDED_PLAN,
    params: [{ right: NAMELESS, left: NAMELESS }, handedness],
  }));

  it('当てる合計の仕方は、仕様書の 4 つの言葉の全部', () => {
    expect(BARE_HANDED_CASES).toHaveLength(4);
  });

  it.each<PlanCase>(BARE_HANDED_CASES)('$name なら、素手の合計の 1 行だけ（代表的な値）', ({ expected, params }) => {
    const actual = shown(planAttacks(...params));
    expect(actual).toEqual(expected);
  });

  it.each<PlanCase>([
    {
      name: '両手とも名前が空なら、種別と攻撃力があっても素手の合計の 1 行だけ',
      expected: BARE_HANDED_PLAN,
      params: [
        { right: ar2eHand({ type: '片手剣', attack: '6' }), left: ar2eHand({ type: '短剣', attack: '2' }) },
        '合計しない',
      ],
    },
    {
      name: '左手だけ名前が空なら素手にせず、合計しないの行は武器を持つ右手の 1 行',
      expected: sameLines(['right:試しの剣']),
      params: [{ right: SWORD, left: NAMELESS }, '合計しない'],
    },
    {
      name: '右手だけ名前が空で左手が盾なら素手にせず、合計しないの行は武器の名前のない合計の 1 行',
      expected: sameLines(['total:']),
      params: [{ right: NAMELESS, left: SHIELD }, '合計しない'],
    },
    {
      name: '右手だけ名前が空なら素手にせず、全部表示の行は右手と左手と合計の 3 行',
      expected: sameLines(['right:', 'left:試しの短剣', 'total:試しの短剣']),
      params: [{ right: NAMELESS, left: DAGGER }, '全部表示'],
    },
  ])('$name（間違えやすいケース）', ({ expected, params }) => {
    const actual = shown(planAttacks(...params));
    expect(actual).toEqual(expected);
  });
});
