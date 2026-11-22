/**
 * サタスペの欄の案。
 *
 * サタスペのキャラクターと物の置き場と武器の表の行から、コマの見出し・項目・設定を、
 * 取り込みの中間の形で並べる。置き場所ごとの枠と枠の値、重傷の計算の欄、武器の表を作る。
 * パレットと、サイトの項目名は持たない。
 */
import { atOrBelowFormula } from '@axe/domain/character/import/axe-notation';
import { ImportedField, ImportedGroup, ImportedSection } from '@axe/domain/character/import/imported-character';
import {
  calcFieldOf,
  noteFieldOf,
  numberFieldOf,
  resourceFieldOf,
  textFieldOf,
} from '@axe/domain/character/import/imported-fields';
import {
  SatasupeBelonging,
  SatasupeBelongingPlace,
  SatasupeBelongingPlan,
} from '@axe/domain/character/import/system-profiles/satasupe/belonging-places';
import { damageFormulaOf } from '@axe/domain/character/import/system-profiles/satasupe/damage-formula';
import {
  SATASUPE_DEFAULT_FUMBLE,
  SATASUPE_ENVIRONMENTS,
  SATASUPE_GIFTS,
  SATASUPE_POWERS,
  SATASUPE_SEVERE_WOUND_LIMIT,
  SatasupeEnvironmentId,
  SatasupeGiftId,
  SatasupeNamed,
  SatasupePowerId,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-catalog';
import {
  SatasupeCharacter,
  SatasupeKarmaPart,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import {
  SATASUPE_ABILITY_FIELD_NAMES as A,
  SATASUPE_FIELD_NAMES as N,
  WEAPON_SECTION_NAME,
  WeaponRow,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-reference-names';

/** 決まった中の見出しの名前 */
const BASIC_GROUP = '基本';

/** 乗物の、積んでいる物の枠を置く見出しの名前 */
const CARGO_GROUP = '荷物';

/** 肉体点と精神点の項目の設定。0 より下にならず、増減でエフェクトを出せる */
const POINTS_SETTINGS = { min: 0, changeEffect: true } as const;

/**
 * コマの欄を並べる。中身のない欄は作らない。
 *
 * @param character サタスペのキャラクター
 * @param plan 物の置き場
 * @param weaponRows 武器の表の行
 * @returns 取り込みの中間の形の欄の並び
 */
export function layoutSatasupeSheet(
  character: SatasupeCharacter,
  plan: SatasupeBelongingPlan,
  weaponRows: readonly WeaponRow[]
): ImportedSection[] {
  return [
    resourceSection(character),
    abilitySection(character),
    equipmentSection(character, plan.worn),
    vehicleSection(plan),
    hideoutSection(character, plan.hideout),
    weaponSection(weaponRows),
    karmaSection(character),
    conditionSection(character),
    profileSection(character),
  ].filter((section) => section.groups.length > 0);
}

/**
 * リソースの欄を作る。中の見出し「基本」に、肉体点・精神点・サイフのリソースの項目、
 * 肉体重傷・精神重傷の計算の項目、性業値の数値の項目を置き、ポップアップ表示を付ける。
 *
 * @param character サタスペのキャラクター
 * @returns リソースの欄
 */
function resourceSection(character: SatasupeCharacter): ImportedSection {
  const { bodyPoints, mentalPoints, wallet } = character;
  return {
    label: 'リソース',
    groups: [
      {
        label: BASIC_GROUP,
        settings: { popup: true },
        fields: [
          resourceFieldOf(N.bodyPoints, bodyPoints.current, bodyPoints.max, POINTS_SETTINGS),
          resourceFieldOf(N.mentalPoints, mentalPoints.current, mentalPoints.max, POINTS_SETTINGS),
          resourceFieldOf(N.wallet, wallet.current, wallet.max, { min: 0 }),
          calcFieldOf(N.bodyWound, atOrBelowFormula(N.bodyPoints, SATASUPE_SEVERE_WOUND_LIMIT)),
          calcFieldOf(N.mentalWound, atOrBelowFormula(N.mentalPoints, SATASUPE_SEVERE_WOUND_LIMIT)),
          numberFieldOf(N.emotion, character.emotion),
        ],
      },
    ],
  };
}

/**
 * 能力値の欄を作る。中の見出し「環境値」「天分値」「戦闘値」に、ルールの名前の数値の項目を置く。
 *
 * @param character サタスペのキャラクター
 * @returns 能力値の欄
 */
function abilitySection(character: SatasupeCharacter): ImportedSection {
  return {
    label: '能力値',
    groups: [
      abilityGroup('環境値', SATASUPE_ENVIRONMENTS, character.environments),
      abilityGroup('天分値', SATASUPE_GIFTS, character.gifts),
      abilityGroup('戦闘値', SATASUPE_POWERS, character.powers),
      { label: '判定', fields: [numberFieldOf(N.fumble, SATASUPE_DEFAULT_FUMBLE)] },
    ],
  };
}

/**
 * 能力値の中の見出しを作る。能力値ごとに、ルールの名前の数値の項目を、一覧の順に置く。
 *
 * @param label 中の見出しの名前
 * @param abilities 能力値の一覧
 * @param values 能力値ごとの値
 * @returns 中の見出し
 */
function abilityGroup<Id extends SatasupeEnvironmentId | SatasupeGiftId | SatasupePowerId>(
  label: string,
  abilities: readonly SatasupeNamed<Id>[],
  values: Readonly<Record<Id, number | null>>
): ImportedGroup {
  return { label, fields: abilities.map(({ id }) => numberFieldOf(A[id], values[id])) };
}

/**
 * 装備品の欄を作る。中の見出し「身に着けている」に、装備限界の数値の項目と、枠を置く。
 *
 * @param character サタスペのキャラクター
 * @param worn 身に着けている物の置き場所
 * @returns 装備品の欄
 */
function equipmentSection(character: SatasupeCharacter, worn: SatasupeBelongingPlace): ImportedSection {
  return {
    label: '装備品',
    groups: [
      {
        label: '身に着けている',
        fields: [numberFieldOf(N.equipmentLimit, character.equipmentLimit, { unit: '枠' }), ...slotFields(worn)],
      },
    ],
  };
}

/**
 * 乗物の欄を作る。乗物ごとに、乗物の名称の中の見出しを作り、その中の見出し「基本」にスピード・車体・荷物・特殊機能の
 * 項目を、「荷物」に枠を置く。
 *
 * @param plan 物の置き場
 * @returns 乗物の欄。乗物がなければ、中の見出しのない欄
 */
function vehicleSection(plan: SatasupeBelongingPlan): ImportedSection {
  return {
    label: '乗物',
    groups: plan.vehicles.map(({ vehicle, place }) => ({
      label: vehicle.name,
      fields: [],
      groups: [
        {
          label: BASIC_GROUP,
          fields: [
            textFieldOf(N.vehicleSpeed, vehicle.speed),
            textFieldOf(N.vehicleFrame, vehicle.frame),
            textFieldOf(N.vehicleBurden, vehicle.burden),
            textFieldOf(N.vehicleNotes, vehicle.notes),
          ],
        },
        { label: CARGO_GROUP, fields: slotFields(place) },
      ],
    })),
  };
}

/**
 * アジトの欄を作る。中の見出し「基本」に場所・快適度・セキュリティの項目を、「置いてある物」に枠を置く。
 *
 * @param character サタスペのキャラクター
 * @param hideout アジトの置き場所
 * @returns アジトの欄
 */
function hideoutSection(character: SatasupeCharacter, hideout: SatasupeBelongingPlace): ImportedSection {
  const { place, comfort, security } = character.hideout;
  return {
    label: 'アジト',
    groups: [
      {
        label: BASIC_GROUP,
        fields: [
          textFieldOf(N.hideoutPlace, place),
          numberFieldOf(N.comfort, comfort),
          textFieldOf(N.security, security),
        ],
      },
      { label: '置いてある物', fields: slotFields(hideout) },
    ],
  };
}

/**
 * 武器の欄を、表で見せる欄として作る。武器の表の行ごとに、行の名前の中の見出し（行）に、
 * 命中・ダメージの式・射程・必殺・特殊機能の項目（列）を置く。命中は前後の空白を除く。
 *
 * @param weaponRows 武器の表の行
 * @returns 武器の欄。行がなければ、中の見出しのない欄
 */
function weaponSection(weaponRows: readonly WeaponRow[]): ImportedSection {
  return {
    label: WEAPON_SECTION_NAME,
    settings: { table: true },
    groups: weaponRows.map(({ weapon, rowName }) => ({
      label: rowName,
      fields: [
        textFieldOf(N.weaponAccuracy, weapon.accuracy.trim()),
        textFieldOf(N.weaponDamage, damageFormulaOf(weapon.damage)),
        textFieldOf(N.weaponRange, weapon.range),
        numberFieldOf(N.weaponCritical, weapon.critical),
        textFieldOf(N.weaponNotes, weapon.notes),
      ],
    })),
  };
}

/**
 * カルマの欄を作る。カルマごとに、カルマ名の中の見出しに、異能と代償の長文の項目を置く。
 *
 * @param character サタスペのキャラクター
 * @returns カルマの欄。カルマがなければ、中の見出しのない欄
 */
function karmaSection(character: SatasupeCharacter): ImportedSection {
  return {
    label: 'カルマ',
    groups: character.karmas.map((karma) => ({
      label: karma.name,
      fields: [noteFieldOf(N.talent, karmaPartText(karma.talent)), noteFieldOf(N.price, karmaPartText(karma.price))],
    })),
  };
}

/**
 * 状態の欄を作る。
 *
 * @param character サタスペのキャラクター
 * @returns 状態の欄
 */
function conditionSection(character: SatasupeCharacter): ImportedSection {
  const { trauma, addiction, prisoner, san, cthulhu } = character.conditions;
  return {
    label: '状態',
    groups: [
      {
        label: BASIC_GROUP,
        fields: [
          textFieldOf(N.trauma, trauma),
          textFieldOf(N.addiction, addiction),
          textFieldOf(N.prisoner, prisoner),
          textFieldOf(N.san, san),
          textFieldOf(N.cthulhu, cthulhu),
        ],
      },
    ],
  };
}

/**
 * プロフィールの欄を作る。趣味は、名前を「、」でつなぐ。
 *
 * @param character サタスペのキャラクター
 * @returns プロフィールの欄
 */
function profileSection(character: SatasupeCharacter): ImportedSection {
  const { profile } = character;
  return {
    label: 'プロフィール',
    groups: [
      {
        label: BASIC_GROUP,
        fields: [
          textFieldOf(N.kana, profile.kana),
          textFieldOf(N.player, profile.player),
          textFieldOf(N.team, profile.team),
          textFieldOf(N.surface, profile.surface),
          textFieldOf(N.alliance, profile.alliance),
          textFieldOf(N.hierarchy, profile.hierarchy),
          textFieldOf(N.homeland, profile.homeland),
          textFieldOf(N.sex, profile.sex),
          textFieldOf(N.age, profile.age),
          textFieldOf(N.style, profile.style),
          textFieldOf(N.likes, profile.likes),
          textFieldOf(N.dislikes, profile.dislikes),
          textFieldOf(N.favorites, profile.favorites),
          textFieldOf(N.movie, profile.movie),
          textFieldOf(N.languages, profile.languages),
          textFieldOf(N.hobbies, character.hobbies.join('、')),
          noteFieldOf(N.memo, profile.memo),
        ],
      },
    ],
  };
}

/**
 * 置き場所の枠を作る。置く物の後に、枠の数まで空の枠を並べる。どの枠も「アイテム」のテキストの項目。
 *
 * @param place 置き場所
 * @returns 枠の項目の並び
 */
function slotFields(place: SatasupeBelongingPlace): ImportedField[] {
  const texts = place.belongings.map(slotTextOf);
  while (texts.length < place.slotCount) texts.push('');
  return texts.map((text) => textFieldOf(N.item, text));
}

/**
 * 枠の値を作る。どの物も名称（書かれたまま）。
 *
 * @param belonging 置く物
 * @returns 枠の値
 */
function slotTextOf(belonging: SatasupeBelonging): string {
  if (belonging.kind === 'weapon') return belonging.weapon.name;
  if (belonging.kind === 'vehicle') return belonging.vehicle.name;
  return belonging.outfit.name;
}

/**
 * 異能か代償の長文を作る。1 行目に名前、2 行目に使用・対象・判定、3 行目に効果。
 * 空の項目は名前ごと省き、中身が全部空の行も省く。
 *
 * @param part 異能か代償
 * @returns 長文。中身が全部空なら空
 */
function karmaPartText(part: SatasupeKarmaPart): string {
  const usage = joinFilled([labeled('使用', part.use), labeled('対象', part.target), labeled('判定', part.check)], ' ');
  return joinFilled([part.name, usage, labeled('効果', part.effect)], '\n');
}

/**
 * 空でない文字だけを、区切りでつなぐ。
 *
 * @param parts 文字の並び
 * @param separator 区切り
 * @returns つないだ文字。全部空なら空
 */
function joinFilled(parts: readonly string[], separator: string): string {
  return parts.filter((part) => part !== '').join(separator);
}

/**
 * 値に名前を付けた文 `名前:値` を作る。
 *
 * @param label 名前
 * @param value 値
 * @returns 名前を付けた文。値が空なら空
 */
function labeled(label: string, value: string): string {
  return value === '' ? '' : `${label}:${value}`;
}
