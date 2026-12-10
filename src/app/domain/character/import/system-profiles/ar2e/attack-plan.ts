/**
 * アリアンロッド2E の手の組み合わせ。
 *
 * 右手と左手に持つものと合計の仕方から、能動判定の命中判定とダメージの行の手（右手、左手、合計）と、行の武器の名前を決める。
 * 武器を持つ手は名前と種別と攻撃力で決め、両手とも名前が空なら素手の合計の行にする。行の文字と項目の名前は持たない。
 */
import { isDecimalNumber } from '@axe/domain/character/import/sheet-number';
import type {
  Ar2eHand,
  Ar2eHandedness,
  Ar2eHands,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';

/** 行の手。右手、左手、合計 */
export type AttackHand = 'right' | 'left' | 'total';

/** 命中判定かダメージの 1 行 */
export interface AttackLine {
  readonly hand: AttackHand;
  /** 行の武器（右手、左手の順）。武器がなければ空 */
  readonly weapons: readonly string[];
}

/** 命中判定とダメージの行の組 */
export interface AttackPlan {
  readonly accuracy: readonly AttackLine[];
  readonly damage: readonly AttackLine[];
}

/** 片手 */
type OneHand = Exclude<AttackHand, 'total'>;

/** 右手、左手の順 */
const ONE_HANDS: readonly OneHand[] = ['right', 'left'];

/** 命中判定とダメージの、行の手の並び */
interface AttackHands {
  readonly accuracy: readonly AttackHand[];
  readonly damage: readonly AttackHand[];
}

/** 武器を持たない手の種別 */
const SHIELD_TYPE = '盾';

/** 0 でない数の書き方だけが含む数字 */
const NON_ZERO_DIGIT = /[1-9]/;

/** 素手の行の武器の名前 */
const UNARMED_WEAPON = '素手';

/** 素手の行の組。命中判定もダメージも、武器の名前が素手の、合計の 1 行 */
const UNARMED_PLAN: AttackPlan = {
  accuracy: [{ hand: 'total', weapons: [UNARMED_WEAPON] }],
  damage: [{ hand: 'total', weapons: [UNARMED_WEAPON] }],
};

/** 合計の仕方ごとの、行の手の並びを決める関数 */
const ATTACK_HANDS: Readonly<Record<Ar2eHandedness, (hands: Ar2eHands) => AttackHands>> = {
  /**
   * 合計しないときの行の手の並びを決める。武器を持つ手ごとに 1 行にし、どちらの手も武器を持たなければ、合計の 1 行にする。
   *
   * @param hands 右手と左手
   * @returns 命中判定とダメージの、行の手の並び
   */
  合計しない: (hands) => {
    const armed = ONE_HANDS.filter((hand) => isArmed(hands[hand]));
    const lines: readonly AttackHand[] = armed.length > 0 ? armed : ['total'];
    return { accuracy: lines, damage: lines };
  },
  /**
   * 両手を合計するときの行の手の並びを決める。命中判定もダメージも、合計の 1 行にする。
   *
   * @returns 命中判定とダメージの、行の手の並び
   */
  両手を合計: () => ({ accuracy: ['total'], damage: ['total'] }),
  /**
   * 命中のみ合計するときの行の手の並びを決める。命中判定は合計の 1 行、ダメージは右手と左手の 2 行にする。
   *
   * @returns 命中判定とダメージの、行の手の並び
   */
  命中のみ合計: () => ({ accuracy: ['total'], damage: ONE_HANDS }),
  /**
   * 全部表示するときの行の手の並びを決める。命中判定もダメージも、右手、左手、合計の 3 行にする。
   *
   * @returns 命中判定とダメージの、行の手の並び
   */
  全部表示: () => ({ accuracy: [...ONE_HANDS, 'total'], damage: [...ONE_HANDS, 'total'] }),
};

/**
 * 命中判定とダメージの行の組を決める。両手とも名前が空の文字なら、合計の仕方に関わらず、素手の合計の行にする。
 * そうでなければ、合計の仕方で行の手を並べ、行ごとに、その行の武器の名前を添える。
 *
 * @param hands 右手と左手に持つもの
 * @param handedness 右手と左手の合計の仕方
 * @returns 命中判定とダメージの行の組
 */
export function planAttacks(hands: Ar2eHands, handedness: Ar2eHandedness): AttackPlan {
  if (hands.right.name === '' && hands.left.name === '') return UNARMED_PLAN;
  const attackHands = ATTACK_HANDS[handedness](hands);
  const lineOf = (hand: AttackHand): AttackLine => ({ hand, weapons: weaponsOf(hand, hands) });
  return { accuracy: attackHands.accuracy.map(lineOf), damage: attackHands.damage.map(lineOf) };
}

/**
 * 行の武器の名前を並べる。合計の行は、武器を持つ手の名前を右手、左手の順に並べ、片手の行は、その手が武器を持つときだけ、
 * その手の名前にする。
 *
 * @param hand 行の手
 * @param hands 右手と左手に持つもの
 * @returns 行の武器の名前。武器を持たない手の分は入れない
 */
function weaponsOf(hand: AttackHand, hands: Ar2eHands): string[] {
  const fromHands = hand === 'total' ? ONE_HANDS : [hand];
  return fromHands.filter((one) => isArmed(hands[one])).map((one) => hands[one].name);
}

/**
 * 手が武器を持つかを見る。名前が空の文字でなく、種別が「盾」でなく、種別が空の文字なら攻撃力が 0 でない 10 進の数の手が、
 * 武器を持つ。値は書かれたまま比べる。
 *
 * @param hand 手に持つもの
 * @returns 武器を持つなら true
 */
function isArmed(hand: Ar2eHand): boolean {
  if (hand.name === '' || hand.type === SHIELD_TYPE) return false;
  return hand.type !== '' || (isDecimalNumber(hand.attack) && NON_ZERO_DIGIT.test(hand.attack));
}
