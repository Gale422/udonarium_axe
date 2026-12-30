// 取り込みの画面が呼ぶ入口から、アリアンロッド2E のシートを取り込むテスト
import { TestBed } from '@angular/core/testing';
import { baseCharasheet } from '@axe/testing/charasheet-ar2e/charasheet-ar2e-fixtures';
import { describeScreenImports } from '@axe/testing/sheet-import/screen-import';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';
import { baseSheet } from '@axe/testing/ytsheet-ar2e/ytsheet-ar2e-fixtures';

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
});

describeScreenImports(
  'ゆとシートのアリアンロッド2E ',
  baseSheet,
  'https://yutorize.work/ytsheet/ar2e/?id=test0001',
  'https://yutorize.work/ytsheet/ar2e/?id=test0001&mode=json'
);

describeScreenImports(
  'キャラクター保管所のアリアンロッド2E ',
  baseCharasheet,
  'https://charasheet.vampire-blood.net/1234567',
  'https://charasheet.vampire-blood.net/1234567.js'
);
