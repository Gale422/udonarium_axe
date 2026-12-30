// 取り込みの画面が呼ぶ入口から、キャラクターシート倉庫のサタスペのシートを取り込むテスト
import { TestBed } from '@angular/core/testing';
import {
  canDropStructureElement,
  getElementDepth,
} from '@axe/features/data-element/game-data-element/game-data-element-structure-drop';
import { satasupeSheet } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import { elementOf } from '@axe/testing/sheet-import/imported-piece';
import { describeScreenImports, importSheetPiece } from '@axe/testing/sheet-import/screen-import';
import type { SheetData } from '@axe/testing/sheet-import/sheet-changes';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';
import { onTestFinished, vi } from 'vitest';

const SHEET_URL = 'https://character-sheets.appspot.com/satasupe/edit.html?key=test0001';
const DATA_URL = 'https://character-sheets.appspot.com/satasupe/display?ajax=1&base64Image=1&key=test0001';

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
});

/**
 * ページに足されたスクリプトを読み込まずに、コールバック関数にシートのデータを渡すようにする。
 * @param sheet シートのデータ
 * @returns スクリプトのアドレスが、後から入る配列
 */
function answerScriptsWith(sheet: SheetData): string[] {
  const urls: string[] = [];
  const append = document.body.appendChild.bind(document.body);
  const appended = vi.spyOn(document.body, 'appendChild').mockImplementation(<T extends Node>(node: T): T => {
    if (!(node instanceof HTMLScriptElement)) return append(node);
    const [url, callback] = node.src.split('&callback=');
    urls.push(url);
    (window as unknown as Record<string, (data: unknown) => void>)[callback](sheet);
    return node;
  });
  onTestFinished(() => appended.mockRestore());
  return urls;
}

describeScreenImports('キャラクターシート倉庫のサタスペ', satasupeSheet, SHEET_URL, DATA_URL, answerScriptsWith);

describe('シートのアドレス（サタスペの仕様書「基本の項目」）', () => {
  it.each([
    [DATA_URL, SHEET_URL],
    [undefined, ''],
  ])('データを取ってきたアドレスが %s なら、参照元は %j', (fetchedUrl, expected) => {
    const piece = importSheetPiece(satasupeSheet(), fetchedUrl);
    expect(elementOf(piece, 'プロフィール/基本/参照元').value).toBe(expected);
  });
});

describe('持ち物の枠を移す（サタスペの仕様書「概要」「持ち物の枠」）', () => {
  it('乗物の荷物の枠とアジトの枠は、編集モードのドラッグで、互いのグループの中へ移せる', () => {
    const piece = importSheetPiece(satasupeSheet());
    const cargo = elementOf(piece, '乗物/架空のスクーター/荷物');
    const hideout = elementOf(piece, 'アジト/置いてある物');
    expect(canDropStructureElement(cargo.children[0], hideout, 'inside', getElementDepth(hideout))).toBe(true);
    expect(canDropStructureElement(hideout.children[0], cargo, 'inside', getElementDepth(cargo))).toBe(true);
  });
});
