/** 神我狩のゲームデータの作り方 */
import { enclosed, filledTextOf, labeled } from '@axe/domain/character/import/sheet-import-filled-text';
import { withNameNumbers } from '@axe/domain/character/import/sheet-import-name-numbers';
import {
  basicSectionOf,
  type PieceField,
  type PieceSection,
} from '@axe/domain/character/import/sheet-import-piece-contents';
import {
  calcField,
  noteField,
  numberField,
  resourceField,
  textField,
} from '@axe/domain/character/import/sheet-import-piece-field';
import {
  KAMIGAKARI_ABILITIES,
  KAMIGAKARI_BATTLE_CHECKS,
  type KamigakariCharacter,
  type KamigakariCheck,
  type KamigakariTalent,
  type KamigakariWeapon,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';

/** 武器の用法の言葉 */
const GRIPS = ['片手', '両手'];

/** 武器のカテゴリの言葉 */
const CATEGORIES = ['肉弾', '肉弾/剣', '肉弾/槍', '肉弾/斧', '肉弾/槌', '射撃', '射撃/※', '魔法', '盾'];

/** 種族の型の言葉 */
const SPECIES_TYPES = ['戦士', '汎用', '魔法'];

/** 称号のタイプの言葉 */
const TITLE_TYPES = ['A', 'B'];

/**
 * 神我狩のゲームデータを作る。
 * @param character 神我狩のキャラクター
 * @returns 並べる順のセクション
 */
export function kamigakariGameDataOf(character: KamigakariCharacter): PieceSection[] {
  const { abilities, battleChecks, dualAttack, connections, profile } = character;
  const emotions = connections.filter((connection) => connection.countsAsEmotion);
  const movement = { unit: 'マス', min: 0 };
  return [
    basicSectionOf(
      'リソース',
      [
        resourceField('生命力', character.life, character.life, { minBase: 0, changeEffect: true }),
        resourceField('霊紋', '22', '22', { changeEffect: true }),
        resourceField('感情', String(emotions.length), '7', { minBase: 0 }),
        numberField('行動値', character.initiative),
        numberField('移動力', character.movement, movement),
        numberField('全力移動', character.fullMovement, movement),
        numberField('装甲', character.armor),
        numberField('結界', character.barrier),
      ],
      true
    ),
    basicSectionOf('能力値', [
      ...KAMIGAKARI_ABILITIES.flatMap((name) => [
        numberField(`${name}基本値`, abilities[name].base),
        ...checkFieldsOf(name, abilities[name]),
      ]),
      calcField('主能力値', 'max(体力基本値,敏捷基本値,知性基本値,精神基本値,幸運基本値)'),
    ]),
    basicSectionOf('戦闘能力値', [
      ...KAMIGAKARI_BATTLE_CHECKS.flatMap((name) => checkFieldsOf(name, battleChecks[name])),
      numberField('物D', character.physicalDamage),
      numberField('魔D', character.magicalDamage),
      numberField('両手攻撃の命中値', dualAttack.accuracy),
      numberField('両手攻撃のダメージ値', dualAttack.damage),
      numberField('生命燃焼時の生命力', abilities.体力.base),
    ]),
    weaponSectionOf(character.weapons),
    basicSectionOf(
      '特性とタレント',
      character.talents.map((talent) => noteField(talent.name, talentDescriptionOf(talent)))
    ),
    {
      name: '所持品',
      groups: withNameNumbers(character.items).map(({ name, count, notes }) => ({
        name,
        fields: [numberField('個数', count, { min: 0 }), textField('備考', notes)],
      })),
    },
    {
      name: 'コネクション',
      table: true,
      groups: connections.map(({ name, relation }) => ({ name, fields: [textField('関係', relation)] })),
    },
    basicSectionOf('プロフィール', [
      numberField('レベル', profile.level, { min: 1 }),
      textField(
        '種族',
        filledTextOf([profile.species, enclosed('', listedWordOf(SPECIES_TYPES, profile.speciesType), '型')], ' ')
      ),
      textField('メイン称号', titleTextOf(profile.mainTitle, profile.mainTitleType)),
      textField('サブ称号', titleTextOf(profile.subTitle, profile.subTitleType)),
      textField('表の職業', profile.surfaceJob),
      textField('組織', profile.organization),
      textField('性別', profile.sex),
      textField('年齢', profile.age),
      textField('経緯', profile.origin),
      textField('霊紋の位置', profile.markPosition),
      textField('霊紋の形', profile.markShape),
      textField('目的', profile.purpose),
      numberField('所持金', profile.money, { unit: 'G' }),
      noteField('その他メモ', profile.memo),
      noteField('参照元', profile.sheetUrl),
    ]),
  ];
}

/**
 * 判定のダイス数の項目と、足す値の項目を作る。
 * @param name 判定の名前
 * @param check 判定のダイス数と足す値
 * @returns ダイス数の項目と、足す値の項目
 */
function checkFieldsOf(name: string, check: KamigakariCheck): PieceField[] {
  return [numberField(`${name}ダイス`, check.dice, { unit: 'D' }, '2'), numberField(name, check.value)];
}

/**
 * 武器のセクションを、テーブル表示で作る。
 * @param weapons 武器
 * @returns 武器のセクション
 */
function weaponSectionOf(weapons: readonly KamigakariWeapon[]): PieceSection {
  return {
    name: '武器',
    table: true,
    groups: withNameNumbers(weapons).map((weapon) => ({
      name: weapon.name,
      fields: [
        textField('装備', weapon.equipped ? '○' : ''),
        textField('用法', listedWordOf(GRIPS, weapon.grip), '片手'),
        textField('カテゴリ', listedWordOf(CATEGORIES, weapon.category)),
        textField('距離', weapon.range),
        textField('対象', weapon.target),
        textField('抵抗時', weapon.resist),
        textField('命中値', weapon.accuracy),
        textField('ダメージ値', weapon.damage),
        textField('備考', weapon.notes),
      ],
    })),
  };
}

/**
 * 特性とタレントの説明を、名称と取得元の行、使い方の行、コストと制限の行、効果の行で作る。
 * @param talent 特性かタレント
 * @returns 空の値を省いた説明の文
 */
function talentDescriptionOf(talent: KamigakariTalent): string {
  return filledTextOf(
    [
      `≪${talent.name}≫${labeled('取得元', talent.source)}`,
      labeled('タイミング', talent.timing) + labeled('距離', talent.range) + labeled('対象', talent.target),
      labeled('コスト', talent.cost) + labeled('制限', talent.limit),
      enclosed('[効果]:', talent.effect),
    ],
    '\n'
  );
}

/**
 * 称号の名前と、前に「タイプ」を付けた称号のタイプをつなぐ。
 * @param title 称号の名前
 * @param type 称号のタイプ
 * @returns つないだ文。空の値は省く
 */
function titleTextOf(title: string, type: string): string {
  return filledTextOf([title, enclosed('タイプ', listedWordOf(TITLE_TYPES, type))], ' ');
}

/**
 * 値が言葉の一覧にあるかを見て、ある値だけを返す。
 * @param words 言葉の一覧
 * @param value 値
 * @returns 一覧にある値。一覧になければ空の文字
 */
function listedWordOf(words: readonly string[], value: string): string {
  return words.includes(value) ? value : '';
}
