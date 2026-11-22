/**
 * 取り込みの中間の形を広げる型。
 *
 * 項目を、フォーク元の種類（文字・数・長文）でなく、アックスのリソースの欄か計算の欄にするときの、その種類と値を、
 * 中間の形の項目に足す。項目・中の見出し・見出しに付けるアックスの設定と、中の見出しの中に置く見出しも足す。
 */

/** 項目に付ける、アックスの欄の設定。書いたものだけが属性になり、書かないものはアックスの既定のまま */
export interface ImportedFieldSettings {
  /** 単位（例: `m`、`D`、`G`） */
  unit?: string;
  /** 最小値。リソースの項目では、下限のベースとして書く */
  min?: number;
  /** 増減したときに、エフェクトを出すか */
  changeEffect?: boolean;
}

/** 項目をリソースの欄にするときの種類と値。項目の値が現在値になる */
export interface ImportedResourceType {
  readonly kind: 'resource';
  /** 最大値。ないときは null */
  readonly max: number | null;
}

/** 項目を計算の欄にするときの種類と値。項目の値は使わない */
export interface ImportedCalcType {
  readonly kind: 'calc';
  /** 計算の欄の式 */
  readonly formula: string;
}

/** 項目を、リソースの欄か計算の欄のどちらか一方にするときの、その種類と値（広げた欄の種類） */
export type ImportedExtendedType = ImportedResourceType | ImportedCalcType;

/** 中の見出しに付ける、アックスの見出しの設定。書いたものだけが属性になる */
export interface ImportedGroupSettings {
  /** コマにマウスを乗せたときのカードに、見出しごと出すか */
  popup?: boolean;
}

/** 見出しに付ける、アックスの見出しの設定。書いたものだけが属性になる */
export interface ImportedSectionSettings {
  /** 表で見せるか。中の見出しが行、項目がセルになる */
  table?: boolean;
}

// 項目と中の見出しと見出しに、広げた欄の種類と設定を足す。フォーク元のファイルを書き換えずに済むように、ここで型を広げる
declare module '@axe/domain/character/import/imported-character' {
  interface ImportedField {
    /** 広げた欄の種類。ないときは、フォーク元の種類どおりの欄になる */
    extendedType?: ImportedExtendedType;
    /** 項目に付ける、アックスの欄の設定 */
    settings?: ImportedFieldSettings;
  }

  interface ImportedGroup {
    /** 中の見出しに付ける、アックスの見出しの設定 */
    settings?: ImportedGroupSettings;
    /** 中の見出しの中に、項目の後に置く見出し。ないときは置かない */
    groups?: ImportedGroup[];
  }

  interface ImportedSection {
    /** 見出しに付ける、アックスの見出しの設定 */
    settings?: ImportedSectionSettings;
  }
}
