// 倉庫のサタスペの読み手の単体テスト。
// 倉庫の記録から、値を記録が返したまま読み、表の全部の行を読み、趣味の番号を趣味の表で名前にし、
// シートのアドレスを取ってきたアドレスの鍵から作る処理を確かめる。
import { AppspotRecord } from '@axe/domain/character/import/appspot-record';
import { readAppspotSatasupeCharacter } from '@axe/domain/character/import/system-profiles/appspot-satasupe/appspot-satasupe-reader';
import { SatasupeCharacter } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import { satasupeSheet } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import { SheetChange, sheetFrom, withValueAt } from '@axe/testing/sheet-import/sheet-changes';

/** 書かれたまま読むかを見る値。前後の空白と、全角の数字と、改行を持つ */
const RAW_VALUE = ' ０７\n試しの値　';

/** 架空の鍵 test0001 のデータのアドレス */
const DATA_URL = 'https://character-sheets.appspot.com/satasupe/display?ajax=1&base64Image=1&key=test0001';

/** システム名が dx3 の、架空の鍵 test0001 のデータのアドレス */
const DX3_DATA_URL = 'https://character-sheets.appspot.com/dx3/display?ajax=1&base64Image=1&key=test0001';

/** 架空の鍵 test0001 のシートのアドレス */
const SHEET_URL = 'https://character-sheets.appspot.com/satasupe/edit.html?key=test0001';

/** 符号にした文字を含む架空の鍵 a/b のデータのアドレス */
const ENCODED_KEY_URL = 'https://character-sheets.appspot.com/satasupe/display?ajax=1&base64Image=1&key=a%2Fb';

/** 架空の鍵 a/b のシートのアドレス。鍵は符号にして書く */
const ENCODED_KEY_SHEET_URL = 'https://character-sheets.appspot.com/satasupe/edit.html?key=a%2Fb';

/** 1 つの値の項目。シートの言葉と、倉庫のデータの項目の道筋と、読んだキャラクターの値の名前 */
const SINGLE_VALUE_ITEMS: readonly (readonly [string, string, string])[] = [
  ['犯罪', 'base.abl.crime.value', 'environments.crime'],
  ['生活', 'base.abl.life.value', 'environments.life'],
  ['恋愛', 'base.abl.love.value', 'environments.love'],
  ['教養', 'base.abl.culture.value', 'environments.culture'],
  ['戦闘', 'base.abl.combat.value', 'environments.combat'],
  ['肉体', 'base.gift.body.value', 'gifts.body'],
  ['精神', 'base.gift.mind.value', 'gifts.mind'],
  ['戦闘力', 'base.power.total.value', 'powers.total'],
  ['反応力', 'base.power.initiative', 'powers.initiative'],
  ['攻撃力', 'base.power.attack', 'powers.attack'],
  ['破壊力', 'base.power.destroy', 'powers.destroy'],
  ['性業値', 'base.emotion', 'emotion'],
  ['トラウマ', 'cond.trauma.value', 'conditions.trauma'],
  ['中毒', 'cond.addiction.value', 'conditions.addiction'],
  ['トリコ', 'cond.prisoner.value', 'conditions.prisoner'],
  ['SAN', 'cond.san.value', 'conditions.san'],
  ['クトゥルフ神話知識', 'cond.cthulhu.value', 'conditions.cthulhu'],
  ['場所', 'home.place', 'hideout.place'],
  ['快適度', 'home.comfortable', 'hideout.comfort'],
  ['セキュリティ', 'home.security', 'hideout.security'],
  ['装備限界', 'outfitstotal.limit', 'equipmentLimit'],
  ['カナ', 'base.nameKana', 'profile.kana'],
  ['プレイヤー', 'base.player', 'profile.player'],
  ['チーム', 'base.team', 'profile.team'],
  ['表の顔', 'base.surface', 'profile.surface'],
  ['盟約', 'base.alliance', 'profile.alliance'],
  ['階級', 'base.hierarchy', 'profile.hierarchy'],
  ['故郷', 'base.homeland', 'profile.homeland'],
  ['性別', 'base.sex', 'profile.sex'],
  ['年齢', 'base.age', 'profile.age'],
  ['外見', 'base.style', 'profile.style'],
  ['好', 'base.likes', 'profile.likes'],
  ['嫌', 'base.dislikes', 'profile.dislikes'],
  ['好みのタイプ', 'base.favorites', 'profile.favorites'],
  ['好きな映画', 'base.movie', 'profile.movie'],
  ['言語', 'base.langueges', 'profile.languages'],
  ['メモ', 'base.memo', 'profile.memo'],
];

/**
 * 1 つの値の項目ごとに、その項目だけに書かれたまま読むかを見る値を書いた組。
 * 名前と、土台のシートを読んだ時と違う、読んだキャラクターの値の名前と値の組と、項目の道筋と書く値
 */
const SINGLE_VALUE_CASES = SINGLE_VALUE_ITEMS.map(([word, path, field]) => ({
  name: `「${word}」を ${field} に`,
  expected: { [field]: RAW_VALUE },
  params: [path, RAW_VALUE] as const,
}));

/** 表でない値を全部空の文字にした、読んだキャラクターの値の名前と値の組。シートのアドレスも含む */
const BLANK_SINGLE_VALUES = Object.fromEntries(
  [...SINGLE_VALUE_ITEMS.map(([, , field]) => field), 'sheetUrl'].map((field) => [field, ''])
);

/** 倉庫のデータの表の道筋 */
type TablePath = 'weapons' | 'outfits' | 'vehicles' | 'karma';

/** 倉庫のデータの表の道筋ごとの、読んだキャラクターの表 */
const TABLE_OF: Readonly<Record<TablePath, (character: SatasupeCharacter) => readonly object[]>> = {
  weapons: (character) => character.weapons,
  outfits: (character) => character.outfits,
  vehicles: (character) => character.vehicles,
  karma: (character) => character.karmas,
};

/** 表の行の項目。倉庫のデータの表の道筋と、行の項目の道筋と、読んだ行の値の名前 */
type RowItem = readonly [TablePath, string, string];

/** 武器と一般装備と乗物の表の行の項目 */
const BELONGING_ROW_ITEMS: readonly RowItem[] = [
  ['weapons', 'place', 'storage'],
  ['weapons', 'name', 'name'],
  ['weapons', 'aim', 'accuracy'],
  ['weapons', 'damage', 'damage'],
  ['weapons', 'range', 'range'],
  ['weapons', 'notes', 'notes'],
  ['outfits', 'place', 'storage'],
  ['outfits', 'name', 'name'],
  ['vehicles', 'name', 'name'],
  ['vehicles', 'speed', 'speed'],
  ['vehicles', 'frame', 'frame'],
  ['vehicles', 'burden', 'burden'],
  ['vehicles', 'notes', 'notes'],
];

/** カルマの表の行の項目 */
const KARMA_ROW_ITEMS: readonly RowItem[] = [
  ['karma', 'name', 'name'],
  ['karma', 'talent.name', 'talent.name'],
  ['karma', 'talent.use', 'talent.use'],
  ['karma', 'talent.target', 'talent.target'],
  ['karma', 'talent.judge', 'talent.check'],
  ['karma', 'talent.effect', 'talent.effect'],
  ['karma', 'price.name', 'price.name'],
  ['karma', 'price.use', 'price.use'],
  ['karma', 'price.target', 'price.target'],
  ['karma', 'price.judge', 'price.check'],
  ['karma', 'price.effect', 'price.effect'],
];

/** 習得した趣味の表の組。読んだ趣味の並びと、表の行の趣味の番号の並び（倉庫のデータの順） */
type LearnedCase = {
  expected: readonly string[];
  params: readonly string[];
};

/** 趣味の表の全部のマス。趣味の名前（倉庫の作成画面の表と同じ）と、倉庫の趣味の番号 */
const HOBBY_TABLE_CASES: readonly LearnedCase[] = [
  { expected: ['イベント'], params: ['hobby.1_1'] },
  { expected: ['アブノーマル'], params: ['hobby.1_2'] },
  { expected: ['カワイイ'], params: ['hobby.1_3'] },
  { expected: ['トンデモ'], params: ['hobby.1_4'] },
  { expected: ['マニア'], params: ['hobby.1_5'] },
  { expected: ['ヲタク'], params: ['hobby.1_6'] },
  { expected: ['音楽'], params: ['hobby.2_1'] },
  { expected: ['好きなタグ'], params: ['hobby.2_2'] },
  { expected: ['トレンド'], params: ['hobby.2_3'] },
  { expected: ['読書'], params: ['hobby.2_4'] },
  { expected: ['パフォーマンス'], params: ['hobby.2_5'] },
  { expected: ['美術'], params: ['hobby.2_6'] },
  { expected: ['アラサガシ'], params: ['hobby.3_1'] },
  { expected: ['おせっかい'], params: ['hobby.3_2'] },
  { expected: ['好きなタグ'], params: ['hobby.3_3'] },
  { expected: ['家事'], params: ['hobby.3_4'] },
  { expected: ['ガリ勉'], params: ['hobby.3_5'] },
  { expected: ['健康'], params: ['hobby.3_6'] },
  { expected: ['アウトドア'], params: ['hobby.4_1'] },
  { expected: ['工作'], params: ['hobby.4_2'] },
  { expected: ['スポーツ'], params: ['hobby.4_3'] },
  { expected: ['同一のタグ'], params: ['hobby.4_4'] },
  { expected: ['ハイソ'], params: ['hobby.4_5'] },
  { expected: ['旅行'], params: ['hobby.4_6'] },
  { expected: ['育成'], params: ['hobby.5_1'] },
  { expected: ['サビシガリヤ'], params: ['hobby.5_2'] },
  { expected: ['ヒマツブシ'], params: ['hobby.5_3'] },
  { expected: ['宗教'], params: ['hobby.5_4'] },
  { expected: ['同一のタグ'], params: ['hobby.5_5'] },
  { expected: ['ワビサビ'], params: ['hobby.5_6'] },
  { expected: ['アダルト'], params: ['hobby.6_1'] },
  { expected: ['飲食'], params: ['hobby.6_2'] },
  { expected: ['ギャンブル'], params: ['hobby.6_3'] },
  { expected: ['ゴシップ'], params: ['hobby.6_4'] },
  { expected: ['ファッション'], params: ['hobby.6_5'] },
  { expected: ['ハプニング'], params: ['hobby.6_6'] },
];

/** 趣味の表の全部のマスを逆の順に並べたもの。表の順でなく、倉庫のデータの順に読むかを見るため */
const REVERSED_HOBBY_TABLE_CASES = [...HOBBY_TABLE_CASES].reverse();

/** シートのアドレスの組。名前と、シートのアドレスと、取ってきたアドレス */
type SheetUrlCase = {
  name: string;
  expected: string;
  params: readonly [fetchedUrl: string | undefined];
};

/**
 * 架空のシートに変える道具をかけて、取ってきたアドレスなしで、サタスペのキャラクターに読む。
 *
 * @param changes 変える道具（かける順）
 * @returns サタスペのキャラクター
 */
const read = (...changes: SheetChange[]): SatasupeCharacter =>
  readAppspotSatasupeCharacter(new AppspotRecord(satasupeSheet(...changes)));

/**
 * 架空のシートの土台を、取ってきたアドレスと一緒に、サタスペのキャラクターに読む。
 *
 * @param fetchedUrl 取ってきたアドレス。ないときは undefined
 * @returns サタスペのキャラクター
 */
const readFetchedFrom = (fetchedUrl: string | undefined): SatasupeCharacter =>
  readAppspotSatasupeCharacter(new AppspotRecord(satasupeSheet(), fetchedUrl));

/**
 * 習得した趣味の表を、渡した趣味の番号の行だけにする道具を作る。行の判定値は null にする。
 *
 * @param ids 趣味の番号（行の順）
 * @returns シートのデータを変える道具
 */
function withLearned(...ids: string[]): SheetChange {
  return withValueAt(
    'learned',
    ids.map((id) => ({ id, judge: null }))
  );
}

/**
 * キャラクターか表の行の、配列でない値を、点で区切った値の名前と値の組にする。入れ子のオブジェクトはたどり、配列は読まない。
 *
 * @param value キャラクターか表の行
 * @param prefix 値の名前の頭に付ける道筋
 * @returns 値の名前と値の組
 */
function leafValuesOf(value: object, prefix = ''): Record<string, unknown> {
  const leaves: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    const name = `${prefix}${key}`;
    if (Array.isArray(child)) continue;
    if (child !== null && typeof child === 'object') {
      Object.assign(leaves, leafValuesOf(child, `${name}.`));
    } else {
      leaves[name] = child;
    }
  }
  return leaves;
}

/**
 * 架空のシートに変える道具をかけて読み、土台のシートを読んだ時と違う、キャラクターの配列でない値を、値の名前と値の組にする。
 * 土台のシートを読んだ時にだけある値は、値を undefined にして入れる。
 *
 * @param changes 変える道具（かける順）
 * @returns 土台のシートを読んだ時と違う値の名前と値の組
 */
function changedLeafValuesOf(...changes: SheetChange[]): Record<string, unknown> {
  const base = leafValuesOf(read());
  const changed = leafValuesOf(read(...changes));
  const differences: Record<string, unknown> = {};
  for (const name of new Set([...Object.keys(base), ...Object.keys(changed)])) {
    if (base[name] !== changed[name]) differences[name] = changed[name];
  }
  return differences;
}

/**
 * 架空のシートの表を、渡した行だけにして読み、その表の読んだ行を、値の名前と値の組にする。
 *
 * @param table 倉庫のデータの表の道筋
 * @param rows 表の行（倉庫のデータの形）
 * @returns 読んだ行の値の名前と値の組（表の順）
 */
const rowValuesOf = (table: TablePath, rows: readonly unknown[]): Record<string, unknown>[] =>
  TABLE_OF[table](read(withValueAt(table, rows))).map((row) => leafValuesOf(row));

/**
 * 表の読んだ行の値を、全部空の文字にした組を作る。
 *
 * @param items 表の行の項目
 * @param table 倉庫のデータの表の道筋
 * @returns 読んだ行の値の名前と空の文字の組
 */
const blankRowValuesOf = (items: readonly RowItem[], table: TablePath): Record<string, string> =>
  Object.fromEntries(items.filter(([path]) => path === table).map(([, , field]) => [field, '']));

/**
 * 表の行の項目ごとに、その項目だけに書かれたまま読むかを見る値を書いた、1 行の表の組を作る。
 *
 * @param items 表の行の項目
 * @returns 名前と、読んだ行の値の名前と値の組の並びと、倉庫のデータの表の道筋と表の行の組の並び
 */
const rowCasesOf = (items: readonly RowItem[]) =>
  items.map(([table, item, field]) => ({
    name: `${item} を ${field} に`,
    expected: [{ ...blankRowValuesOf(items, table), [field]: RAW_VALUE }],
    params: [table, [sheetFrom({}, withValueAt(item, RAW_VALUE))]] as const,
  }));

describe('キャラクターシートのゲームデータ（サタスペの仕様書「リソースのセクション」「能力値のセクション」「装備品のセクション」「アジトのセクション」「状態のセクション」「プロフィールのセクション」）', () => {
  it('土台のシートの値を、書かれたまま読む', () => {
    const character = read();
    expect(character.environments).toEqual({ crime: '3', life: '2', love: '1', culture: '4', combat: '2' });
    expect(character.gifts).toEqual({ body: '4', mind: '3' });
    expect(character.powers).toEqual({ initiative: '5', attack: '4', destroy: '2', total: '8' });
    expect(character.emotion).toBe('7');
    expect(character.conditions).toEqual({ trauma: '', addiction: '架空の嗜好品', prisoner: '', san: '', cthulhu: '' });
    expect(character.hideout).toEqual({ place: '架空の倉庫街', comfort: '10', security: '3' });
    expect(character.equipmentLimit).toBe('7');
    expect(character.profile).toEqual({
      kana: 'かくうのはこびや',
      player: '架空のプレイヤー',
      team: '架空のチーム',
      surface: '架空の表の顔',
      alliance: '架空の盟約',
      hierarchy: '架空の階級',
      homeland: '架空の島',
      sex: '女',
      age: '20',
      style: '架空の外見',
      likes: '架空の好きなもの',
      dislikes: '架空の嫌いなもの',
      favorites: '架空の好みのタイプ',
      movie: '架空の映画',
      languages: '日本語',
      memo: '架空のメモ1行目\n架空のメモ2行目',
    });
  });

  it.each(SINGLE_VALUE_CASES)(
    '項目 $params.0 のシートの$name、書かれたまま読み、ほかの値は変えない（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = changedLeafValuesOf(withValueAt(...params));
      expect(actual).toStrictEqual(expected);
    }
  );

  it('読んだキャラクターの表でない値は、当てた 1 つの値の項目の全部と、シートのアドレスだけ', () => {
    expect(new Set(Object.keys(leafValuesOf(read())))).toEqual(new Set(Object.keys(BLANK_SINGLE_VALUES)));
  });
});

describe('持ち物の枠（サタスペの仕様書「持ち物の枠」「乗物のセクション」「武器のセクション」）', () => {
  it('土台のシートの武器と一般装備と乗物の表の全部の行を、全部の値が null の行も飛ばさずに、シートの順に書かれたまま読む', () => {
    const character = read();
    expect(character.weapons).toEqual([
      { storage: '', name: '架空の拳銃', accuracy: '7', damage: '+5', range: '射撃', notes: '暗器、必殺12' },
      { storage: '', name: '架空のバット', accuracy: '8', damage: '+〔破壊力〕+1', range: '格闘', notes: '' },
      { storage: 'アジト', name: '架空の猟銃', accuracy: '9', damage: '6', range: '射撃', notes: '' },
      { storage: '', name: '', accuracy: '', damage: '', range: '', notes: '' },
    ]);
    expect(character.outfits).toEqual([
      { storage: '', name: '架空の携帯電話' },
      { storage: '乗物', name: '架空の寝袋' },
      { storage: 'アジト', name: '架空の金庫' },
      { storage: '', name: '' },
    ]);
    expect(character.vehicles).toEqual([
      { name: '架空のスクーター', speed: '3', frame: '1', burden: '2', notes: '身軽' },
      { name: '', speed: '', frame: '', burden: '', notes: '' },
    ]);
  });

  it.each(rowCasesOf(BELONGING_ROW_ITEMS))(
    '表 $params.0 の行の項目 $name、書かれたまま読み、ほかの値は空の文字にする（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = rowValuesOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('カルマのセクション（サタスペの仕様書「カルマのセクション」）', () => {
  it('土台のシートのカルマの表の全部の行を、全部の値が null の行も飛ばさずに、シートの順に書かれたまま読む', () => {
    expect(read().karmas).toEqual([
      {
        name: '架空のカルマ',
        talent: { name: '架空の異能', use: '常駐', target: '自分', check: 'なし', effect: '架空の異能の効果' },
        price: { name: '架空の代償', use: '常駐', target: '自分', check: '', effect: '架空の代償の効果' },
      },
      {
        name: '',
        talent: { name: '', use: '', target: '', check: '', effect: '' },
        price: { name: '', use: '', target: '', check: '', effect: '' },
      },
    ]);
  });

  it.each(rowCasesOf(KARMA_ROW_ITEMS))(
    '表 $params.0 の行の項目 $name、書かれたまま読み、ほかの値は空の文字にする（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = rowValuesOf(...params);
      expect(actual).toEqual(expected);
    }
  );
});

describe('プロフィールのセクション（サタスペの仕様書「プロフィールのセクション」）', () => {
  it('趣味の表の全部のマス（6×6 の 36）を、重ねずに当てる', () => {
    expect(new Set(HOBBY_TABLE_CASES.flatMap(({ params }) => params)).size).toBe(36);
  });

  it.each(HOBBY_TABLE_CASES)('趣味の表の番号 $params の趣味は $expected（代表的な値）', ({ expected, params }) => {
    const actual = read(withLearned(...params)).hobbies;
    expect(actual).toEqual(expected);
  });

  it.each<LearnedCase>([
    {
      expected: [],
      params: [],
    },
  ])('習得した趣味の番号の並び $params の趣味は $expected（境界値）', ({ expected, params }) => {
    const actual = read(withLearned(...params)).hobbies;
    expect(actual).toEqual(expected);
  });

  it.each([
    {
      name: '習得した趣味の表に、趣味の表の全部の番号を逆の順に並べたシート',
      expected: REVERSED_HOBBY_TABLE_CASES.flatMap(({ expected }) => expected),
      params: REVERSED_HOBBY_TABLE_CASES.flatMap(({ params }) => params),
    },
  ])('$name の趣味は、倉庫のデータの順に、行ごとの名前を持つ（間違えやすいケース）', ({ expected, params }) => {
    const actual = read(withLearned(...params)).hobbies;
    expect(actual).toEqual(expected);
  });

  it.each<LearnedCase>([
    // 「分野は 1〜6」を破る（下の端のすぐ外）
    { expected: [''], params: ['hobby.0_1'] },
    // 「分野は 1〜6」を破る（上の端のすぐ外）
    { expected: [''], params: ['hobby.7_1'] },
    // 「目は 1〜6」を破る（下の端のすぐ外）
    { expected: [''], params: ['hobby.1_0'] },
    // 「目は 1〜6」を破る（上の端のすぐ外）
    { expected: [''], params: ['hobby.1_7'] },
    // 「hobby.<分野>_<目> の形」を破る（後ろに余分な空白）
    { expected: [''], params: ['hobby.1_2 '] },
    // 「hobby.<分野>_<目> の形」を破る（番号の形でない文字）
    { expected: [''], params: ['試し'] },
  ])('表にない趣味の番号 $params の趣味は $expected（エラーケース）', ({ expected, params }) => {
    const actual = read(withLearned(...params)).hobbies;
    expect(actual).toEqual(expected);
  });

  it('土台のシートの趣味は、番号が空の 1 行目を空の文字にして、倉庫のデータの順に読む', () => {
    expect(read().hobbies).toEqual(['', 'アブノーマル', 'ハプニング']);
  });
});

describe('基本の項目（サタスペの仕様書「基本の項目」）', () => {
  it.each<SheetUrlCase>([
    {
      name: 'サタスペのデータのアドレスから取ってきた',
      expected: SHEET_URL,
      params: [DATA_URL],
    },
  ])('$name、シートのアドレスは「$expected」（代表的な値）', ({ expected, params }) => {
    const actual = readFetchedFrom(...params).sheetUrl;
    expect(actual).toBe(expected);
  });

  it.each<SheetUrlCase>([
    {
      name: '取ってきたアドレスがない',
      expected: '',
      params: [undefined],
    },
  ])('$name、シートのアドレスは「$expected」（境界値）', ({ expected, params }) => {
    const actual = readFetchedFrom(...params).sheetUrl;
    expect(actual).toBe(expected);
  });

  it.each<SheetUrlCase>([
    {
      name: 'システム名が dx3 のデータのアドレスから取ってきた',
      expected: SHEET_URL,
      params: [DX3_DATA_URL],
    },
    {
      name: '符号にした文字を含む鍵 a/b のアドレスから取ってきた',
      expected: ENCODED_KEY_SHEET_URL,
      params: [ENCODED_KEY_URL],
    },
  ])('$name、シートのアドレスは「$expected」（間違えやすいケース）', ({ expected, params }) => {
    const actual = readFetchedFrom(...params).sheetUrl;
    expect(actual).toBe(expected);
  });
});
