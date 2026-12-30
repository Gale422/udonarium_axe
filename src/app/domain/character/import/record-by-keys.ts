/**
 * 名前の一覧の全部に同じ関数を当てて、名前ごとの値を持つオブジェクトを作る。
 * @param keys 名前の一覧
 * @param valueOf 名前から値を作る関数
 * @returns 名前ごとの値を持つオブジェクト
 */
export function recordByKeys<Key extends string, Value>(
  keys: readonly Key[],
  valueOf: (key: Key) => Value
): Record<Key, Value> {
  return Object.fromEntries(keys.map((key) => [key, valueOf(key)])) as Record<Key, Value>;
}
