/**
 * 神我狩のパレットの案。
 *
 * 見出しの並びと行の書き方。判定、受動判定、リソース操作、表、バフ操作、能動判定、特性とタレントの見出しのかたまりを並べる。
 * 武器とタレントの行は、値を書き写さず、表のセルを参照で読む。欄の見た目と、サイトの項目名は持たない。
 */
import {
  HeadingEntry,
  markedName,
  pathReferenceTo,
  referenceTo,
  resourceCommand,
  SELF_BUFF_EXAMPLE_LINES,
  TARGET_BUFF_EXAMPLE_LINES,
} from '@axe/domain/character/import/axe-notation';
import { fieldPathOf } from '@axe/domain/character/import/imported-fields';
import {
  ASK_COMPARISON,
  comparedBlocksOf,
  Comparison,
  PaletteBlock,
  paletteTextOf,
} from '@axe/domain/character/import/imported-palette-blocks';
import { joinFilled } from '@axe/domain/character/import/joined-text';
import {
  KamigakariAttackKind,
  KamigakariAttackLine,
  KamigakariAttackPlan,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-attack-plan';
import {
  KAMIGAKARI_ABILITIES,
  KAMIGAKARI_CHECK_DICE,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-catalog';
import { KamigakariTalent } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import {
  abilityFieldNames,
  KAMIGAKARI_FIELD_NAMES as N,
  KAMIGAKARI_SECTION_NAMES as S,
  LIFE_BURN_PATH,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-reference-names';

/** 受動判定の並び（回避、抵抗、看破） */
const PASSIVE_CHECKS: readonly string[] = [N.evasion, N.resistance, N.insight];

/** 攻撃の種類ごとの、判定の名前、ダメージの名前、ダメージの適用で引く防御、半減の行を作る回数（物理、魔法の順） */
const ATTACK_KINDS: Readonly<
  Record<KamigakariAttackKind, { check: string; damage: string; defense: string; halvings: number }>
> = {
  physical: { check: '命中判定', damage: '物理ダメージ', defense: N.armor, halvings: 1 },
  magical: { check: '発動判定', damage: '魔法ダメージ', defense: N.barrier, halvings: 3 },
};

/**
 * チャットパレットの文を書く。
 *
 * 判定、判定（目標値）、受動判定、受動判定（目標値）、リソース操作、表、バフ操作、能動判定の見出しのかたまりを、
 * この順に並べる。特性とタレントがあれば、最後に特性とタレントの見出しのかたまりを足す。
 *
 * @param attacks 能動判定の行の並び
 * @param talentRows 特性とタレントの表の行
 * @returns チャットパレットの文
 */
export function writeKamigakariPalette(
  attacks: KamigakariAttackPlan,
  talentRows: readonly HeadingEntry<KamigakariTalent>[]
): string {
  return paletteTextOf([
    ...comparedBlocksOf('判定', checkLines),
    ...comparedBlocksOf('受動判定', passiveLines),
    resourceBlock(),
    { heading: '表', lines: ['ET 感情表', 'RT 霊紋消費の代償表'] },
    {
      heading: 'バフ操作',
      lines: [...SELF_BUFF_EXAMPLE_LINES, '&*- バフをすべて外す', '', ...TARGET_BUFF_EXAMPLE_LINES],
    },
    activeBlock(attacks),
    ...(talentRows.length > 0 ? [talentBlock(talentRows)] : []),
  ]);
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
    ...Object.values(ATTACK_KINDS).flatMap(({ damage, defense, halvings }) => {
      const amount = `(${comparison.amount}-${referenceTo(defense)})`;
      return [
        `${resourceCommand(N.life, `-${amount}`)} ${damage}適用`,
        // 割り算と切り上げの印を量の終わりに書くと、アックスは割り算を済ませてから引くので、外側を括弧で囲まない
        ...Array.from(
          { length: halvings },
          (_, index) =>
            `${resourceCommand(N.life, `-${amount}/${2 ** (index + 1)}C`)} ${damage}適用（半減${index + 1}回）`
        ),
      ];
    }),
  ];
}

/**
 * リソース操作の見出しのかたまりを作る。霊力回復、物理超越、生命燃焼、概念破壊の行を並べる。
 *
 * @returns リソース操作の見出しのかたまり
 */
function resourceBlock(): PaletteBlock {
  // 生命燃焼の生命力は、値を置き換えるので、見出しをたどる参照で読む。
  // 同じ名前のバフがあると、名前だけの参照は読めずに空になり、生命力が 0 になるため
  const lifeBurn = `=${pathReferenceTo(LIFE_BURN_PATH)}`;
  return {
    heading: 'リソース操作',
    lines: [
      '4B6 霊力回復',
      `${resourceCommand(N.spiritMarks, '-D6')} 物理超越のコスト（上限3D）`,
      `${resourceCommand(N.spiritMarks, '-2D6')}${resourceCommand(N.life, lifeBurn)} 生命燃焼`,
      `${resourceCommand(N.spiritMarks, '-2D6')} 概念破壊のコスト`,
      '1D6 概念破壊の上昇ランク',
    ],
  };
}

/**
 * 能動判定の見出しのかたまりを作る。命中判定の行をすべて並べた後に、ダメージの行を並べる。
 *
 * 命中判定は、【命中】判定と【発動】判定、攻撃の組み合わせの命中判定の行の順。
 * ダメージは、物D と魔D の行、攻撃の組み合わせのダメージの行の順。
 *
 * @param attacks 能動判定の行の並び
 * @returns 能動判定の見出しのかたまり
 */
function activeBlock(attacks: KamigakariAttackPlan): PaletteBlock {
  return {
    heading: '能動判定',
    lines: [
      accuracyLine(referenceTo(N.accuracy), `【${N.accuracy}】判定`),
      accuracyLine(referenceTo(N.activation), `【${N.activation}】判定`),
      ...attacks.accuracy.map((attack) =>
        accuracyLine(
          attackValueOf(attack, N.weaponAccuracy, N.dualAccuracy),
          `${ATTACK_KINDS[attack.kind].check}${attackMarksOf(attack)}`
        )
      ),
      damageLine(referenceTo(N.physicalDamage), ATTACK_KINDS.physical.damage),
      damageLine(referenceTo(N.magicalDamage), ATTACK_KINDS.magical.damage),
      ...attacks.damage.map((attack) =>
        damageLine(
          attackValueOf(attack, N.weaponDamage, N.dualDamage),
          `${ATTACK_KINDS[attack.kind].damage}${attackMarksOf(attack)}`
        )
      ),
    ],
  };
}

/**
 * 能動判定の行が足す値を、参照で書く。攻撃の武器の行は武器の表のセルを、両手攻撃の行は両手攻撃の値の項目を読む。
 *
 * @param attack 能動判定の行
 * @param weaponColumn 攻撃の武器の行が読む、武器の表の列の名前
 * @param dualField 両手攻撃の行が読む、両手攻撃の値の項目の名前
 * @returns 足す値の参照
 */
function attackValueOf(attack: KamigakariAttackLine, weaponColumn: string, dualField: string): string {
  return attack.source === 'weapon'
    ? pathReferenceTo(fieldPathOf(S.weapon, attack.weapon, weaponColumn))
    : referenceTo(dualField);
}

/**
 * 能動判定の行の名前の後ろに付ける、行の武器の名前を ≪≫ で囲んで並べる。
 *
 * @param attack 能動判定の行
 * @returns ≪≫ で囲んだ武器の名前の並び
 */
function attackMarksOf(attack: KamigakariAttackLine): string {
  return attack.source === 'weapon' ? markedName(attack.weapon) : attack.weapons.map(markedName).join('');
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

/** 特性とタレントの説明の行の、効果より前の段ごとの、タレントの値と、表の列の名前（項目の言葉にも使う） */
const TALENT_DESCRIPTION_SEGMENTS: readonly (readonly (readonly [keyof KamigakariTalent, string])[])[] = [
  [['source', N.talentSource]],
  [
    ['timing', N.talentTiming],
    ['range', N.talentRange],
    ['target', N.talentTarget],
  ],
  [
    ['cost', N.talentCost],
    ['limit', N.talentLimit],
  ],
];

/**
 * 特性とタレントの見出しのかたまりを作る。表の行ごとに、説明の行を並べる。
 *
 * @param talentRows 特性とタレントの表の行
 * @returns 特性とタレントの見出しのかたまり
 */
function talentBlock(talentRows: readonly HeadingEntry<KamigakariTalent>[]): PaletteBlock {
  return { heading: S.talent, lines: talentRows.map(talentDescriptionLine) };
}

/**
 * 特性とタレントの説明の行を作る。`≪名前≫[取得元:…]\n[タイミング:…][距離:…][対象:…]\n[コスト:…][制限:…]\n[効果]:…` の形で、
 * 各項目は、欄の表のセルを見出しをたどる参照で読む。取り込んだ時点で空の項目は省き、中身が全部空の段は、改行の印ごと省く。
 *
 * @param row 特性とタレントの表の行
 * @returns 説明の行
 */
function talentDescriptionLine({ value: talent, headingName }: HeadingEntry<KamigakariTalent>): string {
  const cell = (column: string) => pathReferenceTo(fieldPathOf(S.talent, headingName, column));
  const [first, ...rest] = TALENT_DESCRIPTION_SEGMENTS.map((columns) =>
    columns
      .filter(([key]) => talent[key] !== '')
      .map(([, column]) => `[${column}:${cell(column)}]`)
      .join('')
  );
  const effect = talent.effect === '' ? [] : [`[${N.talentEffect}]:${cell(N.talentEffect)}`];
  // パレットは改行で行を分けるので、段の区切りは、アックスが行を押したときに改行にする `\n` の 2 文字で書く
  return joinFilled([`${markedName(headingName)}${first}`, ...rest, ...effect], '\\n');
}
