// アリアンロッド2E のパレットの作り方の単体テスト。
// キャラクターの手と合計の仕方と名前のあるスキルから、パレットの見出しを仕様書の順に作る処理を確かめる。
// キャラクターは架空のキャラクターの道具で作り、名前のあるスキルはコマの中身の組み立てと同じ選び方で選んで渡す。
import {
  type PaletteBlock,
  type PaletteGroup,
  paletteTextOf,
} from '@axe/domain/character/import/imported-palette-blocks';
import type {
  Ar2eCharacter,
  Ar2eHandedness,
  Ar2eHands,
  Ar2eSkill,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import {
  AR2E_SKILL_BLOCK_HEADING,
  ar2ePaletteHeadingsOf,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-palette';
import { ar2eNamedSkillsOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-piece-contents';
import { AR2E_TIMINGS } from '@axe/domain/character/import/system-profiles/ar2e/raw-skill-heading-name';
import { ar2eCharacter, ar2eHand, ar2eSkill } from '@axe/testing/ar2e/ar2e-character-fixtures';
import { blockTextsOf } from '@axe/testing/sheet-import/palette-block-texts';

/** 仕様書のスキル一覧の見出しの名前 */
const SPEC_SKILL_HEADING = 'スキル一覧';

/** 仕様書のチャットパレットの見出しの並び */
const SPEC_HEADINGS = [
  '判定',
  '判定（目標値）',
  '受動判定',
  '受動判定（目標値）',
  '能動判定',
  SPEC_SKILL_HEADING,
  'リソース操作',
  'バフ操作',
];

/** 仕様書の合計の仕方の 4 つの言葉（仕様書の順） */
const HANDEDNESS_WORDS: readonly Ar2eHandedness[] = ['合計しない', '両手を合計', '命中のみ合計', '全部表示'];

/** 土台のキャラクターの手。右手に試しの剣、左手に試しの短剣 */
const BASE_HANDS = ar2eCharacter().hands;

/** 名前があり、武器を持たない手（試しの盾） */
const SHIELD = ar2eHand({ name: '試しの盾', type: '盾' });

/** 名前の空の手 */
const NAMELESS = ar2eHand({});

/** 行を当てる組。期待値は行の並びで、名前は組の説明 */
interface LinesCase<Params extends unknown[]> {
  readonly name: string;
  readonly expected: string[];
  readonly params: Params;
}

/** 見出しの下の文を当てる組。期待値と、見出しの名前 */
interface BlockTextCase {
  readonly expected: string;
  readonly params: [string];
}

/**
 * キャラクターから名前のあるスキルを選び、パレットの見出しを作る。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns パレットの見出し（作った順）
 */
const headingsOf = (character: Ar2eCharacter): PaletteBlock[] =>
  ar2ePaletteHeadingsOf(character, ar2eNamedSkillsOf(character));

/**
 * パレットの見出しから、名前の見出しを取り出す。
 *
 * @param headings パレットの見出し
 * @param heading 見出しの名前
 * @returns 見出し
 * @throws {Error} 見出しがないとき
 */
const blockOf = (headings: readonly PaletteBlock[], heading: string): PaletteBlock => {
  const found = headings.find((block) => block.heading === heading);
  if (!found) throw new Error(`見出しがない: ${heading}`);
  return found;
};

/**
 * 土台のキャラクターのパレットの文から、見出しの下の文を取り出す。中の見出しの行と空の行もそのまま残す。
 *
 * @param heading 見出しの名前
 * @returns 見出しの下の文
 */
const baseBlockTextOf = (heading: string): string =>
  blockTextsOf(paletteTextOf(headingsOf(ar2eCharacter())), SPEC_HEADINGS)[heading];

/**
 * 土台のキャラクターの手と合計の仕方を置き換え、能動判定の見出しの行を作る。
 *
 * @param hands 右手と左手に持つもの
 * @param handedness 右手と左手の合計の仕方
 * @returns 能動判定の見出しの行
 */
const activeLinesOf = (hands: Ar2eHands, handedness: Ar2eHandedness): readonly string[] =>
  blockOf(headingsOf(ar2eCharacter({ hands, handedness })), '能動判定').lines;

/**
 * キャラクターのパレットの見出しを作り、スキル一覧の見出しの中の見出しを取り出す。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns スキル一覧の見出しの中の見出し（作った順）
 * @throws {Error} スキル一覧の見出しがないとき
 */
const skillGroupsOf = (character: Ar2eCharacter): readonly PaletteGroup[] =>
  blockOf(headingsOf(character), AR2E_SKILL_BLOCK_HEADING).groups ?? [];

/**
 * 土台のキャラクターのスキルを置き換え、スキル一覧の見出しの中の見出しの行を、中の見出しの順に並べる。
 *
 * @param skills スキル（シートの順）
 * @returns 中の見出しの行（説明の行と使う行）
 */
const skillLinesOf = (...skills: Ar2eSkill[]): string[] =>
  skillGroupsOf(ar2eCharacter({ skills })).flatMap((group) => group.lines);

/** 使う行を見るスキル「試しの技」の説明の行 */
const USE_SKILL_DESCRIPTION_LINE = '{スキル/メジャー/試しの技}';

/**
 * 土台のキャラクターのスキルを、判定とコストを書いたメジャーのスキル「試しの技」1 つにし、手と合計の仕方も置き換えて、
 * スキルの使う行を作る。
 *
 * @param check スキルの判定
 * @param cost スキルのコスト
 * @param hands 右手と左手に持つもの
 * @param handedness 右手と左手の合計の仕方
 * @returns スキルの使う行（説明の行を除いた行）
 */
const useLinesOf = (
  check: string,
  cost: string,
  hands: Ar2eHands = BASE_HANDS,
  handedness: Ar2eHandedness = '合計しない'
): string[] => {
  const skill = ar2eSkill({ name: '試しの技', timing: 'メジャー', check, cost });
  const lines = skillGroupsOf(ar2eCharacter({ hands, handedness, skills: [skill] })).flatMap((group) => group.lines);
  return lines.filter((line) => line !== USE_SKILL_DESCRIPTION_LINE);
};

/** 能動判定の行を当てる組 */
type ActiveCase = LinesCase<Parameters<typeof activeLinesOf>>;

/** スキルの使う行を当てる組 */
type UseLinesCase = LinesCase<Parameters<typeof useLinesOf>>;

/** 土台のキャラクターのパレットの、あるべき形 */
const BASE_PALETTE = `//--- 判定
{筋力判定ダイス}D6+{筋力判定}>=? 【筋力】判定
{器用判定ダイス}D6+{器用判定}>=? 【器用】判定
{敏捷判定ダイス}D6+{敏捷判定}>=? 【敏捷】判定
{知力判定ダイス}D6+{知力判定}>=? 【知力】判定
{感知判定ダイス}D6+{感知判定}>=? 【感知】判定
{精神判定ダイス}D6+{精神判定}>=? 【精神】判定
{幸運判定ダイス}D6+{幸運判定}>=? 【幸運】判定
{トラップ探知ダイス}D6+{トラップ探知}>=? トラップ探知判定
{トラップ解除ダイス}D6+{トラップ解除}>=? トラップ解除判定
{危険感知ダイス}D6+{危険感知}>=? 危険感知判定
{エネミー識別ダイス}D6+{エネミー識別}>=? エネミー識別判定
{アイテム鑑定ダイス}D6+{アイテム鑑定}>=? アイテム鑑定判定
{魔術判定ダイス}D6+{魔術判定}>=? 魔術判定
{呪歌判定ダイス}D6+{呪歌判定}>=? 呪歌判定
{錬金術判定ダイス}D6+{錬金術判定}>=? 錬金術判定

//--- 判定（目標値）
{筋力判定ダイス}D6+{筋力判定}>={目標値} 【筋力】判定
{器用判定ダイス}D6+{器用判定}>={目標値} 【器用】判定
{敏捷判定ダイス}D6+{敏捷判定}>={目標値} 【敏捷】判定
{知力判定ダイス}D6+{知力判定}>={目標値} 【知力】判定
{感知判定ダイス}D6+{感知判定}>={目標値} 【感知】判定
{精神判定ダイス}D6+{精神判定}>={目標値} 【精神】判定
{幸運判定ダイス}D6+{幸運判定}>={目標値} 【幸運】判定
{トラップ探知ダイス}D6+{トラップ探知}>={目標値} トラップ探知判定
{トラップ解除ダイス}D6+{トラップ解除}>={目標値} トラップ解除判定
{危険感知ダイス}D6+{危険感知}>={目標値} 危険感知判定
{エネミー識別ダイス}D6+{エネミー識別}>={目標値} エネミー識別判定
{アイテム鑑定ダイス}D6+{アイテム鑑定}>={目標値} アイテム鑑定判定
{魔術判定ダイス}D6+{魔術判定}>={目標値} 魔術判定
{呪歌判定ダイス}D6+{呪歌判定}>={目標値} 呪歌判定
{錬金術判定ダイス}D6+{錬金術判定}>={目標値} 錬金術判定

//--- 受動判定
{回避ダイス}D6+{回避}>=? 回避判定
:HP-(-({物理防御力}))LZ 物理ダメージ適用
:HP-(-({魔法防御力}))LZ 魔法ダメージ適用
:HP-LZ 貫通ダメージ適用

//--- 受動判定（目標値）
{回避ダイス}D6+{回避}>={目標値} 回避判定
:HP-({目標値}-({物理防御力}))LZ 物理ダメージ適用
:HP-({目標値}-({魔法防御力}))LZ 魔法ダメージ適用
:HP-{目標値}LZ 貫通ダメージ適用

//--- 能動判定
{命中ダイス}D6+{右手命中}>? 命中判定≪試しの剣≫(右手)
{命中ダイス}D6+{左手命中}>? 命中判定≪試しの短剣≫(左手)
{攻撃ダイス}D6+{右手攻撃力} ダメージ≪試しの剣≫(右手)
{攻撃ダイス}D6+{左手攻撃力} ダメージ≪試しの短剣≫(左手)

//--- スキル一覧
■【セットアップ】
{スキル/セットアップ/試しの構え}

■【メジャー】
{スキル/メジャー/試しの術}
{魔術判定ダイス}D6+{魔術判定}>=? ≪試しの術≫ :MP-4LZ
{スキル/メジャー/試しの一撃}
{命中ダイス}D6+{右手命中}>? ≪試しの一撃≫(右手) :MP-3LZ
{命中ダイス}D6+{左手命中}>? ≪試しの一撃≫(左手) :MP-3LZ

■【パッシブ】
{スキル/パッシブ/試しの知恵}

//--- リソース操作
:フェイト-1LZ フェイト使用
:HP={リソース/基本/HP^}LZ HP全回復
:MP={リソース/基本/MP^}LZ MP全回復
:HP+2D6LZ HPポーション
:MP+2D6LZ MPポーション

//--- バフ操作
&!バフ名/項目/+/量/R数 値を動かすバフ
&バフ名/効果/R数 覚え書きのバフ
&バフ名- バフを外す
&*デバフ- バッドステータスをすべて外す
&*- バフとバッドステータスをすべて外す

t&!バフ名/項目/+/量/R数 対象に値を動かすバフ
t&バフ名/効果/R数 対象に覚え書きのバフ
t&バフ名- 対象のバフを外す

&放心//1/ラウンド終了/デバフ 放心（クリンナップで回復）
&逆上//1/ラウンド終了/デバフ 逆上（クリンナップで回復）
&ノックバック//1/ラウンド終了/デバフ ノックバック（クリンナップで回復）
&スタン//1/手番開始/デバフ スタン（行動の権利を得たときに回復）
&恐怖//1/手番終了/デバフ 恐怖（メインプロセス終了時に回復）
&縛鎖//none/デバフ 縛鎖
&スリップ//none/デバフ スリップ
&威圧//none/デバフ 威圧
&狂戦士化//none/デバフ 狂戦士化
&!毒/:HP/+/0~-(n*5)/none/発生:ラウンド終了/デバフ 毒(n)（クリンナップ時にHPロス）
&!衰弱/:HP/+/0~-(n*5)/none/発生:手番終了/デバフ 衰弱(n)（メジャーの行為判定終了時にHPロス）

&縛鎖- 縛鎖の回復（セットアップ終了時）
&スリップ- スリップの回復（ムーブを使ったとき）
&威圧- 威圧の回復（マイナーを使ったとき）
&狂戦士化- 狂戦士化の回復（マイナーを使ったとき）
&毒- 毒の回復
&衰弱- 衰弱の回復`;

/** 土台のキャラクターのパレットの、見出しの名前ごとのあるべき文 */
const BASE_BLOCK_TEXTS = blockTextsOf(BASE_PALETTE, SPEC_HEADINGS);

/**
 * 見出しの名前ごとに、あるべき文を期待値にした組を作る。
 *
 * @param headings 見出しの名前
 * @returns 見出しの下の文を当てる組（見出しの名前の順）
 */
const blockTextCasesOf = (...headings: string[]): BlockTextCase[] =>
  headings.map((heading): BlockTextCase => ({ expected: BASE_BLOCK_TEXTS[heading], params: [heading] }));

describe('チャットパレット（アリアンロッド2E の仕様書「チャットパレット」）', () => {
  /** スキル一覧の見出しのほかの 7 つの見出しの名前（仕様書の順） */
  const HEADINGS_WITHOUT_SKILLS = [
    '判定',
    '判定（目標値）',
    '受動判定',
    '受動判定（目標値）',
    '能動判定',
    'リソース操作',
    'バフ操作',
  ];

  it('名前のあるスキルを持つ土台のキャラクターの見出しは、仕様書の 8 つの見出しを仕様書の順に並べたもの', () => {
    expect(headingsOf(ar2eCharacter()).map((block) => block.heading)).toEqual(SPEC_HEADINGS);
  });

  it.each<LinesCase<[Ar2eCharacter]>>([
    { name: 'スキルのないキャラクター', expected: HEADINGS_WITHOUT_SKILLS, params: [ar2eCharacter({ skills: [] })] },
    {
      name: '名前のないスキルだけを持つキャラクター',
      expected: HEADINGS_WITHOUT_SKILLS,
      params: [ar2eCharacter({ skills: [ar2eSkill({ timing: 'メジャー', check: '魔術判定', cost: '4' })] })],
    },
  ])(
    '$name は名前のあるスキルがないので、スキル一覧の見出しを作らずに、ほかの 7 つの見出しを仕様書の順に並べる（境界値）',
    ({ expected, params }) => {
      const actual = headingsOf(...params).map((block) => block.heading);
      expect(actual).toEqual(expected);
    }
  );

  it('土台のキャラクターのパレットの文は、仕様書の行のとおり', () => {
    expect(paletteTextOf(headingsOf(ar2eCharacter()))).toBe(BASE_PALETTE);
  });
});

describe('判定の見出し（アリアンロッド2E の仕様書「判定の見出し」）', () => {
  it.each<BlockTextCase>(blockTextCasesOf('判定', '判定（目標値）'))(
    '土台のキャラクターの見出し $params の行は、判定のセクションの順の 15 個の判定の行を仕様書の形で並べたもの（代表的な値）',
    ({ expected, params }) => {
      const actual = baseBlockTextOf(...params);
      expect(actual).toBe(expected);
    }
  );
});

describe('受動判定の見出し（アリアンロッド2E の仕様書「受動判定の見出し」）', () => {
  it.each<BlockTextCase>(blockTextCasesOf('受動判定', '受動判定（目標値）'))(
    '土台のキャラクターの見出し $params の行は、防御力の参照を括弧で囲んだ仕様書の 4 行（代表的な値）',
    ({ expected, params }) => {
      const actual = baseBlockTextOf(...params);
      expect(actual).toBe(expected);
    }
  );
});

describe('能動判定の見出し（アリアンロッド2E の仕様書「能動判定の見出し」）', () => {
  it('右手に試しの剣と左手に試しの短剣を持つ「合計しない」の土台のキャラクターの行は、仕様書の例の 4 行', () => {
    expect(activeLinesOf(BASE_HANDS, '合計しない')).toEqual([
      '{命中ダイス}D6+{右手命中}>? 命中判定≪試しの剣≫(右手)',
      '{命中ダイス}D6+{左手命中}>? 命中判定≪試しの短剣≫(左手)',
      '{攻撃ダイス}D6+{右手攻撃力} ダメージ≪試しの剣≫(右手)',
      '{攻撃ダイス}D6+{左手攻撃力} ダメージ≪試しの短剣≫(左手)',
    ]);
  });

  it('右手に試しの剣と左手に試しの盾を持つ「全部表示」の行は、行の手ごとの項目と手の書き方で作り、武器を持たない手の行の武器名は空', () => {
    expect(activeLinesOf({ right: BASE_HANDS.right, left: SHIELD }, '全部表示')).toEqual([
      '{命中ダイス}D6+{右手命中}>? 命中判定≪試しの剣≫(右手)',
      '{命中ダイス}D6+{左手命中}>? 命中判定(左手)',
      '{命中ダイス}D6+{命中}>? 命中判定≪試しの剣≫',
      '{攻撃ダイス}D6+{右手攻撃力} ダメージ≪試しの剣≫(右手)',
      '{攻撃ダイス}D6+{左手攻撃力} ダメージ(左手)',
      '{攻撃ダイス}D6+{攻撃力} ダメージ≪試しの剣≫',
    ]);
  });
});

describe('手の組み合わせ（アリアンロッド2E の仕様書「手の組み合わせ」）', () => {
  /** 合計の仕方ごとの、右手に試しの剣と左手に試しの短剣を持つキャラクターの能動判定の行 */
  const HANDEDNESS_CASES: ActiveCase[] = [
    {
      name: '合計しない',
      expected: [
        '{命中ダイス}D6+{右手命中}>? 命中判定≪試しの剣≫(右手)',
        '{命中ダイス}D6+{左手命中}>? 命中判定≪試しの短剣≫(左手)',
        '{攻撃ダイス}D6+{右手攻撃力} ダメージ≪試しの剣≫(右手)',
        '{攻撃ダイス}D6+{左手攻撃力} ダメージ≪試しの短剣≫(左手)',
      ],
      params: [BASE_HANDS, '合計しない'],
    },
    {
      name: '両手を合計',
      expected: [
        '{命中ダイス}D6+{命中}>? 命中判定≪試しの剣≫≪試しの短剣≫',
        '{攻撃ダイス}D6+{攻撃力} ダメージ≪試しの剣≫≪試しの短剣≫',
      ],
      params: [BASE_HANDS, '両手を合計'],
    },
    {
      name: '命中のみ合計',
      expected: [
        '{命中ダイス}D6+{命中}>? 命中判定≪試しの剣≫≪試しの短剣≫',
        '{攻撃ダイス}D6+{右手攻撃力} ダメージ≪試しの剣≫(右手)',
        '{攻撃ダイス}D6+{左手攻撃力} ダメージ≪試しの短剣≫(左手)',
      ],
      params: [BASE_HANDS, '命中のみ合計'],
    },
    {
      name: '全部表示',
      expected: [
        '{命中ダイス}D6+{右手命中}>? 命中判定≪試しの剣≫(右手)',
        '{命中ダイス}D6+{左手命中}>? 命中判定≪試しの短剣≫(左手)',
        '{命中ダイス}D6+{命中}>? 命中判定≪試しの剣≫≪試しの短剣≫',
        '{攻撃ダイス}D6+{右手攻撃力} ダメージ≪試しの剣≫(右手)',
        '{攻撃ダイス}D6+{左手攻撃力} ダメージ≪試しの短剣≫(左手)',
        '{攻撃ダイス}D6+{攻撃力} ダメージ≪試しの剣≫≪試しの短剣≫',
      ],
      params: [BASE_HANDS, '全部表示'],
    },
  ];

  it('当てる合計の仕方は、仕様書の 4 つの言葉の全部', () => {
    expect(HANDEDNESS_CASES.map((handednessCase) => handednessCase.params[1])).toEqual(HANDEDNESS_WORDS);
  });

  it.each<ActiveCase>(HANDEDNESS_CASES)(
    '右手に試しの剣と左手に試しの短剣を持つ「$name」のキャラクターの能動判定の行は、合計の仕方で決まる手の行（代表的な値）',
    ({ expected, params }) => {
      const actual = activeLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('素手（アリアンロッド2E の仕様書「素手」）', () => {
  /** 両手とも名前が空のキャラクターを、合計の仕方の 4 つの言葉ごとに当てる組 */
  const BARE_HANDED_CASES: ActiveCase[] = HANDEDNESS_WORDS.map((handedness): ActiveCase => ({
    name: handedness,
    expected: ['{命中ダイス}D6+{命中}>? 命中判定≪素手≫', '{攻撃ダイス}D6+{攻撃力} ダメージ≪素手≫'],
    params: [{ right: NAMELESS, left: NAMELESS }, handedness],
  }));

  it('当てる合計の仕方は、仕様書の 4 つの言葉の全部', () => {
    expect(BARE_HANDED_CASES).toHaveLength(4);
  });

  it.each<ActiveCase>(BARE_HANDED_CASES)(
    '両手とも名前が空の「$name」のキャラクターの能動判定の行は、武器名が ≪素手≫ の合計の行だけ（代表的な値）',
    ({ expected, params }) => {
      const actual = activeLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('スキルのタイミングの名前（アリアンロッド2E の仕様書「スキルのタイミングの名前」）', () => {
  /**
   * タイミングの値ごとに名前のあるスキルを 1 つずつ持たせた土台のキャラクターの、スキル一覧の見出しの中の見出しの名前を並べる。
   *
   * @param timings スキルのタイミングの値（シートの順）
   * @returns 中の見出しの名前（作った順）
   */
  const skillHeadingNamesOf = (timings: readonly string[]): string[] => {
    const skills = timings.map((timing, index) => ar2eSkill({ name: `試しの技${index + 1}`, timing }));
    return skillGroupsOf(ar2eCharacter({ skills })).map((group) => group.heading);
  };

  it('中の見出しは、タイミングの並びの 18 個の順に作り、並びにない名前をその後ろに文字コードの小さい順に作る', () => {
    expect(skillHeadingNamesOf(['不明', 'P', 'M', ...[...AR2E_TIMINGS].reverse()])).toEqual([
      ...AR2E_TIMINGS.map((timing) => `【${timing}】`),
      '【M】',
      '【P】',
      '【不明】',
    ]);
  });

  it('中の見出しの名前は、タイミングの値でなく、タイミングの名前を【】で囲んだ名前', () => {
    expect(
      skillHeadingNamesOf(['試しの時/メイキング/試しの後', 'メジャー/リアクション', '', 'セットアップ/メイキング'])
    ).toEqual(['【セットアップ】', '【効果参照】', '【メジャー/リアクション】', '【試しの時/試しの後】']);
  });
});

describe('スキル一覧の見出し（アリアンロッド2E の仕様書「スキル一覧の見出し」）', () => {
  it('土台のキャラクターのスキル一覧の見出しは、タイミングの名前ごとの中の見出しに、名前のあるスキルごとの説明の行と使う行を並べたもの', () => {
    expect(baseBlockTextOf(SPEC_SKILL_HEADING)).toBe(BASE_BLOCK_TEXTS[SPEC_SKILL_HEADING]);
  });

  it('仕様書の例の、タイミングが「メジャー」で判定が「魔術判定」でコストが「4」のスキル「試しの術」の行は、仕様書の例の 2 行', () => {
    expect(skillLinesOf(ar2eSkill({ name: '試しの術', timing: 'メジャー', check: '魔術判定', cost: '4' }))).toEqual([
      '{スキル/メジャー/試しの術}',
      '{魔術判定ダイス}D6+{魔術判定}>=? ≪試しの術≫ :MP-4LZ',
    ]);
  });

  it.each<LinesCase<Ar2eSkill[]>>([
    {
      name: '説明の行の道は、タイミングの値でなくタイミングの名前で作る',
      expected: ['{スキル/セットアップ/試しの技}', '≪試しの技≫ :MP-1LZ'],
      params: [ar2eSkill({ name: '試しの技', timing: 'セットアップ/メイキング', cost: '1' })],
    },
    {
      name: 'タイミングの名前の / は、説明の行の道の中では前に \\ を付ける',
      expected: ['{スキル/メジャー\\/リアクション/試しの技}', '≪試しの技≫ :MP-1LZ'],
      params: [ar2eSkill({ name: '試しの技', timing: 'メジャー/リアクション', cost: '1' })],
    },
    {
      name: 'スキル名の / と \\ は、説明の行の道の中では前に \\ を付け、使う行では書かれたまま',
      expected: ['{スキル/メジャー/試しの\\/技\\\\弐}', '≪試しの/技\\弐≫ :MP-1LZ'],
      params: [ar2eSkill({ name: '試しの/技\\弐', timing: 'メジャー', cost: '1' })],
    },
    {
      name: 'スキル名の改行は、説明の行では書かれたままで、使う行の ≪≫ の中ではアックスの取り込みが行に書く名前の形になる',
      expected: ['{スキル/メジャー/試しの\n技}', '≪試しの 技≫ :MP-1LZ'],
      params: [ar2eSkill({ name: '試しの\n技', timing: 'メジャー', cost: '1' })],
    },
  ])('$name（間違えやすいケース）', ({ expected, params }) => {
    const actual = skillLinesOf(...params);
    expect(actual).toEqual(expected);
  });
});

describe('スキルの使う行（アリアンロッド2E の仕様書「スキルの使う行」）', () => {
  /** 判定の部分を作る判定の値ごとの、コストが空のスキルの使う行（仕様書の表の順） */
  const CHECK_PART_CASES: UseLinesCase[] = [
    { name: '魔術判定', expected: ['{魔術判定ダイス}D6+{魔術判定}>=? ≪試しの技≫'], params: ['魔術判定', ''] },
    { name: '錬金術判定', expected: ['{錬金術判定ダイス}D6+{錬金術判定}>=? ≪試しの技≫'], params: ['錬金術判定', ''] },
    { name: '呪歌判定', expected: ['{呪歌判定ダイス}D6+{呪歌判定}>=? ≪試しの技≫'], params: ['呪歌判定', ''] },
    { name: '筋力', expected: ['{筋力判定ダイス}D6+{筋力判定}>=? ≪試しの技≫'], params: ['筋力', ''] },
    { name: '器用', expected: ['{器用判定ダイス}D6+{器用判定}>=? ≪試しの技≫'], params: ['器用', ''] },
    { name: '敏捷', expected: ['{敏捷判定ダイス}D6+{敏捷判定}>=? ≪試しの技≫'], params: ['敏捷', ''] },
    { name: '知力', expected: ['{知力判定ダイス}D6+{知力判定}>=? ≪試しの技≫'], params: ['知力', ''] },
    { name: '感知', expected: ['{感知判定ダイス}D6+{感知判定}>=? ≪試しの技≫'], params: ['感知', ''] },
    { name: '精神', expected: ['{精神判定ダイス}D6+{精神判定}>=? ≪試しの技≫'], params: ['精神', ''] },
    { name: '幸運', expected: ['{幸運判定ダイス}D6+{幸運判定}>=? ≪試しの技≫'], params: ['幸運', ''] },
    { name: '回避判定', expected: ['{回避ダイス}D6+{回避}>=? ≪試しの技≫'], params: ['回避判定', ''] },
    {
      name: '命中判定',
      expected: ['{命中ダイス}D6+{右手命中}>? ≪試しの技≫(右手)', '{命中ダイス}D6+{左手命中}>? ≪試しの技≫(左手)'],
      params: ['命中判定', ''],
    },
  ];

  it('判定の部分を作る判定の値は、仕様書の表の魔術判定と錬金術判定と呪歌判定と 7 つの能力値の名前と回避判定と命中判定の 12 個', () => {
    expect(CHECK_PART_CASES).toHaveLength(12);
  });

  it.each<UseLinesCase>(CHECK_PART_CASES)(
    '判定が「$name」でコストが空のスキルの使う行は、仕様書の表の判定の部分とスキル名を並べた行（代表的な値）',
    ({ expected, params }) => {
      const actual = useLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<UseLinesCase>([
    { name: '判定が空でコストが 4', expected: ['≪試しの技≫ :MP-4LZ'], params: ['', '4'] },
    {
      name: '判定が魔術判定でコストが 4',
      expected: ['{魔術判定ダイス}D6+{魔術判定}>=? ≪試しの技≫ :MP-4LZ'],
      params: ['魔術判定', '4'],
    },
  ])(
    '$name のスキルの使う行は、空でない判定の部分とコストの部分をスキル名の前後に並べた行（代表的な値）',
    ({ expected, params }) => {
      const actual = useLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<UseLinesCase>([
    {
      name: '右手に試しの剣と左手に試しの短剣を持つ「合計しない」',
      expected: [
        '{命中ダイス}D6+{右手命中}>? ≪試しの技≫(右手) :MP-3LZ',
        '{命中ダイス}D6+{左手命中}>? ≪試しの技≫(左手) :MP-3LZ',
      ],
      params: ['命中判定', '3', BASE_HANDS, '合計しない'],
    },
    {
      name: '右手に試しの剣と左手に試しの短剣を持つ「両手を合計」',
      expected: ['{命中ダイス}D6+{命中}>? ≪試しの技≫ :MP-3LZ'],
      params: ['命中判定', '3', BASE_HANDS, '両手を合計'],
    },
    {
      name: '右手に試しの剣と左手に試しの短剣を持つ「全部表示」',
      expected: [
        '{命中ダイス}D6+{右手命中}>? ≪試しの技≫(右手) :MP-3LZ',
        '{命中ダイス}D6+{左手命中}>? ≪試しの技≫(左手) :MP-3LZ',
        '{命中ダイス}D6+{命中}>? ≪試しの技≫ :MP-3LZ',
      ],
      params: ['命中判定', '3', BASE_HANDS, '全部表示'],
    },
  ])(
    '判定が命中判定でコストが 3 のスキルの、$name のキャラクターの使う行は、能動判定の命中判定の行ごとにその行の手の書き方を付けた行（代表的な値）',
    ({ expected, params }) => {
      const actual = useLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<UseLinesCase>([{ name: '判定が空でコストが 1', expected: ['≪試しの技≫ :MP-1LZ'], params: ['', '1'] }])(
    '$name のスキルの使う行は、コストの部分を作る行（境界値）',
    ({ expected, params }) => {
      const actual = useLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<UseLinesCase>([
    {
      name: 'コストが「04」なら、コストの部分に書かれたまま入れる',
      expected: ['≪試しの技≫ :MP-04LZ'],
      params: ['', '04'],
    },
    {
      name: 'コストが「4.0」なら、コストの部分に書かれたまま入れる',
      expected: ['≪試しの技≫ :MP-4.0LZ'],
      params: ['', '4.0'],
    },
    {
      name: 'コストが「+4」なら、コストの部分に書かれたまま入れる',
      expected: ['≪試しの技≫ :MP-+4LZ'],
      params: ['', '+4'],
    },
    {
      name: '判定が命中判定で両手とも名前が空なら、素手の合計の行の 1 行だけを作り、手の書き方を付けない',
      expected: ['{命中ダイス}D6+{命中}>? ≪試しの技≫ :MP-3LZ'],
      params: ['命中判定', '3', { right: NAMELESS, left: NAMELESS }, '合計しない'],
    },
  ])('$name（間違えやすいケース）', ({ expected, params }) => {
    const actual = useLinesOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<UseLinesCase>([
    // 「判定の部分の表の値」と「コストが 1 以上の整数」の両方を破る（どちらも空）
    { name: '判定もコストも空', expected: [], params: ['', ''] },
    // 「判定の部分の表の値」を破る（表にない言葉。コストは空）
    { name: '判定が自動成功', expected: [], params: ['自動成功', ''] },
    // 「判定の部分の表の値」を破る（タイミングの名前と同じ言葉。コストは空）
    { name: '判定が効果参照', expected: [], params: ['効果参照', ''] },
    // 「判定の部分の表の値」を破る（「なし」の印。コストは空）
    { name: '判定が「―」', expected: [], params: ['―', ''] },
    // 「判定の部分の表の値」を破る（能力値の名前の後ろに文字が続く。コストは空）
    { name: '判定が能力値の名前でない「筋力判定」', expected: [], params: ['筋力判定', ''] },
    // 「コストが 1 以上の整数」を破る（1 のすぐ下の 0。判定は空）
    { name: 'コストが 0', expected: [], params: ['', '0'] },
    // 「コストが 1 以上の整数」を破る（負の数。判定は空）
    { name: 'コストが負の数の -1', expected: [], params: ['', '-1'] },
    // 「コストが 1 以上の整数」を破る（整数でない。判定は空）
    { name: 'コストが整数でない 1.5', expected: [], params: ['', '1.5'] },
    // 「コストが 1 以上の整数」を破る（数に直すと整数に見える整数でない値。判定は空）
    { name: 'コストが整数でない 1.0000000000000000001', expected: [], params: ['', '1.0000000000000000001'] },
    // 「コストが 1 以上の整数」を破る（数でない。判定は空）
    { name: 'コストが数でない「試し」', expected: [], params: ['', '試し'] },
  ])(
    '定義の外の $name のスキルは、判定の部分もコストの部分も空なので使う行を作らない（エラーケース）',
    ({ expected, params }) => {
      const actual = useLinesOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('リソース操作の見出し（アリアンロッド2E の仕様書「リソース操作の見出し」）', () => {
  it('土台のキャラクターのリソース操作の見出しの行は、ちょうど仕様書の 5 行', () => {
    expect(baseBlockTextOf('リソース操作')).toBe(BASE_BLOCK_TEXTS['リソース操作']);
  });
});

describe('バフ操作の見出し（アリアンロッド2E の仕様書「バフ操作の見出し」）', () => {
  it('土台のキャラクターのバフ操作の見出しの行は、空の行も含めてちょうど仕様書の行', () => {
    expect(baseBlockTextOf('バフ操作')).toBe(BASE_BLOCK_TEXTS['バフ操作']);
  });
});
