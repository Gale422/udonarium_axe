/**
 * コマの中身の出し方。
 *
 * 取り込んだコマの中身をアックスの取り込みの中間の形にする。中身のないグループとセクションを除き、
 * パレットの見出しをパレットの文にし、どのサイトから来たかを書く。中間の形のリソースとパラメータと
 * メモと参照元は使わない。どのゲームから来たかを知らない。
 */
import {
  createEmptyImportedCharacter,
  ImportedCharacter,
  ImportedField,
  ImportedGroup,
  ImportedSection,
  ImportSourceFormat,
} from '@axe/domain/character/import/imported-character';
import { paletteTextOf } from '@axe/domain/character/import/imported-palette-blocks';
import type {
  PieceContents,
  PieceField,
  PieceFieldSettings,
  PieceGroup,
  PieceInnerGroup,
  PieceSection,
} from '@axe/domain/character/import/sheet-import-piece-contents';

/**
 * 取り込んだコマの中身を取り込みの中間の形にする。名前と発言の色とダイスボットは書き換えずに置き、
 * 中身のないグループとセクションを除き、パレットの見出しをパレットの文にする。
 *
 * @param sourceFormat どのサイトから来たか
 * @param contents 取り込んだコマの中身
 * @returns 取り込みの中間の形
 */
export function importedCharacterOfPiece(sourceFormat: ImportSourceFormat, contents: PieceContents): ImportedCharacter {
  // 中間の形のリソースとパラメータとメモと参照元は空のままにする。アックスの組み立てがそれらから同じ名前の欄を別に作るため
  return {
    ...createEmptyImportedCharacter(sourceFormat),
    name: contents.name,
    color: contents.color,
    dicebot: contents.dicebot,
    sections: importedSectionsOf(contents.gameData),
    commands: paletteTextOf(contents.paletteHeadings),
  };
}

/**
 * セクションを中間の形のセクションにする。グループが残らないセクションは除く。
 *
 * @param sections セクション
 * @returns 中間の形のセクション。渡した順
 */
function importedSectionsOf(sections: readonly PieceSection[]): ImportedSection[] {
  return sections.flatMap((section): ImportedSection[] => {
    const groups = section.groups.flatMap((group) => importedGroupOf(group) ?? []);
    if (groups.length === 0) return [];
    return [{ label: section.name, ...settingsPartOf(section.settings), groups }];
  });
}

/**
 * グループを中間の形のグループにする。項目も残ったグループの中のグループもなければ null を返す。
 * 項目のないグループの中のグループは除き、残ったグループの中のグループがあるときだけ置く。
 *
 * @param group グループ
 * @returns 中間の形のグループ。中身がなければ null
 */
function importedGroupOf(group: PieceGroup): ImportedGroup | null {
  const fields = group.fields.map(importedFieldOf);
  const groups = (group.groups ?? []).flatMap((inner) => importedInnerGroupOf(inner) ?? []);
  if (fields.length === 0 && groups.length === 0) return null;
  return {
    label: group.name,
    ...settingsPartOf(group.settings),
    fields,
    ...(groups.length > 0 ? { groups } : {}),
  };
}

/**
 * グループの中のグループを中間の形のグループにする。項目がなければ null を返す。
 *
 * @param group グループの中のグループ
 * @returns 中間の形のグループ。項目がなければ null
 */
function importedInnerGroupOf(group: PieceInnerGroup): ImportedGroup | null {
  if (group.fields.length === 0) return null;
  return {
    label: group.name,
    ...settingsPartOf(group.settings),
    fields: group.fields.map(importedFieldOf),
  };
}

/**
 * 設定があるときだけ設定を持つ部分を作る。
 *
 * @param settings 設定。ないときは undefined
 * @returns 設定を持つ部分。設定がなければ何も持たない部分
 */
function settingsPartOf<Settings>(settings: Settings | undefined): { settings?: Settings } {
  return settings ? { settings } : {};
}

/**
 * 項目を中間の形の項目にする。リソースと計算は広げた欄の種類を付ける。
 * リソースは現在値を値にして最大値を広げた欄の種類に置き、計算は値を空の文字にして計算式を広げた欄の種類に置き、
 * 単位と最小値と増減のエフェクトのうち書いてある設定を設定に置く。ほかの種別は値と設定をそのまま置く。
 *
 * @param field 項目
 * @returns 中間の形の項目
 */
function importedFieldOf(field: PieceField): ImportedField {
  if (field.kind === 'resource') {
    return {
      label: field.name,
      value: field.value.current,
      kind: 'number',
      extendedType: { kind: 'resource', max: field.value.max },
      settings: field.settings,
    };
  }
  if (field.kind === 'calc') {
    const { formula, unit, min, changeEffect } = field.settings;
    const settings: PieceFieldSettings = {
      ...(unit === undefined ? {} : { unit }),
      ...(min === undefined ? {} : { min }),
      ...(changeEffect === undefined ? {} : { changeEffect }),
    };
    return { label: field.name, value: '', kind: 'number', extendedType: { kind: 'calc', formula }, settings };
  }
  return { label: field.name, value: field.value, kind: field.kind, settings: field.settings };
}
