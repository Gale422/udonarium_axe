/**
 * 欄の案。
 *
 * アリアンロッド2E のキャラクターとスキルの置き場から、コマの見出し・項目・設定を、取り込みの中間の形で作る。
 * パレットと、サイトの項目名は持たない。
 */
import { markedName } from '@axe/domain/character/import/axe-notation';
import { ImportedGroup, ImportedSection } from '@axe/domain/character/import/imported-character';
import { noteFieldOf, numberFieldOf, resourceFieldOf, textFieldOf } from '@axe/domain/character/import/imported-fields';
import { joinFilled } from '@axe/domain/character/import/joined-text';
import { AR2E_ABILITIES, AR2E_CHECKS } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-catalog';
import { Ar2eCharacter, Ar2eSkill } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import {
  abilityFieldNames,
  AR2E_FIELD_NAMES as N,
  checkFieldNames,
  RESOURCE_GROUP_NAME,
  RESOURCE_SECTION_NAME,
  sheetGroupNameOf,
  SKILL_SECTION_NAME,
  SkillHeading,
} from '@axe/domain/character/import/system-profiles/ar2e/reference-names';

/** 決まった中の見出しの名前 */
const BASIC_GROUP = '基本';

/** HP と MP の項目の設定。0 より下にならず、増減でエフェクトを出せる */
const POINTS_SETTINGS = { min: 0, changeEffect: true } as const;

/** ダイス数の項目の設定。「2D」と読めるように単位 D を付ける */
const DICE_SETTINGS = { unit: 'D' } as const;

/** 0 か空なら「―」にするコストの書き方（ゆとシートの閲覧画面と同じ） */
const COST_SHOWN_AS_NONE: ReadonlySet<string> = new Set(['', '0']);

/** コストが 0 か空のときの表示 */
const NO_COST = '―';

/**
 * コマの欄を作る。中身のない欄は作らない。
 *
 * @param character アリアンロッド2E のキャラクター
 * @param skills スキルの置き場
 * @returns 取り込みの中間の形の欄（作った順）
 */
export function layoutAr2eSheet(character: Ar2eCharacter, skills: readonly SkillHeading[]): ImportedSection[] {
  return [
    resourceSection(character),
    abilitySection(character),
    checkSection(character),
    battleSection(character),
    skillSection(skills),
    belongingsSection(character),
    geisSection(character),
    connectionSection(character),
    profileSection(character),
  ].filter((section) => section.groups.length > 0);
}

/**
 * リソースの欄を作る。中の見出し「基本」に、HP・MP・フェイトのリソースの項目と、
 * フェイト使用上限・行動値・移動力・物理防御力・魔法防御力の数値の項目を置き、ポップアップ表示を付ける。
 * リソースの項目は、現在値と最大値に同じ値を置く。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns リソースの欄
 */
function resourceSection(character: Ar2eCharacter): ImportedSection {
  const { resources, battle } = character;
  return section(RESOURCE_SECTION_NAME, [
    {
      label: RESOURCE_GROUP_NAME,
      settings: { popup: true },
      fields: [
        resourceFieldOf(N.hp, resources.hp, resources.hp, POINTS_SETTINGS),
        resourceFieldOf(N.mp, resources.mp, resources.mp, POINTS_SETTINGS),
        resourceFieldOf(N.fate, resources.fate, resources.fate, { min: 0 }),
        numberFieldOf(N.fateLimit, resources.fateLimit, { min: 0 }),
        numberFieldOf(N.initiative, battle.initiative),
        numberFieldOf(N.movement, battle.movement, { unit: 'm', min: 0 }),
        numberFieldOf(N.physicalDefense, battle.physicalDefense, { min: 0 }),
        numberFieldOf(N.magicalDefense, battle.magicalDefense, { min: 0 }),
      ],
    },
  ]);
}

/**
 * 能力値の欄を作る。能力値ごとに、基本値と能力値の数値の項目を置く。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns 能力値の欄
 */
function abilitySection(character: Ar2eCharacter): ImportedSection {
  const fields = AR2E_ABILITIES.flatMap((ability) => {
    const names = abilityFieldNames(ability);
    const score = character.abilities[ability.id];
    return [numberFieldOf(names.base, score.base), numberFieldOf(names.bonus, score.bonus)];
  });
  return section('能力値', [{ label: BASIC_GROUP, fields }]);
}

/**
 * 判定の欄を作る。中の見出し「能力値判定」と「特殊な判定」に、判定ごとのダイス数と固定値の項目を置く。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns 判定の欄
 */
function checkSection(character: Ar2eCharacter): ImportedSection {
  const fieldsOf = (kind: 'ability' | 'special') =>
    AR2E_CHECKS.filter((check) => check.kind === kind).flatMap((check) => {
      const names = checkFieldNames(check);
      const score = character.checks[check.id];
      return [numberFieldOf(names.dice, score.dice, DICE_SETTINGS), numberFieldOf(names.modifier, score.modifier)];
    });
  return section('判定', [
    { label: '能力値判定', fields: fieldsOf('ability') },
    { label: '特殊な判定', fields: fieldsOf('special') },
  ]);
}

/**
 * 戦闘の欄を作る。命中・攻撃力・回避のダイス数と値、右手と左手の命中と攻撃力の項目を置く。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns 戦闘の欄
 */
function battleSection(character: Ar2eCharacter): ImportedSection {
  const { accuracy, attack, evasion } = character.battle;
  return section('戦闘', [
    {
      label: BASIC_GROUP,
      fields: [
        numberFieldOf(N.accuracyDice, accuracy.dice, DICE_SETTINGS),
        numberFieldOf(N.accuracy, accuracy.total),
        numberFieldOf(N.attackDice, attack.dice, DICE_SETTINGS),
        numberFieldOf(N.attack, attack.total),
        numberFieldOf(N.evasionDice, evasion.dice, DICE_SETTINGS),
        numberFieldOf(N.evasion, evasion.modifier),
        numberFieldOf(N.rightAccuracy, accuracy.right),
        numberFieldOf(N.rightAttack, attack.right),
        numberFieldOf(N.leftAccuracy, accuracy.left),
        numberFieldOf(N.leftAttack, attack.left),
      ],
    },
  ]);
}

/**
 * スキルの欄を作る。タイミングの見出しを中の見出しにし、スキルごとに、スキルの説明の長文の項目を置く。
 *
 * @param skills スキルの置き場
 * @returns スキルの欄
 */
function skillSection(skills: readonly SkillHeading[]): ImportedSection {
  return section(
    SKILL_SECTION_NAME,
    skills.map((heading) => ({
      label: heading.name,
      fields: heading.skills.map((placed) => noteFieldOf(placed.itemName, skillDescriptionOf(placed.skill))),
    }))
  );
}

/**
 * スキルの説明の文を作る。並びは、ゆとシートのスキルの表と同じ。空の項目と、中身が全部空の行は省く。
 * コストが 0 か空なら「―」にする。
 *
 * @param skill スキル
 * @returns スキルの説明の文
 */
export function skillDescriptionOf(skill: Ar2eSkill): string {
  const item = (label: string, text: string) => (text === '' ? '' : `[${label}:${text}]`);
  const cost = COST_SHOWN_AS_NONE.has(skill.cost) ? NO_COST : skill.cost;
  return joinFilled(
    [
      markedName(skill.name) + item('取得元', skill.source) + item('分類', skill.category),
      item('SL', skill.level) + item('タイミング', skill.timing) + item('判定', skill.check),
      item('対象', skill.target) + item('射程', skill.range),
      `[コスト:${cost}]` + item('使用条件', skill.requirement),
      skill.effect === '' ? '' : `[効果]:${skill.effect}`,
    ],
    '\n'
  );
}

/**
 * 携行品・所持品の欄を作る。所持金と、携行品・所持品の内容の項目を置く。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns 携行品・所持品の欄
 */
function belongingsSection(character: Ar2eCharacter): ImportedSection {
  const { belongings } = character;
  return section('携行品・所持品', [
    {
      label: BASIC_GROUP,
      fields: [numberFieldOf(N.money, belongings.money, { unit: 'G', min: 0 }), noteFieldOf(N.items, belongings.items)],
    },
  ]);
}

/**
 * 誓約の欄を作る。誓約ごとに、誓約の名前の中の見出しに、成長点と恩恵・束縛などの項目を置く。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns 誓約の欄。誓約がなければ、中の見出しのない欄
 */
function geisSection(character: Ar2eCharacter): ImportedSection {
  return section(
    '誓約',
    character.geises.map((geis) => ({
      label: sheetGroupNameOf(geis.name),
      fields: [numberFieldOf(N.geisGrowth, geis.growth), noteFieldOf(N.geisNote, geis.note)],
    }))
  );
}

/**
 * コネクションの欄を作る。コネクションごとに、相手の名前の中の見出しに、関係と備考の項目を置く。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns コネクションの欄。コネクションがなければ、中の見出しのない欄
 */
function connectionSection(character: Ar2eCharacter): ImportedSection {
  return section(
    'コネクション',
    character.connections.map((connection) => ({
      label: sheetGroupNameOf(connection.name),
      fields: [textFieldOf(N.connectionRelation, connection.relation), textFieldOf(N.connectionNote, connection.note)],
    }))
  );
}

/**
 * プロフィールの欄を作る。
 *
 * @param character アリアンロッド2E のキャラクター
 * @returns プロフィールの欄
 */
function profileSection(character: Ar2eCharacter): ImportedSection {
  const { profile } = character;
  return section('プロフィール', [
    {
      label: BASIC_GROUP,
      fields: [
        textFieldOf(N.player, profile.player),
        numberFieldOf(N.level, profile.level, { min: 1 }),
        textFieldOf(N.race, profile.race),
        textFieldOf(N.gender, profile.gender),
        textFieldOf(N.age, profile.age),
        textFieldOf(N.mainClass, profile.mainClass),
        textFieldOf(N.supportClass, profile.supportClass),
        textFieldOf(N.titleClass, profile.titleClass),
        textFieldOf(N.guild, profile.guild),
        noteFieldOf(N.note, profile.note),
        noteFieldOf(N.sheetUrl, profile.sheetUrl),
      ],
    },
  ]);
}

/**
 * 欄を作る。
 *
 * @param label 欄の名前
 * @param groups 中の見出し
 * @returns 欄
 */
function section(label: string, groups: ImportedGroup[]): ImportedSection {
  return { label, groups };
}
