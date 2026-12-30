/** 部屋設定の「移動の種類」に書いた足し引きが、コマの移動に届くまでのテスト */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MoveInterruptService } from '@axe/application/tabletop/move-interrupt.service';
import { MovePlannerService } from '@axe/application/tabletop/move-planner.service';
import { GameCharacter } from '@axe/domain/character/game-character';
import { DataElement } from '@axe/domain/data/data-element';
import { Config } from '@axe/domain/peer/config';
import { PeerCursor } from '@axe/domain/peer/peer-cursor';
import { PeerRole } from '@axe/domain/peer/peer-role';
import { GameTable, GridType } from '@axe/domain/tabletop/game-table';
import { writeMovingPoints } from '@axe/domain/tabletop/move/moving-points';
import { RoomMoveRangeSettingsComponent } from '@axe/features/room-settings/room-move-range-settings/room-move-range-settings.component';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';

const GRID = 50;

describe('移動の種類の足し引きの仕様書「概要」「移動力の足し引き」', () => {
  let fixture: ComponentFixture<RoomMoveRangeSettingsComponent>;
  let table: GameTable;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [RoomMoveRangeSettingsComponent], providers: [...TEST_PROVIDERS] });
    PeerCursor.createMyCursor();
    PeerCursor.myCursor.peerId = 'peer-a';
    PeerCursor.myCursor.role = PeerRole.GameMaster;
    PeerCursor.myCursor.zoneProtocol = '2';
    table = new GameTable();
    table.width = 20;
    table.height = 20;
    table.gridSize = GRID;
    table.initialize();
    fixture = TestBed.createComponent(RoomMoveRangeSettingsComponent);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** 部屋設定の画面の「移動の種類」の欄に書く */
  async function writeMoveKinds(text: string): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    const screen = fixture.nativeElement as HTMLElement;
    const input = screen.querySelector<HTMLInputElement>('[data-testid="room-settings-move-kinds"]')!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
  }

  /** テーブルのマスに、移動力のあるコマを置く */
  function pieceAt(col: number, row: number, walk: number): GameCharacter {
    const piece = GameCharacter.create('コマ', 1, '');
    piece.location = { name: 'table', x: col * GRID, y: row * GRID };
    DataElement.findElementByReference(piece.rootDataElement!, '移動')!.value = walk;
    return piece;
  }

  it.each([
    ['マス目のテーブル', GridType.SQUARE, false],
    ['経路を折れ線で引くグリッドなしのテーブル', GridType.NONE, true],
  ])('%sの移動の計画で、選んだ種類の足し引きをした距離まで進める', async (_, gridType, pathMove) => {
    table.gridType = gridType;
    Config.instance.pathMove = pathMove;
    await writeMoveKinds('通常:1:,全力:+5:,忍び足:-2:,突撃:+5:6');
    const planner = TestBed.inject(MovePlannerService);

    expect(planner.begin(pieceAt(5, 5, 3))).toBe(true);
    expect(planner.isFree()).toBe(pathMove);
    const metres = ['通常', '全力', '忍び足', '突撃'].map((name) => {
      planner.setKind(name);
      return `${planner.kindBand()!.chosen} ${planner.kindBand()!.metresLeft}`;
    });
    expect(metres).toEqual(['通常 3', '全力 8', '忍び足 1', '突撃 6']);
  });

  it.each(['倍:2:', '全力:+5:'])('移動力が 0 のコマは、「%s」の種類でも動けない', async (written) => {
    await writeMoveKinds(written);

    expect(TestBed.inject(MovePlannerService).begin(pieceAt(5, 5, 0))).toBe(false);
  });

  it.each([
    ['通常', 6, false],
    ['全力', 6, true],
    ['全力', 8, false],
  ])('割り込みの種類が%sのとき、移動力 2 の敵が %d マス先の経路に割り込めるかは %s', async (kind, away, offered) => {
    await writeMoveKinds('通常:1:,全力:+5:');
    vi.useFakeTimers();
    Config.instance.zoneEnabled = true;
    Config.instance.interruptEnabled = true;
    Config.instance.interruptKind = kind;
    const hero = pieceAt(2, 2, 6);
    const foe = pieceAt(5, 2 + away, 2);
    foe.isNpc = true;
    const way = [2, 8].map((col) => ({ x: (col + 0.5) * GRID, y: 2.5 * GRID }));
    PeerCursor.myCursor.movingCharacterIdentifier = hero.identifier;
    PeerCursor.myCursor.movingTableIdentifier = table.identifier;
    PeerCursor.myCursor.movingPoints = writeMovingPoints(way);
    const interrupt = TestBed.inject(MoveInterruptService);

    void interrupt.negotiate(hero, way);
    TestBed.tick();

    expect(interrupt.offer()?.pieces.map(({ id }) => id) ?? []).toEqual(offered ? [foe.identifier] : []);
  });
});
