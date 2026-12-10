/**
 * アリアンロッド2E のゲームデータの作り方。
 *
 * アリアンロッド2E のキャラクターと名前のあるスキルから、仕様書の順のセクションとグループと項目のゲームデータを作る。
 * フェイト使用上限と判定と戦闘のダイス数と判定の固定値に初期値を付け、スキルをタイミングの名前の並びの順のグループに
 * スキルの説明の長文の項目で置き、空でない値のある誓約とコネクションの行をグループにし、携行品・所持品の内容を
 * 書かれた内容と所持品の行を並べた文にし、「CL」を含む装備の欄をつないだ項目をテキストの項目にする。
 * パレットとサイトの項目名は持たない。
 */
import { referenceTo } from '@axe/domain/character/import/axe-notation';
import { type FilledTextLine, filledTextOf } from '@axe/domain/character/import/sheet-import-filled-text';
import type {
  PieceFieldSettings,
  PieceSection,
  PieceSingleValueField,
} from '@axe/domain/character/import/sheet-import-piece-contents';
import {
  notePieceFieldOf,
  numberPieceFieldOf,
  resourcePieceFieldOf,
  textPieceFieldOf,
} from '@axe/domain/character/import/sheet-import-piece-field';
import { AR2E_BASE_DICE } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-catalog';
import type {
  Ar2eBelongings,
  Ar2eCharacter,
  Ar2eConnection,
  Ar2eEquipmentRow,
  Ar2eEquipmentRowId,
  Ar2eGeis,
  Ar2eItem,
  Ar2eSkill,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import {
  ar2eClFormulaOf,
  type Ar2eClFormulaTarget,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-cl-formula';
import { ar2eSkillDescriptionOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-skill-description';
import { ar2eSkillsByTimingNameOf } from '@axe/domain/character/import/system-profiles/ar2e/raw-skill-heading-name';
import {
  abilityFieldNames,
  AR2E_ABILITIES,
  AR2E_CHECKS,
  AR2E_FIELD_NAMES as N,
  ar2eAbilityOf,
  type Ar2eCheckKind,
  RESOURCE_GROUP_NAME,
  RESOURCE_SECTION_NAME,
  SKILL_SECTION_NAME,
} from '@axe/domain/character/import/system-profiles/ar2e/reference-names';

/** 決まったグループの名前 */
const BASIC_GROUP = '基本';

/** HP と MP の項目の設定。0 より下にならず、増減でエフェクトを出せる */
const POINTS_SETTINGS = { min: 0, changeEffect: true } as const;

/** ダイス数の項目の設定。「2D」と読めるように単位 D を付ける */
const DICE_SETTINGS = { unit: 'D' } as const;

/**
 * アリアンロッド2E のキャラクターと名前のあるスキルからゲームデータを作る。セクションは仕様書の順に並べ、
 * 中身のないグループとセクションも返す。スキルは渡した名前のあるスキルを使い、キャラクターのスキルは読まない。
 *
 * @param character アリアンロッド2E のキャラクター
 * @param skills 名前のあるスキル（シートの順）
 * @returns ゲームデータのセクション（仕様書の順）
 */
export function ar2eGameDataOf(character: Ar2eCharacter, skills: readonly Ar2eSkill[]): PieceSection[] {
  return [
    resourceSection(character),
    abilitySection(character),
    checkSection(character),
    battleSection(character),
    skillSection(skills),
    belongingsSection(character.belongings),
    geisSection(character.geises),
    connectionSection(character.connections),
    profileSection(character),
  ];
}

/**
 * リソースのセクションを作る。グループ「基本」に、HP と MP とフェイトのリソースの項目、初期値が幸運の参照の
 * フェイト使用上限のテキストの項目、行動値と移動力の数値の項目、物理防御力と魔法防御力の項目を置き、ポップアップ表示にする。
 * リソースの項目は現在値と最大値に同じ値を入れ、物理防御力と魔法防御力は「CL」を含む装備の欄をつなげる。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns リソースのセクション
 */
function resourceSection(character: Ar2eCharacter): PieceSection {
  const { resources, battle, equipment } = character;
  return {
    name: RESOURCE_SECTION_NAME,
    groups: [
      {
        name: RESOURCE_GROUP_NAME,
        settings: { popup: true },
        fields: [
          resourcePieceFieldOf(N.hp, { current: resources.hp, max: resources.hp }, { settings: POINTS_SETTINGS }),
          resourcePieceFieldOf(N.mp, { current: resources.mp, max: resources.mp }, { settings: POINTS_SETTINGS }),
          resourcePieceFieldOf(N.fate, { current: resources.fate, max: resources.fate }, { settings: { min: 0 } }),
          textPieceFieldOf(N.fateLimit, resources.fateLimit, {
            initial: referenceTo(abilityFieldNames(ar2eAbilityOf('luk')).bonus),
          }),
          numberPieceFieldOf(N.initiative, battle.initiative),
          numberPieceFieldOf(N.movement, battle.movement, { settings: { unit: 'm', min: 0 } }),
          clJoinedFieldOf(N.physicalDefense, battle.physicalDefense, equipment, 'physicalDefense', { min: 0 }),
          clJoinedFieldOf(N.magicalDefense, battle.magicalDefense, equipment, 'magicalDefense', { min: 0 }),
        ],
      },
    ],
  };
}

/**
 * 能力値のセクションを作る。グループ「基本」に、能力値ごとに基本値と能力値の数値の項目を置く。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns 能力値のセクション
 */
function abilitySection(character: Ar2eCharacter): PieceSection {
  const fields = AR2E_ABILITIES.flatMap((ability) => {
    const names = abilityFieldNames(ability);
    const score = character.abilities[ability.id];
    return [numberPieceFieldOf(names.base, score.base), numberPieceFieldOf(names.bonus, score.bonus)];
  });
  return { name: '能力値', groups: [{ name: BASIC_GROUP, fields }] };
}

/**
 * 判定のセクションを作る。グループ「能力値判定」と「特殊な判定」に、判定ごとに、初期値が基本のダイス数の
 * ダイス数の数値の項目と、初期値が元の能力値の参照の固定値のテキストの項目を、判定の並びの順に置く。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns 判定のセクション
 */
function checkSection(character: Ar2eCharacter): PieceSection {
  const fieldsOf = (kind: Ar2eCheckKind) =>
    AR2E_CHECKS.filter((check) => check.kind === kind).flatMap((check) => {
      const score = character.checks[check.id];
      return [
        numberPieceFieldOf(check.diceName, score.dice, { settings: DICE_SETTINGS, initial: AR2E_BASE_DICE }),
        textPieceFieldOf(check.name, score.modifier, { initial: referenceTo(abilityFieldNames(check.ability).bonus) }),
      ];
    });
  return {
    name: '判定',
    groups: [
      { name: '能力値判定', fields: fieldsOf('ability') },
      { name: '特殊な判定', fields: fieldsOf('special') },
    ],
  };
}

/**
 * 戦闘のセクションを作る。グループ「基本」に、命中と攻撃力と回避のダイス数と値、右手と左手の命中と攻撃力の項目を置く。
 * ダイス数の項目の初期値は基本のダイス数にし、攻撃力の 3 つの項目は「CL」を含む装備の欄をつなげる。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns 戦闘のセクション
 */
function battleSection(character: Ar2eCharacter): PieceSection {
  const { battle, equipment } = character;
  const { accuracy, attack, evasion } = battle;
  return {
    name: '戦闘',
    groups: [
      {
        name: BASIC_GROUP,
        fields: [
          numberPieceFieldOf(N.accuracyDice, accuracy.dice, { settings: DICE_SETTINGS, initial: AR2E_BASE_DICE }),
          numberPieceFieldOf(N.accuracy, accuracy.total),
          numberPieceFieldOf(N.attackDice, attack.dice, { settings: DICE_SETTINGS, initial: AR2E_BASE_DICE }),
          clJoinedFieldOf(N.attack, attack.total, equipment, 'attack'),
          numberPieceFieldOf(N.evasionDice, evasion.dice, { settings: DICE_SETTINGS, initial: AR2E_BASE_DICE }),
          numberPieceFieldOf(N.evasion, evasion.modifier),
          numberPieceFieldOf(N.rightAccuracy, accuracy.right),
          clJoinedFieldOf(N.rightAttack, attack.right, equipment, 'rightAttack'),
          numberPieceFieldOf(N.leftAccuracy, accuracy.left),
          clJoinedFieldOf(N.leftAttack, attack.left, equipment, 'leftAttack'),
        ],
      },
    ],
  };
}

/**
 * スキルのセクションを作る。スキルをタイミングの名前ごとのグループに、タイミングの名前の並びの順に分け、
 * スキルごとに、スキル名の項目の名前で、値がスキルの説明の長文の項目を置く。
 *
 * @param skills 名前のあるスキル（シートの順）
 * @returns スキルのセクション。スキルがなければグループのないセクション
 */
function skillSection(skills: readonly Ar2eSkill[]): PieceSection {
  return {
    name: SKILL_SECTION_NAME,
    groups: ar2eSkillsByTimingNameOf(skills).map((timing) => ({
      name: timing.timingName,
      fields: timing.skills.map((skill) => notePieceFieldOf(skill.name, ar2eSkillDescriptionOf(skill))),
    })),
  };
}

/**
 * 携行品・所持品のセクションを作る。グループ「基本」に、所持金の数値の項目と、携行品・所持品の内容の長文の項目を置く。
 *
 * @param belongings 携行品・所持品
 * @returns 携行品・所持品のセクション
 */
function belongingsSection(belongings: Ar2eBelongings): PieceSection {
  return {
    name: '携行品・所持品',
    groups: [
      {
        name: BASIC_GROUP,
        fields: [
          numberPieceFieldOf(N.money, belongings.money, { settings: { unit: 'G' } }),
          notePieceFieldOf(N.items, belongingsTextOf(belongings)),
        ],
      },
    ],
  };
}

/**
 * 誓約のセクションを作る。空でない値のある誓約の行ごとに、誓約の名前のグループをシートの順に作り、
 * 成長点の数値の項目と恩恵・束縛などの長文の項目を置く。
 *
 * @param geises 誓約の表の全部の行（シートの順）
 * @returns 誓約のセクション。空でない値のある行がなければグループのないセクション
 */
function geisSection(geises: readonly Ar2eGeis[]): PieceSection {
  return {
    name: '誓約',
    groups: geises
      .filter((geis) => isFilledRow([geis.name, geis.growth, geis.note]))
      .map((geis) => ({
        name: geis.name,
        fields: [numberPieceFieldOf(N.geisGrowth, geis.growth), notePieceFieldOf(N.geisNote, geis.note)],
      })),
  };
}

/**
 * コネクションのセクションを作る。空でない値のあるコネクションの行ごとに、相手の名前のグループをシートの順に作り、
 * 関係と備考のテキストの項目を置く。
 *
 * @param connections コネクションの表の全部の行（シートの順）
 * @returns コネクションのセクション。空でない値のある行がなければグループのないセクション
 */
function connectionSection(connections: readonly Ar2eConnection[]): PieceSection {
  return {
    name: 'コネクション',
    groups: connections
      .filter((connection) => isFilledRow([connection.name, connection.relation, connection.note]))
      .map((connection) => ({
        name: connection.name,
        fields: [
          textPieceFieldOf(N.connectionRelation, connection.relation),
          textPieceFieldOf(N.connectionNote, connection.note),
        ],
      })),
  };
}

/**
 * プロフィールのセクションを作る。グループ「基本」に、プロフィールの項目を置き、最後に参照元の長文の項目を置く。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns プロフィールのセクション
 */
function profileSection(character: Ar2eCharacter): PieceSection {
  const { profile } = character;
  return {
    name: 'プロフィール',
    groups: [
      {
        name: BASIC_GROUP,
        fields: [
          textPieceFieldOf(N.player, profile.player),
          numberPieceFieldOf(N.level, profile.level, { settings: { min: 1 } }),
          textPieceFieldOf(N.race, profile.race),
          textPieceFieldOf(N.gender, profile.gender),
          textPieceFieldOf(N.age, profile.age),
          textPieceFieldOf(N.mainClass, profile.mainClass),
          textPieceFieldOf(N.supportClass, profile.supportClass),
          textPieceFieldOf(N.titleClass, profile.titleClass),
          textPieceFieldOf(N.guild, profile.guild),
          notePieceFieldOf(N.note, profile.note),
          notePieceFieldOf(N.sheetUrl, character.sheetUrl),
        ],
      },
    ],
  };
}

/**
 * 装備の表の欄をつなげる項目を作る。つないだ値があれば設定のないテキストの項目にし、なければ合計を値にした数値の項目にする。
 *
 * @param name 項目の名前
 * @param total 項目の合計
 * @param equipment 装備の表
 * @param target つなぐ項目
 * @param settings つないだ値がないときの数値の項目の設定。ないときは設定なし
 * @returns テキストか数値の項目
 */
function clJoinedFieldOf(
  name: string,
  total: string,
  equipment: Readonly<Record<Ar2eEquipmentRowId, Ar2eEquipmentRow>>,
  target: Ar2eClFormulaTarget,
  settings?: PieceFieldSettings
): PieceSingleValueField {
  const formula = ar2eClFormulaOf(total, equipment, target);
  return formula === null ? numberPieceFieldOf(name, total, { settings }) : textPieceFieldOf(name, formula);
}

/**
 * 携行品・所持品の内容を作る。書かれた内容の行の後ろに、所持品ごとの `名称[重量:…][価格:…][効果・備考など:…]` の行を並べ、
 * 空の値は名前と区切りごと省き、残る値のない行は作らない。
 *
 * @param belongings 携行品・所持品
 * @returns 携行品・所持品の内容。残る値がなければ空の文字
 */
function belongingsTextOf(belongings: Ar2eBelongings): string {
  return filledTextOf([{ values: [belongings.content] }, ...belongings.items.map(itemLineOf)]);
}

/**
 * 所持品の 1 行を、値を並べた文の 1 行にする。
 *
 * @param item 所持品の表の 1 行
 * @returns `名称[重量:…][価格:…][効果・備考など:…]` の行
 */
function itemLineOf(item: Ar2eItem): FilledTextLine {
  return {
    values: [
      item.name,
      { value: item.weight, label: '[重量:', suffix: ']' },
      { value: item.price, label: '[価格:', suffix: ']' },
      { value: item.notes, label: '[効果・備考など:', suffix: ']' },
    ],
  };
}

/**
 * 表の行に空でない値があるかを見る。
 *
 * @param values 行の値
 * @returns 空の文字でない値が 1 つでもあれば true
 */
function isFilledRow(values: readonly string[]): boolean {
  return values.some((value) => value !== '');
}
