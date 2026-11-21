/**
 * 部屋の移動のマス数。移動の種類で進める長さを、部屋の設定の物が持つ、移動のマス数の端数の扱いで整数にしたもの。
 */
import { inject, Injectable } from '@angular/core';
import { ObjectStore } from '@axe/core/sync/object-store';
import { Config } from '@axe/domain/peer/config';
import { moveCellRoundingOf } from '@axe/domain/peer/config-move-cell-rounding';
import { roundedCells } from '@axe/domain/tabletop/move/move-cell-rounding';
import { lengthByKind, MoveKind } from '@axe/domain/tabletop/move/move-kind';

/** 部屋の移動のマス数を出すもの。出すたびに部屋の設定の物を読み、控えを持たない */
@Injectable({ providedIn: 'root' })
export class RoomMoveCellsService {
  private readonly objectStore = inject(ObjectStore);

  /**
   * 移動力のマス数を持つコマが、移動の種類で進めるマス数を、部屋の端数の扱いで整数にして出す。部屋の設定の物が
   * まだないときは、作らずに切り捨てる。
   *
   * @param kind 移動の種類
   * @param walk 移動力のマス数。整数でなくてよい
   * @param metresPerCell 1 マスのメートル数。0 以下なら、上限を当てない
   * @returns 0 以上の整数のマス数
   */
  cellsByKind(kind: MoveKind, walk: number, metresPerCell: number): number {
    const rounding = moveCellRoundingOf(this.objectStore.get<Config>('Config'));
    return roundedCells(lengthByKind(kind, walk, metresPerCell), rounding);
  }
}
