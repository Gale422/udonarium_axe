/**
 * アリアンロッド2E の CL の式のつなぎ方。
 *
 * 装備の表の欄のうち、項目ごとに決まった列と行の、値に「CL」を含む欄を行の順に選び、「CL」を CL の項目の参照にし、
 * 「÷」と「×」を式の記号にして、項目の合計の後ろに「+」でつないだ値を作る。サイトの項目名は持たない。
 */
import { referenceTo } from '@axe/domain/character/import/axe-notation';
import { isDecimalNumber } from '@axe/domain/character/import/sheet-number';
import type {
  Ar2eEquipmentRow,
  Ar2eEquipmentRowId,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { AR2E_FIELD_NAMES } from '@axe/domain/character/import/system-profiles/ar2e/reference-names';

/** 装備の表の欄をつなぐ項目。右手攻撃力、左手攻撃力、攻撃力、物理防御力、魔法防御力 */
export type Ar2eClFormulaTarget = 'rightAttack' | 'leftAttack' | 'attack' | 'physicalDefense' | 'magicalDefense';

/** 装備の表の行の順。右手、左手、頭、胴、補助、装身具、スキル、他 */
const ROW_ORDER: readonly Ar2eEquipmentRowId[] = [
  'right',
  'left',
  'head',
  'body',
  'support',
  'accessory',
  'skill',
  'other',
];

/** 項目がつなぐ欄の列と行 */
interface ClCells {
  readonly column: keyof Ar2eEquipmentRow;
  /** 行（行の順） */
  readonly rows: readonly Ar2eEquipmentRowId[];
}

/** 項目ごとの、つなぐ欄の列と行 */
const CELLS_BY_TARGET: Readonly<Record<Ar2eClFormulaTarget, ClCells>> = {
  rightAttack: { column: 'attack', rows: ROW_ORDER.filter((row) => row !== 'left') },
  leftAttack: { column: 'attack', rows: ROW_ORDER.filter((row) => row !== 'right') },
  attack: { column: 'attack', rows: ROW_ORDER },
  physicalDefense: { column: 'physicalDefense', rows: ROW_ORDER },
  magicalDefense: { column: 'magicalDefense', rows: ROW_ORDER },
};

/** つなぐ欄の印で、CL の項目の参照にする文字 */
const CL_MARK = 'CL';

/** CL の項目の参照 */
const CL_REFERENCE = referenceTo(AR2E_FIELD_NAMES.level);

/** 式の記号にする文字と、その記号 */
const FORMULA_SIGNS: readonly (readonly [string, string])[] = [
  ['÷', '/'],
  ['×', '*'],
];

/** 合計と欄をつなぐ記号 */
const JOINT = '+';

/**
 * 項目の値を、合計の後ろに装備の表の「CL」を含む欄をつないで作る。欄は項目の列と行から行の順に選び、
 * 「{CL}」の中にない「CL」を「{CL}」にし、「÷」を「/」に、「×」を「*」にしてからつなぐ。
 *
 * @param total 項目の合計。書かれたまま先頭に置く
 * @param equipment 装備の表
 * @param target つなぐ項目
 * @returns つないだ値。合計が 10 進の数でないときと、「CL」を含む欄がないときは null
 */
export function ar2eClFormulaOf(
  total: string,
  equipment: Readonly<Record<Ar2eEquipmentRowId, Ar2eEquipmentRow>>,
  target: Ar2eClFormulaTarget
): string | null {
  if (!isDecimalNumber(total)) return null;
  const { column, rows } = CELLS_BY_TARGET[target];
  const cells = rows.map((row) => equipment[row][column]).filter((cell) => cell.includes(CL_MARK));
  return cells.length === 0 ? null : [total, ...cells.map(formulaCellOf)].join(JOINT);
}

/**
 * 欄の値を式に直す。「{CL}」の中にない「CL」を「{CL}」にし、「÷」を「/」に、「×」を「*」にする。
 *
 * @param cell 欄の値
 * @returns 直した値
 */
function formulaCellOf(cell: string): string {
  const referenced = cell
    .split(CL_REFERENCE)
    .map((part) => part.replaceAll(CL_MARK, CL_REFERENCE))
    .join(CL_REFERENCE);
  return FORMULA_SIGNS.reduce((text, [sign, operator]) => text.replaceAll(sign, operator), referenced);
}
