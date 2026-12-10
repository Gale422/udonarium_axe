/**
 * 神我狩のパレットの作り方。
 *
 * 特性とタレントの行とゲームデータから、判定、受動判定、能動判定、リソース操作、特性とタレント、表、バフ操作の
 * パレットの見出しを作る。能動判定の武器の行はゲームデータの攻撃の武器のグループの名前と項目の値から作り、
 * 特性とタレントの行は説明の項目を読む参照をタイミングのまとまりごとの中の見出しに並べる。見出しの並べ替えとサイトの項目名は持たない。
 */
import {
  BUFF_EXAMPLE_LINES,
  clampedResourceCommand,
  markedName,
  pathReferenceTo,
  referenceTo,
  resourceCommand,
} from '@axe/domain/character/import/axe-notation';
import { groupedByName } from '@axe/domain/character/import/grouped-by-name';
import {
  ASK_COMPARISON,
  comparedBlocksOf,
  type Comparison,
  type PaletteBlock,
} from '@axe/domain/character/import/imported-palette-blocks';
import { orderedByNames } from '@axe/domain/character/import/ordered-by-names';
import {
  fieldValueOf,
  type PieceGroup,
  type PieceSection,
} from '@axe/domain/character/import/sheet-import-piece-contents';
import {
  KAMIGAKARI_ATTACK_NAMES,
  type KamigakariAttackKind,
  type KamigakariAttackWeapon,
  kamigakariAttackWeaponsOf,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-attack-plan';
import { KAMIGAKARI_CHECK_DICE } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-catalog';
import type { KamigakariTalent } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import {
  abilityFieldNames,
  BASIC_GROUP_NAME,
  KAMIGAKARI_ABILITIES,
  KAMIGAKARI_FIELD_NAMES as N,
  KAMIGAKARI_SECTION_NAMES as S,
  kamigakariTalentDescriptionPathOf,
  kamigakariWeaponFieldPathOf,
  LIFE_BURN_PATH,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-reference-names';
import {
  KAMIGAKARI_TIMING_GROUP_NAMES,
  kamigakariTimingGroupNameOf,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-timing-group';

/** 受動判定の並び（回避、抵抗、看破） */
const PASSIVE_CHECKS: readonly string[] = [N.evasion, N.resistance, N.insight];

/** 攻撃の種類ごとの、ダメージの適用で引く防御、半減の行を作る回数（物理、魔法の順） */
const ATTACK_KINDS: Readonly<Record<KamigakariAttackKind, { defense: string; halvings: number }>> = {
  physical: { defense: N.armor, halvings: 1 },
  magical: { defense: N.barrier, halvings: 3 },
};

/** 能動判定の、攻撃の武器ごとの行と両手攻撃の行の作り方。命中判定とダメージに 1 つずつある */
interface AttackLineForm {
  /** 武器のグループの、行を作るかを決めて行が読む項目の名前 */
  readonly weaponField: string;
  /** 戦闘能力値のグループ「基本」の、両手攻撃の行を作るかを決めて行が読む項目の名前 */
  readonly dualField: string;
  /** 行の名前の頭に使う、攻撃の種類ごとの名前 */
  readonly name: 'check' | 'damage';
  /** 足す値（参照）と行の名前から行を作る */
  readonly lineOf: (value: string, label: string) => string;
}

/** 命中判定の行の作り方 */
const ACCURACY_LINE_FORM: AttackLineForm = {
  weaponField: N.weaponAccuracy,
  dualField: N.dualAccuracy,
  name: 'check',
  lineOf: accuracyLine,
};

/** ダメージの行の作り方 */
const DAMAGE_LINE_FORM: AttackLineForm = {
  weaponField: N.weaponDamage,
  dualField: N.dualDamage,
  name: 'damage',
  lineOf: damageLine,
};

/**
 * 特性とタレントの行とゲームデータから、パレットの見出しを、判定、判定（目標値）、受動判定、受動判定（目標値）、
 * 能動判定、リソース操作、特性とタレント、表、バフ操作の順に作る。特性とタレントの見出しは、
 * 特性とタレントの行があるときだけ作り、タイミングのまとまりごとの中の見出しを持つ。
 *
 * @param talents 特性とタレントの行。タイミングのまとまりの中は渡した順に並べる
 * @param gameData 神我狩のゲームデータ
 * @returns パレットの見出し（作った順）
 */
export function kamigakariPaletteHeadingsOf(
  talents: readonly KamigakariTalent[],
  gameData: readonly PieceSection[]
): PaletteBlock[] {
  return [
    ...comparedBlocksOf('判定', checkLines),
    ...comparedBlocksOf('受動判定', passiveLines),
    activeBlock(gameData),
    resourceBlock(),
    ...(talents.length > 0 ? [talentBlock(talents)] : []),
    { heading: '表', lines: ['ET 感情表', 'RT 霊紋消費の代償表'] },
    { heading: 'バフ操作', lines: [...BUFF_EXAMPLE_LINES] },
  ];
}

/**
 * 判定の振り方 `2D6+<値>` を作る。
 *
 * @param value 足す値（参照）
 * @returns 判定の振り方
 */
function rollOf(value: string): string {
  return `${KAMIGAKARI_CHECK_DICE}+${value}`;
}

/**
 * 判定の見出しのかたまりの行を作る。能力値ごとに、判定値を足して `>=` で比べる行を並べる。
 *
 * @param comparison 比べる相手
 * @returns 判定の行
 */
function checkLines(comparison: Comparison): string[] {
  return KAMIGAKARI_ABILITIES.map(
    (ability) => `${rollOf(referenceTo(abilityFieldNames(ability).check))}>=${comparison.value} 【${ability.name}】判定`
  );
}

/**
 * 受動判定の見出しのかたまりの行を作る。受動判定ごとに、値を足して `>` で比べる行と、物理・魔法のダメージの適用の行を並べる。
 *
 * ダメージの適用は、比べる相手の値から防御を引き、半減の行は、半減の回数だけ 2 を掛けた数で割って切り上げる。
 * 相手の値が空なら、使う人がダメージを書き足す形になる。
 *
 * @param comparison 比べる相手
 * @returns 受動判定の行
 */
function passiveLines(comparison: Comparison): string[] {
  return [
    // 受動判定は、能動判定と同じ値なら失敗するため、`>` で比べる
    ...PASSIVE_CHECKS.map((check) => `${rollOf(referenceTo(check))}>${comparison.value} 【${check}】判定`),
    ...(Object.keys(ATTACK_KINDS) as KamigakariAttackKind[]).flatMap((kind) => {
      const { defense, halvings } = ATTACK_KINDS[kind];
      const { damage } = KAMIGAKARI_ATTACK_NAMES[kind];
      const amount = `(${comparison.amount}-${referenceTo(defense)})`;
      return [
        `${clampedResourceCommand(N.life, `-${amount}`)} ${damage}適用`,
        // 割り算と切り上げの印を量の終わりに書くと、アックスは割り算を済ませてから引くので、外側を括弧で囲まない
        ...Array.from(
          { length: halvings },
          (_, index) =>
            `${clampedResourceCommand(N.life, `-${amount}/${2 ** (index + 1)}C`)} ${damage}適用（半減${index + 1}回）`
        ),
      ];
    }),
  ];
}

/**
 * リソース操作の見出しのかたまりを作る。霊力回復、物理超越、生命燃焼、概念破壊の行を並べる。
 * 霊紋の操作は印を付けず、生命燃焼の生命力の操作は 0 と最大値の範囲に収める。
 *
 * @returns リソース操作の見出しのかたまり
 */
function resourceBlock(): PaletteBlock {
  // 霊紋はセッションの途中でマイナスになりうるので、0 で止めない
  const spiritMarksCost = (dice: string) => resourceCommand(N.spiritMarks, `-${dice}`);
  // 生命燃焼の生命力は、値を置き換えるので、見出しをたどる参照で読む。
  // 同じ名前のバフがあると、名前だけの参照は読めずに空になり、生命力が 0 になるため
  const lifeBurn = clampedResourceCommand(N.life, `=${pathReferenceTo(LIFE_BURN_PATH)}`);
  return {
    heading: 'リソース操作',
    lines: [
      '4B6 霊力回復',
      `${spiritMarksCost('D6')} 物理超越のコスト（上限3D）`,
      `${spiritMarksCost('2D6')} ${lifeBurn} 生命燃焼`,
      `${spiritMarksCost('2D6')} 概念破壊のコスト`,
      '1D6 概念破壊の上昇ランク',
    ],
  };
}

/**
 * 能動判定の見出しのかたまりを作る。命中判定の行をすべて並べた後に、ダメージの行を並べる。
 *
 * 命中判定は、【命中】判定と【発動】判定、攻撃の武器ごとの命中判定の行、両手攻撃の命中判定の行の順。
 * ダメージは、物D と魔D の行、攻撃の武器ごとのダメージの行、両手攻撃のダメージの行の順。
 *
 * @param gameData 神我狩のゲームデータ
 * @returns 能動判定の見出しのかたまり
 */
function activeBlock(gameData: readonly PieceSection[]): PaletteBlock {
  const weapons = kamigakariAttackWeaponsOf(gameData);
  const battle = basicGroupOf(gameData, S.battle);
  return {
    heading: '能動判定',
    lines: [
      accuracyLine(referenceTo(N.accuracy), `【${N.accuracy}】判定`),
      accuracyLine(referenceTo(N.activation), `【${N.activation}】判定`),
      ...weaponLines(weapons, ACCURACY_LINE_FORM),
      ...dualLines(weapons, battle, ACCURACY_LINE_FORM),
      damageLine(referenceTo(N.physicalDamage), KAMIGAKARI_ATTACK_NAMES.physical.damage),
      damageLine(referenceTo(N.magicalDamage), KAMIGAKARI_ATTACK_NAMES.magical.damage),
      ...weaponLines(weapons, DAMAGE_LINE_FORM),
      ...dualLines(weapons, battle, DAMAGE_LINE_FORM),
    ],
  };
}

/**
 * 攻撃の武器ごとの行を作る。行の作り方の武器の項目の値が空の文字でない攻撃の武器ごとに、その項目を
 * 武器のグループをたどる参照で読む行を、名前に武器のグループの名前を並べて作る。
 *
 * @param weapons 攻撃の武器
 * @param form 行の作り方
 * @returns 攻撃の武器ごとの行（攻撃の武器の順）
 */
function weaponLines(weapons: readonly KamigakariAttackWeapon[], form: AttackLineForm): string[] {
  return weapons
    .filter(({ group }) => fieldValueOf(group, form.weaponField) !== '')
    .map(({ group, kind }) => {
      const value = pathReferenceTo(kamigakariWeaponFieldPathOf(group.name, form.weaponField));
      return attackLine(form, kind, value, [group.name]);
    });
}

/**
 * 両手攻撃の行を作る。攻撃の武器が 2 つ以上あり、戦闘能力値のグループ「基本」の、行の作り方の両手攻撃の項目の値が
 * 空の文字でない時に、その項目を名前だけの参照で読む行を、最初の攻撃の武器の攻撃の種類の名前で、名前に最初と最後の
 * 攻撃の武器のグループの名前を並べて 1 つ作る。
 *
 * @param weapons 攻撃の武器（武器のセクションの順）
 * @param battle 戦闘能力値のグループ「基本」。ないときは undefined
 * @param form 行の作り方
 * @returns 両手攻撃の行。作らないときは空の並び
 */
function dualLines(
  weapons: readonly KamigakariAttackWeapon[],
  battle: PieceGroup | undefined,
  form: AttackLineForm
): string[] {
  if (weapons.length >= 2 && battle !== undefined && fieldValueOf(battle, form.dualField) !== '') {
    const first = weapons[0];
    const last = weapons[weapons.length - 1];
    return [attackLine(form, first.kind, referenceTo(form.dualField), [first.group.name, last.group.name])];
  }
  return [];
}

/**
 * 能動判定の攻撃の行を作る。行の名前は、攻撃の種類の名前のうち行の作り方の名前の後ろに、武器のグループの名前を
 * ≪≫ で囲んで間を空けずに並べたもの。
 *
 * @param form 行の作り方
 * @param kind 攻撃の種類
 * @param value 足す値（参照）
 * @param groupNames 行の名前に並べる武器のグループの名前（並べる順）
 * @returns 攻撃の行
 */
function attackLine(
  form: AttackLineForm,
  kind: KamigakariAttackKind,
  value: string,
  groupNames: readonly string[]
): string {
  return form.lineOf(value, `${KAMIGAKARI_ATTACK_NAMES[kind][form.name]}${groupNames.map(markedName).join('')}`);
}

/**
 * ゲームデータのうち、名前が渡した名前の最初のセクションの、グループ「基本」を返す。
 *
 * @param gameData ゲームデータ
 * @param sectionName セクションの名前。書かれたまま比べる
 * @returns 名前が「基本」の最初のグループ。セクションかグループがなければ undefined
 */
function basicGroupOf(gameData: readonly PieceSection[], sectionName: string): PieceGroup | undefined {
  const section = gameData.find((candidate) => candidate.name === sectionName);
  return section?.groups.find((group) => group.name === BASIC_GROUP_NAME);
}

/**
 * 命中判定の行 `2D6+<値>>=? <名前>` を作る。
 *
 * @param value 足す値（参照）
 * @param label 行の名前
 * @returns 命中判定の行
 */
function accuracyLine(value: string, label: string): string {
  return `${rollOf(value)}>=${ASK_COMPARISON.value} ${label}`;
}

/**
 * ダメージの行 `C(*+<値>) <名前>` を作る。`*` の前に攻撃のランク、後ろに目を書くと振られる雛形にする。
 *
 * @param value 足す値（参照）
 * @param label 行の名前
 * @returns ダメージの行
 */
function damageLine(value: string, label: string): string {
  return `C(*+${value}) ${label}`;
}

/**
 * 特性とタレントの見出しのかたまりを作る。特性とタレントの入るタイミングのまとまりごとに、`【まとまりの名前】` を
 * 見出しにした中の見出しをまとまりの順に作り、特性とタレントごとに、説明の項目を見出しをたどる参照で読む行を並べる。
 *
 * @param talents 特性とタレントの行
 * @returns 特性とタレントの見出しのかたまり。行は持たず、中の見出しを持つ
 */
function talentBlock(talents: readonly KamigakariTalent[]): PaletteBlock {
  const groups = groupedByName(talents, (talent) => kamigakariTimingGroupNameOf(talent.timing));
  return {
    heading: S.talent,
    lines: [],
    groups: orderedByNames(groups, (group) => group.name, KAMIGAKARI_TIMING_GROUP_NAMES).map((group) => ({
      heading: `【${group.name}】`,
      lines: group.items.map((talent) => pathReferenceTo(kamigakariTalentDescriptionPathOf(talent.name))),
    })),
  };
}
