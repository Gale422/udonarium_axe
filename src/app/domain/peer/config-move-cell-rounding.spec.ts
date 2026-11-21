/**
 * 部屋が持つ、移動のマス数の端数の扱いの、部屋の設定の物への読み書きと、保存・読み込み・同期のテスト。
 */
import { TestBed } from '@angular/core/testing';
import { ObjectSerializer } from '@axe/core/sync/object-serializer';
import { waitZeroTimeout } from '@axe/core/util/zero-timeout';
import { Config } from '@axe/domain/peer/config';
import {
  MOVE_CELL_ROUNDING_ATTRIBUTE,
  moveCellRoundingOf,
  writeMoveCellRounding,
} from '@axe/domain/peer/config-move-cell-rounding';
import { MOVE_CELL_ROUNDINGS } from '@axe/domain/tabletop/move/move-cell-rounding';

describe('部屋設定の「マス数の端数」', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({});
    Config.forget();
  });

  afterEach(async () => {
    await waitZeroTimeout();
    Config.forget();
  });

  /** ほかの席から届いた、部屋の設定の物の中身を当てる。`held` が null なら、属性を持たない中身 */
  function receive(held: string | null): void {
    const sent = Config.instance.toContext();
    const attributes = sent.syncData['attributes'] as Record<string, unknown>;
    if (held === null) delete attributes[MOVE_CELL_ROUNDING_ATTRIBUTE];
    else attributes[MOVE_CELL_ROUNDING_ATTRIBUTE] = held;
    sent.majorVersion += 1;
    Config.instance.apply(sent);
  }

  describe('部屋の設定の物から読む', () => {
    it('決めていない部屋は、切り捨てとして読む', () => {
      expect(moveCellRoundingOf(Config.instance)).toBe('floor');
    });

    it('部屋の設定の物がないときは、切り捨てとして読む', () => {
      expect(moveCellRoundingOf(null)).toBe('floor');
    });

    it.each([['up'], ['CEIL'], ['1']])('一覧にない %s を持つ部屋は、切り捨てとして読む', (held) => {
      Config.instance.setAttribute(MOVE_CELL_ROUNDING_ATTRIBUTE, held);

      expect(moveCellRoundingOf(Config.instance)).toBe('floor');
    });
  });

  describe('部屋の設定の物に書く', () => {
    it.each(MOVE_CELL_ROUNDINGS)('%s を書くと、読み戻せる', (rounding) => {
      writeMoveCellRounding(Config.instance, rounding);

      expect(moveCellRoundingOf(Config.instance)).toBe(rounding);
    });

    it('切り捨てを書くと、属性を消し、部屋の保存の中身に残さない', () => {
      writeMoveCellRounding(Config.instance, 'ceil');
      writeMoveCellRounding(Config.instance, 'floor');

      expect(Config.instance.toAttributes()).not.toHaveProperty(MOVE_CELL_ROUNDING_ATTRIBUTE);
      expect(ObjectSerializer.instance.toXml(Config.instance)).not.toContain(MOVE_CELL_ROUNDING_ATTRIBUTE);
    });
  });

  describe('部屋の保存と読み込み', () => {
    it.each(MOVE_CELL_ROUNDINGS)('%s を書いた部屋を保存して読み込み直すと、同じ端数の扱いになる', (rounding) => {
      writeMoveCellRounding(Config.instance, rounding);
      const xml = ObjectSerializer.instance.toXml(Config.instance);
      writeMoveCellRounding(Config.instance, rounding === 'ceil' ? 'round' : 'ceil');

      ObjectSerializer.instance.parseXml(xml);

      expect(moveCellRoundingOf(Config.instance)).toBe(rounding);
    });

    it('決める前に保存した部屋を読み込むと、切り捨てに戻る', () => {
      writeMoveCellRounding(Config.instance, 'ceil');

      ObjectSerializer.instance.parseXml('<config _defaultDiceBot="DiceBot"></config>');

      expect(moveCellRoundingOf(Config.instance)).toBe('floor');
    });
  });

  describe('ほかの席との同期', () => {
    it.each(MOVE_CELL_ROUNDINGS)('ほかの席で %s にした部屋の設定の物が届くと、その端数の扱いになる', (rounding) => {
      receive(rounding);

      expect(moveCellRoundingOf(Config.instance)).toBe(rounding);
    });

    it('端数の扱いを知らない版の席から部屋の設定の物が届くと、切り捨てに戻る', () => {
      writeMoveCellRounding(Config.instance, 'ceil');

      receive(null);

      expect(moveCellRoundingOf(Config.instance)).toBe('floor');
    });

    it('ほかの席に送る中身に、端数の扱いが入る', () => {
      writeMoveCellRounding(Config.instance, 'round');

      const sent = Config.instance.toContext().syncData['attributes'] as Record<string, unknown>;

      expect(sent[MOVE_CELL_ROUNDING_ATTRIBUTE]).toBe('round');
    });
  });
});
