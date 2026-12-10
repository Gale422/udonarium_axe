/**
 * 名前の番号。
 *
 * 名前の並びで、前に同じ名前がある名前の後ろに `(n)` を付ける。n はその名前の何番目か。
 * どのゲームもどのサイトも知らない。
 */

/**
 * 名前の並びの名前に名前の番号を付ける。前に同じ名前がある名前の後ろに `(n)` を付け、n はその名前の何番目かにする。
 * 同じ名前かは書かれたまま比べる。
 *
 * @param names 名前の並び
 * @returns 番号を付けた名前の並び。渡した並びと同じ数と順
 */
export function numberedNamesOf(names: readonly string[]): string[] {
  const counts = new Map<string, number>();
  return names.map((name) => {
    const count = (counts.get(name) ?? 0) + 1;
    counts.set(name, count);
    return count === 1 ? name : `${name}(${count})`;
  });
}
