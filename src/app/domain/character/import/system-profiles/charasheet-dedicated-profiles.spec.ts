// キャラクター保管所の専用の取り込みの見分けの単体テスト。
// キャラクター保管所のシートを、システムの印で専用の取り込みのあるゲームに見分け、中間の形にする処理を確かめる。
import {
  buildCharasheetDedicatedCharacter,
  CHARASHEET_DEDICATED_GAMES,
} from '@axe/domain/character/import/system-profiles/charasheet-dedicated-profiles';
import { baseCharasheet } from '@axe/testing/charasheet-ar2e/charasheet-ar2e-fixtures';
import { kamigakariCharasheet } from '@axe/testing/charasheet-kamigakari/charasheet-kamigakari-fixtures';
import { withValues } from '@axe/testing/sheet-import/sheet-changes';

describe('キャラクター保管所の専用の取り込みの見分け（仕様書「キャラクター保管所のアリアンロッド2E の取り込みの対象」「神我狩の取り込みの対象」）', () => {
  /** 専用の取り込みのあるゲームの、システムの印、架空のシート、コマのダイスボット */
  const GAMES = [
    ['ara2', baseCharasheet, 'Arianrhod'],
    ['kmgkr', () => kamigakariCharasheet(), 'Kamigakari'],
  ] as const;

  it.each(GAMES)(
    'システムの印が %j のシートは、そのゲームの取り込みで、ダイスボット %s のコマの中間の形にする',
    (game, sheet, dicebot) => {
      const data = sheet();
      expect(data['game']).toBe(game);
      const imported = buildCharasheetDedicatedCharacter(data);
      expect([imported?.sourceFormat, imported?.dicebot]).toEqual(['charasheet', dicebot]);
    }
  );

  it('専用の取り込みのあるゲームの全部を確かめる', () => {
    expect(GAMES.map(([game]) => game)).toEqual(CHARASHEET_DEDICATED_GAMES.map(({ game }) => game));
  });

  it.each(['dx3', 'coc', 'arianrhod', ''])('システムの印が %j のシートは、見分けず、なしを返す', (game) => {
    expect(buildCharasheetDedicatedCharacter(kamigakariCharasheet(withValues({ game })))).toBeNull();
  });
});
