/**
 * 名前が同じ 2 つ目の行から、名前の後ろに `(2)` から順に番号を付ける。
 * @param rows 番号を付ける順の行
 * @returns 番号を付けた行。渡した行は変えない
 */
export function withNameNumbers<Row extends { readonly name: string }>(rows: readonly Row[]): Row[] {
  const counts = new Map<string, number>();
  return rows.map((row) => {
    const count = (counts.get(row.name) ?? 0) + 1;
    counts.set(row.name, count);
    return count === 1 ? row : { ...row, name: `${row.name}(${count})` };
  });
}
