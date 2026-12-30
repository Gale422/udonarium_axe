/** 取り込んだコマの中身の形 */
import type { PaletteHeading } from '@axe/domain/character/import/palette-headings';

/** 項目の設定 */
export interface PieceFieldSettings {
  readonly unit?: string;
  /** 数値の項目の最小値 */
  readonly min?: number;
  /** リソースの項目の最小値のベース */
  readonly minBase?: number;
  /** 増減でエフェクトを出すか */
  readonly changeEffect?: boolean;
}

/** テキストか長文か数値の項目 */
export interface PieceValueField {
  readonly kind: 'text' | 'note' | 'number';
  readonly name: string;
  readonly value: string;
  readonly settings?: PieceFieldSettings;
}

/** リソースの項目 */
export interface PieceResourceField {
  readonly kind: 'resource';
  readonly name: string;
  readonly current: string;
  readonly max: string;
  readonly settings?: PieceFieldSettings;
}

/** 計算の項目 */
export interface PieceCalcField {
  readonly kind: 'calc';
  readonly name: string;
  readonly formula: string;
}

export type PieceField = PieceValueField | PieceResourceField | PieceCalcField;

/** グループ。項目の後ろに、グループの中のグループを持てる */
export interface PieceGroup {
  readonly name: string;
  /** ポップアップ表示にするか */
  readonly popup?: boolean;
  readonly fields: readonly PieceField[];
  readonly groups?: readonly PieceGroup[];
}

export interface PieceSection {
  readonly name: string;
  /** テーブル表示にするか */
  readonly table?: boolean;
  readonly groups: readonly PieceGroup[];
}

/** コマの中身 */
export interface PieceContents {
  readonly dicebot: string;
  readonly gameData: readonly PieceSection[];
  readonly paletteHeadings: readonly PaletteHeading[];
}

/**
 * グループ「基本」だけを持つセクションを作る。
 * @param name セクションの名前
 * @param fields グループ「基本」の項目
 * @param popup グループ「基本」をポップアップ表示にするか
 * @returns セクション
 */
export function basicSectionOf(name: string, fields: readonly PieceField[], popup = false): PieceSection {
  return { name, groups: [{ name: '基本', popup, fields }] };
}

/**
 * ゲームデータから、名前が同じセクションのグループを取り出す。
 * @param gameData ゲームデータ
 * @param sectionName セクションの名前
 * @returns セクションのグループ。セクションがなければ空の配列
 */
export function groupsOfSection(gameData: readonly PieceSection[], sectionName: string): readonly PieceGroup[] {
  return gameData.find((section) => section.name === sectionName)?.groups ?? [];
}

/**
 * グループの中の、名前が同じテキストか長文か数値の項目の値を取り出す。
 * @param group グループ
 * @param fieldName 項目の名前
 * @returns 項目の値。グループか項目がなければ空の文字
 */
export function fieldValueOf(group: PieceGroup | undefined, fieldName: string): string {
  const field = group?.fields.find((candidate) => candidate.name === fieldName);
  return field && 'value' in field ? field.value : '';
}
