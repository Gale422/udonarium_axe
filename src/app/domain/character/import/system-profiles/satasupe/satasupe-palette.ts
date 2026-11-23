/**
 * サタスペのパレットの案。
 *
 * 見出しの並びと行の書き方。判定、リソース操作、攻撃、表、変数の見出しのかたまりを並べる。
 * 判定の行は、重傷で減るダイス数をパレットの変数で、ファンブル値をファンブル率の項目で読む。
 * 武器の攻撃の行は、命中・ダメージ・必殺を、武器の表のセルで読む。
 * 欄の見た目と、サイトの項目名は持たない。
 */
import {
  markedName,
  paletteVariableLine,
  pathReferenceTo,
  referenceTo,
  resourceCommand,
  singleLineTextOf,
} from '@axe/domain/character/import/axe-notation';
import { fieldPathOf } from '@axe/domain/character/import/imported-fields';
import { PaletteBlock, paletteTextOf } from '@axe/domain/character/import/imported-palette-blocks';
import {
  SATASUPE_ENVIRONMENTS,
  SATASUPE_GIFTS,
  SATASUPE_NO_CRITICAL,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-catalog';
import { SatasupeWeapon } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import {
  SATASUPE_ABILITY_FIELD_NAMES as A,
  SATASUPE_FIELD_NAMES as N,
  WEAPON_SECTION_NAME,
  WeaponRow,
  WOUND_VARIABLE_NAME,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-reference-names';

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
 * パレットの文を書く。見出しのかたまりを、判定、リソース操作、攻撃、表、変数の順に、空行で区切って並べる。
 *
 * @param weaponRows 武器の表の行
 * @returns パレットの文
 */
export function writeSatasupePalette(weaponRows: readonly WeaponRow[]): string {
  return paletteTextOf([
    checkBlock(),
    resourceBlock(),
    attackBlock(weaponRows),
    ...TABLE_BLOCKS,
    { heading: '変数', lines: [paletteVariableLine(WOUND_VARIABLE_NAME, WOUND_VALUE)] },
  ]);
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
    resourceCommand(N.mentalPoints, `+(${referenceTo(N.comfort)}-0)`) +
    resourceCommand(N.bodyPoints, `+(1-${referenceTo(N.bodyWound)})`);
  return {
    heading: 'リソース操作',
    lines: [
      `${resourceCommand(N.bodyPoints, '-')} 肉体点を減らす`,
      `${resourceCommand(N.mentalPoints, '-')} 精神点を減らす`,
      `${resourceCommand(N.wallet, '-1')} 買い物（値段${referenceTo(N.wallet)}以下）`,
      `${sleep} 睡眠（2ターン）`,
      `${resourceCommand(N.mentalPoints, '+1')} 食事`,
      `${resourceCommand(N.mentalPoints, '-1D6')} ファンブルからの逆転`,
      `${checkPart(referenceTo(A.body), '7', { goal: '1' })} 肉体判定（お酒のバッドトリップ）`,
      `NPCT ${resourceCommand(N.mentalPoints, '+1')} お酒（好みの変化も行う）`,
    ],
  };
}

/**
 * 攻撃の見出しのかたまりを作る。武器の表の行ごとの攻撃の行を並べ、最後に、手で攻撃を書くための
 * 命中判定とダメージの雛形の行を置く。
 *
 * @param weaponRows 武器の表の行
 * @returns 攻撃の見出しのかたまり
 */
function attackBlock(weaponRows: readonly WeaponRow[]): PaletteBlock {
  return {
    heading: '攻撃',
    lines: [
      ...weaponRows.flatMap(weaponAttackLines),
      `${checkPart(ATTACK_DICE, DEFAULT_DIFFICULTY)} 命中判定`,
      `C(${DAMAGE_TEMPLATE}) ダメージ`,
    ],
  };
}

/**
 * 武器の表の 1 行の攻撃の行を、命中判定の行、ダメージの行の順に作る。どの行も、行の名前を、
 * 表のセルの参照と ≪≫ の中に書く。命中とダメージは、前後の空白を除いて空なら、空とみなす。
 * 命中が空でなければ命中判定の行を作り、必殺値があれば、必殺値で振る行と、必殺で止める行の 2 つにする。
 * ダメージが空でなければ、ダメージの行を作る。
 *
 * @param row 武器の表の行
 * @returns 攻撃の行
 */
function weaponAttackLines({ value: weapon, headingName: rowName }: WeaponRow): string[] {
  const cell = (column: string) => pathReferenceTo(fieldPathOf(WEAPON_SECTION_NAME, rowName, column));
  const name = markedName(rowName);
  const lines: string[] = [];
  if (weapon.accuracy.trim() !== '') {
    const accuracy = cell(N.weaponAccuracy);
    const hit = `${name}命中判定${weaponDetailsOf(weapon)}`;
    if (weapon.critical === null) {
      lines.push(`${checkPart(ATTACK_DICE, accuracy)} ${hit}`);
    } else {
      const critical = cell(N.weaponCritical);
      lines.push(
        `${checkPart(ATTACK_DICE, accuracy, { critical })} ${hit}`,
        `${checkPart(ATTACK_DICE, accuracy, { critical: `${critical}S` })} ${hit}必殺で止める`
      );
    }
  }
  if (weapon.damage.trim() !== '') lines.push(`C(${cell(N.weaponDamage)}) ${name}ダメージ`);
  return lines;
}

/**
 * 命中判定の行の名前の後ろに書く「（射程・特殊機能）」を作る。射程と特殊機能は、改行を半角の空白にし、
 * 前後の空白を除いて書く。空のほうは省き、両方空なら（）ごと省く。
 *
 * @param weapon 武器
 * @returns 「（射程・特殊機能）」の文。両方空なら空
 */
function weaponDetailsOf(weapon: SatasupeWeapon): string {
  const details = [weapon.range, weapon.notes]
    .map((text) => singleLineTextOf(text).trim())
    .filter((text) => text !== '');
  return details.length === 0 ? '' : `（${details.join('・')}）`;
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
