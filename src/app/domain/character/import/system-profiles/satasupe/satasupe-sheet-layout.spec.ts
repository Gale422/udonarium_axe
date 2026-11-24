// サタスペの欄の案の単体テスト。
// サタスペのキャラクターと物の置き場から、コマの見出し・項目・設定を作る処理を確かめる。
import { ImportedField, ImportedSection } from '@axe/domain/character/import/imported-character';
import { planBelongings } from '@axe/domain/character/import/system-profiles/satasupe/belonging-places';
import { weaponRowsOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-reference-names';
import { layoutSatasupeSheet } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-sheet-layout';
import { satasupeCharacterOf, satasupeSheet } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import { SheetChange, withValueAt } from '@axe/testing/sheet-import/sheet-changes';

/**
 * 架空のシートに変える道具をかけて、欄を作る。
 *
 * @param changes 変える道具
 * @returns 欄（作った順）
 */
const layout = (...changes: SheetChange[]): ImportedSection[] => {
  const character = satasupeCharacterOf(satasupeSheet(...changes));
  return layoutSatasupeSheet(character, planBelongings(character), weaponRowsOf(character.weapons));
};

/**
 * 名前の欄を取り出す。
 *
 * @param sections 欄の並び
 * @param label 欄の名前
 * @returns 欄
 * @throws {Error} 欄がないとき
 */
const sectionOf = (sections: readonly ImportedSection[], label: string): ImportedSection => {
  const found = sections.find((section) => section.label === label);
  if (!found) throw new Error(`欄がない: ${label}`);
  return found;
};

/**
 * 項目の名前と値を並べる。
 *
 * @param fields 項目
 * @returns 「名前=値」の並び
 */
const pairsOf = (fields: readonly ImportedField[]) => fields.map((field) => `${field.label}=${field.value}`);

describe('サタスペのコマの欄（仕様書「サタスペのコマの欄」）', () => {
  it('作る欄は、リソース、能力値、装備品、乗物、アジト、武器、カルマ、状態、プロフィール（並びは比べない）', () => {
    expect(
      layout()
        .map((section) => section.label)
        .sort()
    ).toEqual(['リソース', '能力値', '装備品', '乗物', 'アジト', '武器', 'カルマ', '状態', 'プロフィール'].sort());
  });

  it('乗物、武器、カルマがなければ、その欄を作らない', () => {
    const labels = layout(withValueAt('vehicles', []), withValueAt('weapons', []), withValueAt('karma', [])).map(
      (section) => section.label
    );
    expect([...labels].sort()).toEqual(['リソース', '能力値', '装備品', 'アジト', '状態', 'プロフィール'].sort());
  });

  it('決まった項目は、値がなくても作り、値を空にする', () => {
    const sections = layout(withValueAt('base', {}), withValueAt('cond', {}), withValueAt('home', {}));
    expect(pairsOf(sectionOf(sections, '能力値').groups[0].fields)).toEqual([
      '犯罪=',
      '生活=',
      '恋愛=',
      '教養=',
      '戦闘=',
    ]);
    expect(pairsOf(sectionOf(sections, 'アジト').groups[0].fields)).toEqual(['場所=', '快適度=', 'セキュリティ=']);
    expect(sectionOf(sections, 'プロフィール').groups[0].fields).toHaveLength(17);
  });
});

describe('サタスペのリソースの欄（仕様書「サタスペのリソースの欄」「サタスペの重傷の計算の欄」「サタスペの欄の項目の設定」）', () => {
  it('中の見出し「基本」に、肉体点・精神点・サイフのリソース、肉体重傷・精神重傷の計算、性業値の数値を置き、ポップアップ表示を付ける', () => {
    const [group] = sectionOf(layout(withValueAt('cond.body.value', '3')), 'リソース').groups;
    expect(group.label).toBe('基本');
    expect(group.settings).toEqual({ popup: true });
    expect(group.fields).toEqual([
      {
        label: '肉体点',
        value: 7,
        kind: 'number',
        extendedType: { kind: 'resource', max: 10 },
        settings: { min: 0, changeEffect: true },
      },
      {
        label: '精神点',
        value: 10,
        kind: 'number',
        extendedType: { kind: 'resource', max: 10 },
        settings: { min: 0, changeEffect: true },
      },
      { label: 'サイフ', value: 2, kind: 'number', extendedType: { kind: 'resource', max: 2 }, settings: { min: 0 } },
      {
        label: '肉体重傷',
        value: '',
        kind: 'number',
        extendedType: { kind: 'calc', formula: 'min(1,max(0,6-肉体点))' },
      },
      {
        label: '精神重傷',
        value: '',
        kind: 'number',
        extendedType: { kind: 'calc', formula: 'min(1,max(0,6-精神点))' },
      },
      { label: '性業値', value: 7, kind: 'number' },
    ]);
  });
});

describe('サタスペの能力値の欄（仕様書「サタスペの能力値の欄」）', () => {
  it('環境値・天分値・戦闘値の中の見出しに、ルールの名前の数値の項目を、判定の中の見出しに、いつも 1 のファンブル率を置く', () => {
    const { groups } = sectionOf(layout(), '能力値');
    expect(groups.map((group) => [group.label, pairsOf(group.fields)])).toEqual([
      ['環境値', ['犯罪=3', '生活=2', '恋愛=1', '教養=4', '戦闘=2']],
      ['天分値', ['肉体=4', '精神=3']],
      ['戦闘値', ['反応力=5', '攻撃力=4', '破壊力=2', '戦闘力=8']],
      ['判定', ['ファンブル率=1']],
    ]);
    expect(groups.flatMap((group) => group.fields).every((field) => field.kind === 'number')).toBe(true);
  });
});

describe('サタスペの装備品の欄と持ち物の枠の値（仕様書「サタスペの装備品の欄」「サタスペの持ち物の枠」「サタスペの持ち物の枠の値」）', () => {
  it('中の見出し「身に着けている」に、装備限界（単位「枠」）と、装備限界の数の「アイテム」の枠を置く', () => {
    const [group] = sectionOf(layout(), '装備品').groups;
    expect(group.label).toBe('身に着けている');
    expect(group.fields[0]).toEqual({ label: '装備限界', value: 7, kind: 'number', settings: { unit: '枠' } });
    expect(pairsOf(group.fields.slice(1))).toEqual([
      'アイテム=架空の拳銃',
      'アイテム=架空のバット',
      'アイテム=架空の携帯電話',
      'アイテム=架空のスクーター',
      'アイテム=',
      'アイテム=',
      'アイテム=',
    ]);
    expect(group.fields.slice(1).every((field) => field.kind === 'text')).toBe(true);
  });

  it.each([
    ['武器', 'weapons', { name: ' 架空の銃\n改 ', aim: '7', notes: '必殺12' }, ' 架空の銃\n改 '],
    ['一般装備', 'outfits', { name: 'ＡＢＣ', use: '装備', effect: '架空の効果', notes: '架空の機能' }, 'ＡＢＣ'],
    ['名称のない一般装備', 'outfits', { use: '装備', notes: '架空の機能' }, ''],
  ])('%s の枠の値は、名称（書かれたまま）だけ', (_case, table, row, expected) => {
    const [group] = sectionOf(
      layout(
        withValueAt('weapons', []),
        withValueAt('outfits', []),
        withValueAt('vehicles', []),
        withValueAt(table, [row])
      ),
      '装備品'
    ).groups;
    expect(group.fields[1]).toEqual({ label: 'アイテム', value: expected, kind: 'text' });
  });
});

describe('サタスペの乗物の欄（仕様書「サタスペの乗物の欄」「サタスペのシートのデータから作る見出しの名前」）', () => {
  it('乗物ごとに、名称の中の見出しを作り、その中の見出し「基本」にスピード・車体・荷物・特殊機能を、「荷物」に荷物の数の枠を置く', () => {
    const { groups } = sectionOf(layout(), '乗物');
    expect(groups).toHaveLength(1);
    expect(groups[0].label).toBe('架空のスクーター');
    expect(groups[0].fields).toEqual([]);
    expect(groups[0].groups?.map((group) => [group.label, pairsOf(group.fields)])).toEqual([
      ['基本', ['スピード=3', '車体=1', '荷物=2', '特殊機能=身軽']],
      ['荷物', ['アイテム=架空の寝袋', 'アイテム=']],
    ]);
  });

  it('見出しの名前は、全角も空も、書かれたまま', () => {
    const { groups } = sectionOf(
      layout(
        withValueAt('vehicles', [
          { name: 'ＡＢＣ号', burden: '1' },
          { name: null, speed: '2' },
        ])
      ),
      '乗物'
    );
    expect(groups.map((group) => group.label)).toEqual(['ＡＢＣ号', '']);
  });
});

describe('サタスペのアジトの欄（仕様書「サタスペのアジトの欄」）', () => {
  it('中の見出し「基本」に場所・快適度・セキュリティを、「置いてある物」に 10 の枠を置く', () => {
    const { groups } = sectionOf(layout(), 'アジト');
    expect(groups[0].label).toBe('基本');
    expect(groups[0].fields).toEqual([
      { label: '場所', value: '架空の倉庫街', kind: 'text' },
      { label: '快適度', value: 10, kind: 'number' },
      { label: 'セキュリティ', value: '3', kind: 'text' },
    ]);
    expect(groups[1].label).toBe('置いてある物');
    expect(pairsOf(groups[1].fields)).toEqual([
      'アイテム=架空の猟銃',
      'アイテム=架空の金庫',
      ...Array.from({ length: 8 }, () => 'アイテム='),
    ]);
  });
});

describe('サタスペの武器の欄（仕様書「サタスペの武器の欄」「サタスペのシートのデータから作る見出しの名前」）', () => {
  it('表で見せる欄に、置き場所によらず全部の武器を、行の名前の行と、命中・ダメージ・射程・必殺・特殊機能の列で並べる', () => {
    const section = sectionOf(layout(), '武器');
    expect(section.settings).toEqual({ table: true });
    expect(section.groups.map((group) => [group.label, pairsOf(group.fields)])).toEqual([
      ['架空の拳銃', ['命中=7', 'ダメージ=+5', '射程=射撃', '必殺=12', '特殊機能=暗器、必殺12']],
      ['架空のバット', ['命中=8', 'ダメージ=+{破壊力}+1', '射程=格闘', '必殺=', '特殊機能=']],
      ['架空の猟銃', ['命中=9', 'ダメージ=+6', '射程=射撃', '必殺=', '特殊機能=']],
    ]);
    expect(section.groups[0].fields.map((field) => field.kind)).toEqual(['text', 'text', 'text', 'number', 'text']);
  });

  it('行は武器の表の行（値の同じ武器は 1 行、値の違う同じ名前には番号、全角は半角）で、持ち物の枠は書かれた名称のまま', () => {
    const sections = layout(
      withValueAt('weapons', [
        { name: 'トカレフ', aim: '7' },
        { place: 'アジト', name: 'トカレフ', aim: '7' },
        { place: 'アジト', name: 'トカレフ', aim: '8' },
        { name: 'ＡＫ', aim: '9' },
      ])
    );
    expect(sectionOf(sections, '武器').groups.map((group) => [group.label, group.fields[0].value])).toEqual([
      ['トカレフ', '7'],
      ['トカレフ(2)', '8'],
      ['AK', '9'],
    ]);
    expect(pairsOf(sectionOf(sections, '装備品').groups[0].fields).slice(1, 3)).toEqual([
      'アイテム=トカレフ',
      'アイテム=ＡＫ',
    ]);
    expect(pairsOf(sectionOf(sections, 'アジト').groups[1].fields).slice(0, 2)).toEqual([
      'アイテム=トカレフ',
      'アイテム=トカレフ',
    ]);
  });

  it.each([
    ['命中は、前後の空白（全角の空白も）を除き、全角は直さない', { aim: '　７ ' }, '命中', '７'],
    ['射程は、書かれたまま', { range: ' 射撃 ' }, '射程', ' 射撃 '],
    ['特殊機能は、書かれたまま', { notes: ' 爆発3, マヒ2\n両手 ' }, '特殊機能', ' 爆発3, マヒ2\n両手 '],
    ['ダメージは、ダメージの式', { damage: '５' }, 'ダメージ', '+5'],
    ['ダメージが前後の空白を除いて空なら、空', { damage: '　' }, 'ダメージ', ''],
    ['必殺は、特殊機能から読んだ必殺値', { notes: '超遠、必殺10、両手' }, '必殺', 10],
    ['必殺値がなければ、必殺は空', { notes: '両手' }, '必殺', ''],
  ])('%s', (_case, row, column, expected) => {
    const section = sectionOf(layout(withValueAt('weapons', [{ name: 'a', ...row }])), '武器');
    expect(section.groups[0].fields.find((field) => field.label === column)?.value).toBe(expected);
  });
});

describe('サタスペのカルマの欄と異能と代償の書き方（仕様書「サタスペのカルマの欄」「サタスペの異能と代償の書き方」「項目を並べた文の空の項目の省き方」）', () => {
  it('カルマごとに、カルマ名の中の見出しに、異能と代償の長文を置く', () => {
    const { groups } = sectionOf(layout(), 'カルマ');
    expect(groups).toEqual([
      {
        label: '架空のカルマ',
        fields: [
          { label: '異能', value: '架空の異能\n使用:常駐 対象:自分 判定:なし\n効果:架空の異能の効果', kind: 'note' },
          { label: '代償', value: '架空の代償\n使用:常駐 対象:自分\n効果:架空の代償の効果', kind: 'note' },
        ],
      },
    ]);
  });

  it.each([
    ['名前だけ', { name: '架空の異能' }, '架空の異能'],
    ['名前がなく使用と効果', { use: '補助', effect: '架空の効果' }, '使用:補助\n効果:架空の効果'],
    ['中身が全部空', {}, ''],
  ])('空の項目は名前ごと省き、中身が全部空の行も省く（%s）', (_case, talent, expected) => {
    const { groups } = sectionOf(layout(withValueAt('karma', [{ name: '架空のカルマ', talent, price: {} }])), 'カルマ');
    expect(groups[0].fields[0].value).toBe(expected);
  });

  it('カルマ名が空でも、空の名前の見出しで作る', () => {
    const { groups } = sectionOf(
      layout(withValueAt('karma', [{ name: null, talent: { name: '架空の異能' } }])),
      'カルマ'
    );
    expect(groups.map((group) => group.label)).toEqual(['']);
  });
});

describe('サタスペの状態の欄（仕様書「サタスペの状態の欄」）', () => {
  it('中の見出し「基本」に、トラウマ・中毒・トリコ・SAN・クトゥルフ神話知識のテキストを置く', () => {
    const [group] = sectionOf(layout(), '状態').groups;
    expect(group.label).toBe('基本');
    expect(pairsOf(group.fields)).toEqual(['トラウマ=', '中毒=架空の嗜好品', 'トリコ=', 'SAN=', 'クトゥルフ神話知識=']);
    expect(group.fields.every((field) => field.kind === 'text')).toBe(true);
  });
});

describe('サタスペのプロフィールの欄（仕様書「サタスペのプロフィールの欄」）', () => {
  it('中の見出し「基本」に、作成画面の名前の項目を並べ、趣味は「、」でつなぎ、メモは長文にする', () => {
    const [group] = sectionOf(layout(), 'プロフィール').groups;
    expect(group.label).toBe('基本');
    expect(pairsOf(group.fields)).toEqual([
      'カナ=かくうのはこびや',
      'プレイヤー=架空のプレイヤー',
      'チーム=架空のチーム',
      '表の顔=架空の表の顔',
      '盟約=架空の盟約',
      '階級=架空の階級',
      '故郷=架空の島',
      '性別=女',
      '年齢=20',
      '外見=架空の外見',
      '好きなもの=架空の好きなもの',
      '嫌いなもの=架空の嫌いなもの',
      '好みのタイプ=架空の好みのタイプ',
      '好きな映画=架空の映画',
      '言語=日本語',
      '趣味=アブノーマル、ハプニング',
      'メモ=架空のメモ1行目\n架空のメモ2行目',
    ]);
    expect(group.fields.map((field) => field.kind)).toEqual([...Array.from({ length: 16 }, () => 'text'), 'note']);
  });
});
