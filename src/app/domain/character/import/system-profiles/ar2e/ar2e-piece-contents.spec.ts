// アリアンロッド2E のコマのパレットの行を、アックスの本物の処理で送るテスト
import { TestBed } from '@angular/core/testing';
import { buffKindMarkOf } from '@axe/domain/character/buff-kind';
import { buffTimingOf } from '@axe/domain/character/buff-timing';
import type { GameCharacter } from '@axe/domain/character/game-character';
import type { Ar2eCharacter } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { ar2ePieceContentsOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-piece-contents';
import { AR2E_CHARACTER } from '@axe/testing/ar2e/ar2e-character-fixtures';
import {
  elementOf,
  fixedDice,
  lineStartingWith,
  paletteLinesOf,
  pieceOfContents,
  sendLine,
  unresolvedReferencesOf,
} from '@axe/testing/sheet-import/imported-piece';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
});

/**
 * 架空のキャラクターの一部を変えて、コマを作る。
 * @param changes 上書きする値
 * @returns コマ
 */
function pieceWith(changes: Partial<Ar2eCharacter> = {}): GameCharacter {
  return pieceOfContents(ar2ePieceContentsOf({ ...AR2E_CHARACTER, ...changes }));
}

/** 右手攻撃力と物理防御力につなぐ「CL」を含む値 */
const CL_VALUES: Ar2eCharacter['clValues'] = {
  ...AR2E_CHARACTER.clValues,
  右手攻撃力: ['CL×2'],
  物理防御力: ['CL'],
};

describe('コマの中身（アリアンロッド2E の仕様書「概要」「基本の項目」「チャットパレット」）', () => {
  it('パレットの参照は、どれも 1 つの項目に当たる', () => {
    expect(unresolvedReferencesOf(pieceWith())).toEqual([]);
  });
});

describe('ダイスを振る行（アリアンロッド2E の仕様書「判定の見出し」「能動判定の見出し」「キャラクター保管所の「CL」を含む装備の値」）', () => {
  it.each<[string, number | undefined, string]>([
    ['{筋力判定ダイス}D6+{筋力判定}>=? 【筋力】判定', undefined, 'Arianrhod : (2D6+21>=?) → 6[3,3]+21 → 27'],
    ['{筋力判定ダイス}D6+{筋力判定}>={目標値}', 28, 'Arianrhod : (2D6+21>=28) → 6[3,3]+21 → 27 → 失敗'],
    ['{命中ダイス}D6+{右手命中}>? 命中判定', undefined, 'Arianrhod : (2D6+6>?) → 6[3,3]+6 → 12'],
    ['{攻撃ダイス}D6+{右手攻撃力} ダメージ', undefined, 'Arianrhod : (3D6+12+5*2) → 9[3,3,3]+12+5*2 → 31'],
  ])('%s（目標値は %s）', async (start, targetNumber, result) => {
    const piece = pieceWith({ clValues: CL_VALUES });
    const system = await fixedDice('Arianrhod', 3);
    const { roll } = await sendLine(piece, lineStartingWith(piece, start), system, targetNumber);
    expect(roll.replaceAll('\n', ' ')).toBe(result);
  });
});

describe('リソースを動かす行（アリアンロッド2E の仕様書「受動判定の見出し」「スキルを使う行」「リソース操作の見出し」）', () => {
  it.each<[string, number | undefined, string, number]>([
    [':HP-({目標値}-({物理防御力}))LZ', 30, 'HP', 40 - (30 - (11 + 5))],
    [':HP-({目標値}-({物理防御力}))LZ', 10, 'HP', 40],
    [':HP-({目標値}-({魔法防御力}))LZ', 30, 'HP', 40 - (30 - 13)],
    [':HP-{目標値}LZ', 100, 'HP', 0],
    [':HP+2D6LZ', undefined, 'HP', 40],
    [':フェイト-1LZ', undefined, 'フェイト', 5 - 1],
    ['{魔術判定ダイス}D6+{魔術判定}>=? ≪試しの術≫', undefined, 'MP', 30 - 4],
  ])('%s を目標値 %s で送ると、%s は %s', async (start, targetNumber, resource, current) => {
    const piece = pieceWith({ clValues: CL_VALUES });
    await sendLine(piece, lineStartingWith(piece, start), await fixedDice('Arianrhod', 3), targetNumber);
    expect(elementOf(piece, resource).currentValue).toBe(current);
  });

  it('全回復は、同じ名前のバフがあっても最大値に戻す', async () => {
    const piece = pieceWith();
    const system = await fixedDice('Arianrhod', 3);
    await sendLine(piece, lineStartingWith(piece, ':HP-{目標値}LZ'), system, 30);
    await sendLine(piece, '&HP/覚え書き/3', system);
    await sendLine(piece, lineStartingWith(piece, ':HP={リソース/基本/HP^}LZ'), system);
    expect(elementOf(piece, 'リソース/基本/HP').currentValue).toBe(40);
  });
});

describe('バッドステータスの行（アリアンロッド2E の仕様書「バフ操作の見出し」）', () => {
  /** バッドステータスを付ける行を送る。強さ n は 3 にする */
  async function attach(piece: GameCharacter, name: string): Promise<void> {
    const line = paletteLinesOf(piece).find((candidate) => new RegExp(`^&!?${name}/`).test(candidate))!;
    await sendLine(piece, line.replace('n*5', '3*5'), await fixedDice('Arianrhod', 3));
  }

  it.each([
    ['放心', 'roundEnd'],
    ['逆上', 'roundEnd'],
    ['ノックバック', 'roundEnd'],
    ['スタン', 'turnStart'],
    ['恐怖', 'turnEnd'],
  ])('%sは、残り 1 で %s に消えるデバフ', async (name, timing) => {
    const piece = pieceWith();
    await attach(piece, name);
    const buff = piece.buffs.find(name)!;
    expect([buffKindMarkOf(buff), buffTimingOf(buff), Number(buff.value)]).toEqual(['debuff', timing, 1]);
  });

  it.each(['縛鎖', 'スリップ', '威圧', '狂戦士化', '毒', '衰弱'])(
    '%sは、外す行で外れる消えないデバフ',
    async (name) => {
      const piece = pieceWith();
      await attach(piece, name);
      const buff = piece.buffs.find(name)!;
      expect([buffKindMarkOf(buff), buffTimingOf(buff)]).toEqual(['debuff', 'none']);
      await sendLine(piece, lineStartingWith(piece, `&${name}- `), await fixedDice('Arianrhod', 3));
      expect(piece.buffs.find(name)).toBeNull();
    }
  );

  it.each<[string, (piece: GameCharacter) => void]>([
    ['毒', (piece) => piece.buffs.expireOneRound()],
    ['衰弱', (piece) => piece.buffs.expireAt('turnEnd', { identifier: piece.identifier, name: piece.name })],
  ])('強さ 3 の%sは、決まった時に HP を 15 減らす', async (name, pass) => {
    const piece = pieceWith();
    await attach(piece, name);
    pass(piece);
    expect(elementOf(piece, 'HP').currentValue).toBe(40 - 15);
  });

  it('バッドステータスをすべて外す行は、ほかのバフを残す', async () => {
    const piece = pieceWith();
    await attach(piece, '縛鎖');
    const system = await fixedDice('Arianrhod', 3);
    await sendLine(piece, '&加護/覚え書き/3', system);
    await sendLine(piece, lineStartingWith(piece, '&*デバフ-'), system);
    expect(piece.buffs.list().map((buff) => buff.name)).toEqual(['加護']);
  });
});
