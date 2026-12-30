import type { Ar2eHand, Ar2eHandedness } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { type AttackLine, attackLinesOf } from '@axe/domain/character/import/system-profiles/ar2e/attack-lines';

const SWORD: Ar2eHand = { name: '剣', type: '片手剣', attack: '6' };
const DAGGER: Ar2eHand = { name: '短剣', type: '短剣', attack: '2' };
const SHIELD: Ar2eHand = { name: '盾', type: '盾', attack: '3' };

/**
 * 能動判定に作る行を、命中判定とダメージごとに「種類 武器の名前」を並べた文にする。
 * @param handedness 右手と左手の合計の仕方
 * @param right 右手に持つもの
 * @param left 左手に持つもの
 * @returns 命中判定の文と、ダメージの文
 */
function linesTextOf(handedness: Ar2eHandedness, right: Ar2eHand, left: Ar2eHand): string[] {
  const { accuracy, damage } = attackLinesOf({ 右手: right, 左手: left }, handedness);
  const textOf = (lines: readonly AttackLine[]) =>
    lines.map(({ kind, weapons }) => [kind, ...weapons].join(' ')).join('、');
  return [textOf(accuracy), textOf(damage)];
}

describe('能動判定に作る行（アリアンロッド2E の仕様書「能動判定に作る行」「能動判定の見出し」）', () => {
  it.each<[Ar2eHandedness, Ar2eHand, Ar2eHand, string, string]>([
    ['合計しない', SWORD, DAGGER, '右手 剣、左手 短剣', '右手 剣、左手 短剣'],
    ['合計しない', SHIELD, DAGGER, '左手 短剣', '左手 短剣'],
    ['合計しない', SHIELD, SHIELD, '合計', '合計'],
    ['両手を合計', SWORD, DAGGER, '合計 剣 短剣', '合計 剣 短剣'],
    ['両手を合計', SWORD, SHIELD, '合計 剣', '合計 剣'],
    ['命中のみ合計', SWORD, DAGGER, '合計 剣 短剣', '右手 剣、左手 短剣'],
    ['命中のみ合計', SWORD, SHIELD, '合計 剣', '右手 剣、左手'],
    ['全部表示', SWORD, DAGGER, '右手 剣、左手 短剣、合計 剣 短剣', '右手 剣、左手 短剣、合計 剣 短剣'],
    ['全部表示', SHIELD, SHIELD, '右手、左手、合計', '右手、左手、合計'],
  ])('「%s」で右手が $1.name、左手が $2.name', (handedness, right, left, accuracy, damage) => {
    expect(linesTextOf(handedness, right, left)).toEqual([accuracy, damage]);
  });
});

describe('武器を持つ手（アリアンロッド2E の仕様書「武器を持つ手」）', () => {
  it.each([
    ['', '片手剣', '6', false],
    ['試しの品', '片手剣', '', true],
    ['試しの品', '盾', '6', false],
    ['試しの品', '', '6', true],
    ['試しの品', '', '-1', true],
    ['試しの品', '', '0', false],
    ['試しの品', '', '+0.0', false],
    ['試しの品', '', '', false],
    ['試しの品', '', '試し', false],
  ])('名前が「%s」で種別が「%s」で攻撃力が「%s」の手が武器を持つかは %s', (name, type, attack, armed) => {
    const expected = armed ? '合計 試しの品 短剣' : '合計 短剣';
    expect(linesTextOf('両手を合計', { name, type, attack }, DAGGER)).toEqual([expected, expected]);
  });
});

describe('素手（アリアンロッド2E の仕様書「素手」）', () => {
  it.each<Ar2eHandedness>(['合計しない', '両手を合計', '命中のみ合計', '全部表示'])(
    '両手とも名前が空の「%s」',
    (handedness) => {
      const nameless: Ar2eHand = { name: '', type: '片手剣', attack: '6' };
      expect(linesTextOf(handedness, nameless, nameless)).toEqual(['合計 素手', '合計 素手']);
    }
  );
});
