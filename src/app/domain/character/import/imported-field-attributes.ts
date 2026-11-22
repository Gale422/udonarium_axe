/**
 * 広げた分の組み立て。
 *
 * 取り込みの中間の形を広げた分（項目の広げた欄の種類、項目と中の見出しと見出しの設定、中の見出しの中に置く見出し）を、
 * アックスの欄と属性と見出しに直す。
 * 広げた欄の種類のある項目からは、アックスのリソースの欄か計算の欄を作る。設定は、欄と見出しの属性に書く。
 * 属性の名前と書き方は、アックスの画面の設定欄と組み立てが書くものと同じにする。
 */
import { ImportedField, ImportedGroup } from '@axe/domain/character/import/imported-character';
import {
  ImportedCalcType,
  ImportedExtendedType,
  ImportedFieldSettings,
  ImportedGroupSettings,
  ImportedResourceType,
  ImportedSectionSettings,
} from '@axe/domain/character/import/imported-character-extension';
import {
  DataElement,
  DataElementAttribute,
  DataElementFieldType,
  DataElementRole,
  DataElementType,
  DataElementViewMode,
} from '@axe/domain/data/data-element';

/** 最小値を書く属性。数値の欄は `min`、リソースの欄は下限のベース `min-base` */
type MinAttribute = typeof DataElementAttribute.MIN | typeof DataElementAttribute.MIN_BASE;

/**
 * 中間の形の項目と、その広げた欄の種類から、アックスのリソースの欄か計算の欄を作る。
 *
 * @param field 項目
 * @param extendedType 項目の広げた欄の種類
 * @returns 設定を書いたリソースの欄か計算の欄
 */
export function createImportedExtendedElement(field: ImportedField, extendedType: ImportedExtendedType): DataElement {
  return extendedType.kind === 'resource'
    ? createResourceElement(field, extendedType)
    : createCalcElement(field, extendedType);
}

/**
 * リソースの欄を作る。最大値を値に、項目の値を現在値（`currentValue`）に置く。最大値がないときは空にする。
 * 最小値は、下限のベース（`min-base`）に書く。
 *
 * @param field 項目
 * @param resource リソースの種類と最大値
 * @returns 設定を書いたリソースの欄
 */
function createResourceElement(field: ImportedField, resource: ImportedResourceType): DataElement {
  // 欄の形は、アックスの組み立て（`ImportedCharacterFactory`）が作るリソースの欄と同じにする
  const element = DataElement.create(field.label, resource.max ?? '', {
    [DataElementAttribute.ROLE]: DataElementRole.FIELD,
    [DataElementAttribute.FIELD_TYPE]: DataElementFieldType.RESOURCE,
    type: DataElementType.NUMBER_RESOURCE,
    currentValue: String(field.value),
  });
  // アックスのシートの設定欄は、リソースの欄の最小値を、下限のベースに書くため
  return writeFieldSettings(element, field.settings, DataElementAttribute.MIN_BASE);
}

/**
 * 計算の欄を作る。式を `formula` に書き、値は空にする。最小値は `min` に書く。
 *
 * @param field 項目（値は使わない）
 * @param calc 計算の種類と式
 * @returns 設定を書いた計算の欄
 */
function createCalcElement(field: ImportedField, calc: ImportedCalcType): DataElement {
  // 欄の形は、アックスの新しいキャラクターの雛形が作る計算の欄と同じにする
  const element = DataElement.create(field.label, '', {
    [DataElementAttribute.ROLE]: DataElementRole.FIELD,
    [DataElementAttribute.FIELD_TYPE]: DataElementFieldType.CALC,
    [DataElementAttribute.FORMULA]: calc.formula,
  });
  return writeFieldSettings(element, field.settings, DataElementAttribute.MIN);
}

/**
 * 広げた欄の種類のない項目の設定を、アックスの欄の属性として書く。最小値は `min` に書く。
 *
 * @param element 設定を書く欄
 * @param settings 項目の設定。ないときは何も書かない
 * @returns 渡した欄
 */
export function withImportedFieldSettings(
  element: DataElement,
  settings: ImportedFieldSettings | undefined
): DataElement {
  return writeFieldSettings(element, settings, DataElementAttribute.MIN);
}

/**
 * 中の見出しの設定を、アックスの見出しの属性として書く。ポップアップ表示の設定があれば、ポップアップ表示の属性を書く。
 *
 * @param element 設定を書く見出し
 * @param settings 中の見出しの設定。ないときは何も書かない
 * @returns 渡した見出し
 */
export function withImportedGroupSettings(
  element: DataElement,
  settings: ImportedGroupSettings | undefined
): DataElement {
  if (settings?.popup) element.setAttribute(DataElementAttribute.POPUP, 'true');
  return element;
}

/**
 * 中の見出しの中に置く見出しを作り、中の見出しの要素の後ろに足す。中に置く見出しの項目は、渡した関数で作り、
 * その中にさらに置く見出しも、同じに作る。
 *
 * @param element 足す先の中の見出しの要素
 * @param groups 中に置く見出し。ないときは何も足さない
 * @param createField 中間の形の項目から欄を作る関数
 * @returns 渡した中の見出しの要素
 */
export function appendImportedSubgroups(
  element: DataElement,
  groups: readonly ImportedGroup[] | undefined,
  createField: (field: ImportedField) => DataElement
): DataElement {
  for (const group of groups ?? []) {
    // 見出しの形は、アックスの組み立て（`ImportedCharacterFactory`）が作る中の見出しと同じにする
    const groupElement = DataElement.create(group.label, '', { [DataElementAttribute.ROLE]: DataElementRole.GROUP });
    withImportedGroupSettings(groupElement, group.settings);
    for (const field of group.fields) groupElement.appendChild(createField(field));
    appendImportedSubgroups(groupElement, group.groups, createField);
    element.appendChild(groupElement);
  }
  return element;
}

/**
 * 見出しの設定を、アックスの見出しの属性として書く。表で見せる設定があれば、表の表示の属性を書く。
 *
 * @param element 設定を書く見出し
 * @param settings 見出しの設定。ないときは何も書かない
 * @returns 渡した見出し
 */
export function withImportedSectionSettings(
  element: DataElement,
  settings: ImportedSectionSettings | undefined
): DataElement {
  if (settings?.table) element.setViewMode(DataElementViewMode.TABLE);
  return element;
}

/**
 * 項目の設定を、欄の属性に書く。単位、最小値、増減したときのエフェクトのうち、設定にあるものだけを書く。
 *
 * @param element 設定を書く欄
 * @param settings 項目の設定。ないときは何も書かない
 * @param minAttribute 最小値を書く属性
 * @returns 渡した欄
 */
function writeFieldSettings(
  element: DataElement,
  settings: ImportedFieldSettings | undefined,
  minAttribute: MinAttribute
): DataElement {
  if (!settings) return element;
  if (settings.unit != null) element.setAttribute(DataElementAttribute.UNIT, settings.unit);
  if (settings.min != null) element.setAttribute(minAttribute, String(settings.min));
  if (settings.changeEffect) element.setAttribute(DataElementAttribute.CHANGE_EFFECT, 'true');
  return element;
}
