/**
 * 取り込んだコマの中身。
 *
 * 基本の項目とゲームデータとパレットの見出しの組の形。ゲームデータはセクションとグループと項目の入れ子で、
 * 項目は名前と種別と設定と初期値と値を持つ。値は文字で持つ。ゲームデータの項目の値の読み方も持つ。
 * どのゲームもどのサイトも知らない。
 */
import type { PaletteBlock } from '@axe/domain/character/import/imported-palette-blocks';

/** 項目の設定。書いた設定だけを持つ */
export interface PieceFieldSettings {
  /** 単位 */
  readonly unit?: string;
  /** 最小値。リソースの項目では最小値のベース */
  readonly min?: number;
  /** 増減でエフェクトを出すか */
  readonly changeEffect?: boolean;
}

/** 計算の項目の設定。項目の設定に計算式を足したもの */
export interface PieceCalcSettings extends PieceFieldSettings {
  /** 計算式 */
  readonly formula: string;
}

/** リソースの値の入れ所ごとの値 */
export interface PieceResourceValues {
  /** 現在値 */
  readonly current: string;
  /** 最大値 */
  readonly max: string;
}

/** 値を 1 つ持つ項目（テキストと長文と数値） */
export interface PieceSingleValueField {
  readonly kind: 'text' | 'note' | 'number';
  readonly name: string;
  readonly settings: PieceFieldSettings;
  readonly initial: string;
  readonly value: string;
}

/** リソースの項目。現在値と最大値を持つ */
export interface PieceResourceField {
  readonly kind: 'resource';
  readonly name: string;
  readonly settings: PieceFieldSettings;
  readonly initial: PieceResourceValues;
  readonly value: PieceResourceValues;
}

/** 計算の項目。値を持たずに設定に計算式を持つ */
export interface PieceCalcField {
  readonly kind: 'calc';
  readonly name: string;
  readonly settings: PieceCalcSettings;
}

/** コマの項目 */
export type PieceField = PieceSingleValueField | PieceResourceField | PieceCalcField;

/** グループの設定 */
export interface PieceGroupSettings {
  /** ポップアップ表示にするか */
  readonly popup?: boolean;
}

/** グループの中のグループ。さらにグループを持たない */
export interface PieceInnerGroup {
  readonly name: string;
  readonly settings?: PieceGroupSettings;
  readonly fields: readonly PieceField[];
}

/** グループ。項目の後ろにグループの中のグループを持てる */
export interface PieceGroup extends PieceInnerGroup {
  readonly groups?: readonly PieceInnerGroup[];
}

/** セクションの設定 */
export interface PieceSectionSettings {
  /** テーブル表示にするか */
  readonly table?: boolean;
}

/** セクション */
export interface PieceSection {
  readonly name: string;
  readonly settings?: PieceSectionSettings;
  readonly groups: readonly PieceGroup[];
}

/** ゲームのコマの中身の組み立てが作る物。ダイスボットとゲームデータと並べたパレットの見出し */
export interface GamePieceContents {
  readonly dicebot: string;
  readonly gameData: readonly PieceSection[];
  readonly paletteHeadings: readonly PaletteBlock[];
}

/** 取り込んだコマの中身。ゲームが作る物に名前と発言の色を足したもの */
export interface PieceContents extends GamePieceContents {
  /** 名前のシートの値 */
  readonly name: string;
  /** 発言の色のシートの値 */
  readonly color: string;
}

/**
 * グループの項目のうち、値を 1 つ持ち名前が同じ最初の項目の値を返す。
 *
 * @param group グループかグループの中のグループ
 * @param fieldName 項目の名前。書かれたまま比べる
 * @returns 項目の値。値を 1 つ持つ項目でその名前のものがなければ空の文字
 */
export function fieldValueOf(group: PieceInnerGroup, fieldName: string): string {
  return group.fields.filter(hasSingleValue).find((field) => field.name === fieldName)?.value ?? '';
}

/**
 * 項目が値を 1 つ持つ項目かを見る。
 *
 * @param field 項目
 * @returns テキストか長文か数値の項目なら true
 */
function hasSingleValue(field: PieceField): field is PieceSingleValueField {
  return field.kind === 'text' || field.kind === 'note' || field.kind === 'number';
}
