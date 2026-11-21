/**
 * 部屋設定の「マス数の端数」の欄と、部屋設定の「移動」タブへの置き場所のテスト。
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ObjectStore } from '@axe/core/sync/object-store';
import { Config } from '@axe/domain/peer/config';
import { moveCellRoundingOf, writeMoveCellRounding } from '@axe/domain/peer/config-move-cell-rounding';
import { PeerCursor } from '@axe/domain/peer/peer-cursor';
import { PeerRole } from '@axe/domain/peer/peer-role';
import { GameTable } from '@axe/domain/tabletop/game-table';
import { MOVE_CELL_ROUNDINGS } from '@axe/domain/tabletop/move/move-cell-rounding';
import { RoomMoveCellRoundingComponent } from '@axe/features/room-settings/room-move-cell-rounding/room-move-cell-rounding.component';
import { RoomMoveRangeSettingsComponent } from '@axe/features/room-settings/room-move-range-settings/room-move-range-settings.component';
import { RoomSettingsPanelComponent } from '@axe/features/room-settings/room-settings-panel/room-settings-panel.component';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';

const SELECT = '[data-testid="room-settings-move-cell-rounding"]';

describe('部屋設定の「マス数の端数」', () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [RoomMoveCellRoundingComponent, RoomMoveRangeSettingsComponent, RoomSettingsPanelComponent],
      providers: [...TEST_PROVIDERS],
    }).compileComponents();
    PeerCursor.createMyCursor();
    PeerCursor.myCursor.role = PeerRole.GameMaster;
    const table = new GameTable();
    table.width = 10;
    table.height = 10;
    table.gridSize = 50;
    table.initialize();
  });

  afterEach(() => {
    for (const object of ObjectStore.instance.getObjects()) ObjectStore.instance.remove(object);
    Config.forget();
  });

  describe('欄', () => {
    let fixture: ComponentFixture<RoomMoveCellRoundingComponent>;
    let component: RoomMoveCellRoundingComponent;

    beforeEach(() => {
      fixture = TestBed.createComponent(RoomMoveCellRoundingComponent);
      component = fixture.componentInstance;
    });

    afterEach(() => {
      fixture.destroy();
    });

    async function drawn(): Promise<HTMLSelectElement> {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      return (fixture.nativeElement as HTMLElement).querySelector(SELECT) as HTMLSelectElement;
    }

    it('切り捨て、切り上げ、四捨五入を、この順に並べる', async () => {
      const select = await drawn();

      const options = Array.from(select.options);
      expect(options.map((option) => option.value)).toEqual(['floor', 'ceil', 'round']);
      expect(options.map((option) => option.textContent!.trim())).toEqual(['切り捨て', '切り上げ', '四捨五入']);
    });

    it('決めていない部屋では、切り捨てを選んでいる', async () => {
      const select = await drawn();

      expect(component.rounding.value).toBe('floor');
      expect(select.value).toBe('floor');
    });

    it.each(MOVE_CELL_ROUNDINGS)('画面で %s を選ぶと、部屋の端数の扱いになる', async (rounding) => {
      writeMoveCellRounding(Config.instance, rounding === 'ceil' ? 'round' : 'ceil');
      const select = await drawn();

      select.value = rounding;
      select.dispatchEvent(new Event('change'));
      await fixture.whenStable();

      expect(moveCellRoundingOf(Config.instance)).toBe(rounding);
    });

    it('部屋の端数の扱いが変わると、選んでいるものも変わる', async () => {
      await drawn();

      writeMoveCellRounding(Config.instance, 'round');
      const select = await drawn();

      expect(select.value).toBe('round');
    });

    it.each([
      ['GM', PeerRole.GameMaster],
      ['PL', PeerRole.Player],
    ])('%s は書ける', (_, role) => {
      PeerCursor.myCursor.role = role;

      component.rounding.value = 'ceil';

      expect(moveCellRoundingOf(Config.instance)).toBe('ceil');
    });

    it('テーブルを編集できない見学は、書けない', () => {
      PeerCursor.myCursor.role = PeerRole.Guest;

      component.rounding.value = 'ceil';

      expect(moveCellRoundingOf(Config.instance)).toBe('floor');
    });

    it('書いても、移動範囲の欄のまとまりは、テーブルごとの設定のまま', () => {
      const moveRange = TestBed.createComponent(RoomMoveRangeSettingsComponent).componentInstance;
      expect(moveRange.answersFor('moveRange')).toBe(false);

      component.rounding.value = 'ceil';

      expect(moveRange.answersFor('moveRange')).toBe(false);
    });
  });

  describe('部屋設定の「移動」タブ', () => {
    async function moveTab(): Promise<HTMLElement> {
      const fixture = TestBed.createComponent(RoomSettingsPanelComponent);
      fixture.componentInstance.tab.set('move');
      fixture.detectChanges();
      await fixture.whenStable();
      return fixture.nativeElement as HTMLElement;
    }

    it('「移動の種類」のすぐ後に欄を置く', async () => {
      const root = await moveTab();

      const kinds = root.querySelector('[data-testid="room-settings-move-kinds"]')!;
      const field = root.querySelector('room-move-cell-rounding')!;
      expect(kinds.nextElementSibling).toBe(field);
      expect(field.querySelector(SELECT)).not.toBeNull();
    });

    it('見学の画面では、操作できない囲みの中にある', async () => {
      PeerCursor.myCursor.role = PeerRole.Guest;
      const root = await moveTab();

      expect(root.querySelector(SELECT)!.closest('[inert]')).not.toBeNull();
    });
  });
});
