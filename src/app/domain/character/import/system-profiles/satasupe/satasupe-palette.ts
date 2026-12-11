/**
 * サタスペのパレットの作り方。
 *
 * ゲームデータから、判定とリソース操作と攻撃と表と変数のパレットの見出しを作る。攻撃の見出しの武器の行は、
 * ゲームデータの武器のグループの名前と項目の値から作る。見出しの並べ替えとサイトの項目名は持たない。
 */
import {
  clampedResourceCommand,
  markedName,
  paletteVariableLine,
  pathReferenceTo,
  referenceTo,
} from '@axe/domain/character/import/axe-notation';
import type { PaletteBlock } from '@axe/domain/character/import/imported-palette-blocks';
import { filledTextOf } from '@axe/domain/character/import/sheet-import-filled-text';
import {
  fieldValueOf,
  type PieceGroup,
  type PieceSection,
} from '@axe/domain/character/import/sheet-import-piece-contents';
import {
  SATASUPE_ENVIRONMENTS,
  SATASUPE_GIFTS,
  SATASUPE_NO_CRITICAL,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-catalog';
import {
  SATASUPE_ABILITY_FIELD_NAMES as A,
  SATASUPE_FIELD_NAMES as N,
  WEAPON_SECTION_NAME,
  WOUND_VARIABLE_NAME,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-reference-names';
import { satasupeSingleLineOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-single-line';

/** 判定の難易度の雛形 */
const DEFAULT_DIFFICULTY = '5';

/** 判定の行の、使う人が修正を書く所 */
const MODIFIER_PLACE = '+0';

/** ダメージの雛形の行の式。使う人が書き換える */
const DAMAGE_TEMPLATE = '+0';

/** 重傷で減るダイス数の変数の値 `-{肉体重傷}-{精神重傷}` */
const WOUND_VALUE = `-${referenceTo(N.bodyWound)}-${referenceTo(N.mentalWound)}`;

/** 判定の行の、重傷で減るダイス数の参照 */
const WOUND_REFERENCE = referenceTo(WOUND_VARIABLE_NAME);

/** 判定の行の、ファンブル値の参照 */
const FUMBLE_REFERENCE = referenceTo(N.fumble);

/** 判定の行の、必殺なしの必殺値 */
const NO_CRITICAL = String(SATASUPE_NO_CRITICAL);

/** 命中判定のダイス数の参照 */
const ATTACK_DICE = referenceTo(A.attack);

/** 表の見出しのかたまり（行は、コマンドと名前） */
const TABLE_BLOCKS: readonly PaletteBlock[] = [
  { heading: '計画フェイズ：情報判定', lines: ['TAGT タグ決定表'] },
  {
    heading: '計画フェイズ：イベント表',
    lines: ['CrimeIET 犯罪表', 'LifeIET 生活表', 'LoveIET 恋愛表', 'CultureIET 教養表', 'CombatIET 戦闘表'],
  },
  {
    heading: '計画フェイズ：ハプニング表',
    lines: ['CrimeIHT 犯罪表', 'LifeIHT 生活表', 'LoveIHT 恋愛表', 'CultureIHT 教養表', 'CombatIHT 戦闘表'],
  },
  { heading: '計画フェイズ：ロマンス', lines: ['RomanceFT ロマンスファンブル表'] },
  { heading: '実行フェイズ：血戦', lines: ['FumbleT 命中判定ファンブル表', 'FatalT 致命傷表'] },
  { heading: '実行フェイズ：ケチャップ', lines: ['AccidentT アクシデント表', 'GeneralAT 汎用アクシデント表'] },
  { heading: '宝物表', lines: ['GetgT ガラクタ', 'GetzT 実用品', 'GetnT 値打ち物', 'GetkT 奇天烈'] },
  { heading: 'アフタープレイ', lines: ['AfterT その後表'] },
  {
    heading: 'その他',
    lines: [
      'KusaiMT 臭い飯表',
      'EnterT 登場表',
      'BudTT バッドトリップ表',
      'GETSST 「サタスペ」のベースとアクセサリ',
      'NPCT NPCの年齢と好み',
    ],
  },
];

/**
 * ゲームデータからパレットの見出しを、判定、リソース操作、攻撃、表、変数の順に作る。攻撃の見出しには、
 * 武器のセクションのグループごとに命中判定の行とダメージの行を並べ、最後に雛形の行を置く。
 *
 * @param gameData サタスペのゲームデータ。武器のセクションを持つこと
 * @returns パレットの見出し
 * @throws 武器のセクションがないゲームデータを渡したとき
 */
export function satasupePaletteHeadingsOf(gameData: readonly PieceSection[]): PaletteBlock[] {
  const weapons = gameData.find((section) => section.name === WEAPON_SECTION_NAME);
  if (!weapons) throw new Error(`ゲームデータにセクション「${WEAPON_SECTION_NAME}」がない`);
  return [
    checkBlock(),
    resourceBlock(),
    attackBlock(weapons.groups),
    ...TABLE_BLOCKS,
    { heading: '変数', lines: [paletteVariableLine(WOUND_VARIABLE_NAME, WOUND_VALUE)] },
  ];
}

/**
 * 判定の見出しのかたまりを作る。環境値と天分値の判定、ダイス数を書き換える雛形の判定、性業値判定の行。
 *
 * @returns 判定の見出しのかたまり
 */
function checkBlock(): PaletteBlock {
  const abilities = [...SATASUPE_ENVIRONMENTS, ...SATASUPE_GIFTS];
  return {
    heading: '判定',
    lines: [
      ...abilities.map((ability) => `${checkPart(referenceTo(A[ability.id]), DEFAULT_DIFFICULTY)} ${ability.name}判定`),
      `${checkPart('0', DEFAULT_DIFFICULTY)} 判定`,
      `SR${referenceTo(N.emotion)} 性業値判定`,
    ],
  };
}

/**
 * リソース操作の見出しのかたまりを作る。
 *
 * @returns リソース操作の見出しのかたまり
 */
function resourceBlock(): PaletteBlock {
  // 睡眠は、精神点を快適度だけ、肉体点を重傷でなければ 1 回復する。`-0` は、泊まる人などで快適度が下がる分を書く所
  const sleep =
    clampedResourceCommand(N.mentalPoints, `+(${referenceTo(N.comfort)}-0)`) +
    clampedResourceCommand(N.bodyPoints, `+(1-${referenceTo(N.bodyWound)})`);
  return {
    heading: 'リソース操作',
    lines: [
      `${clampedResourceCommand(N.bodyPoints, '-')} 肉体点を減らす`,
      `${clampedResourceCommand(N.mentalPoints, '-')} 精神点を減らす`,
      `${clampedResourceCommand(N.wallet, '-1')} 買い物（値段${referenceTo(N.wallet)}以下）`,
      `${sleep} 睡眠（2ターン）`,
      `${clampedResourceCommand(N.mentalPoints, '+1')} 食事`,
      `${clampedResourceCommand(N.mentalPoints, '-1D6')} ファンブルからの逆転`,
      `${checkPart(referenceTo(A.body), '7', { goal: '1' })} 肉体判定（お酒のバッドトリップ）`,
      `NPCT ${clampedResourceCommand(N.mentalPoints, '+1')} お酒（好みの変化も行う）`,
    ],
  };
}

/**
 * 攻撃の見出しを作る。武器のグループごとの攻撃の行を並べ、最後に、手で攻撃を書くための
 * 命中判定とダメージの雛形の行を置く。
 *
 * @param groups 武器のセクションのグループ
 * @returns 攻撃の見出し
 */
function attackBlock(groups: readonly PieceGroup[]): PaletteBlock {
  return {
    heading: '攻撃',
    lines: [
      ...groups.flatMap(weaponAttackLines),
      `${checkPart(ATTACK_DICE, DEFAULT_DIFFICULTY)} 命中判定`,
      `C(${DAMAGE_TEMPLATE}) ダメージ`,
    ],
  };
}

/**
 * 武器のグループの攻撃の行を、命中判定の行、ダメージの行の順に作る。どの行も、グループの名前を、
 * 武器のセクションの項目の参照と、≪≫ で囲む名前に使う。命中の項目の値が空の文字でなければ命中判定の行を作り、
 * 必殺の項目の値が空の文字でなければ、必殺で振る行と、必殺で止める行の 2 つにする。
 * ダメージの項目の値が空の文字でなければ、ダメージの行を作る。
 *
 * @param group 武器のグループ
 * @returns 攻撃の行
 */
function weaponAttackLines(group: PieceGroup): string[] {
  const cell = (column: string) => pathReferenceTo([WEAPON_SECTION_NAME, group.name, column]);
  const name = markedName(group.name);
  const lines: string[] = [];
  if (fieldValueOf(group, N.weaponAccuracy) !== '') {
    const accuracy = cell(N.weaponAccuracy);
    const hit = `${name}命中判定${weaponDetailsOf(group)}`;
    if (fieldValueOf(group, N.weaponCritical) === '') {
      lines.push(`${checkPart(ATTACK_DICE, accuracy)} ${hit}`);
    } else {
      const critical = cell(N.weaponCritical);
      lines.push(
        `${checkPart(ATTACK_DICE, accuracy, { critical })} ${hit}`,
        `${checkPart(ATTACK_DICE, accuracy, { critical: `${critical}S` })} ${hit}必殺で止める`
      );
    }
  }
  if (fieldValueOf(group, N.weaponDamage) !== '') lines.push(`C(${cell(N.weaponDamage)}) ${name}ダメージ`);
  return lines;
}

/**
 * 命中判定の行の名前の後ろに書く「（射程・特殊機能）」を作る。射程と特殊機能の項目の値を 1 行の値にし、
 * 空の値は省いて「・」でつなぎ、（）で囲む。どちらも空の文字なら（）も書かない。
 *
 * @param group 武器のグループ
 * @returns 「（射程・特殊機能）」の文。射程と特殊機能がどちらも空の文字なら空の文字
 */
function weaponDetailsOf(group: PieceGroup): string {
  const range = satasupeSingleLineOf(fieldValueOf(group, N.weaponRange));
  const notes = satasupeSingleLineOf(fieldValueOf(group, N.weaponNotes));
  return filledTextOf([
    { values: [{ value: [{ values: [range, notes], separator: '・' }], label: '（', suffix: '）' }] },
  ]);
}

/** 判定の後ろの、目標成功度と必殺値の部分。どちらも書かなければ、ダイスの既定（目標成功度なし、必殺なし） */
interface CheckOptions {
  /** 目標成功度 */
  readonly goal?: string;
  /** 必殺値（必殺で止めるときは、後ろに `S` を付けた値） */
  readonly critical?: string;
}

/**
 * 判定の振り方 `(<ダイス数>{重傷}+0)R>=<難易度>[<目標成功度>,{ファンブル率},<必殺値>]` を作る。
 *
 * @param dice ダイス数の部分（参照か数）
 * @param difficulty 難易度の部分（参照か数）
 * @param options 目標成功度と必殺値の部分
 * @returns 判定の振り方
 */
function checkPart(dice: string, difficulty: string, { goal = '', critical = NO_CRITICAL }: CheckOptions = {}): string {
  return `(${dice}${WOUND_REFERENCE}${MODIFIER_PLACE})R>=${difficulty}[${goal},${FUMBLE_REFERENCE},${critical}]`;
}
