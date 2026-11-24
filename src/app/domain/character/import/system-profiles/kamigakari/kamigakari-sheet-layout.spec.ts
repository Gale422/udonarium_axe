// 神我狩の欄の案の単体テスト。
// 神我狩のキャラクターと表の行から、コマの見出し・項目・設定を作る処理を確かめる。
import { headingEntriesOf } from '@axe/domain/character/import/axe-notation';
import { ImportedField, ImportedSection } from '@axe/domain/character/import/imported-character';
import { KamigakariCharacter } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import { layoutKamigakariSheet } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-sheet-layout';
import {
  charasheetKamigakariCharacterOf,
  kamigakariCharasheet,
} from '@axe/testing/charasheet-kamigakari/charasheet-kamigakari-fixtures';

/**
 * キャラクターの欄を作る。
 *
 * @param character 神我狩のキャラクター
 * @returns 欄（作った順）
 */
const layout = (character: KamigakariCharacter): ImportedSection[] =>
  layoutKamigakariSheet(
    character,
    headingEntriesOf(character.weapons),
    headingEntriesOf(character.talents),
    headingEntriesOf(character.items)
  );

/** 架空のシートのキャラクター */
const base = (): KamigakariCharacter => charasheetKamigakariCharacterOf(kamigakariCharasheet());

/**
 * 欄の項目の名前を、中の見出しごとに並べる。
 *
 * @param section 欄
 * @returns 中の見出しの名前と、項目の名前の並び
 */
const fieldNamesOf = (section: ImportedSection) =>
  section.groups.map((group) => [group.label, group.fields.map((field) => field.label)]);

/**
 * 欄の中の見出しの項目を、名前で探す。
 *
 * @param sections 欄の並び
 * @param path 欄の名前、中の見出しの名前、項目の名前
 * @returns 項目
 */
const fieldAt = (sections: readonly ImportedSection[], [section, group, label]: readonly string[]): ImportedField =>
  sections
    .find((s) => s.label === section)!
    .groups.find((g) => g.label === group)!
    .fields.find((f) => f.label === label)!;

describe('神我狩のコマの欄（仕様書「神我狩のコマの欄」）', () => {
  it('作る欄は、リソース、能力値、戦闘能力値、武器、特性とタレント、所持品、コネクション、プロフィール（並びは比べない）', () => {
    expect(
      layout(base())
        .map((section) => section.label)
        .sort()
    ).toEqual(
      ['リソース', '能力値', '戦闘能力値', '武器', '特性とタレント', '所持品', 'コネクション', 'プロフィール'].sort()
    );
  });

  it('武器、特性とタレント、所持品、コネクションの欄は、読んだ行がなければ作らない', () => {
    const character = { ...base(), weapons: [], talents: [], items: [], connections: [] };
    expect(
      layout(character)
        .map((section) => section.label)
        .sort()
    ).toEqual(['リソース', '能力値', '戦闘能力値', 'プロフィール'].sort());
  });

  it('決まった項目は、値がなくても作り、値を空にする', () => {
    const character = { ...base(), life: null, initiative: null };
    const sections = layout(character);
    expect(fieldAt(sections, ['リソース', '基本', '生命力']).value).toBe('');
    expect(fieldAt(sections, ['リソース', '基本', '行動値']).value).toBe('');
  });
});

describe('神我狩のリソースの欄（仕様書「神我狩のリソースの欄」）', () => {
  it('中の見出し「基本」に、生命力、霊紋、感情、行動値、移動力、全力移動、装甲、結界の順に置き、ポップアップ表示にする', () => {
    const [resource] = layout(base());
    expect(fieldNamesOf(resource)).toEqual([
      ['基本', ['生命力', '霊紋', '感情', '行動値', '移動力', '全力移動', '装甲', '結界']],
    ]);
    expect(resource.groups[0].settings).toEqual({ popup: true });
  });

  it.each([
    ['生命力', 30, 30],
    ['霊紋', 22, 22],
    ['感情', 3, 7],
  ])('%s の今の値は %i、最大値は %i', (name, current, max) => {
    const field = fieldAt(layout(base()), ['リソース', '基本', name]);
    expect([field.value, field.extendedType]).toEqual([current, { kind: 'resource', max }]);
  });
});

describe('神我狩の能力値の欄（仕様書「神我狩の能力値の欄」）', () => {
  it('能力値ごとに能力基本値、判定値の順に置き、最後に、能力基本値の最大を出す主能力値の計算の項目を置く', () => {
    const sections = layout(base());
    expect(fieldNamesOf(sections[1])).toEqual([
      [
        '基本',
        [
          '体力基本値',
          '体力',
          '敏捷基本値',
          '敏捷',
          '知性基本値',
          '知性',
          '精神基本値',
          '精神',
          '幸運基本値',
          '幸運',
          '主能力値',
        ],
      ],
    ]);
    expect(fieldAt(sections, ['能力値', '基本', '主能力値']).extendedType).toEqual({
      kind: 'calc',
      formula: 'max(体力基本値,敏捷基本値,知性基本値,精神基本値,幸運基本値)',
    });
  });
});

describe('神我狩の戦闘能力値の欄（仕様書「神我狩の戦闘能力値の欄」）', () => {
  it('中の見出し「基本」に、戦闘能力値、両手攻撃の値、生命燃焼時の生命力を置く', () => {
    expect(fieldNamesOf(layout(base())[2])).toEqual([
      [
        '基本',
        [
          '命中',
          '回避',
          '発動',
          '抵抗',
          '看破',
          '物D',
          '魔D',
          '両手攻撃の命中値',
          '両手攻撃のダメージ値',
          '生命燃焼時の生命力',
        ],
      ],
    ]);
  });
});

describe('神我狩の武器の欄、特性とタレントの欄、コネクションの欄（仕様書「神我狩の武器の欄」「神我狩の特性とタレントの欄」「神我狩のコネクションの欄」）', () => {
  it('この 3 つだけを表で見せ、行は表の行の名前、列は決まった列', () => {
    const sections = layout(base());
    const tables = sections.filter((section) => section.settings?.table);
    expect(tables.map((section) => [section.label, section.groups.map((group) => group.label)])).toEqual([
      ['武器', ['試しの刀', '試しの短刀', '試しの杖', '試しの盾', '合成:試しの牙']],
      ['特性とタレント', ['試しの一撃', '試しの守り']],
      ['コネクション', ['試しの師匠']],
    ]);
    expect(fieldNamesOf(tables[0])[0][1]).toEqual([
      '装備',
      '用法',
      'カテゴリ',
      '距離',
      '対象',
      '抵抗時',
      '命中値',
      'ダメージ値',
      '備考',
    ]);
    expect(fieldNamesOf(tables[1])[0][1]).toEqual(['タイミング', '距離', '対象', 'コスト', '制限', '効果', '取得元']);
    expect(fieldNamesOf(tables[2])[0][1]).toEqual(['関係']);
  });

  it('武器の装備は ○ か空、用法とカテゴリは言葉か空', () => {
    const sections = layout(base());
    const cells = (row: string) =>
      ['装備', '用法', 'カテゴリ'].map((column) => fieldAt(sections, ['武器', row, column]).value);
    expect(cells('試しの刀')).toEqual(['○', '片手', '肉弾/剣']);
    expect(cells('試しの杖')).toEqual(['', '両手', '魔法']);
    expect(cells('合成:試しの牙')).toEqual(['', '片手', '']);
  });

  it('タレントの効果は長文、表のほかのセルはテキストで、書かれたまま', () => {
    const sections = layout(base());
    expect(fieldAt(sections, ['特性とタレント', '試しの一撃', '効果']).kind).toBe('note');
    expect(fieldAt(sections, ['武器', '試しの刀', '命中値'])).toMatchObject({ kind: 'text', value: '10' });
  });
});

describe('神我狩の所持品の欄（仕様書「神我狩の所持品の欄」）', () => {
  it('表で見せず、所持品の行ごとに、行の名前の中の見出しに、個数と備考を置く', () => {
    const character: KamigakariCharacter = {
      ...base(),
      items: [
        { name: '薬草', count: 3, notes: '生命力を回復する。' },
        { name: '薬草', count: null, notes: '' },
      ],
    };
    const items = layout(character).find((section) => section.label === '所持品')!;
    expect(items.settings).toBeUndefined();
    expect(fieldNamesOf(items)).toEqual([
      ['薬草', ['個数', '備考']],
      ['薬草(2)', ['個数', '備考']],
    ]);
    expect(items.groups.map((group) => group.fields.map((field) => field.value))).toEqual([
      [3, '生命力を回復する。'],
      ['', ''],
    ]);
  });
});

describe('神我狩のプロフィールの欄（仕様書「神我狩のプロフィールの欄」）', () => {
  it('中の見出し「基本」に、決まった項目を並べる', () => {
    expect(fieldNamesOf(layout(base())[7])).toEqual([
      [
        '基本',
        [
          'レベル',
          '種族',
          'メイン称号',
          'サブ称号',
          '表の職業',
          '組織',
          '性別',
          '年齢',
          '経緯',
          '霊紋の位置',
          '霊紋の形',
          '目的',
          '所持金',
          'その他メモ',
          '参照元',
        ],
      ],
    ]);
  });

  it.each([
    ['人間', '戦士', '人間 戦士型'],
    ['人間', null, '人間'],
    ['', '魔法', '魔法型'],
    ['', null, ''],
  ] as const)('種族 %j と型 %j は %j', (species, speciesType, expected) => {
    const character = { ...base(), profile: { ...base().profile, species, speciesType } };
    expect(fieldAt(layout(character), ['プロフィール', '基本', '種族']).value).toBe(expected);
  });

  it.each([
    ['アークスレイヤー', 'A', 'アークスレイヤー タイプA'],
    ['アークスレイヤー', null, 'アークスレイヤー'],
    ['', 'B', 'タイプB'],
  ] as const)('称号 %j とタイプ %j は %j', (title, type, expected) => {
    const character = {
      ...base(),
      profile: { ...base().profile, mainTitle: title, mainTitleType: type, subTitle: title, subTitleType: type },
    };
    const sections = layout(character);
    expect(fieldAt(sections, ['プロフィール', '基本', 'メイン称号']).value).toBe(expected);
    expect(fieldAt(sections, ['プロフィール', '基本', 'サブ称号']).value).toBe(expected);
  });
});

describe('神我狩の欄の項目の設定（仕様書「神我狩の欄の項目の設定」）', () => {
  /** 仕様書の表の行ごとの、項目の道、種類（広げた欄の種類があれば、その種類）、設定 */
  const ABILITY_FIELDS = ['体力', '敏捷', '知性', '精神', '幸運'].flatMap((name) => [`${name}基本値`, name]);
  const BATTLE_FIELDS = [
    '命中',
    '回避',
    '発動',
    '抵抗',
    '看破',
    '物D',
    '魔D',
    '両手攻撃の命中値',
    '両手攻撃のダメージ値',
    '生命燃焼時の生命力',
  ];
  const ROWS: readonly (readonly [string, readonly (readonly string[])[], string, object | undefined])[] = [
    [
      '生命力、霊紋',
      [
        ['リソース', '基本', '生命力'],
        ['リソース', '基本', '霊紋'],
      ],
      'resource',
      { min: 0, changeEffect: true },
    ],
    ['感情', [['リソース', '基本', '感情']], 'resource', { min: 0 }],
    ['行動値', [['リソース', '基本', '行動値']], 'number', undefined],
    ['移動力', [['リソース', '基本', '移動力']], 'number', { unit: 'マス', min: 0 }],
    ['全力移動', [['リソース', '基本', '全力移動']], 'number', { unit: 'マス', min: 0 }],
    [
      '装甲、結界',
      [
        ['リソース', '基本', '装甲'],
        ['リソース', '基本', '結界'],
      ],
      'number',
      undefined,
    ],
    ['能力値の欄の項目（主能力値のほか）', ABILITY_FIELDS.map((name) => ['能力値', '基本', name]), 'number', undefined],
    ['主能力値', [['能力値', '基本', '主能力値']], 'calc', undefined],
    ['戦闘能力値の欄の項目', BATTLE_FIELDS.map((name) => ['戦闘能力値', '基本', name]), 'number', undefined],
    ['タレントの効果', [['特性とタレント', '試しの一撃', '効果']], 'note', undefined],
    ['所持品の個数', [['所持品', 'アムリタ', '個数']], 'number', { min: 0 }],
    ['レベル', [['プロフィール', '基本', 'レベル']], 'number', { min: 1 }],
    ['所持金', [['プロフィール', '基本', '所持金']], 'number', { unit: 'G' }],
    ['その他メモ', [['プロフィール', '基本', 'その他メモ']], 'note', undefined],
    ['参照元', [['プロフィール', '基本', '参照元']], 'note', undefined],
  ];

  it.each(ROWS)('%s の種類は %j、設定は %j', (_, paths, kind, settings) => {
    const sections = layout(base());
    for (const path of paths) {
      const field = fieldAt(sections, path);
      expect(field.extendedType?.kind ?? field.kind, path.join('/')).toBe(kind);
      expect(field.settings, path.join('/')).toEqual(settings);
    }
  });

  it('仕様書の表の行を、全部確かめる', () => {
    expect(ROWS.length).toBe(15);
  });

  it('表のセル（タレントの効果のほか）と所持品の備考は、設定のないテキスト', () => {
    const sections = layout(base());
    for (const path of [
      ['武器', '試しの刀', '命中値'],
      ['特性とタレント', '試しの一撃', 'コスト'],
      ['コネクション', '試しの師匠', '関係'],
      ['所持品', 'アムリタ', '備考'],
    ]) {
      const field = fieldAt(sections, path);
      expect(field.kind, path.join('/')).toBe('text');
      expect(field.settings, path.join('/')).toBeUndefined();
    }
  });
});
