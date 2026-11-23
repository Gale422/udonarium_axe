/**
 * キャラクター保管所の記録。
 *
 * キャラクター保管所が出すデータ（`<番号>.js`）の項目名と値。値を文字か数として取り出し、
 * 列ごとの配列の表を、行の並びとして読み、名前のある行だけの並びも出す。
 * シートの番号から表示画面のアドレスを作り、表示画面が見出しに出す名前を出す。ない値は「なし」で返す。
 * ルールの意味とアックスの書き方は持たない。
 */
import { asString } from '@axe/domain/character/import/imported-character';
import { readSheetNumber } from '@axe/domain/character/import/sheet-number';
import { asArray } from '@axe/domain/character/import/system-profiles/charasheet-shared';

/** キャラクター保管所の表示画面のアドレスの、シートの番号より前の部分 */
const VIEW_URL_BASE = 'https://charasheet.vampire-blood.net/';

/** キャラクター保管所の表の 1 行。列の名前（`name`、`memo` など）から、その行の値を、書かれたままの文字で返す */
export type CharasheetTableRow = (column: string) => string;

/**
 * 表の行に名前があるかを見る。
 *
 * @param row 表の 1 行
 * @returns 名前の列（`name`）の値が空の文字でなければ true
 */
export function isNamedTableRow(row: CharasheetTableRow): boolean {
  return row('name') !== '';
}

/** キャラクター保管所の記録。生の記録を隠し、項目名で文字か数を取り出す */
export class CharasheetRecord {
  /**
   * キャラクター保管所のデータを、記録として持つ。
   *
   * @param raw キャラクター保管所のデータ（JSON を読んだもの）
   */
  constructor(private readonly raw: Readonly<Record<string, unknown>>) {}

  /**
   * 項目に値がないかを見る。項目がないか、値が空の文字なら、値がない。
   *
   * @param key 項目名
   * @returns 値がなければ true
   */
  isMissing(key: string): boolean {
    const value = this.raw[key];
    return value == null || value === '';
  }

  /**
   * 項目の値を、書かれたままの文字として取り出す。有限の数の値も文字にする。
   *
   * @param key 項目名
   * @returns 値の文字。ないときと、文字でも有限の数でもないときは空
   */
  text(key: string): string {
    return asString(this.raw[key]);
  }

  /**
   * 項目の値を、シートの値の読み方で、10 進の数として取り出す。
   *
   * @param key 項目名
   * @returns 数。ないときと、10 進の数として読めないときと、有限の数にならないときは null
   */
  number(key: string): number | null {
    return readSheetNumber(this.raw[key]);
  }

  /**
   * シートの表示画面のアドレスを作る。表示画面のアドレスの後ろに、シートの番号（`data_id`）を付ける。
   *
   * @returns 表示画面のアドレス。シートの番号がないときは空
   */
  viewUrl(): string {
    return this.isMissing('data_id') ? '' : `${VIEW_URL_BASE}${this.text('data_id')}`;
  }

  /**
   * 表示画面が見出しに出す名前を取り出す。キャラクター名（`pc_name`）が空なら、題名（`data_title`）にする。
   *
   * @returns 名前の文字（書かれたまま）。どちらもないときは空
   */
  displayedName(): string {
    return this.isMissing('pc_name') ? this.text('data_title') : this.text('pc_name');
  }

  /**
   * 表の列の行の数を数える。
   *
   * @param key 列の項目名
   * @returns 行の数。列が配列でないときは 0
   */
  private rowCount(key: string): number {
    return asArray(this.raw[key]).length;
  }

  /**
   * 表の列の何番目かの値を、書かれたままの文字として取り出す。
   *
   * @param key 列の項目名
   * @param index 何番目か（0 から）
   * @returns 値の文字。ないときと、文字でも有限の数でもないときは空
   */
  private cellText(key: string, index: number): string {
    return asString(asArray(this.raw[key])[index]);
  }

  /**
   * 列ごとの配列の表（`<頭>_<列>` の項目が、行ごとの値の配列）を、行の並びとして読む。
   * 行の数は、名前の列（`<頭>_name`）の長さ。行は、列の名前から、その行の値を書かれたままの文字で返す。
   * 有限の数の値も文字にし、ない値と、列が配列でないときは空にする。
   *
   * @param prefix 表の項目名の頭（`skill`、`cone` など）
   * @returns 表の行（表の順）
   */
  tableRows(prefix: string): CharasheetTableRow[] {
    return Array.from(
      { length: this.rowCount(`${prefix}_name`) },
      (_, index) => (column: string) => this.cellText(`${prefix}_${column}`, index)
    );
  }

  /**
   * 列ごとの配列の表の、名前のある行（名前の列の値が空の文字でない行）だけを、行の並びとして読む。
   *
   * @param prefix 表の項目名の頭（`skill`、`cone` など）
   * @returns 名前のある行（表の順）
   */
  namedTableRows(prefix: string): CharasheetTableRow[] {
    return this.tableRows(prefix).filter(isNamedTableRow);
  }
}
