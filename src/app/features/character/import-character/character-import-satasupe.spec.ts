/*
 * 画面の取り込みが呼ぶ入口から、倉庫のサタスペの取り込みにつながることの確かめ。
 * 入口に貼ったアドレスとデータで、取り込みの動きのテストと同じ流れで作るコマと、同じコマができるかを見る。
 * アドレスから取り込んだコマは、入口が取ってきたアドレスの鍵から作ったシートのアドレスを、参照元に持つかも見る。
 * 倉庫のデータは、スクリプトとして読み込む取り方（JSONP）で取るので、スクリプトの要素を止めて受け取り、
 * 呼び返しの関数に架空のシートを渡す。
 */
import { TestBed } from '@angular/core/testing';
import { CharacterImportResult, CharacterImportService } from '@axe/application/character/character-import.service';
import { GameCharacter } from '@axe/domain/character/game-character';
import {
  canDropStructureElement,
  getElementDepth,
} from '@axe/features/data-element/game-data-element/game-data-element-structure-drop';
import { satasupeSheet } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import { elementOf, importSheetPiece, pieceContentsOf } from '@axe/testing/sheet-import/imported-piece';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';

/** 架空のシートの、1 人分の画面のアドレスの形 */
const SHEET_URL = 'https://character-sheets.appspot.com/satasupe/edit.html?key=test0001';

/** 取ってくるデータのアドレス。スクリプトの要素のアドレスは、この後ろに呼び返しの関数の名前が付く */
const DATA_URL = 'https://character-sheets.appspot.com/satasupe/display?ajax=1&base64Image=1&key=test0001';

/** コマの参照元の項目の道 */
const REFERENCE_PATH = 'プロフィール/基本/参照元';

describe('取り込むシート（サタスペの仕様書「取り込むシート」「基本の項目」）', () => {
  const made: GameCharacter[] = [];

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
  });

  afterEach(() => {
    for (const character of made.splice(0)) character.destroy();
    vi.restoreAllMocks();
  });

  /**
   * ページにスクリプトの要素を足す処理を見張り、スクリプトの要素だけを、読み込ませずに受け取る。
   *
   * @returns 受け取ったスクリプトの要素（足された順）
   */
  function holdScripts(): HTMLScriptElement[] {
    const scripts: HTMLScriptElement[] = [];
    const append = document.body.appendChild.bind(document.body);
    vi.spyOn(document.body, 'appendChild').mockImplementation(<T extends Node>(node: T): T => {
      if (node instanceof HTMLScriptElement) {
        scripts.push(node);
        return node;
      }
      return append(node);
    });
    return scripts;
  }

  /**
   * スクリプトのアドレスから、呼び返しの関数を引く。
   *
   * @param script スクリプトの要素
   * @returns 呼び返しの関数。ないときは undefined
   */
  function callbackOf(script: HTMLScriptElement): ((data: unknown) => void) | undefined {
    const name = new URL(script.src).searchParams.get('callback') ?? '';
    return (window as unknown as Record<string, ((data: unknown) => void) | undefined>)[name];
  }

  /**
   * 架空のシートの土台からコマを作り、後で片付けるコマに入れる。
   *
   * @param fetchedUrl 取ってきたアドレス。省くとデータを貼ったときと同じ
   * @returns 作ったコマ
   */
  function expectedPiece(fetchedUrl?: string): GameCharacter {
    const piece = importSheetPiece(satasupeSheet(), fetchedUrl);
    made.push(piece);
    return piece;
  }

  /**
   * 取り込みの結果のコマを、後で片付けるコマに入れて返す。
   *
   * @param result 取り込みの結果
   * @returns 取り込んだコマ
   * @throws {Error} 取り込みが失敗を返したとき
   */
  function pieceOf(result: CharacterImportResult): GameCharacter {
    if (result.character) made.push(result.character);
    if (result.error || !result.character) throw new Error(`取り込めなかった: ${result.error}`);
    return result.character;
  }

  it('貼られたシートのアドレスから、データのアドレスをスクリプトとして読み込み、サタスペの取り込みでコマを作る。参照元はシートのアドレスで、発言の色は黒', async () => {
    const scripts = holdScripts();
    const fetched = vi.spyOn(globalThis, 'fetch');
    const importing = TestBed.inject(CharacterImportService).importFromText(SHEET_URL);

    expect(scripts).toHaveLength(1);
    expect(scripts[0].src).toMatch(new RegExp(`^${DATA_URL.replace(/[.?&]/g, '\\$&')}&callback=[^&]+$`));
    callbackOf(scripts[0])?.(satasupeSheet());
    const piece = pieceOf(await importing);

    expect(fetched).not.toHaveBeenCalled();
    expect(piece.chatPalette?.dicebot).toBe('Satasupe');
    expect(pieceContentsOf(piece)).toEqual(pieceContentsOf(expectedPiece(DATA_URL)));
    expect(elementOf(piece, REFERENCE_PATH).value).toBe(SHEET_URL);
    expect(piece.chatColorCode[0]).toBe('#000000');
  });

  it('アドレスのシステム名がほかのシステムでも、返ってきたデータがサタスペなら、サタスペの取り込みでコマを作り、参照元はサタスペのシートのアドレスにする', async () => {
    const scripts = holdScripts();
    const importing = TestBed.inject(CharacterImportService).importFromText(
      'https://character-sheets.appspot.com/dx3/edit.html?key=test0001'
    );
    callbackOf(scripts[0])?.(satasupeSheet());
    const piece = pieceOf(await importing);

    expect(pieceContentsOf(piece)).toEqual(pieceContentsOf(expectedPiece(DATA_URL)));
    expect(elementOf(piece, REFERENCE_PATH).value).toBe(SHEET_URL);
  });

  it('貼られたシートのデータからも、同じコマを作り、参照元は空にする。取り込み画面の注意の印は、フォーク元のまま立つ', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch');
    const result = await TestBed.inject(CharacterImportService).importFromText(JSON.stringify(satasupeSheet()));
    const piece = pieceOf(result);

    expect(fetched).not.toHaveBeenCalled();
    expect(result.systemUnknown).toBe(true);
    expect(pieceContentsOf(piece)).toEqual(pieceContentsOf(expectedPiece()));
    expect(elementOf(piece, REFERENCE_PATH).value).toBe('');
  });
});

describe('持ち物の枠（サタスペの仕様書「持ち物の枠」「乗物のセクション」「アジトのセクション」）', () => {
  let piece: GameCharacter;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
    piece = importSheetPiece(satasupeSheet());
  });

  afterEach(() => piece.destroy());

  it('乗物のグループ「荷物」の枠と、アジトのグループ「置いてある物」の枠は、編集モードのドラッグで、互いのグループの中へ移せる', () => {
    const cargo = elementOf(piece, '乗物/架空のスクーター/荷物');
    const hideout = elementOf(piece, 'アジト/置いてある物');
    const [cargoItem] = cargo.children;
    const [hideoutItem] = hideout.children;

    expect(canDropStructureElement(cargoItem, hideout, 'inside', getElementDepth(hideout))).toBe(true);
    expect(canDropStructureElement(hideoutItem, cargo, 'inside', getElementDepth(cargo))).toBe(true);
  });
});
