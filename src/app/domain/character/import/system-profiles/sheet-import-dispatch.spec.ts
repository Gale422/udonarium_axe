import { parseSheetImport } from '@axe/domain/character/import/system-profiles/sheet-import-dispatch';
import { satasupeSheet } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import { baseCharasheet } from '@axe/testing/charasheet-ar2e/charasheet-ar2e-fixtures';
import { kamigakariCharasheet } from '@axe/testing/charasheet-kamigakari/charasheet-kamigakari-fixtures';
import { type SheetData, withValueAt, withValues } from '@axe/testing/sheet-import/sheet-changes';
import { tsuduriKamigakariSheet } from '@axe/testing/tsuduri-kamigakari/tsuduri-kamigakari-fixtures';
import { baseSheet } from '@axe/testing/ytsheet-ar2e/ytsheet-ar2e-fixtures';

describe('取り込むシートの見分け（ゲームの仕様書「取り込むシート」）', () => {
  it.each<[string, SheetData, string, string]>([
    ['保管所のアリアンロッド2E', baseCharasheet(), 'charasheet', 'Arianrhod'],
    ['保管所の神我狩', kamigakariCharasheet(), 'charasheet', 'Kamigakari'],
    ['つづりの神我狩', tsuduriKamigakariSheet(), 'tsuduri', 'Kamigakari'],
    ['倉庫のサタスペ', satasupeSheet(), 'appspot', 'Satasupe'],
    ['ゆとシートのアリアンロッド2E', baseSheet(), 'ytsheet', 'Arianrhod'],
  ])('%sのシートを取り込む', (_, sheet, sourceFormat, dicebot) => {
    expect(parseSheetImport(sheet)).toMatchObject({ sourceFormat, dicebot });
  });

  it.each<[string, unknown]>([
    ['保管所のほかのゲーム', kamigakariCharasheet(withValues({ game: 'dx3' }))],
    ['つづりのほかのゲーム', tsuduriKamigakariSheet(withValues({ game: 'ar2e' }))],
    ['つづりと同じ形のほかのサイト', tsuduriKamigakariSheet(withValues({ site: undefined }))],
    ['天分値のない倉庫', satasupeSheet(withValueAt('base.gift', undefined))],
    ['サイフのない倉庫', satasupeSheet(withValueAt('cond.wallet', undefined))],
    ['ゆとシートのほかのゲーム', { ...baseSheet(), sheetURL: 'https://yutorize.work/ytsheet/sw2.5/?id=a' }],
    ['ゆとシートのエネミー', { ...baseSheet(), type: 'm' }],
    ['空', null],
  ])('%sのデータは取り込まない', (_, sheet) => {
    expect(parseSheetImport(sheet)).toBeNull();
  });
});
