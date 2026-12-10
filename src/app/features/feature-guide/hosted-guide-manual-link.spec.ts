/**
 * 機能ガイドの「マニュアル」のリンク先の頭が、利用ガイドの置き場所の操作マニュアルの入口と同じかのテスト。
 */
import { FEATURE_CATALOG, MANUAL_URL, manualUrlOf } from '@axe/domain/ui/feature-catalog';
import HOSTED_GUIDE_PLACES from '@axe/infrastructure/hosted-guide/hosted-guide-places.json';

/** 利用ガイドの置き場所から組み立てた、操作マニュアルの入口のパス */
const MANUAL_ENTRY = `${HOSTED_GUIDE_PLACES.guide}${HOSTED_GUIDE_PLACES.manual}`;

describe('アプリの機能ガイドの「マニュアル」のリンク', () => {
  it('リンク先の頭は、このサーバーの利用ガイドの操作マニュアルの入口', () => {
    expect(MANUAL_URL).toBe(MANUAL_ENTRY);
  });

  it('ページのある全部の項目のリンクが、操作マニュアルの入口の下を指す', () => {
    const urls = FEATURE_CATALOG.map(manualUrlOf).filter((url) => url !== null);

    expect(urls.length).toBeGreaterThan(0);
    expect(urls.filter((url) => !url.startsWith(MANUAL_ENTRY))).toEqual([]);
  });
});
