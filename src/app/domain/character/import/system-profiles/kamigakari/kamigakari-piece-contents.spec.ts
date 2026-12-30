import { TestBed } from '@angular/core/testing';
import type { GameCharacter } from '@axe/domain/character/game-character';
import { kamigakariPieceContentsOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-piece-contents';
import { evaluateCalcElement } from '@axe/domain/data/data-element-calc-env';
import {
  kamigakariCharacter,
  kamigakariTalent,
  kamigakariWeapon,
} from '@axe/testing/kamigakari/kamigakari-character-fixtures';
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

describe('神我狩の仕様書「キャラクターシートのゲームデータ」', () => {
  it('表の名前のない行は、ゲームデータにもパレットにも使わない', () => {
    const unnamedRows = kamigakariCharacter({
      weapons: [kamigakariWeapon({ name: '' })],
      talents: [kamigakariTalent({ name: '' })],
      items: [{ name: '', count: '1', notes: '' }],
      connections: [{ name: '', relation: '', countsAsEmotion: true }],
    });
    const noRows = kamigakariCharacter({ weapons: [], talents: [], items: [], connections: [] });
    expect(kamigakariPieceContentsOf(unnamedRows)).toEqual(kamigakariPieceContentsOf(noRows));
  });
});

describe('神我狩のコマを本物のダイスボットで動かす（神我狩の仕様書「概要」）', () => {
  let piece: GameCharacter;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
    piece = pieceOfContents(kamigakariPieceContentsOf(kamigakariCharacter()));
  });

  /** 書き出しが同じパレットの行を、書き換えてから、3 と 4 の目を出すダイスボットで送る */
  const send = async (start: string, targetNumber?: number, rewrite = (line: string) => line) =>
    sendLine(piece, rewrite(lineStartingWith(piece, start)), await fixedDice('Kamigakari', 3, 4), targetNumber);

  const currentOf = (name: string) => Number(elementOf(piece, name).currentValue);

  it('パレットの参照は、どれも 1 つの項目に当たる', () => {
    expect(unresolvedReferencesOf(piece)).toEqual([]);
  });

  it('ダイスを振る行は、どれも結果が出る', async () => {
    const lines = paletteLinesOf(piece).filter((line) => /^(\{.+ダイス\}|4|1)D6|^[ER]T /.test(line));
    const rolls: string[] = [];
    for (const line of lines) rolls.push((await send(line, 13)).roll);
    expect(rolls).toHaveLength(25);
    expect(rolls).not.toContain('');
  });

  it('判定の行は、ダイス数の項目の数だけ振って、判定値を足す', async () => {
    const { sent, roll } = await send('{知性ダイス}D6+{知性}>=?');
    expect(sent).toBe('2D6+-4>=? 【知性】判定');
    expect(roll).toMatch(/→ 3$/);
  });

  it.each([
    ['{体力ダイス}D6+{体力}>={目標値}', 17, '成功'],
    ['{体力ダイス}D6+{体力}>={目標値}', 18, '失敗'],
    ['{回避ダイス}D6+{回避}>{目標値}', 21, '成功'],
    ['{回避ダイス}D6+{回避}>{目標値}', 22, '失敗'],
  ])('%s は、目標値 %i なら%s（体力の合計は 17、回避の合計は 22）', async (start, target, result) => {
    expect((await send(start, target)).roll).toMatch(new RegExp(`${result}$`));
  });

  it('ダメージの行は、`*` の前にランク、後ろに目を書いて送ると計算する', async () => {
    const start = 'C(*+{武器/試しの刀\\/改/ダメージ値})';
    expect((await send(start)).roll).toBe('');
    expect((await send(start, undefined, (line) => line.replace('*', '2*5'))).roll).toMatch(/→ 35$/);
  });

  it.each([
    [':生命力-({目標値}-{装甲})LZ', 15, 19],
    [':生命力-({目標値}-{装甲})/2CLZ', 15, 24],
    [':生命力-({目標値}-{結界})LZ', 21, 11],
    [':生命力-({目標値}-{結界})/2CLZ', 21, 20],
    [':生命力-({目標値}-{結界})/4CLZ', 21, 25],
    [':生命力-({目標値}-{結界})/8CLZ', 21, 27],
    [':生命力-({目標値}-{装甲})LZ', 3, 30],
    [':生命力-({目標値}-{装甲})LZ', 99, 0],
  ])('%s は、目標値 %i なら、生命力を 30 から %i にする（装甲 4、結界 2）', async (start, target, life) => {
    await send(start, target);
    expect(currentOf('生命力')).toBe(life);
  });

  it('「受動判定」のダメージの適用の行は、`(` の後にダメージを書いて送る', async () => {
    await send(':生命力-(-{結界})/2CLZ', undefined, (line) => line.replace('(', '(21'));
    expect(currentOf('生命力')).toBe(20);
  });

  it('霊紋は 0 より下にも減る', async () => {
    elementOf(piece, '霊紋').currentValue = 2;
    await send(':霊紋-D6 ');
    expect(currentOf('霊紋')).toBe(-1);
  });

  it('生命燃焼の行は、霊紋を 2D6 減らして、生命力を体力基本値と同じ値にする', async () => {
    elementOf(piece, '生命力').currentValue = 0;
    await send(':霊紋-2D6 :生命力=');
    expect([currentOf('霊紋'), currentOf('生命力')]).toEqual([15, 9]);
  });

  it('特性とタレントの行は、説明を送る', async () => {
    expect((await send('{特性とタレント/基本/試しの守り')).sent).toBe(
      '≪試しの守り/改≫[取得元:メイン]\n[タイミング:常時][距離:武器][対象:単体]\n[コスト:偶][制限:1/T]\n[効果]:達成値に+2する。'
    );
  });

  it('主能力値は、能力基本値の最大', () => {
    expect(evaluateCalcElement(elementOf(piece, '主能力値'))).toBe('9');
  });
});
