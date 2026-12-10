/**
 * シートのデータを変える道具。
 *
 * どのサイトのシートのデータ（JSON を読んだもの）も、1 か所ずつ変える。
 * サイトごとの架空のシートの土台にかけて、書き方の組み合わせや、境目の値を作る。
 */

/** シートのデータ（JSON を読んだもの）。どのサイトのものでもよい */
export type SheetData = Record<string, unknown>;

/** シートのデータを 1 か所変える道具 */
export type SheetChange = (sheet: SheetData) => void;

/**
 * シートのデータに、変える道具を順にかける。
 *
 * @param sheet 変えるシートのデータ
 * @param changes 変える道具（かける順）
 * @returns 変えたシートのデータ（渡したもの）
 */
export function sheetFrom(sheet: SheetData, ...changes: SheetChange[]): SheetData {
  for (const change of changes) change(sheet);
  return sheet;
}

/**
 * 項目の値を置き換える道具を作る。ない項目は足す。
 *
 * @param values 項目名と値
 * @returns シートのデータを変える道具
 */
export function withValues(values: SheetData): SheetChange {
  return (sheet) => Object.assign(sheet, values);
}

/**
 * 列ごとの配列の表（項目ごとに、行の値の配列を持つ表）の列を、渡した行だけにする道具を作る。
 * 行に値のない列は、空の文字にする。
 *
 * @param columns 列の項目名（行の値の順）
 * @param rows 表の行（列の順の値）
 * @returns シートのデータを変える道具
 */
export function withTable(columns: readonly string[], rows: readonly (readonly string[])[]): SheetChange {
  return (sheet) => {
    columns.forEach((column, index) => {
      sheet[column] = rows.map((row) => row[index] ?? '');
    });
  };
}

/**
 * 項目を消す道具を作る。
 *
 * @param keys 消す項目名
 * @returns シートのデータを変える道具
 */
export function withoutKeys(...keys: string[]): SheetChange {
  return (sheet) => {
    // どのサイトも、値のない項目を、項目ごと出さないことがあるため
    for (const key of keys) delete sheet[key];
  };
}

/**
 * 入れ子のデータの、項目の道筋の値を置き換える道具を作る。途中の項目がなければ、オブジェクトを足す。
 *
 * @param path 項目の道筋。点で区切った名前（例: `base.abl.crime.value`）
 * @param value 置く値
 * @returns シートのデータを変える道具
 */
export function withValueAt(path: string, value: unknown): SheetChange {
  return (sheet) => {
    const { parent, key } = parentAt(sheet, path, true)!;
    parent[key] = value;
  };
}

/**
 * 入れ子のデータの、項目の道筋の項目を消す道具を作る。途中の項目がなければ、何もしない。
 *
 * @param path 項目の道筋。点で区切った名前
 * @returns シートのデータを変える道具
 */
export function withoutValueAt(path: string): SheetChange {
  return (sheet) => {
    const found = parentAt(sheet, path, false);
    if (found) delete found.parent[found.key];
  };
}

/**
 * 入れ子のデータの、項目の道筋の最後の項目を持つオブジェクトまでたどる。
 *
 * @param sheet シートのデータ
 * @param path 項目の道筋。点で区切った名前
 * @param create 途中の項目がオブジェクトでないとき、オブジェクトを足してたどるか
 * @returns 最後の項目を持つオブジェクトと、最後の項目の名前。たどれないときは null
 */
function parentAt(sheet: SheetData, path: string, create: boolean): { parent: SheetData; key: string } | null {
  const keys = path.split('.');
  const key = keys.pop()!;
  let parent = sheet;
  for (const step of keys) {
    const next = parent[step];
    if (next == null || typeof next !== 'object' || Array.isArray(next)) {
      if (!create) return null;
      parent[step] = {};
    }
    parent = parent[step] as SheetData;
  }
  return { parent, key };
}
