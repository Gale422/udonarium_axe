// 欄の案の単体テスト。
// キャラクターとスキルの置き場から作った、コマの見出し・項目・設定を確かめる。
import { ImportedSection } from '@axe/domain/character/import/imported-character';
import {
  layoutAr2eSheet,
  skillDescriptionOf,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-sheet-layout';
import { placeSkills } from '@axe/domain/character/import/system-profiles/ar2e/reference-names';
import { SheetChange, withoutKeys } from '@axe/testing/sheet-import/sheet-changes';
import { ar2eCharacterOf, sheetWith, withRows, withSkills } from '@axe/testing/ytsheet-ar2e/ytsheet-ar2e-fixtures';

/**
 * 架空のシートを変え、コマの欄を作る。
 *
 * @param changes 架空のシートを変える道具（かける順）
 * @returns 取り込みの中間の形の欄（作った順）
 */
const layout = (...changes: SheetChange[]): ImportedSection[] => {
  const character = ar2eCharacterOf(sheetWith(...changes));
  return layoutAr2eSheet(character, placeSkills(character.skills));
};

/**
 * 名前の並びを、中身だけを比べるために並べ替えた写しにする。
 *
 * @param names 名前の並び
 * @returns 並べ替えた写し
 */
const sorted = (names: readonly string[]): string[] => [...names].sort();

/**
 * 欄の並びから、名前で欄を探す。
 *
 * @param sections 欄の並び
 * @param label 欄の名前
 * @returns 見つかった欄
 * @throws {Error} その名前の欄がないとき
 */
const sectionOf = (sections: ImportedSection[], label: string): ImportedSection => {
  const found = sections.find((section) => section.label === label);
  if (!found) throw new Error(`欄がない: ${label}`);
  return found;
};

/**
 * 欄の中の見出しの項目を取り出す。
 *
 * @param sections 欄の並び
 * @param label 欄の名前
 * @param group 中の見出しの名前
 * @returns 中の見出しの項目
 * @throws {Error} 欄か、中の見出しがないとき
 */
const fieldsOf = (sections: ImportedSection[], label: string, group = '基本') => {
  const found = sectionOf(sections, label).groups.find((one) => one.label === group);
  if (!found) throw new Error(`中の見出しがない: ${label}/${group}`);
  return found.fields;
};

describe('アリアンロッド2E のコマの欄（仕様書「取り込んだコマの欄」「アリアンロッド2E のコマの欄」）', () => {
  it('作る欄。誓約とコネクションは、シートにあるときだけ作る（欄の並びは比べない）', () => {
    expect(sorted(layout().map((section) => section.label))).toEqual(
      sorted(['リソース', '能力値', '判定', '戦闘', 'スキル', '携行品・所持品', 'プロフィール'])
    );
    const withAll = layout(
      withRows('geis', 'geisNum', [{ Name: '清貧', Cost: '5' }]),
      withRows('connection', 'connectionNum', [{ Name: 'ミナ' }])
    );
    expect(sorted(withAll.map((section) => section.label))).toEqual(
      sorted(['リソース', '能力値', '判定', '戦闘', 'スキル', '携行品・所持品', '誓約', 'コネクション', 'プロフィール'])
    );
  });

  it('スキルが 1 つもなければ、スキルの欄を作らない', () => {
    expect(layout(withSkills()).map((section) => section.label)).not.toContain('スキル');
  });

  it('決まった項目は、値がなくても作る（値は空）', () => {
    const profile = fieldsOf(layout(withoutKeys('classTitle', 'guildName', 'level')), 'プロフィール');
    expect(profile.find((field) => field.label === '称号クラス')!.value).toBe('');
    expect(profile.find((field) => field.label === '所属ギルド')!.value).toBe('');
    expect(profile.find((field) => field.label === 'CL')!.value).toBe('');
  });
});

describe('リソースの欄と欄の項目の設定（仕様書「アリアンロッド2E のリソースの欄」「欄の項目の設定」「アリアンロッド2E の欄の項目の設定」）', () => {
  it('HP、MP、フェイトは、現在値（項目の値）と最大値に同じ値のリソース。ほかは数値', () => {
    expect(fieldsOf(layout(), 'リソース')).toEqual([
      {
        label: 'HP',
        kind: 'number',
        value: 60,
        extendedType: { kind: 'resource', max: 60 },
        settings: { min: 0, changeEffect: true },
      },
      {
        label: 'MP',
        kind: 'number',
        value: 40,
        extendedType: { kind: 'resource', max: 40 },
        settings: { min: 0, changeEffect: true },
      },
      { label: 'フェイト', kind: 'number', value: 4, extendedType: { kind: 'resource', max: 4 }, settings: { min: 0 } },
      { label: 'フェイト使用上限', kind: 'number', value: 3, settings: { min: 0 } },
      { label: '行動値', kind: 'number', value: 7 },
      { label: '移動力', kind: 'number', value: 9, settings: { unit: 'm', min: 0 } },
      { label: '物理防御力', kind: 'number', value: 8, settings: { min: 0 } },
      { label: '魔法防御力', kind: 'number', value: 6, settings: { min: 0 } },
    ]);
  });

  it('リソースの欄の中の見出し「基本」だけに、ポップアップ表示を付ける', () => {
    const sections = layout();
    expect(sectionOf(sections, 'リソース').groups[0].settings).toEqual({ popup: true });
    expect(sectionOf(sections, '戦闘').groups[0].settings).toBeUndefined();
  });
});

describe('アリアンロッド2E の能力値の欄', () => {
  it('能力値ごとに、基本値、能力値の順', () => {
    expect(fieldsOf(layout(), '能力値').slice(0, 4)).toEqual([
      { label: '筋力基本値', kind: 'number', value: 12 },
      { label: '筋力', kind: 'number', value: 4 },
      { label: '器用基本値', kind: 'number', value: 10 },
      { label: '器用', kind: 'number', value: 3 },
    ]);
  });
});

describe('アリアンロッド2E の判定の欄', () => {
  it('判定ごとに、ダイス数（単位 D）、固定値の順', () => {
    const sections = layout();
    expect(fieldsOf(sections, '判定', '能力値判定').slice(0, 2)).toEqual([
      { label: '筋力判定ダイス', kind: 'number', value: 2, settings: { unit: 'D' } },
      { label: '筋力判定', kind: 'number', value: 4 },
    ]);
    expect(fieldsOf(sections, '判定', '特殊な判定').map((field) => field.label)).toEqual([
      'トラップ探知ダイス',
      'トラップ探知',
      'トラップ解除ダイス',
      'トラップ解除',
      '危険感知ダイス',
      '危険感知',
      'エネミー識別ダイス',
      'エネミー識別',
      'アイテム鑑定ダイス',
      'アイテム鑑定',
      '魔術判定ダイス',
      '魔術判定',
      '呪歌判定ダイス',
      '呪歌判定',
      '錬金術判定ダイス',
      '錬金術判定',
    ]);
  });
});

describe('アリアンロッド2E の戦闘の欄', () => {
  it('命中、攻撃力、回避のダイス数と値、右手と左手の値', () => {
    expect(fieldsOf(layout(), '戦闘').map((field) => [field.label, field.value])).toEqual([
      ['命中ダイス', 2],
      ['命中', 5],
      ['攻撃ダイス', 2],
      ['攻撃力', 9],
      ['回避ダイス', 2],
      ['回避', 4],
      ['右手命中', 5],
      ['右手攻撃力', 9],
      ['左手命中', 3],
      ['左手攻撃力', 4],
    ]);
  });
});

describe('アリアンロッド2E のスキルの欄', () => {
  it('中の見出しはタイミングの見出し、項目はスキルごとの長文', () => {
    const skills = sectionOf(layout(), 'スキル');
    expect(skills.groups.map((group) => group.label)).toEqual([
      'パッシブ',
      'セットアップ',
      'メジャー',
      'DRの直後',
      'アイテム',
    ]);
    expect(skills.groups.find((group) => group.label === 'パッシブ')?.fields[0]).toEqual({
      label: 'トレーニング:筋力',
      kind: 'note',
      value:
        '≪トレーニング：筋力≫[取得元:一般]\n[SL:1][タイミング:パッシブ][判定:―]\n[対象:自身][射程:―]\n[コスト:―][使用条件:―]\n[効果]:【筋力基本値】に+1する（架空の効果）。',
    });
  });
});

describe('アリアンロッド2E のスキルの説明（仕様書「アリアンロッド2E のスキルの説明」「アリアンロッド2E のシートの値の扱い」「アリアンロッド2E のコマに載せる文字」「項目を並べた文の空の項目の省き方」）', () => {
  /**
   * スキルを 1 つだけにした架空のシートを読み、そのスキルの説明の文を作る。
   *
   * @param row スキルの行（`Name` などの項目名と値）
   * @returns スキルの説明の文
   */
  const descriptionOf = (row: Record<string, string>) => {
    const character = ar2eCharacterOf(sheetWith(withSkills(row)));
    return skillDescriptionOf(character.skills[0]);
  };

  it('ゆとシートのスキルの表と同じ並び', () => {
    expect(
      descriptionOf({
        Name: 'ヒール',
        Type: 'アコライト',
        Category: '魔術',
        Lv: '1',
        Timing: 'メジャー',
        Roll: '魔術判定',
        Target: '単体',
        Range: '20m',
        Cost: '4',
        Reqd: '―',
        Note: '《ヒール》を使う',
      })
    ).toBe(
      '≪ヒール≫[取得元:アコライト][分類:魔術]\n[SL:1][タイミング:メジャー][判定:魔術判定]\n[対象:単体][射程:20m]\n[コスト:4][使用条件:―]\n[効果]:《ヒール》を使う'
    );
  });

  it('空の項目と、中身が全部空の行は省く。コストが 0 か空なら「―」', () => {
    expect(descriptionOf({ Name: 'ガード', Cost: '0' })).toBe('≪ガード≫\n[コスト:―]');
    expect(descriptionOf({ Name: 'ガード' })).toBe('≪ガード≫\n[コスト:―]');
    expect(descriptionOf({ Name: 'ガード', Cost: '-' })).toBe('≪ガード≫\n[コスト:-]');
  });
});

describe('携行品・所持品、誓約、コネクション、プロフィールの欄（仕様書「アリアンロッド2E の携行品・所持品の欄」「アリアンロッド2E の誓約の欄」「アリアンロッド2E のコネクションの欄」「アリアンロッド2E のプロフィールの欄」）', () => {
  it('所持金（単位 G、最小値 0）と、携行品・所持品の内容（長文）', () => {
    const fields = fieldsOf(layout(), '携行品・所持品');
    expect(fields[0]).toEqual({ label: '所持金', kind: 'number', value: 1000, settings: { unit: 'G', min: 0 } });
    expect(fields[1].kind).toBe('note');
  });

  it('誓約は成長点と恩恵・束縛など、コネクションは関係と備考', () => {
    const sections = layout(
      withRows('geis', 'geisNum', [{ Name: '清貧', Cost: '5', Note: '所持金を持たない' }]),
      withRows('connection', 'connectionNum', [{ Name: 'ミナ', Relation: '友人' }])
    );
    expect(fieldsOf(sections, '誓約', '清貧')).toEqual([
      { label: '成長点', kind: 'number', value: 5 },
      { label: '恩恵・束縛など', kind: 'note', value: '所持金を持たない' },
    ]);
    expect(fieldsOf(sections, 'コネクション', 'ミナ')).toEqual([
      { label: '関係', kind: 'text', value: '友人' },
      { label: '備考', kind: 'text', value: '' },
    ]);
  });

  it('プロフィールの並びと種類', () => {
    expect(fieldsOf(layout(), 'プロフィール').map((field) => [field.label, field.kind])).toEqual([
      ['PL', 'text'],
      ['CL', 'number'],
      ['種族', 'text'],
      ['性別', 'text'],
      ['年齢', 'text'],
      ['メインクラス', 'text'],
      ['サポートクラス', 'text'],
      ['称号クラス', 'text'],
      ['所属ギルド', 'text'],
      ['容姿・経歴・その他メモ', 'note'],
      ['参照元', 'note'],
    ]);
  });
});

describe('アリアンロッド2E の欄の項目の設定（仕様書「アリアンロッド2E の欄の項目の設定」）', () => {
  /**
   * 欄の中の見出しの項目を、名前で探す。
   *
   * @param sections 欄の並び
   * @param path 欄の名前、中の見出しの名前、項目の名前
   * @returns 項目
   * @throws {Error} 欄か、中の見出しか、項目がないとき
   */
  const fieldAt = (sections: ImportedSection[], [section, group, label]: readonly string[]) => {
    const found = fieldsOf(sections, section, group).find((field) => field.label === label);
    if (!found) throw new Error(`項目がない: ${section}/${group}/${label}`);
    return found;
  };

  /** 仕様書の表の行ごとの、項目の道、種類（広げた欄の種類があれば、その種類）、設定 */
  const ABILITIES = ['筋力', '器用', '敏捷', '知力', '感知', '精神', '幸運'];
  const SPECIAL_CHECKS = [
    'トラップ探知',
    'トラップ解除',
    '危険感知',
    'エネミー識別',
    'アイテム鑑定',
    '魔術判定',
    '呪歌判定',
    '錬金術判定',
  ];
  const CHECK_DICE = [
    ...ABILITIES.map((name) => ['判定', '能力値判定', `${name}判定ダイス`]),
    ...SPECIAL_CHECKS.map((name) => ['判定', '特殊な判定', `${name}ダイス`]),
  ];
  const CHECK_MODIFIERS = [
    ...ABILITIES.map((name) => ['判定', '能力値判定', `${name}判定`]),
    ...SPECIAL_CHECKS.map((name) => ['判定', '特殊な判定', name]),
  ];
  const BATTLE_DICE = ['命中ダイス', '攻撃ダイス', '回避ダイス'].map((name) => ['戦闘', '基本', name]);
  const BATTLE_VALUES = ['命中', '攻撃力', '回避', '右手命中', '右手攻撃力', '左手命中', '左手攻撃力'].map((name) => [
    '戦闘',
    '基本',
    name,
  ]);
  const SKILLS = [
    ['スキル', 'パッシブ', 'トレーニング:筋力'],
    ['スキル', 'セットアップ', 'テストブースト'],
    ['スキル', 'メジャー', 'テストヒール'],
    ['スキル', 'メジャー', 'テストスラッシュ'],
    ['スキル', 'DRの直後', 'テストガード'],
    ['スキル', 'アイテム', 'テストアイテム'],
  ];
  const PROFILE_TEXTS = [
    'PL',
    '種族',
    '性別',
    '年齢',
    'メインクラス',
    'サポートクラス',
    '称号クラス',
    '所属ギルド',
  ].map((name) => ['プロフィール', '基本', name]);
  const ROWS: readonly (readonly [string, readonly (readonly string[])[], string, object | undefined])[] = [
    [
      'HP、MP',
      [
        ['リソース', '基本', 'HP'],
        ['リソース', '基本', 'MP'],
      ],
      'resource',
      { min: 0, changeEffect: true },
    ],
    ['フェイト', [['リソース', '基本', 'フェイト']], 'resource', { min: 0 }],
    ['フェイト使用上限', [['リソース', '基本', 'フェイト使用上限']], 'number', { min: 0 }],
    ['行動値', [['リソース', '基本', '行動値']], 'number', undefined],
    ['移動力', [['リソース', '基本', '移動力']], 'number', { unit: 'm', min: 0 }],
    [
      '物理防御力、魔法防御力',
      [
        ['リソース', '基本', '物理防御力'],
        ['リソース', '基本', '魔法防御力'],
      ],
      'number',
      { min: 0 },
    ],
    [
      '能力値の欄の項目',
      ABILITIES.flatMap((name) => [
        ['能力値', '基本', `${name}基本値`],
        ['能力値', '基本', name],
      ]),
      'number',
      undefined,
    ],
    ['判定と戦闘のダイス数', [...CHECK_DICE, ...BATTLE_DICE], 'number', { unit: 'D' }],
    ['判定と戦闘の固定値、右手と左手の値', [...CHECK_MODIFIERS, ...BATTLE_VALUES], 'number', undefined],
    ['スキルの説明', SKILLS, 'note', undefined],
    ['所持金', [['携行品・所持品', '基本', '所持金']], 'number', { unit: 'G', min: 0 }],
    ['携行品・所持品の内容', [['携行品・所持品', '基本', '携行品・所持品の内容']], 'note', undefined],
    ['誓約の成長点', [['誓約', '清貧', '成長点']], 'number', undefined],
    ['誓約の恩恵・束縛など', [['誓約', '清貧', '恩恵・束縛など']], 'note', undefined],
    [
      'コネクションの関係と備考',
      [
        ['コネクション', 'ミナ', '関係'],
        ['コネクション', 'ミナ', '備考'],
      ],
      'text',
      undefined,
    ],
    ['PL、種族、性別、年齢、クラス、所属ギルド', PROFILE_TEXTS, 'text', undefined],
    ['CL', [['プロフィール', '基本', 'CL']], 'number', { min: 1 }],
    ['容姿・経歴・その他メモ', [['プロフィール', '基本', '容姿・経歴・その他メモ']], 'note', undefined],
    ['参照元', [['プロフィール', '基本', '参照元']], 'note', undefined],
  ];

  /** 誓約とコネクションを 1 つずつ足した、架空のシートの欄 */
  const sectionsWithAll = () =>
    layout(
      withRows('geis', 'geisNum', [{ Name: '清貧', Cost: '5' }]),
      withRows('connection', 'connectionNum', [{ Name: 'ミナ' }])
    );

  it.each(ROWS)('%s の項目の種類と設定', (_, paths, kind, settings) => {
    const sections = sectionsWithAll();
    for (const path of paths) {
      const field = fieldAt(sections, path);
      expect(field.extendedType?.kind ?? field.kind, path.join('/')).toBe(kind);
      expect(field.settings, path.join('/')).toEqual(settings);
    }
  });

  it('仕様書の表の行を全部確かめ、欄の項目は、どれも表のどれかの行に当たる', () => {
    expect(ROWS.length).toBe(19);
    const fieldPaths = sectionsWithAll().flatMap((section) =>
      section.groups.flatMap((group) =>
        group.fields.map((field) => [section.label, group.label, field.label].join('/'))
      )
    );
    expect(sorted(ROWS.flatMap(([, paths]) => paths.map((path) => path.join('/'))))).toEqual(sorted(fieldPaths));
  });
});
