/**
 * 名前でのまとめ方。
 *
 * 物を、同じ名前の物ごとのまとまりに分ける。どの物の、何の名前かは知らない。
 */

/** 同じ名前の物のまとまり */
export interface NamedGroup<T> {
  readonly name: string;
  /** まとまりの物（元の順） */
  readonly items: readonly T[];
}

/**
 * 物を、同じ名前の物ごとのまとまりに分ける。まとまりは、その名前の最初の物の元の順に並べ、まとまりの中の物は元の順に並べる。
 *
 * @param items 分ける物
 * @param nameOf 物の名前
 * @returns 名前ごとのまとまり。物がなければ空の並び
 */
export function groupedByName<T>(items: readonly T[], nameOf: (item: T) => string): NamedGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const name = nameOf(item);
    const group = groups.get(name);
    if (group) group.push(item);
    else groups.set(name, [item]);
  }
  return [...groups].map(([name, grouped]) => ({ name, items: grouped }));
}
