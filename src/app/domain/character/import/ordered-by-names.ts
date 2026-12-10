/**
 * 名前の並びでの並べ方。
 *
 * 物を、名前の並びの順に並べる。どの物の、何の並びかは知らない。
 */

/**
 * 物を、名前の並びの順に並べる。並びにない名前の物は、並びにある名前の物の後に、元の順で並べる。
 * 並びにあって、物のない名前は飛ばす。
 *
 * @param items 並べる物
 * @param nameOf 物の名前
 * @param order 名前の並び
 * @returns 並べた物
 */
export function orderedByNames<T>(items: readonly T[], nameOf: (item: T) => string, order: readonly string[]): T[] {
  const rankOf = (item: T): number => {
    const index = order.indexOf(nameOf(item));
    return index < 0 ? order.length : index;
  };
  return [...items].sort((left, right) => rankOf(left) - rankOf(right));
}
