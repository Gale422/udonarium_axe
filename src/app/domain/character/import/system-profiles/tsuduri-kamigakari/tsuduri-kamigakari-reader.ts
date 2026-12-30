/** つづりの神我狩のシートの読み取り */
import type { NumberedItemRecord } from '@axe/domain/character/import/numbered-item-record';
import { recordByKeys } from '@axe/domain/character/import/record-by-keys';
import { enclosed, filledTextOf } from '@axe/domain/character/import/sheet-import-filled-text';
import {
  KAMIGAKARI_ABILITIES,
  type KamigakariCharacter,
  type KamigakariTalent,
  type KamigakariWeapon,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import type { TsuduriRecord } from '@axe/domain/character/import/tsuduri-record';

/** 攻撃に使える武器の種別ごとの、総計の命中値とダメージ値の項目の名前 */
const TOTAL_ITEMS: ReadonlyMap<string, { readonly accuracy: string; readonly damage: string }> = new Map([
  ['肉弾武器', { accuracy: 'total命中', damage: 'total物D' }],
  ['射撃武器', { accuracy: 'total命中', damage: 'total物D' }],
  ['魔法武器', { accuracy: 'total発動', damage: 'total魔D' }],
]);

/** 肉弾武器の形状ごとのカテゴリ */
const MELEE_CATEGORIES: ReadonlyMap<string, string> = new Map([
  ['剣', '肉弾/剣'],
  ['槍', '肉弾/槍'],
  ['斧', '肉弾/斧'],
  ['鎚', '肉弾/槌'],
]);

/**
 * つづりのシートのデータから、神我狩のキャラクターを読み取る。
 * @param record つづりのシートのデータ
 * @returns 神我狩のキャラクター
 */
export function readTsuduriKamigakariCharacter(record: TsuduriRecord): KamigakariCharacter {
  const checkOf = (name: string, valueItem: string) => ({
    dice: record.text(`dice${name}`),
    value: record.text(valueItem),
  });
  return {
    life: record.text('total生命力'),
    initiative: record.text('total行動値'),
    movement: record.text('move戦闘移動'),
    fullMovement: record.text('move全力移動'),
    armor: record.text('total装甲'),
    barrier: record.text('total結界'),
    abilities: recordByKeys(KAMIGAKARI_ABILITIES, (name) => ({
      base: record.text(`ability${name}`),
      ...checkOf(name, `check${name}`),
    })),
    battleChecks: {
      命中: checkOf('命中', 'battle命中'),
      回避: checkOf('回避', 'total回避'),
      発動: checkOf('発動', 'battle発動'),
      抵抗: checkOf('抵抗', 'total抵抗'),
      看破: checkOf('看破', 'total看破'),
    },
    physicalDamage: record.text('battle物D'),
    magicalDamage: record.text('battle魔D'),
    dualAttack: dualAttackOf(record),
    weapons: record.rows('handItems').map(weaponOf),
    talents: record.rows('talentFrames').flatMap((frame) => frame.rows('Talents').map(talentOf)),
    items: record.rows('belongings').map((row) => ({
      name: row.text('Name'),
      count: row.text('Count'),
      notes: row.text('Effect'),
    })),
    connections: [
      ...record.rows('emotions').map((row) => ({
        name: row.text('Target'),
        relation: row.text('Feeling'),
        countsAsEmotion: true,
      })),
      ...record.rows('connection').map((row) => ({
        name: row.text('Name'),
        relation: row.text('Relation'),
        countsAsEmotion: false,
      })),
    ],
    profile: {
      level: record.text('level'),
      species: record.text('race'),
      speciesType: record.text('raceAbilityType'),
      mainTitle: record.text('mainTitleName'),
      mainTitleType: record.text('mainTitleType'),
      subTitle: record.text('subTitleName'),
      subTitleType: record.text('subTitleType'),
      surfaceJob: record.text('profile表の職業'),
      organization: record.text('profile組織'),
      sex: record.text('gender'),
      age: record.text('age'),
      origin: record.text('lifePath経緯Name'),
      markPosition: record.text('lifePath霊紋の位置Name'),
      markShape: record.text('lifePath霊紋の形状Name'),
      purpose: record.text('lifePath目的Name'),
      money: record.text(record.text('moneyAuto') === '1' ? 'moneyTotal' : 'money'),
      memo: record.text('freeNote'),
      sheetUrl: record.sheetUrl(),
    },
  };
}

/**
 * 両手攻撃の値を総計から読み取る。
 * @param record つづりのシートのデータ
 * @returns 両手攻撃の値。総計に使う武器が 2 つ以上でどれも同じ種別の時のほかは、空の文字
 */
function dualAttackOf(record: TsuduriRecord): KamigakariCharacter['dualAttack'] {
  const kinds = record
    .rows('handItems')
    .filter((row) => row.text('UsedInTotals') === '1')
    .map((row) => row.text('Kind'));
  const isPair = kinds.length >= 2 && new Set(kinds).size === 1;
  const items = isPair ? TOTAL_ITEMS.get(kinds[0]) : undefined;
  if (!items) return { accuracy: '', damage: '' };
  return { accuracy: record.text(items.accuracy), damage: record.text(items.damage) };
}

/**
 * 武器と盾の表の行を読み取る。
 * @param row 武器と盾の表の行
 * @returns 武器
 */
function weaponOf(row: NumberedItemRecord): KamigakariWeapon {
  // 種別を変えても前の種別の時の値が残っているので、今の種別にない欄は読まない
  const forAttack = TOTAL_ITEMS.has(row.text('Kind'));
  const heldGrip = forAttack && row.text('HeldInBothHands') === '1' ? '両手' : '片手';
  const effects = row.rows('Effects').flatMap((effect) => [effect.text('Name'), effect.text('Description')]);
  return {
    name: row.text('Name'),
    equipped: row.text('Equipped') === '1',
    grip: row.text('Usage') === '両片手' ? heldGrip : row.text('Usage'),
    category: categoryOf(row),
    range: forAttack ? row.text('Range') : '',
    target: forAttack ? row.text('Target') : '',
    resist: row.text('Kind') === '魔法武器' ? row.text('Resist') : '',
    accuracy: row.text('Check'),
    damage: row.text('Damage'),
    notes: filledTextOf([row.text('Memo'), ...effects], ' '),
  };
}

/**
 * 武器のカテゴリを、種別と、形状か名称の※から決める。
 * @param row 武器と盾の表の行
 * @returns 武器のカテゴリ。種別が決まっていなければ空の文字
 */
function categoryOf(row: NumberedItemRecord): string {
  switch (row.text('Kind')) {
    case '肉弾武器':
      return MELEE_CATEGORIES.get(row.text('Shape')) ?? '肉弾';
    case '射撃武器':
      return row.text('Marked') === '1' ? '射撃/※' : '射撃';
    case '魔法武器':
      return '魔法';
    case '盾':
      return '盾';
    default:
      return '';
  }
}

/**
 * タレントの表の行を読み取る。
 * @param row タレントの表の行
 * @returns 特性かタレント
 */
function talentOf(row: NumberedItemRecord): KamigakariTalent {
  const valuesOf = (table: string) => row.rows(table).map((value) => value.text(''));
  return {
    name: row.text('Name'),
    timing: row.text('Timing'),
    range: row.text('Range'),
    target: row.text('Target'),
    cost: filledTextOf(
      [
        filledTextOf([row.text('Cost'), ...valuesOf('ChangedCosts')], ' → '),
        ...valuesOf('AlternativeCosts').map((value) => enclosed('代替 ', value)),
        ...valuesOf('PaidCounts').map((value) => enclosed('消費済み ', value, '個')),
      ],
      ' '
    ),
    limit: row.text('Limit'),
    effect: row.text('Effect'),
    source: row.text('Source'),
  };
}
