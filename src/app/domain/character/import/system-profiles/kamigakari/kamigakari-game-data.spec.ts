import {
  basicSectionOf,
  fieldValueOf,
  groupsOfSection,
} from '@axe/domain/character/import/sheet-import-piece-contents';
import {
  calcField,
  noteField,
  numberField,
  resourceField,
  textField,
} from '@axe/domain/character/import/sheet-import-piece-field';
import type {
  KamigakariCharacter,
  KamigakariProfile,
  KamigakariTalent,
  KamigakariWeapon,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import { kamigakariGameDataOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-game-data';
import {
  kamigakariCharacter,
  kamigakariTalent,
  kamigakariWeapon,
} from '@axe/testing/kamigakari/kamigakari-character-fixtures';

/**
 * 架空のキャラクターを変えてゲームデータを作り、セクションのグループを取り出す。
 * @param sectionName セクションの名前
 * @param changes 上書きする値
 * @returns セクションのグループ
 */
const groupsOf = (sectionName: string, changes: Partial<KamigakariCharacter>) =>
  groupsOfSection(kamigakariGameDataOf(kamigakariCharacter(changes)), sectionName);

describe('神我狩の仕様書「キャラクターシートのゲームデータ」「リソースのセクション」「能力値のセクション」「戦闘能力値のセクション」', () => {
  it('セクションとグループと項目を、仕様書の順と種別と設定と初期値で作る', () => {
    const dice = { unit: 'D' };
    const weaponFieldsOf = (category: string, accuracy: string, damage: string) => [
      textField('装備', '○'),
      textField('用法', '両手'),
      textField('カテゴリ', category),
      textField('距離', '近接'),
      textField('対象', '1体'),
      textField('抵抗時', '半減'),
      textField('命中値', accuracy),
      textField('ダメージ値', damage),
      textField('備考', '刀の備考'),
    ];
    expect(kamigakariGameDataOf(kamigakariCharacter())).toEqual([
      basicSectionOf(
        'リソース',
        [
          resourceField('生命力', '30', '30', { minBase: 0, changeEffect: true }),
          resourceField('霊紋', '22', '22', { changeEffect: true }),
          resourceField('感情', '1', '7', { minBase: 0 }),
          numberField('行動値', '13'),
          numberField('移動力', '6', { unit: 'マス', min: 0 }),
          numberField('全力移動', '18', { unit: 'マス', min: 0 }),
          numberField('装甲', '4'),
          numberField('結界', '2'),
        ],
        true
      ),
      basicSectionOf('能力値', [
        numberField('体力基本値', '9'),
        numberField('体力ダイス', '2', dice),
        numberField('体力', '10'),
        numberField('敏捷基本値', '7'),
        numberField('敏捷ダイス', '3', dice),
        numberField('敏捷', '8'),
        numberField('知性基本値', '5'),
        numberField('知性ダイス', '2', dice),
        numberField('知性', '-4'),
        numberField('精神基本値', '6'),
        numberField('精神ダイス', '2', dice),
        numberField('精神', '11'),
        numberField('幸運基本値', '3'),
        numberField('幸運ダイス', '2', dice),
        numberField('幸運', '12'),
        calcField('主能力値', 'max(体力基本値,敏捷基本値,知性基本値,精神基本値,幸運基本値)'),
      ]),
      basicSectionOf('戦闘能力値', [
        numberField('命中ダイス', '2', dice),
        numberField('命中', '14'),
        numberField('回避ダイス', '2', dice),
        numberField('回避', '15'),
        numberField('発動ダイス', '4', dice),
        numberField('発動', '16'),
        numberField('抵抗ダイス', '2', dice),
        numberField('抵抗', '17'),
        numberField('看破ダイス', '2', dice),
        numberField('看破', '19'),
        numberField('物D', '20'),
        numberField('魔D', '21'),
        numberField('両手攻撃の命中値', '22'),
        numberField('両手攻撃のダメージ値', '23'),
        numberField('生命燃焼時の生命力', '9'),
      ]),
      {
        name: '武器',
        table: true,
        groups: [
          { name: '試しの刀/改', fields: weaponFieldsOf('肉弾/剣', '24', '25') },
          { name: '試しの杖', fields: weaponFieldsOf('魔法', '26', '27') },
        ],
      },
      basicSectionOf('特性とタレント', [
        noteField(
          '試しの一撃',
          '≪試しの一撃≫[取得元:メイン]\n[タイミング:攻撃][距離:武器][対象:単体]\n[コスト:偶][制限:1/T]\n[効果]:達成値に+2する。'
        ),
        noteField(
          '試しの守り/改',
          '≪試しの守り/改≫[取得元:メイン]\n[タイミング:常時][距離:武器][対象:単体]\n[コスト:偶][制限:1/T]\n[効果]:達成値に+2する。'
        ),
      ]),
      {
        name: '所持品',
        groups: [{ name: '試しの薬', fields: [numberField('個数', '2', { min: 0 }), textField('備考', '薬の効果')] }],
      },
      {
        name: 'コネクション',
        table: true,
        groups: [
          { name: '試しの師匠', fields: [textField('関係', '師弟')] },
          { name: '試しの友', fields: [textField('関係', '同居人')] },
        ],
      },
      basicSectionOf('プロフィール', [
        numberField('レベル', '3', { min: 1 }),
        textField('種族', '試しの種族 戦士型'),
        textField('メイン称号', '試しのメイン称号 タイプA'),
        textField('サブ称号', '試しのサブ称号 タイプB'),
        textField('表の職業', '試しの職業'),
        textField('組織', '試しの組織'),
        textField('性別', '不明'),
        textField('年齢', '17'),
        textField('経緯', '試しの経緯'),
        textField('霊紋の位置', '右手の甲'),
        textField('霊紋の形', '太陽'),
        textField('目的', '試しの目的'),
        numberField('所持金', '200', { unit: 'G' }),
        noteField('その他メモ', '試しのメモ'),
        noteField('参照元', 'https://example.invalid/sheet'),
      ]),
    ]);
  });
});

describe('神我狩の仕様書「武器と所持品の名前の番号」「所持品のセクション」「コネクションのセクション」', () => {
  it('同じ名前の武器と所持品には、別々に番号を付ける。コネクションには付けない', () => {
    const changes: Partial<KamigakariCharacter> = {
      weapons: [kamigakariWeapon(), kamigakariWeapon(), kamigakariWeapon()],
      items: [
        { name: '試しの刀', count: '1', notes: '' },
        { name: '試しの刀', count: '1', notes: '' },
      ],
      connections: [
        { name: '試しの友', relation: '友情', countsAsEmotion: true },
        { name: '試しの友', relation: '同居人', countsAsEmotion: false },
      ],
    };
    const namesOf = (sectionName: string) => groupsOf(sectionName, changes).map((group) => group.name);
    expect(namesOf('武器')).toEqual(['試しの刀', '試しの刀(2)', '試しの刀(3)']);
    expect(namesOf('所持品')).toEqual(['試しの刀', '試しの刀(2)']);
    expect(namesOf('コネクション')).toEqual(['試しの友', '試しの友']);
  });
});

describe('神我狩の仕様書「武器のセクション」', () => {
  it.each<[Partial<KamigakariWeapon>, string, string]>([
    [{ equipped: true }, '装備', '○'],
    [{ equipped: false }, '装備', ''],
    [{ grip: '片手' }, '用法', '片手'],
    [{ grip: '両手' }, '用法', '両手'],
    [{ grip: '両片手' }, '用法', '片手'],
    [{ category: '肉弾' }, 'カテゴリ', '肉弾'],
    [{ category: '肉弾/剣' }, 'カテゴリ', '肉弾/剣'],
    [{ category: '肉弾/槍' }, 'カテゴリ', '肉弾/槍'],
    [{ category: '肉弾/斧' }, 'カテゴリ', '肉弾/斧'],
    [{ category: '肉弾/槌' }, 'カテゴリ', '肉弾/槌'],
    [{ category: '射撃' }, 'カテゴリ', '射撃'],
    [{ category: '射撃/※' }, 'カテゴリ', '射撃/※'],
    [{ category: '魔法' }, 'カテゴリ', '魔法'],
    [{ category: '盾' }, 'カテゴリ', '盾'],
    [{ category: '防具' }, 'カテゴリ', ''],
  ])('%j の武器の%sは「%s」', (weapon, fieldName, value) => {
    const [group] = groupsOf('武器', { weapons: [kamigakariWeapon(weapon)] });
    expect(fieldValueOf(group, fieldName)).toBe(value);
  });
});

describe('神我狩の仕様書「特性とタレントのセクション」', () => {
  it.each<[Partial<KamigakariTalent>, string]>([
    [
      { source: '', range: '', limit: '' },
      '≪試しの一撃≫\n[タイミング:攻撃][対象:単体]\n[コスト:偶]\n[効果]:達成値に+2する。',
    ],
    [
      { timing: '', range: '', target: '' },
      '≪試しの一撃≫[取得元:メイン]\n[コスト:偶][制限:1/T]\n[効果]:達成値に+2する。',
    ],
    [{ cost: '', limit: '', effect: '' }, '≪試しの一撃≫[取得元:メイン]\n[タイミング:攻撃][距離:武器][対象:単体]'],
  ])('説明は、空の値を名前ごと、値の残らない行を行ごと省く（%j）', (talent, description) => {
    const [basic] = groupsOf('特性とタレント', { talents: [kamigakariTalent(talent)] });
    expect(fieldValueOf(basic, '試しの一撃')).toBe(description);
  });
});

describe('神我狩の仕様書「プロフィールのセクション」', () => {
  it.each<[Partial<KamigakariProfile>, string, string]>([
    [{ speciesType: '戦士' }, '種族', '試しの種族 戦士型'],
    [{ speciesType: '汎用' }, '種族', '試しの種族 汎用型'],
    [{ speciesType: '魔法' }, '種族', '試しの種族 魔法型'],
    [{ speciesType: '僧侶' }, '種族', '試しの種族'],
    [{ mainTitleType: 'A' }, 'メイン称号', '試しのメイン称号 タイプA'],
    [{ mainTitleType: 'B' }, 'メイン称号', '試しのメイン称号 タイプB'],
    [{ mainTitleType: 'C' }, 'メイン称号', '試しのメイン称号'],
  ])('%j の%sは「%s」', (changes, fieldName, value) => {
    const profile = { ...kamigakariCharacter().profile, ...changes };
    const [basic] = groupsOf('プロフィール', { profile });
    expect(fieldValueOf(basic, fieldName)).toBe(value);
  });
});
