// アリアンロッド2E の一覧の単体テスト。
// ルールが決めている固定の値の、ダイスの基本の数とバッドステータスの並びを確かめる。
import {
  AR2E_BAD_STATUSES,
  AR2E_BASE_DICE,
  type Ar2eBadStatus,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-catalog';

describe('判定のセクション（アリアンロッド2E の仕様書「判定のセクション」「戦闘のセクション」）', () => {
  it('判定と戦闘のダイス数の初期値にするダイスの基本の数は、文字の「2」', () => {
    expect(AR2E_BASE_DICE).toBe('2');
  });
});

describe('バフ操作の見出し（アリアンロッド2E の仕様書「バフ操作の見出し」）', () => {
  /** バッドステータスの並びの 1 つを見る組 */
  interface BadStatusCase {
    /** 仕様書の行のバッドステータスの名前と、回復のタイミングと、HP を失うタイミング */
    readonly expected: Ar2eBadStatus;
    /** バッドステータスの並びの中の位置 */
    readonly params: readonly [number];
  }

  /** 仕様書のバッドステータスの行（仕様書の順） */
  const BAD_STATUS_CASES: BadStatusCase[] = [
    { expected: { name: '放心', recovery: 'クリンナップ', hpLossTiming: null }, params: [0] },
    { expected: { name: '逆上', recovery: 'クリンナップ', hpLossTiming: null }, params: [1] },
    { expected: { name: 'ノックバック', recovery: 'クリンナップ', hpLossTiming: null }, params: [2] },
    { expected: { name: 'スタン', recovery: '行動の権利を得たとき', hpLossTiming: null }, params: [3] },
    { expected: { name: '恐怖', recovery: 'メインプロセス終了時', hpLossTiming: null }, params: [4] },
    { expected: { name: '縛鎖', recovery: 'セットアップ終了時', hpLossTiming: null }, params: [5] },
    { expected: { name: 'スリップ', recovery: 'ムーブを使ったとき', hpLossTiming: null }, params: [6] },
    { expected: { name: '威圧', recovery: 'マイナーを使ったとき', hpLossTiming: null }, params: [7] },
    { expected: { name: '狂戦士化', recovery: 'マイナーを使ったとき', hpLossTiming: null }, params: [8] },
    // 毒と衰弱の回復の行は、回復のタイミングを書かない
    { expected: { name: '毒', recovery: '効果参照', hpLossTiming: 'クリンナップ時' }, params: [9] },
    { expected: { name: '衰弱', recovery: '効果参照', hpLossTiming: 'メジャーの行為判定終了時' }, params: [10] },
  ];

  it('バッドステータスの並びは、仕様書の行と同じ 11 個', () => {
    expect(AR2E_BAD_STATUSES).toHaveLength(BAD_STATUS_CASES.length);
  });

  it.each(BAD_STATUS_CASES)(
    '並びの位置 $params.0 のバッドステータスは、名前が $expected.name で、回復と HP を失うタイミングが仕様書の行のとおり（代表的な値）',
    ({ expected, params }) => {
      const actual = AR2E_BAD_STATUSES[params[0]];
      expect(actual).toEqual(expected);
    }
  );
});
