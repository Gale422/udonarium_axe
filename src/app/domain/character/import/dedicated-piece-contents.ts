/**
 * 専用の取り込みのコマの中身。
 *
 * 専用の取り込みが決める、コマの名前・発言の色・ダイスボット・欄・パレット。どのサイトから来たかを書いた、空の取り込みの
 * 中間の形に入れる。中間の形のほかの所（リソース、パラメータ、メモ、参照元など）は使わない。どのゲームも知らない。
 */
import {
  createEmptyImportedCharacter,
  ImportedCharacter,
  ImportedSection,
  ImportSourceFormat,
} from '@axe/domain/character/import/imported-character';

/** 専用の取り込みのコマの中身 */
export interface DedicatedPieceContents {
  /** コマの名前 */
  readonly name: string;
  /** 発言の色。なければ空 */
  readonly color: string;
  /** ダイスボット */
  readonly dicebot: string;
  /** 欄 */
  readonly sections: ImportedSection[];
  /** チャットパレットの文 */
  readonly commands: string;
}

/**
 * コマの中身を、空の取り込みの中間の形に入れる。
 *
 * @param sourceFormat 取り込み元の形式
 * @param contents コマの中身
 * @returns コマの中身を入れた、取り込みの中間の形
 */
export function importedCharacterOf(
  sourceFormat: ImportSourceFormat,
  contents: DedicatedPieceContents
): ImportedCharacter {
  // 中間の形のリソース・パラメータ・メモ・参照元には置かない。アックスの組み立てが、それらから同じ名前の欄を別に作り、重なるため
  return { ...createEmptyImportedCharacter(sourceFormat), ...contents };
}
