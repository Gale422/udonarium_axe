/**
 * 部屋設定の「マス数の端数」の欄。部屋が持つ、移動のマス数の端数の扱いを選ぶ。
 */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { moveCellRoundingOf, writeMoveCellRounding } from '@axe/domain/peer/config-move-cell-rounding';
import { MOVE_CELL_ROUNDINGS, MoveCellRounding } from '@axe/domain/tabletop/move/move-cell-rounding';
import { RoomSettingsAccessService } from '@axe/features/room-settings/room-settings-access.service';
import { TranslocoModule } from '@jsverse/transloco';

/** 見出し、選ぶ欄、説明の文からなる、「マス数の端数」の欄 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'room-move-cell-rounding',
  templateUrl: './room-move-cell-rounding.component.html',
  // 見出しと選ぶ欄と説明の文を、置かれた所の格子の列に、ほかの欄と同じく並べるため、外枠を持たない
  host: { class: 'contents' },
  imports: [FormsModule, TranslocoModule],
})
export class RoomMoveCellRoundingComponent {
  private readonly access = inject(RoomSettingsAccessService);

  /** 選べる端数の扱い。並べる順 */
  readonly roundings = MOVE_CELL_ROUNDINGS;

  /** 部屋が持つ端数の扱い。テーブルを編集できる人だけが書ける */
  readonly rounding = this.access.field<MoveCellRounding>(
    () => moveCellRoundingOf(this.access.config()),
    (value) => {
      if (this.access.mayWrite('table')) writeMoveCellRounding(this.access.config(), value);
    }
  );
}
