/** サタスペのゲームデータの作り方 */
import { enclosed, filledTextOf } from '@axe/domain/character/import/sheet-import-filled-text';
import { withNameNumbers } from '@axe/domain/character/import/sheet-import-name-numbers';
import {
  basicSectionOf,
  type PieceField,
  type PieceGroup,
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
  belongingsOf,
  satasupeSlotsOf,
  singleLineOf,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-belongings';
import {
  SATASUPE_CONDITIONS,
  SATASUPE_ENVIRONMENTS,
  SATASUPE_GIFTS,
  SATASUPE_POWERS,
  SATASUPE_PROFILE_ITEMS,
  type SatasupeCharacter,
  type SatasupeKarma,
  type SatasupeKarmaPart,
  type SatasupeVehicle,
  type SatasupeWeapon,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';

/**
 * サタスペのゲームデータを作る。
 * @param character サタスペのキャラクター
 * @returns 並べる順のセクション
 */
export function satasupeGameDataOf(character: SatasupeCharacter): PieceSection[] {
  const { environments, gifts, powers, conditions, hideout, equipmentLimit, profile } = character;
  const weapons = belongingsOf(character.weapons);
  const vehicles = belongingsOf(character.vehicles);
  const slots = satasupeSlotsOf(weapons, belongingsOf(character.outfits), vehicles, equipmentLimit);
  const points = { minBase: 0, changeEffect: true };
  return [
    basicSectionOf(
      'リソース',
      [
        resourceField('肉体点', '10', '10', points),
        resourceField('精神点', '10', '10', points),
        resourceField('サイフ', environments.生活, environments.生活, { minBase: 0 }),
        calcField('肉体重傷', 'min(1,max(0,6-肉体点))'),
        calcField('精神重傷', 'min(1,max(0,6-精神点))'),
        numberField('性業値', character.emotion),
      ],
      true
    ),
    {
      name: '能力値',
      groups: [
        { name: '環境値', fields: SATASUPE_ENVIRONMENTS.map((name) => numberField(name, environments[name])) },
        { name: '天分値', fields: SATASUPE_GIFTS.map((name) => numberField(name, gifts[name])) },
        { name: '戦闘力', fields: SATASUPE_POWERS.map((name) => numberField(name, powers[name])) },
        { name: '判定', fields: [numberField('ファンブル率', '1')] },
      ],
    },
    {
      name: '装備品',
      groups: [
        {
          name: '身に着けている',
          fields: [numberField('装備限界', equipmentLimit, { unit: '枠' }), ...slotFieldsOf(slots.worn)],
        },
      ],
    },
    vehicleSectionOf(vehicles, slots.cargo),
    {
      name: 'アジト',
      groups: [
        {
          name: '基本',
          fields: [
            textField('場所', hideout.place),
            numberField('快適度', hideout.comfort),
            textField('セキュリティ', hideout.security),
          ],
        },
        { name: '置いてある物', fields: slotFieldsOf(slots.hideout) },
      ],
    },
    weaponSectionOf(weapons),
    { name: 'カルマ', groups: character.karmas.flatMap(karmaGroupsOf) },
    basicSectionOf(
      '状態',
      SATASUPE_CONDITIONS.map((name) => textField(name, conditions[name]))
    ),
    basicSectionOf('プロフィール', [
      ...SATASUPE_PROFILE_ITEMS.map((name) => textField(name, profile[name])),
      textField('趣味', filledTextOf(character.hobbies, '、')),
      noteField('メモ', character.memo),
      noteField('参照元', character.sheetUrl),
    ]),
  ];
}

/**
 * 枠ごとに、項目「アイテム」を作る。
 * @param slots 枠の値
 * @returns 枠の項目
 */
function slotFieldsOf(slots: readonly string[]): PieceField[] {
  return slots.map((name) => textField('アイテム', name));
}

/**
 * 乗物のセクションを作る。乗物ごとのグループの中に、グループ「基本」と、荷物の枠のグループを置く。
 * @param vehicles 乗物
 * @param cargo 乗物と同じ順の、乗物ごとの荷物の枠の値
 * @returns 乗物のセクション
 */
function vehicleSectionOf(vehicles: readonly SatasupeVehicle[], cargo: readonly (readonly string[])[]): PieceSection {
  return {
    name: '乗物',
    groups: withNameNumbers(vehicles).map((vehicle, index) => ({
      name: vehicle.name,
      fields: [],
      groups: [
        {
          name: '基本',
          fields: [
            textField('スピード', vehicle.speed),
            textField('車体', vehicle.frame),
            textField('荷物', vehicle.burden),
            textField('特殊機能', vehicle.notes),
          ],
        },
        { name: '荷物', fields: slotFieldsOf(cargo[index]) },
      ],
    })),
  };
}

/**
 * 武器のセクションを、テーブル表示で作る。
 * @param weapons 武器
 * @returns 武器のセクション
 */
function weaponSectionOf(weapons: readonly SatasupeWeapon[]): PieceSection {
  return {
    name: '武器',
    table: true,
    groups: withNameNumbers(weapons).map((weapon) => ({
      name: weapon.name,
      fields: [
        textField('命中', weapon.accuracy),
        textField('ダメージ', damageFormulaOf(weapon.damage)),
        textField('射程', weapon.range),
        numberField('必殺', /必殺([0-9]*)/.exec(weapon.notes)?.[1] ?? ''),
        textField('特殊機能', weapon.notes),
      ],
    })),
  };
}

/**
 * ダメージの「破壊力」を参照に置き換え、符号で始まらなければ頭に `+` を付ける。
 * @param damage シートのダメージ
 * @returns 式につなげるダメージ。空の値は空のまま
 */
function damageFormulaOf(damage: string): string {
  if (damage === '') return '';
  const formula = damage.replace(/〔破壊力〕|破壊力/g, '{破壊力}');
  return /^[+-]/.test(formula) ? formula : `+${formula}`;
}

/**
 * カルマのグループを作る。
 * @param karma カルマ
 * @returns カルマのグループ。空でない値のないカルマでは空の配列
 */
function karmaGroupsOf(karma: SatasupeKarma): PieceGroup[] {
  const name = singleLineOf(karma.name);
  const talent = karmaPartTextOf(karma.talent);
  const price = karmaPartTextOf(karma.price);
  if ([name, talent, price].every((value) => value === '')) return [];
  return [{ name, fields: [noteField('異能', talent), noteField('代償', price)] }];
}

/**
 * 異能か代償の文を、名前の行と、使用と対象と判定の行と、効果の行で作る。
 * @param part 異能か代償
 * @returns 空の値を省いた文
 */
function karmaPartTextOf({ name, use, target, check, effect }: SatasupeKarmaPart): string {
  const conditions = [enclosed('使用:', use), enclosed('対象:', target), enclosed('判定:', check)];
  return filledTextOf([name, filledTextOf(conditions, ' '), enclosed('効果:', effect)], '\n');
}
