/**
 * 神我狩のゲームデータの作り方。
 *
 * 神我狩のキャラクターと表の名前のある行から、仕様書の順のセクションとグループと項目のゲームデータを作る。
 * 霊紋と感情の初期値を一覧の決まった値にし、感情の現在値をコネクションの行の数にし、主能力値を計算の項目にし、
 * 武器と所持品のグループの名前に名前の番号を付け、選択の欄の言葉を仕様書の言葉の一覧にある時だけ使い、
 * 特性とタレントを説明の長文の項目にする。パレットとサイトの項目名は持たない。
 */
import { filledTextOf } from '@axe/domain/character/import/sheet-import-filled-text';
import { numberedNamesOf } from '@axe/domain/character/import/sheet-import-name-numbers';
import type { PieceSection } from '@axe/domain/character/import/sheet-import-piece-contents';
import {
  calcPieceFieldOf,
  notePieceFieldOf,
  numberPieceFieldOf,
  resourcePieceFieldOf,
  textPieceFieldOf,
} from '@axe/domain/character/import/sheet-import-piece-field';
import {
  KAMIGAKARI_ARMS_CATEGORIES,
  KAMIGAKARI_ARMS_GRIPS,
  KAMIGAKARI_DEFAULT_GRIP,
  KAMIGAKARI_EMOTION_SLOTS,
  KAMIGAKARI_EQUIPPED_MARK,
  KAMIGAKARI_LIFE_BURN_ABILITY,
  KAMIGAKARI_SPECIES_TYPES,
  KAMIGAKARI_SPIRIT_MARKS,
  KAMIGAKARI_TITLE_TYPES,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-catalog';
import type {
  KamigakariCharacter,
  KamigakariConnection,
  KamigakariItem,
  KamigakariTalent,
  KamigakariWeapon,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import type { KamigakariNamedRows } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-piece-contents';
import {
  abilityFieldNames,
  BASIC_GROUP_NAME,
  KAMIGAKARI_ABILITIES,
  KAMIGAKARI_FIELD_NAMES as N,
  KAMIGAKARI_SECTION_NAMES as S,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-reference-names';
import { kamigakariTalentDescriptionOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-talent-description';

/** 生命力の項目の設定。最小値のベースが 0 で、増減でエフェクトを出す */
const POINTS_SETTINGS = { min: 0, changeEffect: true } as const;

/** 霊紋の項目の設定。増減でエフェクトを出す。セッションの途中でマイナスになりうるので最小値を付けない */
const SPIRIT_MARKS_SETTINGS = { changeEffect: true } as const;

/** 所持品の個数の項目の設定。0 より下にならない */
const ITEM_COUNT_SETTINGS = { min: 0 } as const;

/** 移動の項目の設定。盤面の移動範囲が、単位を読んでマス数として使う */
const MOVEMENT_SETTINGS = { unit: 'マス', min: 0 } as const;

/**
 * 神我狩のキャラクターと表の名前のある行からゲームデータを作る。セクションは仕様書の順に並べ、
 * 中身のないグループとセクションも返す。表の行は渡した名前のある行を使い、キャラクターの表は読まない。
 *
 * @param character 神我狩のキャラクター
 * @param rows 表の名前のある行
 * @returns ゲームデータのセクション（仕様書の順）
 */
export function kamigakariGameDataOf(character: KamigakariCharacter, rows: KamigakariNamedRows): PieceSection[] {
  return [
    resourceSection(character, rows.connections.length),
    abilitySection(character),
    battleSection(character),
    weaponSection(rows.weapons),
    talentSection(rows.talents),
    itemSection(rows.items),
    connectionSection(rows.connections),
    profileSection(character),
  ];
}

/**
 * リソースのセクションを作る。グループ「基本」に、生命力と霊紋と感情のリソースの項目と、行動値と移動力と全力移動と
 * 装甲と結界の数値の項目を置き、ポップアップ表示にする。生命力の現在値と最大値には生命を入れ、霊紋は値を入れずに
 * 初期値を現在値と最大値の決まった値にし、感情は現在値にコネクションの数を入れて初期値を最大値の枠の数にする。
 *
 * @param character 神我狩のキャラクター
 * @param connectionCount コネクションの数
 * @returns リソースのセクション
 */
function resourceSection(character: KamigakariCharacter, connectionCount: number): PieceSection {
  return {
    name: S.resource,
    groups: [
      {
        name: BASIC_GROUP_NAME,
        settings: { popup: true },
        fields: [
          resourcePieceFieldOf(N.life, { current: character.life, max: character.life }, { settings: POINTS_SETTINGS }),
          resourcePieceFieldOf(
            N.spiritMarks,
            { current: '', max: '' },
            {
              settings: SPIRIT_MARKS_SETTINGS,
              initial: { current: KAMIGAKARI_SPIRIT_MARKS, max: KAMIGAKARI_SPIRIT_MARKS },
            }
          ),
          resourcePieceFieldOf(
            N.emotions,
            { current: String(connectionCount), max: '' },
            { settings: { min: 0 }, initial: { max: KAMIGAKARI_EMOTION_SLOTS } }
          ),
          numberPieceFieldOf(N.initiative, character.initiative),
          numberPieceFieldOf(N.movement, character.movement, { settings: MOVEMENT_SETTINGS }),
          numberPieceFieldOf(N.fullMovement, character.fullMovement, { settings: MOVEMENT_SETTINGS }),
          numberPieceFieldOf(N.armor, character.armor),
          numberPieceFieldOf(N.barrier, character.barrier),
        ],
      },
    ],
  };
}

/**
 * 能力値のセクションを作る。グループ「基本」に、能力値ごとに能力基本値と判定値の数値の項目を置き、最後に、
 * 能力基本値の最大を出す主能力値の計算の項目を置く。
 *
 * @param character 神我狩のキャラクター
 * @returns 能力値のセクション
 */
function abilitySection(character: KamigakariCharacter): PieceSection {
  return {
    name: S.ability,
    groups: [
      {
        name: BASIC_GROUP_NAME,
        fields: [
          ...KAMIGAKARI_ABILITIES.flatMap((ability) => [
            numberPieceFieldOf(abilityFieldNames(ability).base, character.abilities[ability.id].base),
            numberPieceFieldOf(abilityFieldNames(ability).check, character.abilities[ability.id].check),
          ]),
          calcPieceFieldOf(N.mainAbility, {
            formula: `max(${KAMIGAKARI_ABILITIES.map((ability) => abilityFieldNames(ability).base).join(',')})`,
          }),
        ],
      },
    ],
  };
}

/**
 * 戦闘能力値のセクションを作る。グループ「基本」に、戦闘能力値、両手攻撃の値、生命燃焼時の生命力の数値の項目を置く。
 * 生命燃焼時の生命力は、神我狩の一覧が決める能力値の、能力基本値にする。
 *
 * @param character 神我狩のキャラクター
 * @returns 戦闘能力値のセクション
 */
function battleSection(character: KamigakariCharacter): PieceSection {
  const { battle, dualAttack } = character;
  return {
    name: S.battle,
    groups: [
      {
        name: BASIC_GROUP_NAME,
        fields: [
          numberPieceFieldOf(N.accuracy, battle.accuracy),
          numberPieceFieldOf(N.evasion, battle.evasion),
          numberPieceFieldOf(N.activation, battle.activation),
          numberPieceFieldOf(N.resistance, battle.resistance),
          numberPieceFieldOf(N.insight, battle.insight),
          numberPieceFieldOf(N.physicalDamage, battle.physicalDamage),
          numberPieceFieldOf(N.magicalDamage, battle.magicalDamage),
          numberPieceFieldOf(N.dualAccuracy, dualAttack.accuracy),
          numberPieceFieldOf(N.dualDamage, dualAttack.damage),
          numberPieceFieldOf(N.lifeBurn, character.abilities[KAMIGAKARI_LIFE_BURN_ABILITY].base),
        ],
      },
    ],
  };
}

/**
 * 武器のセクションを、テーブル表示のセクションとして作る。武器ごとに、名前に名前の番号を付けた名前のグループに、
 * 装備と用法とカテゴリと距離と対象と抵抗時と命中値とダメージ値と備考のテキストの項目を置く。装備はチェックがあれば
 * 装備の印にし、用法とカテゴリは言葉の一覧にある時だけ入れ、用法の初期値を用法の既定にする。
 *
 * @param weapons 武器と盾の表の行
 * @returns 武器のセクション。行がなければグループのないセクション
 */
function weaponSection(weapons: readonly KamigakariWeapon[]): PieceSection {
  const names = numberedNamesOf(weapons.map((weapon) => weapon.name));
  return {
    name: S.weapon,
    settings: { table: true },
    groups: weapons.map((weapon, index) => ({
      name: names[index],
      fields: [
        textPieceFieldOf(N.weaponEquipped, weapon.equipped ? KAMIGAKARI_EQUIPPED_MARK : ''),
        textPieceFieldOf(N.weaponGrip, listedWordOf(KAMIGAKARI_ARMS_GRIPS, weapon.grip), {
          initial: KAMIGAKARI_DEFAULT_GRIP,
        }),
        textPieceFieldOf(N.weaponCategory, listedWordOf(KAMIGAKARI_ARMS_CATEGORIES, weapon.category)),
        textPieceFieldOf(N.weaponRange, weapon.range),
        textPieceFieldOf(N.weaponTarget, weapon.target),
        textPieceFieldOf(N.weaponResist, weapon.resist),
        textPieceFieldOf(N.weaponAccuracy, weapon.accuracy),
        textPieceFieldOf(N.weaponDamage, weapon.damage),
        textPieceFieldOf(N.weaponNotes, weapon.notes),
      ],
    })),
  };
}

/**
 * 特性とタレントのセクションを作る。グループ「基本」に、特性とタレントごとに、行の名前を項目の名前にして
 * 特性とタレントの説明を値にした長文の項目を置く。
 *
 * @param talents 特性とタレントの表の行
 * @returns 特性とタレントのセクション。行がなければ項目のないグループ「基本」だけのセクション
 */
function talentSection(talents: readonly KamigakariTalent[]): PieceSection {
  return {
    name: S.talent,
    groups: [
      {
        name: BASIC_GROUP_NAME,
        fields: talents.map((talent) => notePieceFieldOf(talent.name, kamigakariTalentDescriptionOf(talent))),
      },
    ],
  };
}

/**
 * 所持品のセクションを作る。所持品ごとに、名前に名前の番号を付けた名前のグループに、個数の数値の項目と、
 * 備考のテキストの項目を置く。
 *
 * @param items 所持品の表の行
 * @returns 所持品のセクション。行がなければグループのないセクション
 */
function itemSection(items: readonly KamigakariItem[]): PieceSection {
  const names = numberedNamesOf(items.map((item) => item.name));
  return {
    name: S.item,
    groups: items.map((item, index) => ({
      name: names[index],
      fields: [
        numberPieceFieldOf(N.itemCount, item.count, { settings: ITEM_COUNT_SETTINGS }),
        textPieceFieldOf(N.itemNotes, item.notes),
      ],
    })),
  };
}

/**
 * コネクションのセクションを、テーブル表示のセクションとして作る。コネクションごとに、行の名前のグループに、
 * 関係のテキストの項目を置く。
 *
 * @param connections コネクションの表の行
 * @returns コネクションのセクション。行がなければグループのないセクション
 */
function connectionSection(connections: readonly KamigakariConnection[]): PieceSection {
  return {
    name: S.connection,
    settings: { table: true },
    groups: connections.map((connection) => ({
      name: connection.name,
      fields: [textPieceFieldOf(N.connectionRelation, connection.relation)],
    })),
  };
}

/**
 * プロフィールのセクションを作る。グループ「基本」に、レベル、種族、メイン称号、サブ称号、表の職業、組織、性別、年齢、
 * ライフパスの名称、所持金、その他メモの項目を置き、最後に参照元の長文の項目を置く。種族は種族の文、メイン称号と
 * サブ称号は称号の文にする。
 *
 * @param character 神我狩のキャラクター
 * @returns プロフィールのセクション
 */
function profileSection(character: KamigakariCharacter): PieceSection {
  const { profile } = character;
  const { lifePath } = profile;
  return {
    name: S.profile,
    groups: [
      {
        name: BASIC_GROUP_NAME,
        fields: [
          numberPieceFieldOf(N.level, profile.level, { settings: { min: 1 } }),
          textPieceFieldOf(N.species, speciesTextOf(profile.species, profile.speciesType)),
          textPieceFieldOf(N.mainTitle, titleTextOf(profile.mainTitle, profile.mainTitleType)),
          textPieceFieldOf(N.subTitle, titleTextOf(profile.subTitle, profile.subTitleType)),
          textPieceFieldOf(N.surfaceJob, profile.surfaceJob),
          textPieceFieldOf(N.organization, profile.organization),
          textPieceFieldOf(N.sex, profile.sex),
          textPieceFieldOf(N.age, profile.age),
          textPieceFieldOf(N.origin, lifePath.origin),
          textPieceFieldOf(N.markPosition, lifePath.markPosition),
          textPieceFieldOf(N.markShape, lifePath.markShape),
          textPieceFieldOf(N.purpose, lifePath.purpose),
          numberPieceFieldOf(N.money, profile.money, { settings: { unit: 'G' } }),
          notePieceFieldOf(N.memo, profile.memo),
          notePieceFieldOf(N.sheetUrl, profile.sheetUrl),
        ],
      },
    ],
  };
}

/**
 * 種族の文を作る。種族の名前と、言葉の一覧にある型の後ろに「型」を付けた値を、空でない値だけ半角の空白で並べる。
 *
 * @param species 種族の名前
 * @param type 種族の型の言葉
 * @returns 種族の文。どちらも残らなければ空の文字
 */
function speciesTextOf(species: string, type: string): string {
  return filledTextOf([
    { values: [species, { value: listedWordOf(KAMIGAKARI_SPECIES_TYPES, type), suffix: '型' }], separator: ' ' },
  ]);
}

/**
 * 称号の文を作る。称号の名前と、言葉の一覧にあるタイプの前に「タイプ」を付けた値を、空でない値だけ半角の空白で並べる。
 *
 * @param title 称号の名前
 * @param type 称号のタイプの言葉
 * @returns 称号の文。どちらも残らなければ空の文字
 */
function titleTextOf(title: string, type: string): string {
  return filledTextOf([
    { values: [title, { value: listedWordOf(KAMIGAKARI_TITLE_TYPES, type), label: 'タイプ' }], separator: ' ' },
  ]);
}

/**
 * 値が言葉の一覧にあれば値を、なければ空の文字を返す。値は書かれたまま比べる。
 *
 * @param words 言葉の一覧
 * @param value 値
 * @returns 一覧にある値か、空の文字
 */
function listedWordOf(words: readonly string[], value: string): string {
  return words.includes(value) ? value : '';
}
