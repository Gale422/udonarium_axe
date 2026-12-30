/** アリアンロッド2E の能動判定に作る行の、種類と武器の名前の決め方 */
import { isDecimalNumber } from '@axe/domain/character/import/decimal-number';
import type {
  Ar2eHand,
  Ar2eHandedness,
  Ar2eHands,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';

/** 行の種類 */
export type AttackLineKind = '右手' | '左手' | '合計';

/** 命中判定かダメージの行 */
export interface AttackLine {
  readonly kind: AttackLineKind;
  /** 行に書く武器の名前 */
  readonly weapons: readonly string[];
}

/** 能動判定に作る行 */
interface AttackLines {
  readonly accuracy: readonly AttackLine[];
  readonly damage: readonly AttackLine[];
}

const BOTH_HANDS = ['右手', '左手'] as const;

/**
 * 手に持つものと合計の仕方から、能動判定に作る行を決める。
 * @param hands 右手と左手に持つもの
 * @param handedness 右手と左手の合計の仕方
 * @returns 命中判定とダメージの行
 */
export function attackLinesOf(hands: Ar2eHands, handedness: Ar2eHandedness): AttackLines {
  if (BOTH_HANDS.every((hand) => hands[hand].name === '')) {
    const unarmed: AttackLine[] = [{ kind: '合計', weapons: ['素手'] }];
    return { accuracy: unarmed, damage: unarmed };
  }
  const armed = BOTH_HANDS.filter((hand) => isArmed(hands[hand]));
  const linesOf = (kinds: readonly AttackLineKind[]) =>
    kinds.map((kind) => ({
      kind,
      weapons: armed.filter((hand) => kind === '合計' || kind === hand).map((hand) => hands[hand].name),
    }));
  const total = linesOf(['合計']);
  switch (handedness) {
    case '合計しない': {
      const lines = armed.length > 0 ? linesOf(armed) : total;
      return { accuracy: lines, damage: lines };
    }
    case '両手を合計':
      return { accuracy: total, damage: total };
    case '命中のみ合計':
      return { accuracy: total, damage: linesOf(BOTH_HANDS) };
    case '全部表示': {
      const lines = [...linesOf(BOTH_HANDS), ...total];
      return { accuracy: lines, damage: lines };
    }
  }
}

/**
 * 手が武器を持つかを見る。
 * @param hand 手に持つもの
 * @returns 盾でない武器を持てば true
 */
function isArmed({ name, type, attack }: Ar2eHand): boolean {
  if (name === '' || type === '盾') return false;
  return type !== '' || (isDecimalNumber(attack) && Number(attack) !== 0);
}
