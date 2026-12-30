/** 移動の種類のうち、移動力に長さを足し引きする種類 */
declare module '@axe/domain/tabletop/move/move-kind' {
  interface MoveKind {
    /** 移動力に足し引きする長さ（m）。引く種類では負の数。倍率の種類にはない */
    readonly shiftM?: number;
  }
}

/**
 * `+` か `-` で始まる数の文を、符号の付いた数として読む。
 * @param text 読む文
 * @returns 符号の付いた数。ほかの文では undefined
 */
export function signedNumberOf(text: string): number | undefined {
  const number = Number(text);
  return /^[+-]/.test(text) && Number.isFinite(number) ? number : undefined;
}
