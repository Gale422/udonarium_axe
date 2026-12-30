/** コマの中身からコマを作り、パレットの行を本物のダイスボットで処理するための、テストの補助 */
import { TestBed } from '@angular/core/testing';
import { CharacterMacroService } from '@axe/application/chat/character-macro.service';
import { ObjectStore } from '@axe/core/sync/object-store';
import { GameCharacter } from '@axe/domain/character/game-character';
import type { ImportedCharacter } from '@axe/domain/character/import/imported-character';
import { ImportedCharacterFactory } from '@axe/domain/character/import/imported-character-factory';
import type { PieceContents } from '@axe/domain/character/import/sheet-import-piece-contents';
import { importedCharacterOfPiece } from '@axe/domain/character/import/sheet-import-piece-output';
import { referenceSites } from '@axe/domain/chat/chat-reference';
import { ChatTab } from '@axe/domain/chat/chat-tab';
import { paletteRowsOf } from '@axe/domain/chat/palette-rows';
import { isTargetNumberReference } from '@axe/domain/chat/target-number';
import { DataElement, DataElementRole } from '@axe/domain/data/data-element';
import { collectDataElements } from '@axe/domain/data/data-element-tree';
import { findReferencedElement } from '@axe/domain/data/element-reference';
import BCDiceLoader from '@axe/domain/dice/bcdice/bcdice-loader';
import { DiceBot } from '@axe/domain/dice/dice-bot';
import { PeerCursor } from '@axe/domain/peer/peer-cursor';
import GameSystemClass from 'bcdice/lib/game_system';
import { onTestFinished, vi } from 'vitest';

/**
 * コマの中身から、コマを作る。コマは、テストが終わると片付く。
 * @param contents コマの中身
 * @returns コマ
 */
export function pieceOfContents(contents: PieceContents): GameCharacter {
  return pieceOf(importedCharacterOfPiece('ytsheet', '試しの者', '', contents));
}

/**
 * 正規化モデルから、コマを作る。コマは、テストが終わると片付く。
 * @param imported 正規化モデル
 * @returns コマ
 */
export function pieceOf(imported: ImportedCharacter): GameCharacter {
  const piece = ImportedCharacterFactory.create(imported, '');
  onTestFinished(() => piece.destroy());
  return piece;
}

/**
 * コマのセクションかグループか項目を、名前かパスで 1 つ探す。
 * @param piece コマ
 * @param reference 名前かパス
 * @returns 見つけた要素
 * @throws {Error} 見つからないか、2 つ以上あるとき
 */
export function elementOf(piece: GameCharacter, reference: string): DataElement {
  const element = findReferencedElement(piece.rootDataElement!, reference);
  if (!element) throw new Error(`見つからないか、2 つ以上ある: ${reference}`);
  return element;
}

/**
 * コマのパレットから、見出しと空の行を除いた行を取り出す。
 * @param piece コマ
 * @returns パレットの行
 */
export function paletteLinesOf(piece: GameCharacter): string[] {
  return paletteRowsOf(piece.chatPalette!.getPalette())
    .filter((row) => row.kind === 'command')
    .map((row) => row.text);
}

/**
 * コマのパレットから、書き出しが同じ行を 1 つ探す。
 * @param piece コマ
 * @param start 行の書き出し
 * @returns 見つけた行
 * @throws {Error} 書き出しが同じ行が 1 つでないとき
 */
export function lineStartingWith(piece: GameCharacter, start: string): string {
  const lines = paletteLinesOf(piece).filter((line) => line.startsWith(start));
  if (lines.length !== 1) throw new Error(`書き出しが同じ行が ${lines.length} 行ある: ${start}`);
  return lines[0];
}

/**
 * コマのパレットの参照のうち、1 つの項目に当たらないものを取り出す。目標値の参照は除く。
 * @param piece コマ
 * @returns 1 つの項目に当たらない参照の名前
 */
export function unresolvedReferencesOf(piece: GameCharacter): string[] {
  return paletteLinesOf(piece)
    .flatMap((line) => referenceSites(line).map((site) => site.name))
    .filter((name) => !isTargetNumberReference(name))
    .filter((name) => findReferencedElement(piece.rootDataElement!, name)?.fieldRole !== DataElementRole.FIELD);
}

/**
 * コマの名前とダイスボットとパレットと全部の項目を、比べやすい形に書き出す。
 * @param piece コマ
 * @returns 書き出したもの
 */
export function pieceContentsOf(piece: GameCharacter) {
  return {
    name: piece.name,
    dicebot: piece.chatPalette?.dicebot,
    palette: piece.chatPalette?.getPalette(),
    fields: collectDataElements(piece.rootDataElement).map((element) => ({
      ...element.toAttributes(),
      value: element.value,
    })),
  };
}

/**
 * 本物のダイスボットを、渡した目を順に出し、尽きたら最後の目を出し続けるようにして読み込む。
 * @param gameSystemId ダイスボットの ID
 * @param faces 出す順の目
 * @returns 出す目の決まったダイスボット
 */
export async function fixedDice(gameSystemId: string, ...faces: number[]): Promise<GameSystemClass> {
  const system = await new BCDiceLoader().dynamicLoad(gameSystemId);
  let next = 0;
  // アックスのリソース操作は計算のために `1D1` を振るので、面の数より大きい目は面の数にする
  const face = (sides: number) => Math.min(faces[Math.min(next++, faces.length - 1)], sides);
  return {
    ID: system.ID,
    NAME: system.NAME,
    COMMAND_PATTERN: system.COMMAND_PATTERN,
    eval: (command: string) => {
      const game = new system(command);
      Object.assign(game.randomizer, { $random: face });
      return game.eval();
    },
  } as unknown as GameSystemClass;
}

/**
 * パレットの行を、コマの発言として送る。
 * @param piece コマ
 * @param line パレットの行
 * @param system 結果を出すダイスボット
 * @param targetNumber チャットから取る目標値
 * @returns 参照を埋めた文 `sent` と、ダイスの結果の文 `roll`。ダイスを振らなければ、結果は空の文字
 */
export async function sendLine(
  piece: GameCharacter,
  line: string,
  system: GameSystemClass,
  targetNumber?: number
): Promise<{ sent: string; roll: string }> {
  await DiceBot.ensureLoaded();
  const loading = vi.spyOn(DiceBot, 'loadGameSystemAsync').mockResolvedValue(system);
  PeerCursor.createMyCursor();
  const tab = new ChatTab();
  tab.initialize();
  const placed = ObjectStore.instance.get<DiceBot>('DiceBot');
  const diceBot = placed ?? new DiceBot('DiceBot');
  if (!placed) diceBot.initialize();
  try {
    const message = TestBed.inject(CharacterMacroService).send(piece, line, { tab, gameSystem: system, targetNumber });
    // ダイスの結果とリソース操作の報告は後から足されるので、発言が増えなくなるまで待つ
    let said = -1;
    while (said !== tab.chatMessages.length) {
      said = tab.chatMessages.length;
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    const roll = tab.chatMessages.find((answer) => answer.from === 'System-BCDice')?.text ?? '';
    return { sent: message?.text ?? '', roll };
  } finally {
    if (!placed) diceBot.destroy();
    tab.destroy();
    loading.mockRestore();
  }
}
