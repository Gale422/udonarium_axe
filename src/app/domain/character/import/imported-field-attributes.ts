/** 正規化モデルに足した項目の組み立て。属性の名前と書き方は、アックスの画面の設定欄が書くものと同じにする */
import type { ImportedField, ImportedGroup } from '@axe/domain/character/import/imported-character';
import type { ImportedExtendedType } from '@axe/domain/character/import/imported-character-extension';
import type { PieceFieldSettings } from '@axe/domain/character/import/sheet-import-piece-contents';
import {
  DataElement,
  DataElementAttribute,
  DataElementFieldType,
  DataElementRole,
  DataElementType,
} from '@axe/domain/data/data-element';

/**
 * リソースか計算の項目の要素を作る。
 * @param field 正規化モデルの項目
 * @param extendedType リソースか計算の種類
 * @returns 項目の要素
 */
export function createImportedExtendedElement(field: ImportedField, extendedType: ImportedExtendedType): DataElement {
  if (extendedType.kind === 'calc') {
    return DataElement.create(field.label, '', {
      [DataElementAttribute.ROLE]: DataElementRole.FIELD,
      [DataElementAttribute.FIELD_TYPE]: DataElementFieldType.CALC,
      [DataElementAttribute.FORMULA]: extendedType.formula,
    });
  }
  return DataElement.create(field.label, extendedType.max, {
    [DataElementAttribute.ROLE]: DataElementRole.FIELD,
    [DataElementAttribute.FIELD_TYPE]: DataElementFieldType.RESOURCE,
    type: DataElementType.NUMBER_RESOURCE,
    currentValue: String(field.value),
    ...importedSettingAttributesOf(field.settings),
  });
}

/**
 * 項目の設定を、属性の名前と値の組にする。
 * @param settings 項目の設定
 * @returns 属性の名前と値の組。設定のない属性は入らない
 */
export function importedSettingAttributesOf(settings?: PieceFieldSettings): Record<string, string> {
  const attributes: Record<string, string> = {};
  if (settings?.unit !== undefined) attributes[DataElementAttribute.UNIT] = settings.unit;
  if (settings?.min !== undefined) attributes[DataElementAttribute.MIN] = String(settings.min);
  if (settings?.minBase !== undefined) attributes[DataElementAttribute.MIN_BASE] = String(settings.minBase);
  if (settings?.changeEffect) attributes[DataElementAttribute.CHANGE_EFFECT] = 'true';
  return attributes;
}

/**
 * グループの要素にポップアップ表示の属性を書き、グループの中のグループを後ろに足す。
 * @param element 書き足すグループの要素
 * @param group 正規化モデルのグループ
 * @param createField 正規化モデルの項目から、項目の要素を作る関数
 */
export function extendImportedGroup(
  element: DataElement,
  group: ImportedGroup,
  createField: (field: ImportedField) => DataElement
): void {
  if (group.popup) element.setAttribute(DataElementAttribute.POPUP, 'true');
  for (const inner of group.groups ?? []) {
    const innerElement = DataElement.create(inner.label, '', { [DataElementAttribute.ROLE]: DataElementRole.GROUP });
    for (const field of inner.fields) innerElement.appendChild(createField(field));
    extendImportedGroup(innerElement, inner, createField);
    element.appendChild(innerElement);
  }
}
