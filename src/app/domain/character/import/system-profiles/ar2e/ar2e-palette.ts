/**
 * アリアンロッド2E のパレットの作り方。
 *
 * アリアンロッド2E のキャラクターの手と合計の仕方と、名前のあるスキルから、判定、判定（目標値）、受動判定、受動判定（目標値）、
 * 能動判定、スキル一覧、リソース操作、バフ操作のパレットの見出しを仕様書の順に作る。能動判定の行は手の組み合わせが決めた
 * 行の手と武器の名前で作り、スキル一覧の見出しの中の見出しはタイミングの名前の並びの順に作る。行は項目を参照で読み、
 * キャラクターのほかの値は読まない。見出しの並べ替えとサイトの項目名は持たない。
 */
import {
  type AxeBuffEnding,
  type AxeBuffTiming,
  buffExampleLinesWith,
  clampedResourceCommand,
  damageOverTimeDebuffCommand,
  debuffCommand,
  markedName,
  maxPathReferenceTo,
  pathReferenceTo,
  referenceTo,
  removeBuffCommand,
} from '@axe/domain/character/import/axe-notation';
import {
  ASK_COMPARISON,
  comparedBlocksOf,
  type Comparison,
  type PaletteBlock,
} from '@axe/domain/character/import/imported-palette-blocks';
import { filledTextOf } from '@axe/domain/character/import/sheet-import-filled-text';
import { isIntegerNumber } from '@axe/domain/character/import/sheet-number';
import {
  AR2E_BAD_STATUSES,
  type Ar2eBadStatus,
  type Ar2eHpLossTiming,
  type Ar2eRecovery,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-catalog';
import type {
  Ar2eCharacter,
  Ar2eCheckId,
  Ar2eSkill,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import {
  type AttackHand,
  type AttackLine,
  type AttackPlan,
  planAttacks,
} from '@axe/domain/character/import/system-profiles/ar2e/attack-plan';
import { ar2eSkillsByTimingNameOf } from '@axe/domain/character/import/system-profiles/ar2e/raw-skill-heading-name';
import {
  AR2E_CHECKS,
  AR2E_FIELD_NAMES,
  type Ar2eCheck,
  ar2eSkillDescriptionPathOf,
  handFieldNames,
  resourceFieldPath,
} from '@axe/domain/character/import/system-profiles/ar2e/reference-names';

const N = AR2E_FIELD_NAMES;

/** スキル一覧の見出しのかたまりの見出し */
export const AR2E_SKILL_BLOCK_HEADING = 'スキル一覧';

/** 行の手ごとの、行の終わりに付ける手の書き方 */
const HAND_MARKS: Readonly<Record<AttackHand, string>> = { right: '(右手)', left: '(左手)', total: '' };

/**
 * 回復のタイミングが、アックスのバフの消えるタイミングに合うバッドステータスの、消え方と行の説明。
 * ここにない回復のタイミングのバッドステータスは、消えないバフとして付け、外す行を作る。
 */
const ENDINGS_BY_RECOVERY: Readonly<Partial<Record<Ar2eRecovery, { ending: AxeBuffEnding; note: string }>>> = {
  クリンナップ: { ending: { rounds: 1, timing: 'ラウンド終了' }, note: 'クリンナップで回復' },
  行動の権利を得たとき: { ending: { rounds: 1, timing: '手番開始' }, note: '行動の権利を得たときに回復' },
  メインプロセス終了時: { ending: { rounds: 1, timing: '手番終了' }, note: 'メインプロセス終了時に回復' },
};

/** 毒と衰弱が、タイミングごとに失わせる HP の式。`n` は、使う人が強さに書き換える */
const HP_LOSS_PER_TICK = '-(n*5)';

/**
 * HP を失うタイミングごとの、アックスのバフが量を動かす時期。
 * アックスに、判定の終了後に当たる時期はないので、メジャーの行為判定終了時は、いちばん近い手番の終わりにする。
 */
const TICKS_BY_HP_LOSS_TIMING: Readonly<Record<Ar2eHpLossTiming, AxeBuffTiming>> = {
  クリンナップ時: 'ラウンド終了',
  メジャーの行為判定終了時: '手番終了',
};

/** 判定の部分を、能動判定の命中判定の行ごとに作るスキルの判定の値 */
const ACCURACY_CHECK = '命中判定';

/** 判定の部分を、回避の振り方にするスキルの判定の値 */
const EVASION_CHECK = '回避判定';

/** 判定の名前を、そのままスキルの判定の値にする特殊な判定 */
const SKILL_SPECIAL_CHECK_IDS: readonly Ar2eCheckId[] = ['magic', 'alchemy', 'song'];

/** スキルの判定の値と、判定の部分をその判定の振り方にする判定。能力値の名前と、魔術判定、錬金術判定、呪歌判定 */
const SKILL_CHECKS: ReadonlyMap<string, Ar2eCheck> = new Map([
  ...AR2E_CHECKS.filter((check) => check.kind === 'ability').map((check): [string, Ar2eCheck] => [
    check.ability.name,
    check,
  ]),
  ...AR2E_CHECKS.filter((check) => SKILL_SPECIAL_CHECK_IDS.includes(check.id)).map((check): [string, Ar2eCheck] => [
    check.name,
    check,
  ]),
]);

/** 0 でない数の書き方だけが含む数字 */
const NON_ZERO_DIGIT = /[1-9]/;

/**
 * アリアンロッド2E のキャラクターと名前のあるスキルから、パレットの見出しを仕様書の順に作る。
 * スキル一覧の見出しは、名前のあるスキルがあるときだけ作る。キャラクターは手と合計の仕方だけを読む。
 *
 * @param character アリアンロッド2E のキャラクター
 * @param skills 名前のあるスキル（シートの順）
 * @returns パレットの見出し（仕様書の順）
 */
export function ar2ePaletteHeadingsOf(character: Ar2eCharacter, skills: readonly Ar2eSkill[]): PaletteBlock[] {
  const attacks = planAttacks(character.hands, character.handedness);
  return [
    ...comparedBlocksOf('判定', checkLines),
    ...comparedBlocksOf('受動判定', passiveLines),
    activeBlock(attacks),
    ...(skills.length > 0 ? [skillBlock(skills, attacks)] : []),
    resourceBlock(),
    buffBlock(),
  ];
}

/**
 * 振り方 `{ダイス数の項目}D6+{値の項目}` を作る。
 *
 * @param dice ダイス数の項目の名前
 * @param value 値の項目の名前
 * @returns 振り方
 */
function rollOf(dice: string, value: string): string {
  return `${referenceTo(dice)}D6+${referenceTo(value)}`;
}

/**
 * 振り方の後ろに、比べる部分 `>=値` を付ける。値は、比べる相手で決まる。
 *
 * @param roll 振り方
 * @param comparison 比べる相手
 * @returns 比べる部分を付けた振り方
 */
function comparedRoll(roll: string, comparison: Comparison): string {
  return `${roll}>=${comparison.value}`;
}

/**
 * 判定の振り方を作る。
 *
 * @param check 判定
 * @returns 判定のダイス数と固定値の項目を読む振り方
 */
function checkRoll(check: Ar2eCheck): string {
  return rollOf(check.diceName, check.name);
}

/** 回避判定の振り方 */
const EVASION_ROLL = rollOf(N.evasionDice, N.evasion);

/**
 * 命中判定の振り方を作る。比べる部分は `>?` にする。
 *
 * @param hand 行の手
 * @returns 命中ダイスと、その手の命中の項目を読む振り方
 */
function accuracyRoll(hand: AttackHand): string {
  // 比べるのは受ける側なので、比べる相手ごとに分けず、`>?` の 1 種類にする
  return `${rollOf(N.accuracyDice, handFieldNames(hand).accuracy)}>?`;
}

/**
 * ダメージの振り方を作る。
 *
 * @param hand 行の手
 * @returns 攻撃ダイスと、その手の攻撃力の項目を読む振り方
 */
function damageRoll(hand: AttackHand): string {
  return rollOf(N.attackDice, handFieldNames(hand).attack);
}

/**
 * 判定の行の名前を作る。能力値判定は、元の能力値の名前を【】で囲んで「判定」を付けた名前（例: 【筋力】判定）にする。
 * 特殊な判定は、固定値の項目の名前が「判定」で終わればそのまま、ほかは「判定」を付けた名前にする。
 *
 * @param check 判定
 * @returns 判定の行の名前
 */
function checkLabel(check: Ar2eCheck): string {
  if (check.kind === 'ability') return `【${check.ability.name}】判定`;
  return check.name.endsWith('判定') ? check.name : `${check.name}判定`;
}

/**
 * 判定の見出しのかたまりの行を作る。判定ごとに、比べる部分を付けた振り方と、判定の行の名前を並べる。
 *
 * @param comparison 比べる相手
 * @returns 判定の行
 */
function checkLines(comparison: Comparison): string[] {
  return AR2E_CHECKS.map((check) => `${comparedRoll(checkRoll(check), comparison)} ${checkLabel(check)}`);
}

/**
 * 受動判定の見出しのかたまりの行を作る。回避判定の行と、物理・魔法・貫通のダメージの適用の行を並べる。
 *
 * 物理と魔法のダメージの適用は、比べる相手のダメージとして読む量から括弧で囲んだ防御力の参照を引いた分を HP から減らし、
 * 貫通のダメージの適用は、量を HP から減らす。量が空なら、使う人がダメージを書き足す形になる。
 *
 * @param comparison 比べる相手
 * @returns 受動判定の行
 */
function passiveLines(comparison: Comparison): string[] {
  const { amount } = comparison;
  const appliedTo = (defense: string) => clampedResourceCommand(N.hp, `-(${amount}-(${referenceTo(defense)}))`);
  return [
    `${comparedRoll(EVASION_ROLL, comparison)} 回避判定`,
    `${appliedTo(N.physicalDefense)} 物理ダメージ適用`,
    `${appliedTo(N.magicalDefense)} 魔法ダメージ適用`,
    `${clampedResourceCommand(N.hp, `-${amount}`)} 貫通ダメージ適用`,
  ];
}

/**
 * リソース操作の見出しのかたまりを作る。フェイト使用、HP と MP の全回復、HP と MP のポーションの行を並べる。
 *
 * @returns リソース操作の見出しのかたまり
 */
function resourceBlock(): PaletteBlock {
  return {
    heading: 'リソース操作',
    lines: [
      `${clampedResourceCommand(N.fate, '-1')} フェイト使用`,
      // 最大値は、名前だけの参照（`{HP^}`）でなく、見出しをたどる参照で読む。
      // 同じ名前のバフがあると、名前だけの参照は読めずに空になり、HP や MP が 0 になるため
      `${clampedResourceCommand(N.hp, `=${maxPathReferenceTo(resourceFieldPath(N.hp))}`)} HP全回復`,
      `${clampedResourceCommand(N.mp, `=${maxPathReferenceTo(resourceFieldPath(N.mp))}`)} MP全回復`,
      `${clampedResourceCommand(N.hp, '+2D6')} HPポーション`,
      `${clampedResourceCommand(N.mp, '+2D6')} MPポーション`,
    ],
  };
}

/**
 * バフ操作の見出しのかたまりを作る。
 * まとめて外す行を、バッドステータスをすべて外す行と、バフとバッドステータスをすべて外す行にしたバフの書き方の例の行、
 * バッドステータスを付ける行、バッドステータスを外す行を、空の行で区切って並べる。
 * 付ける行と外す行を交互にせず、かたまりで並べる。外す行は、時間で消えないバッドステータスの分だけ作る。
 *
 * @returns バフ操作の見出しのかたまり
 */
function buffBlock(): PaletteBlock {
  const recovering = AR2E_BAD_STATUSES.filter((status) => badStatusFormOf(status).kind !== 'timed');
  return {
    heading: 'バフ操作',
    lines: [
      ...buffExampleLinesWith(['&*デバフ- バッドステータスをすべて外す', '&*- バフとバッドステータスをすべて外す']),
      '',
      ...AR2E_BAD_STATUSES.map(badStatusLine),
      '',
      ...recovering.map(recoveryLine),
    ],
  };
}

/**
 * バッドステータスをバフにする形。付ける行と外す行は、どちらもこれだけで見分ける。
 *
 * - `losesHp`: 決まったタイミングごとに HP を減らし続ける、消えないバフ（毒と衰弱）
 * - `timed`: アックスのバフの消えるタイミングで消えるバフ
 * - `lasting`: 消えないバフ。外す行で外す
 */
type BadStatusForm =
  | { readonly kind: 'losesHp'; readonly timing: Ar2eHpLossTiming }
  | { readonly kind: 'timed'; readonly ending: AxeBuffEnding; readonly note: string }
  | { readonly kind: 'lasting' };

/**
 * バッドステータスをバフにする形を決める。
 * HP を失うものは `losesHp`、回復のタイミングがアックスのバフの消えるタイミングに合うものは `timed`、ほかは `lasting`。
 *
 * @param status バッドステータス
 * @returns バフにする形
 */
function badStatusFormOf(status: Ar2eBadStatus): BadStatusForm {
  if (status.hpLossTiming != null) return { kind: 'losesHp', timing: status.hpLossTiming };
  const timed = ENDINGS_BY_RECOVERY[status.recovery];
  return timed ? { kind: 'timed', ...timed } : { kind: 'lasting' };
}

/**
 * バッドステータスを付ける行を作る。
 *
 * @param status バッドステータス
 * @returns バッドステータスを付ける行
 */
function badStatusLine(status: Ar2eBadStatus): string {
  const form = badStatusFormOf(status);
  if (form.kind === 'losesHp') {
    const command = damageOverTimeDebuffCommand(
      status.name,
      N.hp,
      HP_LOSS_PER_TICK,
      TICKS_BY_HP_LOSS_TIMING[form.timing]
    );
    return `${command} ${status.name}(n)（${form.timing}にHPロス）`;
  }
  if (form.kind === 'timed') return `${debuffCommand(status.name, form.ending)} ${status.name}（${form.note}）`;
  return `${debuffCommand(status.name, 'lasting')} ${status.name}`;
}

/**
 * バッドステータスを外す行を作る。回復のタイミングが効果参照のものは、タイミングを書かない。
 *
 * @param status バッドステータス
 * @returns バッドステータスを外す行
 */
function recoveryLine(status: Ar2eBadStatus): string {
  const when = status.recovery === '効果参照' ? '' : `（${status.recovery}）`;
  return `${removeBuffCommand(status.name)} ${status.name}の回復${when}`;
}

/**
 * 能動判定の見出しのかたまりを作る。命中判定の行をすべて並べた後に、ダメージの行を並べる。
 *
 * @param attacks 命中判定とダメージの行の組
 * @returns 能動判定の見出しのかたまり
 */
function activeBlock(attacks: AttackPlan): PaletteBlock {
  return {
    heading: '能動判定',
    lines: [
      ...attacks.accuracy.map((line) => `${accuracyRoll(line.hand)} 命中判定${weaponMarksOf(line)}`),
      ...attacks.damage.map((line) => `${damageRoll(line.hand)} ダメージ${weaponMarksOf(line)}`),
    ],
  };
}

/**
 * 行の武器の名前を `≪名前≫` にして並べ、手の書き方を付ける。
 *
 * @param line 命中判定かダメージの 1 行
 * @returns 武器の名前と手の書き方
 */
function weaponMarksOf(line: AttackLine): string {
  return line.weapons.map((weapon) => markedName(weapon)).join('') + HAND_MARKS[line.hand];
}

/**
 * スキル一覧の見出しを作る。スキルのタイミングの名前ごとに、`【タイミングの名前】` を見出しにした中の見出しを
 * タイミングの名前の並びの順に作り、スキルごとの説明の行と使う行をスキルの順に並べる。
 *
 * @param skills 名前のあるスキル（シートの順）
 * @param attacks 命中判定とダメージの行の組
 * @returns スキル一覧の見出し
 */
function skillBlock(skills: readonly Ar2eSkill[], attacks: AttackPlan): PaletteBlock {
  return {
    heading: AR2E_SKILL_BLOCK_HEADING,
    lines: [],
    groups: ar2eSkillsByTimingNameOf(skills).map((timing) => ({
      heading: `【${timing.timingName}】`,
      lines: timing.skills.flatMap((skill) => skillLines(timing.timingName, skill, attacks)),
    })),
  };
}

/**
 * スキルの説明の行（スキルの説明の項目を、セクションとグループと項目の名前をたどって参照する行）と、使う行を作る。
 *
 * @param timingName スキルのタイミングの名前
 * @param skill スキル
 * @param attacks 命中判定とダメージの行の組
 * @returns スキルの説明の行と、使う行
 */
function skillLines(timingName: string, skill: Ar2eSkill, attacks: AttackPlan): string[] {
  return [pathReferenceTo(ar2eSkillDescriptionPathOf(timingName, skill.name)), ...useLines(skill, attacks)];
}

/** 判定の部分と、その後ろに付ける手の書き方 */
interface SkillRoll {
  readonly roll: string;
  readonly hand: string;
}

/** スキルの使う行の判定の部分の既定。空の判定の部分が 1 つ（ダイスを振らない） */
const NO_ROLL: readonly SkillRoll[] = [{ roll: '', hand: '' }];

/**
 * スキルの使う行を作る。判定の部分ごとに、判定の部分、`≪スキル名≫` と手の書き方、コストの部分を空白でつないだ 1 行。
 * 空の部分は前後の空白ごと省く。コストの部分は、コストが 1 以上の整数の形なら、MP をコストの値だけ減らすリソース操作にし、
 * コストの値は書かれたまま書く。判定の部分もコストの部分も空の行は作らない。
 *
 * @param skill スキル
 * @param attacks 命中判定とダメージの行の組
 * @returns スキルの使う行
 */
function useLines(skill: Ar2eSkill, attacks: AttackPlan): string[] {
  const name = markedName(skill.name);
  const cost = isCostPoints(skill.cost) ? clampedResourceCommand(N.mp, `-${skill.cost}`) : '';
  return skillRollsOf(skill, attacks)
    .filter((roll) => roll.roll !== '' || cost !== '')
    .map((roll) => filledTextOf([{ values: [roll.roll, `${name}${roll.hand}`, cost], separator: ' ' }]));
}

/**
 * スキルの使う行の判定の部分を決める。判定の値は書かれたまま比べる。
 *
 * - 命中判定なら、能動判定の命中判定の行ごとに、その手の命中判定の振り方と手の書き方
 * - 回避判定なら、回避判定の `>=?` の振り方
 * - 能力値の名前と、魔術判定、錬金術判定、呪歌判定なら、その判定の `>=?` の振り方
 * - ほかは、空の判定の部分 1 つ（ダイスを振らない）
 *
 * @param skill スキル
 * @param attacks 命中判定とダメージの行の組
 * @returns 判定の部分の並び
 */
function skillRollsOf(skill: Ar2eSkill, attacks: AttackPlan): readonly SkillRoll[] {
  if (skill.check === ACCURACY_CHECK) {
    return attacks.accuracy.map((line) => ({ roll: accuracyRoll(line.hand), hand: HAND_MARKS[line.hand] }));
  }
  if (skill.check === EVASION_CHECK) return [{ roll: comparedRoll(EVASION_ROLL, ASK_COMPARISON), hand: '' }];
  const check = SKILL_CHECKS.get(skill.check);
  if (check !== undefined) return [{ roll: comparedRoll(checkRoll(check), ASK_COMPARISON), hand: '' }];
  return NO_ROLL;
}

/**
 * コストがコストの部分を作る値かを見る。1 以上の整数の形なら作る。値は書かれたまま見て、数に直さない。
 *
 * @param cost スキルのコストの値
 * @returns 前後の空白を除いて、符号が「-」でなく 0 でない整数の形なら true
 */
function isCostPoints(cost: string): boolean {
  return isIntegerNumber(cost) && !cost.trim().startsWith('-') && NON_ZERO_DIGIT.test(cost);
}
