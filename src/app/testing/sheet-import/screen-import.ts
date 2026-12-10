/**
 * 画面の取り込みの入口から、シートを取り込む道具。
 *
 * 画面の取り込みが呼ぶ入口（取り込みのサービス）に、貼られた文字を渡してコマを作る。
 * データを取ってくる処理を差し替え、決めたアドレスのときだけ、決めたデータを返す。
 * キャラクター保管所のシートの、貼るものの並びも作る。
 */
import { TestBed } from '@angular/core/testing';
import { CharacterImportService } from '@axe/application/character/character-import.service';
import { GameCharacter } from '@axe/domain/character/game-character';

/** 画面の入口から取り込んだ結果 */
export interface ScreenImport {
  /** 取り込んだコマ */
  readonly piece: GameCharacter;
  /** 取ってきたアドレス（取ってきた順） */
  readonly fetchedUrls: readonly string[];
}

/** 貼るものの説明、貼る文字、そのとき取ってくるデータのアドレス */
export type ScreenPaste = readonly [string, string, readonly string[]];

/**
 * 取り込みのサービスに貼られた文字を渡して、コマを作る。データを取ってくる処理は、渡したアドレスのときだけ
 * 渡したデータを返し、ほかのアドレスでは失敗する。取り込みが終わったら、差し替えを戻す。
 *
 * @param text 貼られた文字
 * @param dataUrls 取ってきてよいアドレス
 * @param data 取ってきたときに返すデータ（JSON を読んだもの）
 * @returns 取り込んだコマと、取ってきたアドレス
 * @throws {Error} 取り込みが失敗を返したとき（返す Promise が、その失敗で終わる）
 */
export async function importFromScreen(
  text: string,
  dataUrls: readonly string[],
  data: unknown
): Promise<ScreenImport> {
  const fetched = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    if (!dataUrls.includes(String(input))) throw new TypeError(`取ってくるはずのないアドレス: ${String(input)}`);
    return { ok: true, status: 200, text: async () => JSON.stringify(data) } as Response;
  });
  try {
    const result = await TestBed.inject(CharacterImportService).importFromText(text);
    if (result.error || !result.character) {
      result.character?.destroy();
      throw new Error(`取り込めなかった: ${result.error}`);
    }
    return { piece: result.character, fetchedUrls: fetched.mock.calls.map(([input]) => String(input)) };
  } finally {
    fetched.mockRestore();
  }
}

/**
 * キャラクター保管所のシートの、貼るものの並びを作る。シートのデータ、1 人分の表示画面のアドレス（シートの番号の形と、
 * 一覧に並ぶ `m` で始まる形）と、それぞれのとき取ってくるデータのアドレス（アドレスの最後の部分に `.js` を付けた形）。
 *
 * @param sheet シートのデータ
 * @returns 貼るものの並び
 */
export function charasheetPastes(sheet: unknown): ScreenPaste[] {
  return [
    ['シートのデータ', JSON.stringify(sheet), []],
    [
      'シートのアドレス',
      'https://charasheet.vampire-blood.net/1234567',
      ['https://charasheet.vampire-blood.net/1234567.js'],
    ],
    [
      'シートのもう 1 つの形のアドレス',
      'https://charasheet.vampire-blood.net/m0123456789abcdef0123456789abcdef',
      ['https://charasheet.vampire-blood.net/m0123456789abcdef0123456789abcdef.js'],
    ],
  ];
}
