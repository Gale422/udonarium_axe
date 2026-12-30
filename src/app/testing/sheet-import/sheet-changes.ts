/** 架空のシートのデータを 1 か所ずつ変える、テストの補助 */

/** シートのデータ（JSON を読んだもの） */
export type SheetData = Record<string, unknown>;

/** シートのデータを 1 か所変える関数 */
export type SheetChange = (sheet: SheetData) => void;

/**
 * シートのデータを、渡した関数で順に変える。
 * @param sheet 変えるシートのデータ
 * @param changes シートのデータを変える関数
 * @returns 渡したシートのデータ
 */
export function sheetFrom(sheet: SheetData, ...changes: SheetChange[]): SheetData {
  for (const change of changes) change(sheet);
  return sheet;
}

/**
 * 項目の値を置き換える関数を作る。ない項目は足す。
 * @param values 項目の名前ごとの値
 * @returns シートのデータを変える関数
 */
export function withValues(values: SheetData): SheetChange {
  return (sheet) => Object.assign(sheet, values);
}

/**
 * 列ごとの配列の表を、渡した行だけにする関数を作る。行に値のない列は空の文字にする。
 * @param columns 列の項目の名前
 * @param rows 列の順に値を並べた行
 * @returns シートのデータを変える関数
 */
export function withTable(columns: readonly string[], rows: readonly (readonly string[])[]): SheetChange {
  return (sheet) => {
    columns.forEach((column, index) => {
      sheet[column] = rows.map((row) => row[index] ?? '');
    });
  };
}

/** 番号の付いた項目の表の 1 行。列の名前ごとに、値か、行の中の表の行を持つ。列のない表では値だけ */
export type NumberedRow = string | { readonly [column: string]: string | readonly NumberedRow[] };

/**
 * 番号の付いた項目の表（`<表><番号><列>` の項目に値を持つ表）を、渡した行だけにする関数を作る。
 * @param table 表の名前
 * @param rows 表の行
 * @returns シートのデータを変える関数
 */
export function withNumberedRows(table: string, rows: readonly NumberedRow[]): SheetChange {
  return (sheet) => {
    const ofTable = new RegExp(`^${table}\\d`);
    for (const item of Object.keys(sheet)) if (ofTable.test(item)) delete sheet[item];
    sheet[`${table}Num`] = String(rows.length);
    rows.forEach((row, index) => {
      const head = `${table}${index + 1}`;
      if (typeof row === 'string') {
        sheet[head] = row;
        return;
      }
      for (const [column, value] of Object.entries(row)) {
        if (typeof value === 'string') sheet[`${head}${column}`] = value;
        else withNumberedRows(`${head}${column}`, value)(sheet);
      }
    });
  };
}

/**
 * 入れ子のデータの、点で区切ったパスの値を置き換える関数を作る。
 * @param path 置き換える値のパス。途中の入れ子は、シートのデータにあるもの
 * @param value 新しい値
 * @returns シートのデータを変える関数
 */
export function withValueAt(path: string, value: unknown): SheetChange {
  return (sheet) => {
    const keys = path.split('.');
    const last = keys.pop()!;
    const parent = keys.reduce((data, key) => data[key] as SheetData, sheet);
    parent[last] = value;
  };
}
