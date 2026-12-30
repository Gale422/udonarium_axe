/** 項目の名前でシートの値を取り出すデータ。表の行もこの形を持つ */
export interface SheetImportRecord {
  /**
   * 項目の値を半角にして取り出す。
   * @param item 項目の名前
   * @returns 項目の値。項目がなければ空の文字
   */
  text(item: string): string;
}

/** サイトのシートデータ */
export interface SheetImportSiteRecord extends SheetImportRecord {
  /**
   * コマの名前にする値を、書かれた文字のまま取り出す。
   * @returns コマの名前にする値。なければ空の文字
   */
  name(): string;
  /**
   * コマの発言の色にする値を、書かれた文字のまま取り出す。
   * @returns 発言の色にする値。サイトに色がなければ空の文字
   */
  color(): string;
}
