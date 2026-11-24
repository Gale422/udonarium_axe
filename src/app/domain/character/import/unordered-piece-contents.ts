/**
 * 並べる前のコマの中身。
 *
 * 専用の取り込みのコマの中身のうち、並びの設定で並べる前のもの。コマの名前・色・ダイスボット・欄・パレットの見出しのかたまり。
 * 欄の中の見出しと、見出しのかたまりの中の見出しは、作った順に持つ。並びの設定が決める並びと、パレットの文は持たない。
 */
import { ImportedSection } from '@axe/domain/character/import/imported-character';
import { PaletteBlock } from '@axe/domain/character/import/imported-palette-blocks';

/** 並べる前のコマの中身 */
export interface UnorderedPieceContents {
  /** コマの名前 */
  readonly name: string;
  /** 発言の色。なければ空 */
  readonly color: string;
  /** ダイスボット */
  readonly dicebot: string;
  /** 欄（作った順） */
  readonly sections: readonly ImportedSection[];
  /** パレットの見出しのかたまり（作った順） */
  readonly paletteBlocks: readonly PaletteBlock[];
}
