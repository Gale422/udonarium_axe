/** 名前での分け方 */

/** 同じ名前の物のグループ */
export interface NamedGroup<T> {
  readonly name: string;
  readonly items: readonly T[];
}

/**
 * 物を名前ごとのグループに分け、グループを名前の並びの順に並べる。並びにない名前は、その後ろに文字コードの小さい順に置く。
 * @param items 分ける物
 * @param nameOf 物から、分ける名前を決める関数
 * @param order グループの名前の並び
 * @returns 名前ごとのグループ。グループの中は元の順のまま
 */
export function groupedByName<T>(
  items: readonly T[],
  nameOf: (item: T) => string,
  order: readonly string[]
): NamedGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const name = nameOf(item);
    groups.set(name, [...(groups.get(name) ?? []), item]);
  }
  const rankOf = (name: string) => (order.includes(name) ? order.indexOf(name) : order.length);
  return [...groups]
    .map(([name, grouped]) => ({ name, items: grouped }))
    .sort((a, b) => rankOf(a.name) - rankOf(b.name) || (a.name < b.name ? -1 : 1));
}
