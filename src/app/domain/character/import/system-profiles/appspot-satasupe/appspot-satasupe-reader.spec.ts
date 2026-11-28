// 倉庫のサタスペの読み手の単体テスト。
// 倉庫の記録を、サタスペのキャラクターに読み替える処理を確かめる。
import { AppspotRecord } from '@axe/domain/character/import/appspot-record';
import { readAppspotSatasupeCharacter } from '@axe/domain/character/import/system-profiles/appspot-satasupe/appspot-satasupe-reader';
import { SatasupeCharacter } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import { satasupeSheet } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import { SheetChange, withoutValueAt, withValueAt } from '@axe/testing/sheet-import/sheet-changes';

/**
 * 架空のシートに変える道具をかけて、サタスペのキャラクターに読み替える。
 *
 * @param changes 変える道具
 * @returns サタスペのキャラクター
 */
const read = (...changes: SheetChange[]): SatasupeCharacter =>
  readAppspotSatasupeCharacter(new AppspotRecord(satasupeSheet(...changes)));

describe('倉庫のサタスペの値の読み替えの表（仕様書「倉庫のサタスペの値の読み替えの表」）', () => {
  it('決まった項目の値を、表のデータの項目から読む', () => {
    const character = read();
    expect(character.name).toBe('架空の運び屋');
    expect(character.environments).toEqual({ crime: 3, life: 2, love: 1, culture: 4, combat: 2 });
    expect(character.gifts).toEqual({ body: 4, mind: 3 });
    expect(character.powers).toEqual({ initiative: 5, attack: 4, destroy: 2, total: 8 });
    expect(character.emotion).toBe(7);
    expect(character.conditions).toEqual({ trauma: '', addiction: '架空の嗜好品', prisoner: '', san: '', cthulhu: '' });
    expect(character.hideout).toEqual({ place: '架空の倉庫街', comfort: 10, security: '3' });
    expect(character.equipmentLimit).toBe(7);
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

  it('文字の値は書かれたまま読み、null と、ない項目は空にする', () => {
    const character = read(
      withValueAt('base.sex', ' 女 '),
      withValueAt('base.style', null),
      withoutValueAt('base.team')
    );
    expect([character.profile.sex, character.profile.style, character.profile.team]).toEqual([' 女 ', '', '']);
  });
});

describe('倉庫のサタスペの数の読み方（仕様書「サタスペのシートの数の読み方」「倉庫のサタスペの値の読み方」）', () => {
  it.each([
    ['７', 7],
    ['１２', 12],
    ['5 ', 5],
    ['3', 3],
    ['', null],
    [null, null],
    ['三', null],
  ])('能力値の値 %j を、数 %j として読む（全角の数字も読み、読めなければ null）', (value, expected) => {
    expect(read(withValueAt('base.abl.crime.value', value)).environments.crime).toBe(expected);
  });

  it('快適度、装備限界、性業値、戦闘値も、全角の数字を読む', () => {
    const character = read(
      withValueAt('home.comfortable', '９'),
      withValueAt('outfitstotal.limit', '１０'),
      withValueAt('base.emotion', '８'),
      withValueAt('base.power.destroy', '３')
    );
    expect([character.hideout.comfort, character.equipmentLimit, character.emotion, character.powers.destroy]).toEqual([
      9, 10, 8, 3,
    ]);
  });
});

describe('サタスペの肉体点・精神点・サイフの読み方（仕様書「サタスペの肉体点・精神点・サイフの読み方」）', () => {
  it.each([
    ['0', 10],
    ['1', 9],
    ['5', 5],
    ['9', 1],
    ['10', 0],
    ['３', 7],
    [null, 10],
    ['', 10],
  ])('肉体点と精神点の印 %j は、最大値 10 から引いて、今の値 %i', (marks, expected) => {
    const character = read(withValueAt('cond.body.value', marks), withValueAt('cond.mental.value', marks));
    expect(character.bodyPoints).toEqual({ current: expected, max: 10 });
    expect(character.mentalPoints).toEqual({ current: expected, max: 10 });
  });

  it.each([['x'], ['−1']])('印 %j が数として読めないときは、今の値を空（null）にする', (marks) => {
    expect(read(withValueAt('cond.body.value', marks)).bodyPoints).toEqual({ current: null, max: 10 });
  });

  it.each([
    ['2', '0', 2],
    ['2', '1', 1],
    ['2', '2', 0],
    ['6', '0', 6],
    ['1', null, 1],
  ])('生活 %s、サイフの印 %j なら、サイフは最大値 生活、今の値 %i', (life, marks, expected) => {
    const character = read(withValueAt('base.abl.life.value', life), withValueAt('cond.wallet.value', marks));
    expect(character.wallet).toEqual({ current: expected, max: Number(life) });
  });

  it('生活が読めないときは、サイフの最大値と今の値を空（null）にする', () => {
    expect(read(withValueAt('base.abl.life.value', null)).wallet).toEqual({ current: null, max: null });
  });
});

describe('サタスペの持ち物の置き場所の読み方（仕様書「サタスペの持ち物の置き場所の読み方」）', () => {
  it.each([
    ['アジト', 'hideout'],
    ['乗物', 'vehicle'],
    [null, 'worn'],
    ['', 'worn'],
    ['倉庫', 'worn'],
    ['constructor', 'worn'],
    ['toString', 'worn'],
    ['__proto__', 'worn'],
  ])('保管 %j は、置き場所 %s（アジト・乗物のほかは、どんな文字も身に着けている）', (storage, expected) => {
    const character = read(withValueAt('weapons', [{ place: storage, name: '架空の銃' }]));
    expect(character.weapons.map((weapon) => weapon.place)).toEqual([expected]);
    const outfits = read(withValueAt('outfits', [{ place: storage, name: '架空の道具' }])).outfits;
    expect(outfits.map((outfit) => outfit.place)).toEqual([expected]);
  });

  it('保管の項目がない行（いちばん古い版）は、身に着けている', () => {
    const character = read(withValueAt('weapons', [{ name: '架空の銃', aim: '7' }]));
    expect(character.weapons[0].place).toBe('worn');
  });
});

describe('倉庫のサタスペの表の行の読み方（仕様書「倉庫のサタスペの値の読み方」）', () => {
  it('武器・一般装備・乗物・カルマの表の、値が全部空の行は読まず、ほかの行はシートの順に読む', () => {
    const character = read();
    expect(character.weapons.map((weapon) => weapon.name)).toEqual(['架空の拳銃', '架空のバット', '架空の猟銃']);
    expect(character.outfits.map((outfit) => outfit.name)).toEqual(['架空の携帯電話', '架空の寝袋', '架空の金庫']);
    expect(character.vehicles.map((vehicle) => vehicle.name)).toEqual(['架空のスクーター']);
    expect(character.karmas.map((karma) => karma.name)).toEqual(['架空のカルマ']);
  });

  it('名前が空でも、ほかの値のある行は読む', () => {
    const character = read(withValueAt('weapons', [{ place: null, name: null, aim: '7', damage: null }]));
    expect(character.weapons).toHaveLength(1);
    expect(character.weapons[0].name).toBe('');
  });

  it('武器、一般装備、乗物、カルマの値を、書かれたまま読む', () => {
    const character = read();
    expect(character.weapons[1]).toEqual({
      place: 'worn',
      name: '架空のバット',
      accuracy: '8',
      damage: '+〔破壊力〕+1',
      range: '格闘',
      notes: '',
      critical: null,
    });
    expect(character.outfits[0]).toEqual({ place: 'worn', name: '架空の携帯電話' });
    expect(character.vehicles[0]).toEqual({
      name: '架空のスクーター',
      speed: '3',
      frame: '1',
      burden: '2',
      capacity: 2,
      notes: '身軽',
    });
    expect(character.karmas[0]).toEqual({
      name: '架空のカルマ',
      talent: { name: '架空の異能', use: '常駐', target: '自分', check: 'なし', effect: '架空の異能の効果' },
      price: { name: '架空の代償', use: '常駐', target: '自分', check: '', effect: '架空の代償の効果' },
    });
  });

  it.each([
    ['２', 2],
    ['１０', 10],
    [null, null],
    ['二', null],
  ])('乗物の荷物 %j は、書かれたまま持ち、積める物の数を %j と読む', (burden, expected) => {
    const vehicle = read(withValueAt('vehicles', [{ name: '架空の車', burden }])).vehicles[0];
    expect(vehicle.burden).toBe(burden ?? '');
    expect(vehicle.capacity).toBe(expected);
  });
});

describe('倉庫のサタスペのコマの色の読み方（仕様書「倉庫のサタスペの値の読み方」）', () => {
  it('色は、項目がないので、いつも空', () => {
    expect(read(withValueAt('color', '#336699')).color).toBe('');
  });
});

describe('サタスペの武器の必殺値の読み方（仕様書「サタスペの武器の必殺値の読み方」）', () => {
  it.each([
    ['必殺12', 12],
    ['超遠、必殺10、両手', 10],
    ['必殺12・サタスペ', 12],
    ['必殺9', 9],
    ['必殺１１', 11],
    ['必殺012', 12],
    ['必殺12、必殺10', 12],
    ['必殺', null],
    ['必殺の値に+1', null],
    ['必殺 12', null],
    ['両手', null],
    [null, null],
  ])('特殊機能 %j の必殺値は %j（「必殺」のすぐ後の数字を、全角も読み、最初の 1 つだけ読む）', (notes, expected) => {
    expect(read(withValueAt('weapons', [{ name: '架空の銃', notes }])).weapons[0].critical).toBe(expected);
  });
});

describe('サタスペの趣味の読み方（仕様書「サタスペの趣味の読み方」）', () => {
  it('番号を趣味の表の名前にし、空の番号（1 行目）は読まない', () => {
    expect(read().hobbies).toEqual(['アブノーマル', 'ハプニング']);
  });

  it.each([['hobby.7_1'], ['hobby.1_2_3'], ['skills.row1']])('表の形でない番号 %s は、書かれたまま読む', (id) => {
    expect(read(withValueAt('learned', [{ id: null }, { id }])).hobbies).toEqual([id]);
  });

  it('趣味がひとつもなければ、空', () => {
    expect(read(withValueAt('learned', [{ id: null, judge: null }])).hobbies).toEqual([]);
  });
});
