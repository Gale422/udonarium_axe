/**
 * 保管所の記録。
 *
 * キャラクター保管所が出すデータ（`<番号>.js`）から、項目の名前でシートの値を取り出し、列ごとの配列の表を
 * 行を飛ばさずに行の記録の並びとして取り出す。名前のシートの値と、システムの印と、シートの番号から作る
 * 表示画面のアドレスも読み、取り出す値を全部読み替えた記録も作る。
 * ゲームのルールとアックスの書き方と半角への読み替えは持たない。
 */
import {
  type SheetImportRecord,
  type SheetImportSiteRecord,
  type SheetValueConversion,
  sheetValueOf,
} from '@axe/domain/character/import/sheet-import-site-record';

/** キャラクター保管所の表示画面のアドレスの、シートの番号より前の部分 */
const VIEW_URL_BASE = 'https://charasheet.vampire-blood.net/';

/** 保管所の記録。生のデータを隠し、項目の名前でシートの値を取り出す */
export class CharasheetRecord implements SheetImportSiteRecord<CharasheetRecord> {
  /**
   * キャラクター保管所のデータを記録として持つ。配列でないオブジェクトでないデータの記録は、どの項目にも値がない。
   *
   * @param raw キャラクター保管所のデータ（JSON を読んだもの）。どんな値でもよい
   * @param conversion 取り出す値にかける読み替え。既定は読み替えない
   */
  constructor(
    private readonly raw: unknown,
    private readonly conversion: SheetValueConversion = (sheetValue) => sheetValue
  ) {}

  /**
   * 項目の名前でシートの値を取り出し、読み替えて返す。
   *
   * @param key 項目の名前
   * @returns 読み替えたシートの値。項目がないときと、値が文字でも有限の数でもないときは空の文字を読み替えたもの
   */
  text(key: string): string {
    return this.conversion(sheetValueOf(this.itemAt(key)));
  }

  /**
   * 列ごとの配列の表（`<頭>_<列>` の項目が、行ごとの値の配列）を、行の記録の並びとして取り出す。どの行も飛ばさない。
   * 行の数は名前の列（`<頭>_name`）の長さ。行の記録は列の名前（`name`、`memo` など）でその行の値を返し、
   * 同じ読み替えをかける。
   *
   * @param prefix 表の項目の名前の頭（`arms`、`skill` など）
   * @returns 行の記録の並び（表の順）。名前の列が配列でないときは空の並び
   */
  rows(prefix: string): SheetImportRecord[] {
    return Array.from({ length: this.columnOf(`${prefix}_name`).length }, (_, index) => ({
      text: (column: string) => this.conversion(sheetValueOf(this.columnOf(`${prefix}_${column}`)[index])),
    }));
  }

  /**
   * システムの印（`game`）のシートの値を、読み替えて返す。
   *
   * @returns 読み替えたシステムの印
   */
  game(): string {
    return this.text('game');
  }

  /**
   * シートの表示画面のアドレスを作り、読み替えて返す。表示画面のアドレスの後ろに、シートの番号（`data_id`）を付ける。
   *
   * @returns 読み替えた表示画面のアドレス。シートの番号のシートの値が空の文字なら、空の文字を読み替えたもの
   */
  sheetUrl(): string {
    const sheetNumber = sheetValueOf(this.itemAt('data_id'));
    return sheetNumber === '' ? this.conversion('') : this.conversion(`${VIEW_URL_BASE}${sheetNumber}`);
  }

  /**
   * 名前のシートの値として、キャラクター名（`pc_name`）の値を返す。
   *
   * @returns キャラクター名の値を読み替えたもの
   */
  name(): string {
    return this.text('pc_name');
  }

  /**
   * 発言の色のシートの値を返す。キャラクター保管所のデータに発言の色の元はない。
   *
   * @returns 空の文字
   */
  color(): string {
    return '';
  }

  /**
   * 同じデータから、取り出す値を全部読み替える記録を作る。読み替えはこの記録の読み替えに替える。
   *
   * @param conversion シートの値の読み替え
   * @returns 読み替えた値を返す記録
   */
  convertedBy(conversion: SheetValueConversion): CharasheetRecord {
    return new CharasheetRecord(this.raw, conversion);
  }

  /**
   * 項目の名前で、データの値を取り出す。
   *
   * @param key 項目の名前
   * @returns データの値。データが配列でないオブジェクトでないときは undefined
   */
  private itemAt(key: string): unknown {
    return isPlainObject(this.raw) ? this.raw[key] : undefined;
  }

  /**
   * 項目の名前で、表の列（行ごとの値の配列）を取り出す。
   *
   * @param key 列の項目の名前
   * @returns 列の値の配列。項目の値が配列でないときは空の並び
   */
  private columnOf(key: string): unknown[] {
    const column = this.itemAt(key);
    return Array.isArray(column) ? column : [];
  }
}

/**
 * 値が、配列でないオブジェクトかを見る。
 *
 * @param value 値
 * @returns 配列でないオブジェクトなら true
 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value != null && typeof value === 'object' && !Array.isArray(value);
}
