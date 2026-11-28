// キャラクター保管所の神我狩の読み手の単体テスト。
// キャラクター保管所の記録を、ルールの言葉の神我狩のキャラクターに読み替える処理を確かめる。
import { KamigakariCharacter } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import {
  ARMS_TABLE_COLUMNS,
  BASE_ARMS,
  charasheetKamigakariCharacterOf,
  CONNECTION_TABLE_COLUMNS,
  ITEM_TABLE_COLUMNS,
  kamigakariCharasheet,
  SKILL_TABLE_COLUMNS,
} from '@axe/testing/charasheet-kamigakari/charasheet-kamigakari-fixtures';
import { SheetChange, withoutKeys, withTable, withValues } from '@axe/testing/sheet-import/sheet-changes';

/**
 * 架空のシートを変え、神我狩のキャラクターに読む。
 *
 * @param changes 架空のシートを変える道具（かける順）
 * @returns 神我狩のキャラクター
 */
const read = (...changes: SheetChange[]) => charasheetKamigakariCharacterOf(kamigakariCharasheet(...changes));

/**
 * 武器と盾の表を、渡した 1 行だけにする道具を作る。書かない列は、架空のシートの最初の行の値。
 *
 * @param values 列の項目名と値
 * @returns 架空のシートを変える道具
 */
const withOneWeapon = (values: Partial<Record<(typeof ARMS_TABLE_COLUMNS)[number], string>>): SheetChange =>
  withTable(ARMS_TABLE_COLUMNS, [ARMS_TABLE_COLUMNS.map((column, index) => values[column] ?? BASE_ARMS[0][index])]);

describe('キャラクター保管所の神我狩の値の読み替えの表（仕様書「キャラクター保管所の神我狩の値の読み替えの表」）', () => {
  const ROWS: readonly (readonly [string, string, (character: KamigakariCharacter) => unknown])[] = [
    ['生命力', 'NP9', (c) => c.life],
    ['行動値', 'act', (c) => c.initiative],
    ['移動力', 'ido', (c) => c.movement],
    ['全力移動', 'zenryoku_ido', (c) => c.fullMovement],
    ['装甲', 'def', (c) => c.armor],
    ['結界', 'mdef', (c) => c.barrier],
    ['体力基本値', 'NK1', (c) => c.abilities.body.base],
    ['敏捷基本値', 'NK2', (c) => c.abilities.agility.base],
    ['知性基本値', 'NK3', (c) => c.abilities.intellect.base],
    ['精神基本値', 'NK4', (c) => c.abilities.spirit.base],
    ['幸運基本値', 'NK5', (c) => c.abilities.luck.base],
    ['体力', 'NB1', (c) => c.abilities.body.check],
    ['敏捷', 'NB2', (c) => c.abilities.agility.check],
    ['知性', 'NB3', (c) => c.abilities.intellect.check],
    ['精神', 'NB4', (c) => c.abilities.spirit.check],
    ['幸運', 'NB5', (c) => c.abilities.luck.check],
    ['命中', 'NP1', (c) => c.battle.accuracy],
    ['回避', 'kaihi', (c) => c.battle.evasion],
    ['発動', 'NP3', (c) => c.battle.activation],
    ['抵抗', 'NP4', (c) => c.battle.resistance],
    ['看破', 'NP5', (c) => c.battle.insight],
    ['物D', 'NP6', (c) => c.battle.physicalDamage],
    ['魔D', 'NP7', (c) => c.battle.magicalDamage],
    ['両手攻撃の命中値', 'arms_total_hit', (c) => c.dualAttack.accuracy],
    ['両手攻撃のダメージ値', 'arms_total_damage', (c) => c.dualAttack.damage],
    ['レベル', 'Level', (c) => c.profile.level],
    ['所持金', 'money', (c) => c.profile.money],
  ];

  it.each(ROWS)('数の値: %s は %s を読む', (_, key, valueOf) => {
    expect(valueOf(read(withValues({ [key]: '41' })))).toBe(41);
  });

  const TEXT_ROWS: readonly (readonly [string, string, (character: KamigakariCharacter) => unknown])[] = [
    ['種族', 'manual_shuzoku', (c) => c.profile.species],
    ['メイン称号', 'main_class', (c) => c.profile.mainTitle],
    ['サブ称号', 'support_class', (c) => c.profile.subTitle],
    ['表の職業', 'omote_face', (c) => c.profile.surfaceJob],
    ['組織', 'shuzoku', (c) => c.profile.organization],
    ['性別', 'sex', (c) => c.profile.sex],
    ['年齢', 'age', (c) => c.profile.age],
    ['経緯', 'shutuji_name', (c) => c.profile.lifePath.origin],
    ['霊紋の位置', 'kyougu_name', (c) => c.profile.lifePath.markPosition],
    ['霊紋の形', 'shape_name', (c) => c.profile.lifePath.markShape],
    ['目的', 'unmei_name', (c) => c.profile.lifePath.purpose],
    ['その他メモ', 'pc_making_memo', (c) => c.profile.memo],
  ];

  it.each(TEXT_ROWS)('文字の値: %s は %s を、前後の空白と改行も書かれたまま読む', (_, key, valueOf) => {
    expect(valueOf(read(withValues({ [key]: ' 試しの\r\n値　' })))).toBe(' 試しの\r\n値　');
  });

  it('仕様書の表の値（コマの名前と参照元のほかの 39）を、全部確かめる', () => {
    expect(ROWS.length + TEXT_ROWS.length).toBe(39);
  });

  it('参照元は、シートの番号を付けた表示画面のアドレス', () => {
    expect(read().profile.sheetUrl).toBe('https://charasheet.vampire-blood.net/1234567');
  });
});

describe('神我狩のシートの数の読み方（仕様書「神我狩のシートの数の読み方」）', () => {
  it.each([
    ['0', 0],
    ['-3', -3],
    ['12.5', 12.5],
    ['-', null],
    ['', null],
    ['３', null],
    ['なし', null],
  ])('%j を %j と読む（武器の合計の「-」は、両手攻撃の値をなしにする）', (value, expected) => {
    const character = read(withValues({ arms_total_hit: value }));
    expect(character.dualAttack.accuracy).toBe(expected);
  });

  it.each([
    ['0', 0],
    ['5', 5],
    ['', null],
    ['２', null],
    ['x', null],
  ])('所持品の個数の %j を %j と読む', (value, expected) => {
    expect(read(withTable(ITEM_TABLE_COLUMNS, [['アムリタ', value, '']])).items[0].count).toBe(expected);
  });

  it('項目がなければ、なし', () => {
    expect(read(withoutKeys('NP9')).life).toBeNull();
  });
});

describe('神我狩のコマの名前と色の読み方（仕様書「キャラクター保管所のコマの名前と色の読み方」）', () => {
  it('名前は、記録の、表示画面が見出しに出す名前（キャラクター名が空なら題名）', () => {
    expect(read(withValues({ pc_name: '' })).name).toBe('試しの題名');
  });

  it('色は、項目がないので、いつも空', () => {
    expect(read(withValues({ color: '#336699' })).color).toBe('');
  });
});

describe('神我狩の選択の欄の読み方（仕様書「神我狩の選択の欄の読み方」）', () => {
  it.each([
    ['1', '戦士'],
    ['2', '汎用'],
    ['3', '魔法'],
    ['３', '魔法'],
    ['0', null],
    ['4', null],
    ['', null],
    ['toString', null],
  ])('種族の型の番号 %j は %j（表示画面が選ぶ番号を、数として読み、選択の欄の値は読まない）', (id, expected) => {
    expect(read(withValues({ shuzoku_type_id: id, SL_shuzoku_type: '1' })).profile.speciesType).toBe(expected);
  });

  it.each([
    ['0', 'A'],
    ['1', 'B'],
    ['１', 'B'],
    ['', 'A'],
    ['2', null],
    ['B', null],
  ])('メイン称号のタイプの番号 %j は %j（空の文字は 0、全角の数字は半角にして読む）', (id, expected) => {
    expect(read(withValues({ main_class_type_id: id })).profile.mainTitleType).toBe(expected);
  });

  it('番号の項目がなければ、空の文字と同じく 0 として読む', () => {
    const profile = read(withoutKeys('main_class_type_id', 'sub_class_type_id', 'shuzoku_type_id')).profile;
    expect([profile.mainTitleType, profile.subTitleType, profile.speciesType]).toEqual(['A', 'B', null]);
    expect(read(withoutKeys('arms_is_equip')).weapons.map((weapon) => weapon.equipped)).not.toContain(true);
  });

  it.each([
    ['1', '0', 'A'],
    ['2', '0', 'B'],
    ['２', '0', 'B'],
    ['0', '0', 'B'],
    ['0', '1', 'A'],
    ['', '0', 'B'],
    ['0', 'B', null],
    ['3', '0', null],
    ['A', '0', null],
  ])(
    'サブ称号のタイプの番号 %j は、メイン称号のタイプの番号が %j なら %j（0 はメイン称号の反対）',
    (id, mainId, expected) => {
      expect(read(withValues({ sub_class_type_id: id, main_class_type_id: mainId })).profile.subTitleType).toBe(
        expected
      );
    }
  );

  it.each([
    ['1', true],
    ['2', true],
    ['１', true],
    ['0', false],
    ['-1', false],
    ['', false],
    ['○', false],
  ])('武器の装備の値 %j は、装備しているか: %s（0 より大きい数なら装備している）', (value, expected) => {
    expect(read(withOneWeapon({ arms_is_equip: value })).weapons[0].equipped).toBe(expected);
  });

  it.each([
    ['0', '片手'],
    ['', '片手'],
    ['1', '両手'],
    ['2', null],
  ])('武器の用法の番号 %j は %j', (value, expected) => {
    expect(read(withOneWeapon({ arms_yoho: value })).weapons[0].grip).toBe(expected);
  });

  it.each([
    ['1', '肉弾/剣'],
    ['2', '肉弾/槍'],
    ['3', '肉弾/斧'],
    ['4', '肉弾/槌'],
    ['5', '射撃'],
    ['6', '射撃/※'],
    ['7', '魔法'],
    ['8', '盾'],
    ['0', null],
    ['', null],
    ['9', null],
  ])('武器のカテゴリの番号 %j は %j', (value, expected) => {
    expect(read(withOneWeapon({ arms_cate: value })).weapons[0].category).toBe(expected);
  });
});

describe('神我狩の表の行の読み方（仕様書「神我狩の表の行の読み方」）', () => {
  it('武器と盾の表は、名前のある行を、表の順に、列を書かれたまま読む', () => {
    const weapons = read().weapons;
    expect(weapons.map((weapon) => weapon.name)).toEqual([
      '試しの刀',
      '試しの短刀',
      '試しの杖',
      '試しの盾',
      '合成：試しの牙',
    ]);
    expect(weapons[1]).toEqual({
      name: '試しの短刀',
      equipped: true,
      grip: '片手',
      category: '肉弾/剣',
      range: '近接',
      target: '1体',
      resist: '',
      accuracy: '9',
      damage: '6',
      notes: '投げられる',
    });
  });

  it('特性とタレントの表は、名前のある行だけを読み、効果の続きだけの行は読まない', () => {
    const talents = read().talents;
    expect(talents.map((talent) => talent.name)).toEqual(['試しの一撃', '試しの守り']);
    expect(talents[0]).toEqual({
      name: '試しの一撃',
      timing: '攻撃',
      range: '武器',
      target: '武器',
      cost: '偶',
      limit: '1/T',
      effect: '命中判定の達成値に+2する。',
      source: 'メイン',
    });
  });

  it('所持品とコネクションの表は、名前のある行だけを読む', () => {
    const character = read();
    expect(character.items).toEqual([{ name: 'アムリタ', count: 2, notes: '生命力を回復する。' }]);
    expect(character.connections).toEqual([{ name: '試しの師匠', relation: '師弟' }]);
  });

  it('空白だけの名前の行は読む', () => {
    expect(read(withOneWeapon({ arms_name: '　' })).weapons.map((weapon) => weapon.name)).toEqual(['　']);
  });

  it('表がなければ、行はない', () => {
    const character = read(
      withoutKeys(...ARMS_TABLE_COLUMNS, ...SKILL_TABLE_COLUMNS, ...ITEM_TABLE_COLUMNS, ...CONNECTION_TABLE_COLUMNS)
    );
    expect([character.weapons, character.talents, character.items, character.connections]).toEqual([[], [], [], []]);
  });
});
