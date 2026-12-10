/**
 * サイトの記録の共通の形。
 *
 * サイトのデータから項目の名前でシートの値を取り出す記録の読み方と、基本の項目の元の読み方と、
 * 取り出す値を全部読み替えた記録の作り方の形。データの値をシートの値の文字にする読み方も持つ。
 * どのサイトもどのゲームも知らない。
 */

/** シートの値の読み替え。シートの値を受けて読み替えた文字を返す */
export type SheetValueConversion = (sheetValue: string) => string;

/** サイトの記録の読み方。表の行の記録もこの形を持つ */
export interface SheetImportRecord {
  /**
   * 項目の名前でシートの値を取り出す。
   *
   * @param item 項目の名前。書き方はサイトが決める
   * @returns シートの値。値がないときは空の文字
   */
  text(item: string): string;
}

/** サイトの記録。基本の項目の元の読み方と読み替えた記録の作り方を持つ */
export interface SheetImportSiteRecord<Converted extends SheetImportSiteRecord<Converted>> extends SheetImportRecord {
  /**
   * 名前のシートの値を返す。
   *
   * @returns 名前のシートの値。元がなければ空の文字
   */
  name(): string;
  /**
   * 発言の色のシートの値を返す。
   *
   * @returns 発言の色のシートの値。元がなければ空の文字
   */
  color(): string;
  /**
   * 同じデータから取り出す値を全部読み替える記録を作る。
   * 読み替えはシートの値に 1 回だけかけ、表の行の記録とサイトだけの値と基本の項目の元にもかける。
   *
   * @param conversion シートの値の読み替え
   * @returns 読み替えた値を返す記録
   */
  convertedBy(conversion: SheetValueConversion): Converted;
}

/**
 * データの値をシートの値の文字にする。文字はそのまま返し、有限の数は String で文字にし、ほかは空の文字にする。
 *
 * @param raw データの値（JSON を読んだもの）
 * @returns シートの値
 */
export function sheetValueOf(raw: unknown): string {
  if (typeof raw === 'string') return raw;
  if (typeof raw === 'number' && Number.isFinite(raw)) return String(raw);
  return '';
}
