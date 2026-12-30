/** アックスの取り込みの正規化モデルに足す項目 */
import type { PieceFieldSettings } from '@axe/domain/character/import/sheet-import-piece-contents';

/** 項目を、アックスのリソースか計算の項目にする種類。リソースの現在値は、項目の値が持つ */
export type ImportedExtendedType =
  { readonly kind: 'resource'; readonly max: string } | { readonly kind: 'calc'; readonly formula: string };

declare module '@axe/domain/character/import/imported-character' {
  interface ImportedCharacter {
    /** パレットの参照を書かれたまま残すか。残さないときは、アックスが短い名前に書き換える */
    keepsReferences?: boolean;
  }

  interface ImportedField {
    extendedType?: ImportedExtendedType;
    settings?: PieceFieldSettings;
  }

  interface ImportedGroup {
    /** ポップアップ表示にするか */
    popup?: boolean;
    /** グループの中で、項目の後に置くグループ */
    groups?: ImportedGroup[];
  }
}
