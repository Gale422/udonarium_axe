// アリアンロッド2E のコマの中身の組み立ての単体テスト。
// 名前のあるスキルの選び方と、ダイスボットと、ゲームデータの作り方が作った順のままのゲームデータと、
// アリアンロッド2E のパレットの見出しの並びの設定の順に並べたパレットの見出しを確かめる。
// 「CL」を含む装備の値をつないだ項目を指す行は、コマの中身から作ったコマで、目を固定した本物のダイスで送って確かめる。
import { TestBed } from '@angular/core/testing';
import type { GameCharacter } from '@axe/domain/character/game-character';
import { ImportedCharacterFactory } from '@axe/domain/character/import/imported-character-factory';
import { importedCharacterOfPiece } from '@axe/domain/character/import/sheet-import-piece-output';
import type { Ar2eCharacter, Ar2eSkill } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { AR2E_SKILL_BLOCK_HEADING } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-palette';
import {
  ar2eNamedSkillsOf,
  ar2ePieceContentsOf,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-piece-contents';
import { AR2E_PALETTE_ORDER } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-piece-order';
import { ar2eGameDataOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-sheet-layout';
import { AR2E_TIMINGS } from '@axe/domain/character/import/system-profiles/ar2e/raw-skill-heading-name';
import { SKILL_SECTION_NAME } from '@axe/domain/character/import/system-profiles/ar2e/reference-names';
import { ar2eCharacter, ar2eEquipment, ar2eSkill } from '@axe/testing/ar2e/ar2e-character-fixtures';
import {
  currentOf,
  lineStartingWith,
  loadGameSystem,
  resultNumberOf,
  sendLine,
  withFixedDice,
} from '@axe/testing/sheet-import/imported-piece';
import { describePaletteOrder } from '@axe/testing/sheet-import/palette-order-cases';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';
import type GameSystemClass from 'bcdice/lib/game_system';

// パレットの行を送る下準備は、送る処理を、アプリの部品の組から取り出して使う
beforeEach(() => {
  TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
});

/**
 * タイミングの名前の並びの 18 個のタイミングに、名前のあるスキルを 1 つずつ持つキャラクターを作る。
 *
 * @returns アリアンロッド2E のキャラクター
 */
const allTimingsCharacter = (): Ar2eCharacter =>
  ar2eCharacter({ skills: AR2E_TIMINGS.map((timing, index) => ar2eSkill({ name: `試しの技${index}`, timing })) });

describe('概要（アリアンロッド2E の仕様書「概要」「キャラクター保管所の「CL」を含む装備の値」「受動判定の見出し」「能動判定の見出し」）', () => {
  /** 右手と他の行の攻撃力の欄と、胴の行の物理防御の欄に「CL」を書いた、CL が 5 で HP が 40 のキャラクター */
  const character = ar2eCharacter({
    battle: {
      ...ar2eCharacter().battle,
      attack: { dice: '2', total: '20', right: '20', left: '8' },
      physicalDefense: '8',
    },
    equipment: ar2eEquipment({
      right: { attack: 'CL+8' },
      other: { attack: 'CL+20' },
      body: { physicalDefense: 'CL' },
    }),
  });

  /** ダメージの行を送る組 */
  interface DamageCase {
    /** ダイスの結果の数 */
    readonly expected: string;
    /** 送る行 */
    readonly params: readonly [string];
  }

  let piece: GameCharacter;
  let system: GameSystemClass;
  beforeEach(async () => {
    piece = ImportedCharacterFactory.create(
      importedCharacterOfPiece('charasheet', { ...ar2ePieceContentsOf(character), name: '試しのコマ', color: '' }),
      ''
    );
    system = withFixedDice(await loadGameSystem('Arianrhod'), [3]);
  });
  afterEach(() => piece.destroy());

  it.each<DamageCase>([
    // 右手攻撃力は 20+{CL}+8+{CL}+20 で、3 と 3 の目の和の 6 に、20 と 5 と 8 と 5 と 20 を足す
    { expected: '64', params: ['{攻撃ダイス}D6+{右手攻撃力} ダメージ≪試しの剣≫(右手)'] },
    // 左手攻撃力は、右手の行の欄をつながない 8+{CL}+20 で、6 に 8 と 5 と 20 を足す
    { expected: '39', params: ['{攻撃ダイス}D6+{左手攻撃力} ダメージ≪試しの短剣≫(左手)'] },
  ])(
    'ダメージの行 $params.0 を、目を 3 に固定したダイスで送ると、結果の数は $expected（代表的な値）',
    async ({ expected, params }) => {
      const actual = resultNumberOf((await sendLine(piece, lineStartingWith(piece, ...params), system)).roll);
      expect(actual).toBe(expected);
    }
  );

  it('物理ダメージ適用の行を目標値 30 で送ると、30 から物理防御力の 8+{CL} の 13 を引いた 17 を HP の 40 から引いて、HP の現在値は 23', async () => {
    await sendLine(piece, lineStartingWith(piece, ':HP-({目標値}-({物理防御力}))LZ 物理ダメージ適用'), system, 30);
    expect(currentOf(piece, 'HP')).toBe(23);
  });
});

describe('基本の項目（アリアンロッド2E の仕様書「基本の項目」）', () => {
  it('ダイスボットはアリアンロッド（Arianrhod）', () => {
    expect(ar2ePieceContentsOf(ar2eCharacter()).dicebot).toBe('Arianrhod');
  });
});

describe('キャラクターシートのゲームデータ（アリアンロッド2E の仕様書「キャラクターシートのゲームデータ」）', () => {
  it('ゲームデータは、名前のあるスキルを渡したゲームデータの作り方が作った仕様書の順のまま（並びの設定で並べ替えない）', () => {
    const character = ar2eCharacter();
    const { gameData } = ar2ePieceContentsOf(character);
    expect(gameData.map((section) => section.name)).toEqual([
      'リソース',
      '能力値',
      '判定',
      '戦闘',
      'スキル',
      '携行品・所持品',
      '誓約',
      'コネクション',
      'プロフィール',
    ]);
    expect(gameData).toEqual(ar2eGameDataOf(character, ar2eNamedSkillsOf(character)));
  });
});

describe('スキルのセクション（アリアンロッド2E の仕様書「スキルのセクション」「スキル一覧の見出し」）', () => {
  /** 名前のある、タイミングがメジャーのスキル */
  const MAJOR_SKILL = ar2eSkill({ name: '試しの術', timing: 'メジャー' });

  /** 名前のある、タイミングがパッシブのスキル。タイミングの名前の並びではメジャーより後ろ */
  const PASSIVE_SKILL = ar2eSkill({ name: '試しの知恵', timing: 'パッシブ' });

  /** 名前が空白だけのスキル */
  const BLANK_NAMED_SKILL = ar2eSkill({ name: ' ', timing: 'マイナー' });

  /** 名前が空の文字のスキル */
  const NAMELESS_SKILL = ar2eSkill({ timing: 'マイナー', effect: '名前のない行' });

  /** スキルの表から名前のあるスキルを選ぶ組 */
  interface NamedSkillsCase {
    /** 組の名前 */
    readonly name: string;
    /** 選ぶスキル（シートの順） */
    readonly expected: readonly Ar2eSkill[];
    /** スキルの表の全部の行（シートの順） */
    readonly params: readonly [readonly Ar2eSkill[]];
  }

  /**
   * スキルの表を持つキャラクターから、名前のあるスキルを選ぶ。
   *
   * @param skills スキルの表の全部の行（シートの順）
   * @returns 名前のあるスキル（シートの順）
   */
  const namedSkillsOf = (skills: readonly Ar2eSkill[]): Ar2eSkill[] => ar2eNamedSkillsOf(ar2eCharacter({ skills }));

  it.each<NamedSkillsCase>([
    {
      name: '名前のあるスキルは、全部をシートの順に選ぶ',
      expected: [MAJOR_SKILL, PASSIVE_SKILL],
      params: [[MAJOR_SKILL, PASSIVE_SKILL]],
    },
  ])('$name（代表的な値）', ({ expected, params }) => {
    const actual = namedSkillsOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<NamedSkillsCase>([
    {
      name: '名前が空白だけのスキルは、名前が空の文字でないので選ぶ',
      expected: [BLANK_NAMED_SKILL],
      params: [[BLANK_NAMED_SKILL]],
    },
    { name: 'スキルの表が空なら、何も選ばない', expected: [], params: [[]] },
  ])('$name（境界値）', ({ expected, params }) => {
    const actual = namedSkillsOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<NamedSkillsCase>([
    {
      name: 'タイミングの名前の並びと逆の順に書いたスキルも、シートの順のまま選ぶ',
      expected: [PASSIVE_SKILL, MAJOR_SKILL],
      params: [[PASSIVE_SKILL, MAJOR_SKILL]],
    },
  ])('$name（間違えやすいケース）', ({ expected, params }) => {
    const actual = namedSkillsOf(...params);
    expect(actual).toEqual(expected);
  });

  it.each<NamedSkillsCase>([
    // 「名前が空の文字でない」を破る
    {
      name: '名前が空の文字のスキルは選ばず、ほかのスキルはシートの順のまま選ぶ',
      expected: [MAJOR_SKILL, PASSIVE_SKILL],
      params: [[MAJOR_SKILL, NAMELESS_SKILL, PASSIVE_SKILL]],
    },
  ])('$name（エラーケース）', ({ expected, params }) => {
    const actual = namedSkillsOf(...params);
    expect(actual).toEqual(expected);
  });

  it('スキルのセクションのグループと、スキル一覧の見出しの中の見出しは、名前のあるスキルのタイミングの名前ごとに作り、【】のほかは同じ名前と並び', () => {
    const { gameData, paletteHeadings } = ar2ePieceContentsOf(
      ar2eCharacter({
        skills: [
          ...ar2eCharacter().skills,
          ar2eSkill({ name: '試しの後の技', timing: '試しの後' }),
          ar2eSkill({ name: '試しの前の技', timing: '試しの前' }),
        ],
      })
    );
    const sectionGroups = gameData.find((section) => section.name === SKILL_SECTION_NAME)?.groups ?? [];
    const paletteGroups = paletteHeadings.find((block) => block.heading === AR2E_SKILL_BLOCK_HEADING)?.groups ?? [];
    // 名前が空の文字の行のタイミング「マイナー」は、どちらにも作らない。
    // 並びにないタイミングの名前は、並びにある名前の後ろに、シートの順でなく文字コードの小さい順に並ぶ
    expect(sectionGroups.map((group) => group.name)).toEqual([
      'セットアップ',
      'メジャー',
      'パッシブ',
      '試しの前',
      '試しの後',
    ]);
    expect(paletteGroups.map((group) => group.heading)).toEqual([
      '【セットアップ】',
      '【メジャー】',
      '【パッシブ】',
      '【試しの前】',
      '【試しの後】',
    ]);
  });
});

describe('チャットパレット（アリアンロッド2E の仕様書「チャットパレット」）', () => {
  // 18 個のタイミングにスキルを持つキャラクターは、設定のスキルの中の見出しを全部作る。
  // 名前のあるスキルのないキャラクターは、スキル一覧の見出しを作らない
  describePaletteOrder({
    game: 'アリアンロッド2E',
    order: AR2E_PALETTE_ORDER,
    contentsOf: ar2ePieceContentsOf,
    fullCharacter: allTimingsCharacter,
    sparseCharacter: () => ar2eCharacter({ skills: [] }),
    absentBlocks: [AR2E_SKILL_BLOCK_HEADING],
  });

  it('設定の初めの見出しの並びは、仕様書の順', () => {
    expect(AR2E_PALETTE_ORDER).toEqual({
      paletteBlocks: [
        '判定',
        '判定（目標値）',
        '受動判定',
        '受動判定（目標値）',
        '能動判定',
        'スキル一覧',
        'リソース操作',
        'バフ操作',
      ],
      paletteGroups: {
        スキル一覧: [
          '【戦闘前】',
          '【セットアップ】',
          '【イニシアチブ】',
          '【フリー】',
          '【ムーブ】',
          '【レガシー】',
          '【マイナー】',
          '【メジャー】',
          '【判定の直前】',
          '【判定の直後】',
          '【DRの直前】',
          '【DRの直後】',
          '【リアクション】',
          '【クリンナップ】',
          '【戦闘不能】',
          '【効果参照】',
          '【パッシブ】',
          '【アイテム】',
        ],
      },
    });
  });
});
