/**
 * サタスペのゲームデータの作り方。
 *
 * サタスペのキャラクターから、決まった順のセクションとグループと項目のゲームデータを作る。持ち物と持ち物の配置と
 * まとめた武器を決め、置き場所の枠と、乗物と武器とカルマのグループと、異能と代償と趣味の文と、参照元を作る。
 * パレットとサイトの項目名は持たない。
 */
import { atOrBelowFormula } from '@axe/domain/character/import/axe-notation';
import { filledTextOf } from '@axe/domain/character/import/sheet-import-filled-text';
import { numberedNamesOf } from '@axe/domain/character/import/sheet-import-name-numbers';
import type { PieceField, PieceGroup, PieceSection } from '@axe/domain/character/import/sheet-import-piece-contents';
import {
  calcPieceFieldOf,
  notePieceFieldOf,
  numberPieceFieldOf,
  resourcePieceFieldOf,
  textPieceFieldOf,
} from '@axe/domain/character/import/sheet-import-piece-field';
import { satasupeBelongingPlacementOf } from '@axe/domain/character/import/system-profiles/satasupe/belonging-places';
import { damageFormulaOf } from '@axe/domain/character/import/system-profiles/satasupe/damage-formula';
import {
  type SatasupeBelonging,
  satasupeBelongingsOf,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-belongings';
import {
  SATASUPE_DEFAULT_FUMBLE,
  SATASUPE_ENVIRONMENTS,
  SATASUPE_GIFTS,
  SATASUPE_POINT_MAX,
  SATASUPE_POWERS,
  SATASUPE_SEVERE_WOUND_LIMIT,
  type SatasupeEnvironmentId,
  type SatasupeGiftId,
  type SatasupeNamed,
  type SatasupePowerId,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-catalog';
import type {
  SatasupeCharacter,
  SatasupeKarma,
  SatasupeKarmaPart,
  SatasupeVehicle,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import {
  type SatasupeMergedWeapon,
  satasupeMergedWeaponsOf,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-merged-weapons';
import {
  SATASUPE_ABILITY_FIELD_NAMES as A,
  SATASUPE_FIELD_NAMES as N,
  satasupeWeaponGroupNamesOf,
  WEAPON_SECTION_NAME,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-reference-names';
import { satasupeSingleLineOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-single-line';

/** 決まったグループの名前 */
const BASIC_GROUP = '基本';

/** 乗物の荷物の枠を置くグループの名前 */
const CARGO_GROUP = '荷物';

/** 肉体点と精神点の項目の設定。最小値のベースが 0 で、増減でエフェクトを出す */
const POINTS_SETTINGS = { min: 0, changeEffect: true } as const;

/** 肉体点と精神点の初期値。現在値と最大値がどちらも最大値 */
const FULL_POINTS = { current: SATASUPE_POINT_MAX, max: SATASUPE_POINT_MAX } as const;

/** 現在値と最大値がどちらも空の文字のリソースの値 */
const NO_POINTS = { current: '', max: '' } as const;

/**
 * サタスペのキャラクターからゲームデータを作る。セクションはリソース、能力値、装備品、乗物、アジト、武器、カルマ、
 * 状態、プロフィールの順に並べ、中身のないグループとセクションも返す。
 *
 * @param character サタスペのキャラクター
 * @returns ゲームデータのセクション
 */
export function satasupeGameDataOf(character: SatasupeCharacter): PieceSection[] {
  const belongings = satasupeBelongingsOf(character);
  const placement = satasupeBelongingPlacementOf(belongings, character.equipmentLimit);
  return [
    resourceSection(character),
    abilitySection(character),
    equipmentSection(character, placement.worn),
    vehicleSection(belongings.vehicles, placement.cargo),
    hideoutSection(character, placement.hideout),
    weaponSection(satasupeMergedWeaponsOf(belongings.weapons)),
    karmaSection(character),
    conditionSection(character),
    profileSection(character),
  ];
}

/**
 * リソースのセクションを作る。グループ「基本」に、肉体点と精神点とサイフのリソースの項目、肉体重傷と精神重傷の計算の項目、
 * 性業値の数値の項目を置き、ポップアップ表示にする。肉体点と精神点は値を入れずに初期値を最大値にし、
 * サイフの現在値と最大値には生活の値を入れる。
 *
 * @param character サタスペのキャラクター
 * @returns リソースのセクション
 */
function resourceSection(character: SatasupeCharacter): PieceSection {
  const { life } = character.environments;
  return {
    name: 'リソース',
    groups: [
      {
        name: BASIC_GROUP,
        settings: { popup: true },
        fields: [
          resourcePieceFieldOf(N.bodyPoints, NO_POINTS, { settings: POINTS_SETTINGS, initial: FULL_POINTS }),
          resourcePieceFieldOf(N.mentalPoints, NO_POINTS, { settings: POINTS_SETTINGS, initial: FULL_POINTS }),
          resourcePieceFieldOf(N.wallet, { current: life, max: life }, { settings: { min: 0 } }),
          calcPieceFieldOf(N.bodyWound, { formula: atOrBelowFormula(N.bodyPoints, SATASUPE_SEVERE_WOUND_LIMIT) }),
          calcPieceFieldOf(N.mentalWound, { formula: atOrBelowFormula(N.mentalPoints, SATASUPE_SEVERE_WOUND_LIMIT) }),
          numberPieceFieldOf(N.emotion, character.emotion),
        ],
      },
    ],
  };
}

/**
 * 能力値のセクションを作る。グループ「環境値」「天分値」「戦闘力」に、ルールの名前の数値の項目を置き、
 * グループ「判定」に、初期値が既定のファンブル率の数値の項目を置く。
 *
 * @param character サタスペのキャラクター
 * @returns 能力値のセクション
 */
function abilitySection(character: SatasupeCharacter): PieceSection {
  return {
    name: '能力値',
    groups: [
      abilityGroup('環境値', SATASUPE_ENVIRONMENTS, character.environments),
      abilityGroup('天分値', SATASUPE_GIFTS, character.gifts),
      abilityGroup('戦闘力', SATASUPE_POWERS, character.powers),
      { name: '判定', fields: [numberPieceFieldOf(N.fumble, '', { initial: SATASUPE_DEFAULT_FUMBLE })] },
    ],
  };
}

/**
 * 能力値のグループを作る。能力値ごとに、ルールの名前の数値の項目を、一覧の順に置く。
 *
 * @param name グループの名前
 * @param abilities 能力値の一覧
 * @param values 能力値ごとの取り込む値
 * @returns 能力値のグループ
 */
function abilityGroup<Id extends SatasupeEnvironmentId | SatasupeGiftId | SatasupePowerId>(
  name: string,
  abilities: readonly SatasupeNamed<Id>[],
  values: Readonly<Record<Id, string>>
): PieceGroup {
  return { name, fields: abilities.map(({ id }) => numberPieceFieldOf(A[id], values[id])) };
}

/**
 * 装備品のセクションを作る。グループ「身に着けている」に、単位が「枠」の装備限界の数値の項目と、枠を置く。
 *
 * @param character サタスペのキャラクター
 * @param worn 身に着けているの枠の値
 * @returns 装備品のセクション
 */
function equipmentSection(character: SatasupeCharacter, worn: readonly string[]): PieceSection {
  return {
    name: '装備品',
    groups: [
      {
        name: '身に着けている',
        fields: [
          numberPieceFieldOf(N.equipmentLimit, character.equipmentLimit, { settings: { unit: '枠' } }),
          ...slotFieldsOf(worn),
        ],
      },
    ],
  };
}

/**
 * 乗物のセクションを作る。乗物の持ち物ごとに、名称に名前の番号を付けた名前のグループを作り、その中のグループ「基本」に
 * スピードと車体と荷物と特殊機能のテキストの項目を、「荷物」にその乗物の荷物の枠を置く。
 *
 * @param vehicles 乗物の持ち物
 * @param cargo 乗物の持ち物ごとの荷物の枠の値。乗物の持ち物と同じ数と順
 * @returns 乗物のセクション。乗物の持ち物がなければグループのないセクション
 */
function vehicleSection(
  vehicles: readonly SatasupeBelonging<SatasupeVehicle>[],
  cargo: readonly (readonly string[])[]
): PieceSection {
  const names = numberedNamesOf(vehicles.map((vehicle) => vehicle.name));
  return {
    name: '乗物',
    groups: vehicles.map(({ row: vehicle }, index) => ({
      name: names[index],
      fields: [],
      groups: [
        {
          name: BASIC_GROUP,
          fields: [
            textPieceFieldOf(N.vehicleSpeed, vehicle.speed),
            textPieceFieldOf(N.vehicleFrame, vehicle.frame),
            textPieceFieldOf(N.vehicleBurden, vehicle.burden),
            textPieceFieldOf(N.vehicleNotes, vehicle.notes),
          ],
        },
        { name: CARGO_GROUP, fields: slotFieldsOf(cargo[index]) },
      ],
    })),
  };
}

/**
 * アジトのセクションを作る。グループ「基本」に場所と快適度とセキュリティの項目を、「置いてある物」に枠を置く。
 *
 * @param character サタスペのキャラクター
 * @param hideout アジトの枠の値
 * @returns アジトのセクション
 */
function hideoutSection(character: SatasupeCharacter, hideout: readonly string[]): PieceSection {
  const { place, comfort, security } = character.hideout;
  return {
    name: 'アジト',
    groups: [
      {
        name: BASIC_GROUP,
        fields: [
          textPieceFieldOf(N.hideoutPlace, place),
          numberPieceFieldOf(N.comfort, comfort),
          textPieceFieldOf(N.security, security),
        ],
      },
      { name: '置いてある物', fields: slotFieldsOf(hideout) },
    ],
  };
}

/**
 * 武器のセクションを、テーブル表示のセクションとして作る。まとめた武器ごとに、武器のグループの名前のグループに、
 * 命中とダメージの式と射程と必殺と特殊機能の項目を置く。
 *
 * @param weapons まとめた武器
 * @returns 武器のセクション。まとめた武器がなければグループのないセクション
 */
function weaponSection(weapons: readonly SatasupeMergedWeapon[]): PieceSection {
  const names = satasupeWeaponGroupNamesOf(weapons);
  return {
    name: WEAPON_SECTION_NAME,
    settings: { table: true },
    groups: weapons.map((weapon, index) => ({
      name: names[index],
      fields: [
        textPieceFieldOf(N.weaponAccuracy, weapon.accuracy),
        textPieceFieldOf(N.weaponDamage, damageFormulaOf(weapon.damage)),
        textPieceFieldOf(N.weaponRange, weapon.range),
        numberPieceFieldOf(N.weaponCritical, weapon.critical),
        textPieceFieldOf(N.weaponNotes, weapon.notes),
      ],
    })),
  };
}

/**
 * カルマのセクションを作る。空でない値のあるカルマごとに、カルマ名の 1 行の値の名前のグループに、
 * 異能と代償の長文の項目を置く。
 *
 * @param character サタスペのキャラクター
 * @returns カルマのセクション。空でない値のあるカルマがなければグループのないセクション
 */
function karmaSection(character: SatasupeCharacter): PieceSection {
  return {
    name: 'カルマ',
    groups: character.karmas.filter(hasFilledValue).map((karma) => ({
      name: satasupeSingleLineOf(karma.name),
      fields: [
        notePieceFieldOf(N.talent, karmaPartTextOf(karma.talent)),
        notePieceFieldOf(N.price, karmaPartTextOf(karma.price)),
      ],
    })),
  };
}

/**
 * 状態のセクションを作る。グループ「基本」に、トラウマと中毒とトリコと SAN とクトゥルフ神話知識のテキストの項目を置く。
 *
 * @param character サタスペのキャラクター
 * @returns 状態のセクション
 */
function conditionSection(character: SatasupeCharacter): PieceSection {
  const { trauma, addiction, prisoner, san, cthulhu } = character.conditions;
  return {
    name: '状態',
    groups: [
      {
        name: BASIC_GROUP,
        fields: [
          textPieceFieldOf(N.trauma, trauma),
          textPieceFieldOf(N.addiction, addiction),
          textPieceFieldOf(N.prisoner, prisoner),
          textPieceFieldOf(N.san, san),
          textPieceFieldOf(N.cthulhu, cthulhu),
        ],
      },
    ],
  };
}

/**
 * プロフィールのセクションを作る。グループ「基本」にプロフィールの項目を並べ、趣味は空でない名前を「、」でつなぎ、
 * 最後に参照元の長文の項目を置く。
 *
 * @param character サタスペのキャラクター
 * @returns プロフィールのセクション
 */
function profileSection(character: SatasupeCharacter): PieceSection {
  const { profile } = character;
  return {
    name: 'プロフィール',
    groups: [
      {
        name: BASIC_GROUP,
        fields: [
          textPieceFieldOf(N.kana, profile.kana),
          textPieceFieldOf(N.player, profile.player),
          textPieceFieldOf(N.team, profile.team),
          textPieceFieldOf(N.surface, profile.surface),
          textPieceFieldOf(N.alliance, profile.alliance),
          textPieceFieldOf(N.hierarchy, profile.hierarchy),
          textPieceFieldOf(N.homeland, profile.homeland),
          textPieceFieldOf(N.sex, profile.sex),
          textPieceFieldOf(N.age, profile.age),
          textPieceFieldOf(N.style, profile.style),
          textPieceFieldOf(N.likes, profile.likes),
          textPieceFieldOf(N.dislikes, profile.dislikes),
          textPieceFieldOf(N.favorites, profile.favorites),
          textPieceFieldOf(N.movie, profile.movie),
          textPieceFieldOf(N.languages, profile.languages),
          textPieceFieldOf(N.hobbies, filledTextOf([{ values: character.hobbies, separator: '、' }])),
          notePieceFieldOf(N.memo, profile.memo),
          notePieceFieldOf(N.sheetUrl, character.sheetUrl),
        ],
      },
    ],
  };
}

/**
 * 枠の項目を作る。枠の値ごとに「アイテム」のテキストの項目を作る。
 *
 * @param values 枠の値の並び
 * @returns 枠の項目の並び。枠の値と同じ数と順
 */
function slotFieldsOf(values: readonly string[]): PieceField[] {
  return values.map((value) => textPieceFieldOf(N.item, value));
}

/**
 * 異能か代償の長文を値を並べた文で作る。1 行目に名前、2 行目に「使用:」「対象:」「判定:」を付けた値を半角の空白で並べ、
 * 3 行目に「効果:」を付けた効果を置く。空の値は名前ごと省き、残る値のない行は作らない。
 *
 * @param part 異能か代償
 * @returns 長文。値が全部空の文字なら空の文字
 */
function karmaPartTextOf(part: SatasupeKarmaPart): string {
  return filledTextOf([
    { values: [part.name] },
    {
      values: [
        { value: part.use, label: '使用:' },
        { value: part.target, label: '対象:' },
        { value: part.check, label: '判定:' },
      ],
      separator: ' ',
    },
    { values: [{ value: part.effect, label: '効果:' }] },
  ]);
}

/**
 * カルマに空でない値があるかを見る。カルマ名と、異能と代償のそれぞれの名前と使用と対象と判定と効果を見る。
 *
 * @param karma カルマ
 * @returns どれかの値が空の文字でなければ true
 */
function hasFilledValue(karma: SatasupeKarma): boolean {
  const values = [karma.name, ...karmaPartValuesOf(karma.talent), ...karmaPartValuesOf(karma.price)];
  return values.some((value) => value !== '');
}

/**
 * 異能か代償の値を並べる。
 *
 * @param part 異能か代償
 * @returns 名前と使用と対象と判定と効果の並び
 */
function karmaPartValuesOf(part: SatasupeKarmaPart): string[] {
  return [part.name, part.use, part.target, part.check, part.effect];
}
