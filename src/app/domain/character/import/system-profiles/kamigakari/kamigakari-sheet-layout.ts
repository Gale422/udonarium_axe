/**
 * 神我狩の欄の案。
 *
 * 神我狩のキャラクターと表の行から、コマの見出し・項目・設定を、取り込みの中間の形で作る。
 * 霊紋と感情を一覧の決まった値で作り、主能力値を計算の欄にし、武器・特性とタレント・コネクションを表で見せ、
 * 所持品を所持品ごとの中の見出しにする。
 * パレットと、サイトの項目名は持たない。
 */
import { HeadingEntry } from '@axe/domain/character/import/axe-notation';
import { ImportedSection } from '@axe/domain/character/import/imported-character';
import {
  calcFieldOf,
  noteFieldOf,
  numberFieldOf,
  resourceFieldOf,
  tableSectionOf,
  textFieldOf,
} from '@axe/domain/character/import/imported-fields';
import { joinFilled } from '@axe/domain/character/import/joined-text';
import {
  KAMIGAKARI_ABILITIES,
  KAMIGAKARI_EMOTIONS,
  KAMIGAKARI_LIFE_BURN_ABILITY,
  KAMIGAKARI_SPIRIT_MARKS,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-catalog';
import {
  KamigakariCharacter,
  KamigakariItem,
  KamigakariTalent,
  KamigakariWeapon,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import {
  abilityFieldNames,
  BASIC_GROUP_NAME,
  KAMIGAKARI_FIELD_NAMES as N,
  KAMIGAKARI_SECTION_NAMES as S,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-reference-names';

/** 生命力と霊紋の項目の設定。0 より下にならず、増減でエフェクトを出せる */
const POINTS_SETTINGS = { min: 0, changeEffect: true } as const;

/** 所持品の個数の項目の設定。0 より下にならない */
const ITEM_COUNT_SETTINGS = { min: 0 } as const;

/** 移動の項目の設定。盤面の移動範囲が、単位を読んでマス数として使う */
const MOVEMENT_SETTINGS = { unit: 'マス', min: 0 } as const;

/** 武器を装備していることを表す、装備の列の文字 */
const EQUIPPED_MARK = '○';

/**
 * コマの欄を作る。中身のない欄は作らない。
 *
 * @param character 神我狩のキャラクター
 * @param weaponRows 武器の表の行
 * @param talentRows 特性とタレントの表の行
 * @param itemRows 所持品の表の行
 * @returns 取り込みの中間の形の欄（作った順）
 */
export function layoutKamigakariSheet(
  character: KamigakariCharacter,
  weaponRows: readonly HeadingEntry<KamigakariWeapon>[],
  talentRows: readonly HeadingEntry<KamigakariTalent>[],
  itemRows: readonly HeadingEntry<KamigakariItem>[]
): ImportedSection[] {
  return [
    resourceSection(character),
    abilitySection(character),
    battleSection(character),
    weaponSection(weaponRows),
    talentSection(talentRows),
    itemSection(itemRows),
    connectionSection(character),
    profileSection(character),
  ].filter((section) => section.groups.length > 0);
}

/**
 * リソースの欄を作る。中の見出し「基本」に、生命力・霊紋・感情のリソースの項目と、行動値・移動・装甲・結界の
 * 数値の項目を置き、ポップアップ表示を付ける。霊紋と感情は、神我狩の一覧の決まった値にする。
 *
 * @param character 神我狩のキャラクター
 * @returns リソースの欄
 */
function resourceSection(character: KamigakariCharacter): ImportedSection {
  return {
    label: S.resource,
    groups: [
      {
        label: BASIC_GROUP_NAME,
        settings: { popup: true },
        fields: [
          resourceFieldOf(N.life, character.life, character.life, POINTS_SETTINGS),
          resourceFieldOf(N.spiritMarks, KAMIGAKARI_SPIRIT_MARKS, KAMIGAKARI_SPIRIT_MARKS, POINTS_SETTINGS),
          resourceFieldOf(N.emotions, KAMIGAKARI_EMOTIONS.filled, KAMIGAKARI_EMOTIONS.slots, { min: 0 }),
          numberFieldOf(N.initiative, character.initiative),
          numberFieldOf(N.movement, character.movement, MOVEMENT_SETTINGS),
          numberFieldOf(N.fullMovement, character.fullMovement, MOVEMENT_SETTINGS),
          numberFieldOf(N.armor, character.armor),
          numberFieldOf(N.barrier, character.barrier),
        ],
      },
    ],
  };
}

/**
 * 能力値の欄を作る。中の見出し「基本」に、能力値ごとに能力基本値と判定値の数値の項目を置き、最後に、
 * 能力基本値の最大を出す主能力値の計算の項目を置く。
 *
 * @param character 神我狩のキャラクター
 * @returns 能力値の欄
 */
function abilitySection(character: KamigakariCharacter): ImportedSection {
  return {
    label: S.ability,
    groups: [
      {
        label: BASIC_GROUP_NAME,
        fields: [
          ...KAMIGAKARI_ABILITIES.flatMap((ability) => [
            numberFieldOf(abilityFieldNames(ability).base, character.abilities[ability.id].base),
            numberFieldOf(abilityFieldNames(ability).check, character.abilities[ability.id].check),
          ]),
          calcFieldOf(
            N.mainAbility,
            `max(${KAMIGAKARI_ABILITIES.map((ability) => abilityFieldNames(ability).base).join(',')})`
          ),
        ],
      },
    ],
  };
}

/**
 * 戦闘能力値の欄を作る。中の見出し「基本」に、戦闘能力値、両手攻撃の値、生命燃焼時の生命力の数値の項目を置く。
 * 生命燃焼時の生命力は、神我狩の一覧が決める能力値の、能力基本値にする。
 *
 * @param character 神我狩のキャラクター
 * @returns 戦闘能力値の欄
 */
function battleSection(character: KamigakariCharacter): ImportedSection {
  const { battle, dualAttack } = character;
  return {
    label: S.battle,
    groups: [
      {
        label: BASIC_GROUP_NAME,
        fields: [
          numberFieldOf(N.accuracy, battle.accuracy),
          numberFieldOf(N.evasion, battle.evasion),
          numberFieldOf(N.activation, battle.activation),
          numberFieldOf(N.resistance, battle.resistance),
          numberFieldOf(N.insight, battle.insight),
          numberFieldOf(N.physicalDamage, battle.physicalDamage),
          numberFieldOf(N.magicalDamage, battle.magicalDamage),
          numberFieldOf(N.dualAccuracy, dualAttack.accuracy),
          numberFieldOf(N.dualDamage, dualAttack.damage),
          numberFieldOf(N.lifeBurn, character.abilities[KAMIGAKARI_LIFE_BURN_ABILITY].base),
        ],
      },
    ],
  };
}

/**
 * 武器の欄を、表で見せる欄として作る。武器の表の行ごとに、行の名前の中の見出し（行）に、テキストの項目（列）を置く。
 *
 * @param weaponRows 武器の表の行
 * @returns 武器の欄。行がなければ、中の見出しのない欄
 */
function weaponSection(weaponRows: readonly HeadingEntry<KamigakariWeapon>[]): ImportedSection {
  return tableSectionOf(
    S.weapon,
    weaponRows.map(({ value: weapon, headingName }) => ({
      label: headingName,
      fields: [
        textFieldOf(N.weaponEquipped, weapon.equipped ? EQUIPPED_MARK : ''),
        textFieldOf(N.weaponGrip, weapon.grip ?? ''),
        textFieldOf(N.weaponCategory, weapon.category ?? ''),
        textFieldOf(N.weaponRange, weapon.range),
        textFieldOf(N.weaponTarget, weapon.target),
        textFieldOf(N.weaponResist, weapon.resist),
        textFieldOf(N.weaponAccuracy, weapon.accuracy),
        textFieldOf(N.weaponDamage, weapon.damage),
        textFieldOf(N.weaponNotes, weapon.notes),
      ],
    }))
  );
}

/**
 * 特性とタレントの欄を、表で見せる欄として作る。表の行ごとに、行の名前の中の見出し（行）に、
 * 効果は長文、ほかはテキストの項目（列）を置く。
 *
 * @param talentRows 特性とタレントの表の行
 * @returns 特性とタレントの欄。行がなければ、中の見出しのない欄
 */
function talentSection(talentRows: readonly HeadingEntry<KamigakariTalent>[]): ImportedSection {
  return tableSectionOf(
    S.talent,
    talentRows.map(({ value: talent, headingName }) => ({
      label: headingName,
      fields: [
        textFieldOf(N.talentTiming, talent.timing),
        textFieldOf(N.talentRange, talent.range),
        textFieldOf(N.talentTarget, talent.target),
        textFieldOf(N.talentCost, talent.cost),
        textFieldOf(N.talentLimit, talent.limit),
        noteFieldOf(N.talentEffect, talent.effect),
        textFieldOf(N.talentSource, talent.source),
      ],
    }))
  );
}

/**
 * 所持品の欄を作る。表では見せず、所持品の表の行ごとに、行の名前の中の見出しに、個数の数値の項目と、
 * 備考のテキストの項目を置く。
 *
 * @param itemRows 所持品の表の行
 * @returns 所持品の欄。行がなければ、中の見出しのない欄
 */
function itemSection(itemRows: readonly HeadingEntry<KamigakariItem>[]): ImportedSection {
  return {
    label: S.item,
    groups: itemRows.map(({ value: item, headingName }) => ({
      label: headingName,
      fields: [numberFieldOf(N.itemCount, item.count, ITEM_COUNT_SETTINGS), textFieldOf(N.itemNotes, item.notes)],
    })),
  };
}

/**
 * コネクションの欄を、表で見せる欄として作る。相手ごとに、書かれたままの名前の中の見出し（行）に、関係の項目を置く。
 *
 * @param character 神我狩のキャラクター
 * @returns コネクションの欄。コネクションがなければ、中の見出しのない欄
 */
function connectionSection(character: KamigakariCharacter): ImportedSection {
  return tableSectionOf(
    S.connection,
    character.connections.map((connection) => ({
      label: connection.name,
      fields: [textFieldOf(N.connectionRelation, connection.relation)],
    }))
  );
}

/**
 * プロフィールの欄を作る。中の見出し「基本」に、レベル、種族と称号（型とタイプを付ける）、表の職業、組織、性別、年齢、
 * ライフパスの名前、所持金、その他メモ、参照元の項目を置く。
 *
 * @param character 神我狩のキャラクター
 * @returns プロフィールの欄
 */
function profileSection(character: KamigakariCharacter): ImportedSection {
  const { profile } = character;
  const { lifePath } = profile;
  return {
    label: S.profile,
    groups: [
      {
        label: BASIC_GROUP_NAME,
        fields: [
          numberFieldOf(N.level, profile.level, { min: 1 }),
          textFieldOf(
            N.species,
            joinFilled([profile.species, profile.speciesType ? `${profile.speciesType}型` : ''], ' ')
          ),
          textFieldOf(
            N.mainTitle,
            joinFilled([profile.mainTitle, profile.mainTitleType ? `タイプ${profile.mainTitleType}` : ''], ' ')
          ),
          textFieldOf(
            N.subTitle,
            joinFilled([profile.subTitle, profile.subTitleType ? `タイプ${profile.subTitleType}` : ''], ' ')
          ),
          textFieldOf(N.surfaceJob, profile.surfaceJob),
          textFieldOf(N.organization, profile.organization),
          textFieldOf(N.sex, profile.sex),
          textFieldOf(N.age, profile.age),
          textFieldOf(N.origin, lifePath.origin),
          textFieldOf(N.markPosition, lifePath.markPosition),
          textFieldOf(N.markShape, lifePath.markShape),
          textFieldOf(N.purpose, lifePath.purpose),
          numberFieldOf(N.money, profile.money, { unit: 'G' }),
          noteFieldOf(N.memo, profile.memo),
          noteFieldOf(N.sheetUrl, profile.sheetUrl),
        ],
      },
    ],
  };
}
