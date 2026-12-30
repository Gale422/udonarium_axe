// 取り込みの画面が呼ぶ入口から、神我狩のシートを取り込むテスト
import { TestBed } from '@angular/core/testing';
import { kamigakariCharasheet } from '@axe/testing/charasheet-kamigakari/charasheet-kamigakari-fixtures';
import { describeScreenImports } from '@axe/testing/sheet-import/screen-import';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';
import { tsuduriKamigakariSheet } from '@axe/testing/tsuduri-kamigakari/tsuduri-kamigakari-fixtures';

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
});

describeScreenImports(
  'キャラクター保管所の神我狩',
  kamigakariCharasheet,
  'https://charasheet.vampire-blood.net/1234567',
  'https://charasheet.vampire-blood.net/1234567.js'
);

describeScreenImports(
  'つづりの神我狩',
  tsuduriKamigakariSheet,
  'https://tsuduri.example.invalid/kamigakari/Test01',
  'https://tsuduri.example.invalid/api/kamigakari/Test01/json'
);
