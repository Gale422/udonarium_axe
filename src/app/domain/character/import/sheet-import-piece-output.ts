/** 取り込んだコマの中身の、アックスの取り込みの正規化モデルへの出力 */
import {
  createEmptyImportedCharacter,
  ImportedCharacter,
  ImportedField,
  ImportedGroup,
  ImportSourceFormat,
} from '@axe/domain/character/import/imported-character';
import { paletteTextOf } from '@axe/domain/character/import/palette-headings';
import type { PieceContents, PieceField, PieceGroup } from '@axe/domain/character/import/sheet-import-piece-contents';

/**
 * 名前と発言の色とコマの中身から、正規化モデルを作る。中身のないグループとセクションは除く。
 * @param sourceFormat シートのサイトの種類
 * @param name コマの名前
 * @param color コマの発言の色
 * @param contents コマの中身
 * @returns 正規化モデル
 */
export function importedCharacterOfPiece(
  sourceFormat: ImportSourceFormat,
  name: string,
  color: string,
  contents: PieceContents
): ImportedCharacter {
  // リソースとパラメータとメモと参照元は空のままにする。アックスの組み立てが、それらから同じ名前の欄を別に作るため
  return {
    ...createEmptyImportedCharacter(sourceFormat),
    name,
    color,
    dicebot: contents.dicebot,
    sections: contents.gameData
      .map((section) => ({ label: section.name, table: section.table, groups: importedGroupsOf(section.groups) }))
      .filter((section) => section.groups.length > 0),
    commands: paletteTextOf(contents.paletteHeadings),
    keepsReferences: true,
  };
}

/**
 * グループを正規化モデルのグループにする。中身のないグループは除く。
 * @param groups グループ
 * @returns 正規化モデルのグループ
 */
function importedGroupsOf(groups: readonly PieceGroup[]): ImportedGroup[] {
  return groups
    .map((group) => ({
      label: group.name,
      popup: group.popup,
      fields: group.fields.map(importedFieldOf),
      groups: importedGroupsOf(group.groups ?? []),
    }))
    .filter((group) => group.fields.length > 0 || group.groups.length > 0);
}

/**
 * 項目を正規化モデルの項目にする。
 * @param field 項目
 * @returns 正規化モデルの項目
 */
function importedFieldOf(field: PieceField): ImportedField {
  switch (field.kind) {
    case 'resource':
      return {
        label: field.name,
        value: field.current,
        kind: 'number',
        extendedType: { kind: 'resource', max: field.max },
        settings: field.settings,
      };
    case 'calc':
      return {
        label: field.name,
        value: '',
        kind: 'number',
        extendedType: { kind: 'calc', formula: field.formula },
      };
    default:
      return { label: field.name, value: field.value, kind: field.kind, settings: field.settings };
  }
}
