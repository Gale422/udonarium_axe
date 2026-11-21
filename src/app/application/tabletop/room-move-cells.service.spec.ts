/**
 * 部屋の移動のマス数と、それを使う移動範囲と経路を決める移動のテスト。長さで測る移動に、端数の扱いが効かないことも
 * 確かめる。
 */
import { readdirSync, readFileSync } from 'node:fs';

import { TestBed } from '@angular/core/testing';
import { FreeMovePlanService } from '@axe/application/tabletop/free-move-plan.service';
import { MovePlanService } from '@axe/application/tabletop/move-plan.service';
import { MoveRangeService } from '@axe/application/tabletop/move-range.service';
import { RoomMoveCellsService } from '@axe/application/tabletop/room-move-cells.service';
import { SelectionSignalService } from '@axe/application/ui/selection-signal.service';
import { ObjectStore } from '@axe/core/sync/object-store';
import { waitZeroTimeout } from '@axe/core/util/zero-timeout';
import { GameCharacter } from '@axe/domain/character/game-character';
import { DataElement, DataElementAttribute } from '@axe/domain/data/data-element';
import { Config } from '@axe/domain/peer/config';
import { writeMoveCellRounding } from '@axe/domain/peer/config-move-cell-rounding';
import { GameTable, GridType } from '@axe/domain/tabletop/game-table';
import { MOVE_CELL_ROUNDINGS, MoveCellRounding } from '@axe/domain/tabletop/move/move-cell-rounding';
import { cellsByKind, MoveKind, PLAIN_MOVE_KIND } from '@axe/domain/tabletop/move/move-kind';
import { stepsFor } from '@axe/domain/tabletop/move/move-steps';
import { countCells } from '@axe/domain/tabletop/move/reachable-cells';
import { TableSelecter } from '@axe/domain/tabletop/table-selecter';
import { IMPORT_STATEMENTS } from '@axe/testing/module-imports';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';

const GRID = 50;

/**
 * 1 マス 5m のテーブルに置いた、移動力 12m のコマが、端数の扱いごとに動けるマス数と、届くマスの数（まわり 2 マス
 * なら 5×5−1、3 マスなら 7×7−1）
 */
const TWELVE_METRES: readonly [MoveCellRounding, number, number][] = [
  ['floor', 2, 24],
  ['ceil', 3, 48],
  ['round', 2, 24],
];

/** フォーク元の、移動力を整数のマス数に切り捨てる関数と、その読み込み先 */
const FLOORING_FUNCTIONS = [
  { name: 'cellsByKind', module: '@axe/domain/tabletop/move/move-kind' },
  { name: 'moveCellsOf', module: '@axe/domain/tabletop/move/move-cells' },
];

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
});

afterEach(async () => {
  await waitZeroTimeout();
  for (const object of ObjectStore.instance.getObjects()) ObjectStore.instance.remove(object);
  Config.forget();
});

/** 1 マス 5m のテーブル。`span` は、移動と射程の 1 マスにまとめるマスの数 */
function tableOfFiveMetres(span: number, gridType: GridType = GridType.SQUARE): GameTable {
  const table = new GameTable();
  table.width = 20;
  table.height = 20;
  table.gridSize = GRID;
  table.gridType = gridType;
  table.squareSpan = span;
  table.cellDistance = 5;
  table.cellDistanceUnit = 'metre';
  table.initialize();
  return table;
}

/** 移動力 `metres` m を持つ、テーブルのマス（列と行）に置いたコマ */
function pieceAt(col: number, row: number, metres: number): GameCharacter {
  const character = GameCharacter.create('コマ', 1, '');
  character.location = { name: 'table', x: col * GRID, y: row * GRID };
  const walk = DataElement.findElementByReference(character.rootDataElement!, '移動')!;
  walk.value = metres;
  walk.setAttribute(DataElementAttribute.UNIT, 'm');
  return character;
}

function roundBy(rounding: MoveCellRounding): void {
  writeMoveCellRounding(Config.instance, rounding);
}

describe('マスで数える移動のマス数', () => {
  it('移動力 12m のコマの表は、端数の扱いの一覧を全部、一覧の順に当てる', () => {
    expect(TWELVE_METRES.map(([rounding]) => rounding)).toEqual([...MOVE_CELL_ROUNDINGS]);
  });

  describe('部屋の端数の扱いで整数にする', () => {
    const fullSpeed: MoveKind = { name: '全力', factor: 2, capM: null };
    const limited: MoveKind = { name: '制限', factor: 1, capM: 3 };

    // [場合, 移動の種類, 移動力の m, 1 マスのメートル数, 切り捨て, 切り上げ, 四捨五入]
    it.each<[string, MoveKind, number, number, number, number, number]>([
      ['2 マスの境目のすぐ下の、移動力 9m・1 マス 5m', PLAIN_MOVE_KIND, 9, 5, 1, 2, 2],
      ['2 マスの境目ちょうどの、移動力 10m・1 マス 5m', PLAIN_MOVE_KIND, 10, 5, 2, 2, 2],
      ['2 マスの境目のすぐ上の、移動力 11m・1 マス 5m', PLAIN_MOVE_KIND, 11, 5, 2, 3, 2],
      ['端数 0.5 の境目のすぐ下の、移動力 12.4999m・1 マス 5m', PLAIN_MOVE_KIND, 12.4999, 5, 2, 3, 2],
      ['端数 0.5 の境目ちょうどの、移動力 12.5m・1 マス 5m', PLAIN_MOVE_KIND, 12.5, 5, 2, 3, 3],
      ['端数 0.5 の境目のすぐ上の、移動力 12.5001m・1 マス 5m', PLAIN_MOVE_KIND, 12.5001, 5, 2, 3, 3],
      ['倍率 2 の種類で、移動力 12m・1 マス 5m', fullSpeed, 12, 5, 4, 5, 5],
      ['上限 3m の種類で、移動力 12m・1 マス 5m', limited, 12, 5, 0, 1, 1],
      ['上限 3m の種類で、移動力 10m・1 マス 2m', limited, 10, 2, 1, 2, 2],
    ])(
      '%s は、切り捨てで %d マス、切り上げで %d マス、四捨五入で %d マス',
      (_, kind, metres, metresPerCell, floor, ceil, round) => {
        const service = TestBed.inject(RoomMoveCellsService);
        const walk = metres / metresPerCell;

        roundBy('floor');
        expect(service.cellsByKind(kind, walk, metresPerCell)).toBe(floor);
        roundBy('ceil');
        expect(service.cellsByKind(kind, walk, metresPerCell)).toBe(ceil);
        roundBy('round');
        expect(service.cellsByKind(kind, walk, metresPerCell)).toBe(round);
      }
    );

    // [場合, 移動の種類, 移動力のマス数, 1 マスのメートル数]
    it.each<[string, MoveKind, number, number]>([
      ['倍率だけの種類', { name: 'a', factor: 3, capM: null }, 10, 1],
      ['倍率で端数が出る種類', { name: 'a', factor: 2, capM: null }, 2.4, 5],
      ['上限で抑える種類', { name: 'c', factor: 1, capM: 3 }, 10, 1],
      ['上限より短い移動力', { name: 'c', factor: 1, capM: 3 }, 2, 1],
      ['上限で端数が出る種類', { name: 'c', factor: 1, capM: 3 }, 10, 1.5],
      ['2 進の誤差の出る上限', { name: 'c', factor: 1, capM: 0.3 }, 10, 0.1],
      ['端数のある移動力', PLAIN_MOVE_KIND, 2.4, 5],
      ['2 進の誤差の出る移動力', PLAIN_MOVE_KIND, 0.3 / 0.1, 1],
      ['1 マスに届かない移動力', PLAIN_MOVE_KIND, 0.6, 5],
    ])('切り捨ての部屋の、%s のマス数は、フォーク元の切り捨てと同じ', (_, kind, walk, metresPerCell) => {
      roundBy('floor');

      expect(TestBed.inject(RoomMoveCellsService).cellsByKind(kind, walk, metresPerCell)).toBe(
        cellsByKind(kind, walk, metresPerCell)
      );
    });

    it('部屋の設定の物がないときは、作らずに切り捨てる', () => {
      const store = ObjectStore.instance;
      const held = store.get('Config');
      if (held) store.remove(held);

      expect(TestBed.inject(RoomMoveCellsService).cellsByKind(PLAIN_MOVE_KIND, 12 / 5, 5)).toBe(2);
      expect(store.get('Config')).toBeNull();
    });
  });

  describe('移動範囲と経路を決める移動', () => {
    it.each(TWELVE_METRES)(
      '%s の部屋で、2×2 を 1 マスにまとめたテーブルの移動力 12m のコマは、%d マス先まで届く',
      (rounding, cells, reach) => {
        tableOfFiveMetres(2);
        roundBy(rounding);
        const service = TestBed.inject(MoveRangeService);
        const piece = pieceAt(10, 10, 12);

        service.show(piece);

        expect(countCells(service.range()!.cells)).toBe(reach);
        expect(service.termsOf(piece)!.walk).toBe(stepsFor(cells));
      }
    );

    it.each<[MoveCellRounding, number, boolean]>([
      ['floor', 3, false],
      ['ceil', 3, true],
      ['round', 3, true],
      ['round', 2, false],
    ])('%s の部屋で、移動力 %dm のコマに、移動範囲と右クリックの「移動」を出すか: %s', (rounding, metres, shown) => {
      tableOfFiveMetres(2);
      roundBy(rounding);
      const service = TestBed.inject(MoveRangeService);
      const piece = pieceAt(10, 10, metres);

      service.show(piece);

      expect(service.range() !== null).toBe(shown);
      expect(service.canPlan(piece)).toBe(shown);
    });

    it.each(TWELVE_METRES)('%s の部屋で、経路を決める移動を始めると、持ち分が %d マスになる', (rounding, cells) => {
      tableOfFiveMetres(2);
      roundBy(rounding);
      const plans = TestBed.inject(MovePlanService);

      expect(plans.begin(pieceAt(10, 10, 12))).toBe(true);

      expect(plans.plan()!.budget).toBe(stepsFor(cells));
    });

    it.each(TWELVE_METRES)('%s の部屋で、移動の種類の帯の残りは、%d マス × 5m', (rounding, cells) => {
      tableOfFiveMetres(2);
      roundBy(rounding);
      Config.instance.moveKinds = '通常:1:,全力:2:';
      const plans = TestBed.inject(MovePlanService);

      plans.begin(pieceAt(10, 10, 12), '通常');

      expect(plans.kindBand()!.metresLeft).toBe(cells * 5);
    });

    it.each<[string, GridType]>([
      ['六角のマス（縦）の', GridType.HEX_VERTICAL],
      ['六角のマス（横）の', GridType.HEX_HORIZONTAL],
      ['グリッドのない', GridType.NONE],
    ])('%sテーブルでも、折れ線で引かないときは整数にする', (_, gridType) => {
      tableOfFiveMetres(1, gridType);
      roundBy('ceil');

      expect(TestBed.inject(MoveRangeService).termsOf(pieceAt(10, 10, 12))!.walk).toBe(stepsFor(3));
    });

    it('どのテーブルを出していても、部屋の端数の扱いで数える', () => {
      const tables = [tableOfFiveMetres(2), tableOfFiveMetres(1)];
      roundBy('ceil');
      const service = TestBed.inject(MoveRangeService);

      for (const table of tables) {
        TableSelecter.instance.viewTableIdentifier = table.identifier;
        expect(service.termsOf(pieceAt(10, 10, 12))!.walk, table.identifier).toBe(stepsFor(3));
      }
    });

    it('部屋の端数の扱いを変えると、選んだままのコマの移動範囲が描き直される', async () => {
      tableOfFiveMetres(2).moveRangeAlways = true;
      const service = TestBed.inject(MoveRangeService);
      TestBed.inject(SelectionSignalService).selectObject(pieceAt(10, 10, 12).identifier, 'character');
      expect(countCells(service.range()!.cells)).toBe(24);

      roundBy('ceil');
      await waitZeroTimeout();

      expect(countCells(service.range()!.cells)).toBe(48);
    });
  });

  describe('折れ線で引く部屋の、グリッドのないテーブル', () => {
    beforeEach(() => {
      tableOfFiveMetres(1, GridType.NONE);
      Config.instance.pathMove = true;
    });

    it.each(TWELVE_METRES)(
      '%s の部屋で、移動力 12m のコマを持ち上げたときの移動範囲は、%d マス先まで届く',
      (rounding, _, reach) => {
        roundBy(rounding);
        const service = TestBed.inject(MoveRangeService);

        service.show(pieceAt(10, 10, 12));

        expect(countCells(service.range()!.cells)).toBe(reach);
      }
    );

    it.each<[MoveCellRounding, boolean]>([
      ['floor', false],
      ['ceil', true],
    ])('%s の部屋で、移動力 3m のコマに、右クリックの「移動」を出すか: %s', (rounding, plans) => {
      roundBy(rounding);

      expect(TestBed.inject(MoveRangeService).canPlan(pieceAt(10, 10, 3))).toBe(plans);
    });
  });

  describe('整数のマス数を出す所のつなぎ方', () => {
    it('フォーク元の、移動力を整数のマス数に切り捨てる関数を読み込む本番のファイルがない', () => {
      const brings = (clause: string, name: string) => clause.includes('*') || new RegExp(`\\b${name}\\b`).test(clause);
      const found = readdirSync('src/app', { recursive: true, encoding: 'utf8' })
        .filter((path) => path.endsWith('.ts') && !path.endsWith('.spec.ts'))
        .flatMap((path) =>
          [...readFileSync(`src/app/${path}`, 'utf8').matchAll(IMPORT_STATEMENTS)]
            .flatMap(([, , clause, from]) =>
              FLOORING_FUNCTIONS.filter(({ name, module }) => from === module && brings(clause, name))
            )
            .map(({ name }) => `${path}: ${name}`)
        );

      expect(found).toEqual([]);
    });
  });
});

describe('長さで測る移動', () => {
  it('折れ線で引く移動の持ち分は、切り上げの部屋でも、移動力の長さのまま', () => {
    tableOfFiveMetres(1, GridType.NONE);
    Config.instance.pathMove = true;
    roundBy('ceil');
    const plans = TestBed.inject(FreeMovePlanService);

    expect(plans.begin(pieceAt(10, 10, 12))).toBe(true);

    expect(plans.plan()!.budgetPx).toBeCloseTo((12 / 5) * GRID);
  });
});
