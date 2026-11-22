// 広げた分の組み立ての単体テスト。
// 中間の形を広げた分（項目の広げた欄の種類、項目と中の見出しと見出しの設定、中の見出しの中の見出し）を、
// アックスの欄と属性と見出しに直す処理を確かめる。
import { GameCharacter } from '@axe/domain/character/game-character';
import { createEmptyImportedCharacter, ImportedField } from '@axe/domain/character/import/imported-character';
import { ImportedCharacterFactory } from '@axe/domain/character/import/imported-character-factory';
import {
  appendImportedSubgroups,
  createImportedExtendedElement,
  withImportedFieldSettings,
  withImportedGroupSettings,
  withImportedSectionSettings,
} from '@axe/domain/character/import/imported-field-attributes';
import {
  DataElement,
  DataElementAttribute,
  DataElementFieldType,
  DataElementRole,
} from '@axe/domain/data/data-element';
import { evaluateCalcElement } from '@axe/domain/data/data-element-calc-env';
import { drawsAsTable } from '@axe/domain/data/table-layout';

/**
 * 「HP」の項目に、広げた欄の種類としてリソースの最大値を足して、アックスのリソースの欄を作る。
 *
 * @param value 項目の値（現在値）
 * @param max 最大値
 * @param settings 項目の設定
 * @returns リソースの欄
 */
const hpElement = (value: number | '', max: number | null, settings?: ImportedField['settings']) =>
  createImportedExtendedElement({ label: 'HP', value, kind: 'number', settings }, { kind: 'resource', max });

/**
 * 計算の式を足して、アックスの計算の欄を作る。
 *
 * @param label 項目の名前
 * @param formula 計算の欄の式
 * @returns 計算の欄
 */
const calcElement = (label: string, formula: string) =>
  createImportedExtendedElement({ label, value: '', kind: 'number' }, { kind: 'calc', formula });

describe('欄の設定の書き方', () => {
  it('リソースの値のある項目は、最大値を値に、項目の値を現在値（currentValue）に置くリソースの欄になる', () => {
    const element = hpElement(30, 78);
    expect(element.name).toBe('HP');
    expect(element.isNumberResource).toBe(true);
    expect(element.fieldType).toBe(DataElementFieldType.RESOURCE);
    expect(element.value).toBe(78);
    expect(element.currentValue).toBe('30');
  });

  it('リソースの欄は、アックスの組み立てが中間の形のリソースから作る欄と同じ形になる（写し元が変わったら気付くため）', () => {
    const imported = createEmptyImportedCharacter('ccfolia');
    imported.statuses = [{ label: 'HP', value: 30, max: 78 }];
    const piece = ImportedCharacterFactory.create(imported, '');
    try {
      const byFactory = DataElement.findElementByReference(piece.detailDataElement!, 'HP')!;
      const ours = hpElement(30, 78);
      // 属性はすべて比べる。フォーク元が組み立てに属性を足したときにも、写しのずれに気付けるようにするため
      expect(ours.toAttributes()).toEqual(byFactory.toAttributes());
      expect(ours.value).toEqual(byFactory.value);
    } finally {
      piece.destroy();
    }
  });

  it('組み立ては、中の見出しの項目のうち、広げた欄の種類がリソースの項目をリソースの欄に、ない項目を種類どおりの欄にする', () => {
    const imported = createEmptyImportedCharacter('ytsheet');
    imported.sections = [
      {
        label: 'リソース',
        groups: [
          {
            label: '基本',
            fields: [
              { label: 'HP', value: 30, kind: 'number', extendedType: { kind: 'resource', max: 78 } },
              { label: '行動値', value: 5, kind: 'number' },
            ],
          },
        ],
      },
    ];
    const piece = ImportedCharacterFactory.create(imported, '');
    try {
      const hp = DataElement.findElementByReference(piece.detailDataElement!, 'リソース/基本/HP')!;
      expect(hp.isNumberResource).toBe(true);
      expect([hp.value, hp.currentValue]).toEqual([78, '30']);
      const initiative = DataElement.findElementByReference(piece.detailDataElement!, 'リソース/基本/行動値')!;
      expect(initiative.fieldType).toBe(DataElementFieldType.NUMBER);
    } finally {
      piece.destroy();
    }
  });

  it('値がないリソースの項目は、空のリソースの欄になる', () => {
    const element = hpElement('', null);
    expect(element.value).toBe('');
    expect(element.currentValue).toBe('');
  });

  it('リソースの最小値は、下限のベース（min-base）に書く', () => {
    const element = hpElement(78, 78, { min: 0, changeEffect: true });
    expect(element.getAttribute(DataElementAttribute.MIN_BASE)).toBe('0');
    expect(element.getAttribute(DataElementAttribute.MIN)).toBe('');
    expect(element.getAttribute(DataElementAttribute.CHANGE_EFFECT)).toBe('true');
  });

  it('数値の最小値は min に、単位は unit に書く', () => {
    const element = withImportedFieldSettings(DataElement.create('移動力', 8), { unit: 'm', min: 0 });
    expect(element.getAttribute(DataElementAttribute.UNIT)).toBe('m');
    expect(element.getAttribute(DataElementAttribute.MIN)).toBe('0');
    expect(element.getAttribute(DataElementAttribute.MIN_BASE)).toBe('');
  });

  it('設定がないときは、何も書かない', () => {
    const element = withImportedFieldSettings(DataElement.create('行動値', 5), undefined);
    expect(element.getAttribute(DataElementAttribute.UNIT)).toBe('');
    expect(element.getAttribute(DataElementAttribute.MIN)).toBe('');
    expect(element.getAttribute(DataElementAttribute.CHANGE_EFFECT)).toBe('');
  });

  it('中の見出しのポップアップ表示は、cs-popup に書く', () => {
    const popup = withImportedGroupSettings(DataElement.create('基本'), { popup: true });
    const plain = withImportedGroupSettings(DataElement.create('基本'), undefined);
    expect(popup.getAttribute(DataElementAttribute.POPUP)).toBe('true');
    expect(plain.getAttribute(DataElementAttribute.POPUP)).toBe('');
  });
});

describe('計算の欄と表の見出しの設定の書き方（仕様書「サタスペの欄の設定の書き方」）', () => {
  it('計算の欄は、式を formula に書き、値を空にする', () => {
    const element = calcElement('肉体重傷', 'min(1,max(0,6-肉体点))');
    expect(element.name).toBe('肉体重傷');
    expect(element.fieldType).toBe(DataElementFieldType.CALC);
    expect(element.getAttribute(DataElementAttribute.FORMULA)).toBe('min(1,max(0,6-肉体点))');
    expect(element.value).toBe('');
  });

  it('計算の欄は、アックスの新しいキャラクターの雛形が作る計算の欄と同じ属性を持つ（写し元が変わったら気付くため）', () => {
    const template = GameCharacter.create('サンプル', 1, '');
    try {
      const sample = DataElement.findElementByReference(template.detailDataElement!, '能力合計')!;
      expect(sample.fieldType).toBe(DataElementFieldType.CALC);
      const ours = calcElement(sample.name, sample.getAttribute(DataElementAttribute.FORMULA));
      // 雛形は欄ごとに識別子を付けるので、識別子のほかの属性を比べる
      const attributesOf = (element: DataElement) => {
        const { identifier: _identifier, ...rest } = element.toAttributes();
        return rest;
      };
      expect(attributesOf(ours)).toEqual(attributesOf(sample));
      expect(ours.value).toEqual(sample.value);
    } finally {
      template.destroy();
    }
  });

  it('組み立てたコマの計算の欄は、同じコマのリソースの今の値から計算する', () => {
    const imported = createEmptyImportedCharacter('appspot');
    imported.sections = [
      {
        label: 'リソース',
        groups: [
          {
            label: '基本',
            fields: [
              { label: '肉体点', value: 5, kind: 'number', extendedType: { kind: 'resource', max: 10 } },
              {
                label: '肉体重傷',
                value: '',
                kind: 'number',
                extendedType: { kind: 'calc', formula: 'min(1,max(0,6-肉体点))' },
              },
            ],
          },
        ],
      },
    ];
    const piece = ImportedCharacterFactory.create(imported, '');
    try {
      const wound = DataElement.findElementByReference(piece.detailDataElement!, 'リソース/基本/肉体重傷')!;
      expect(wound.fieldType).toBe(DataElementFieldType.CALC);
      expect(evaluateCalcElement(wound)).toBe('1');
    } finally {
      piece.destroy();
    }
  });

  it('表で見せる設定のある見出しは、表の表示（viewMode="table"）になり、ない見出しはふつうの表示のまま', () => {
    const table = withImportedSectionSettings(DataElement.create('武器'), { table: true });
    const plain = withImportedSectionSettings(DataElement.create('能力値'), undefined);
    expect(table.getAttribute(DataElementAttribute.VIEW_MODE)).toBe('table');
    expect(plain.getAttribute(DataElementAttribute.VIEW_MODE)).toBe('');
  });

  it('組み立ては、表で見せる見出しの中の見出しを行、項目をセルにして、アックスが表として描く形にする', () => {
    const imported = createEmptyImportedCharacter('appspot');
    imported.sections = [
      {
        label: '武器',
        settings: { table: true },
        groups: [
          { label: '拳銃', fields: [{ label: '命中', value: '7', kind: 'text' }] },
          { label: 'ナイフ', fields: [{ label: '命中', value: '8', kind: 'text' }] },
        ],
      },
    ];
    const piece = ImportedCharacterFactory.create(imported, '');
    try {
      const section = DataElement.findElementByReference(piece.detailDataElement!, '武器')!;
      expect(drawsAsTable(section)).toBe(true);
    } finally {
      piece.destroy();
    }
  });
});

describe('中の見出しの中の見出しの書き方（仕様書「サタスペの欄の設定の書き方」）', () => {
  /**
   * 項目から、名前と値だけの欄を作る（テストの代わりの作り方）。
   *
   * @param field 項目
   * @returns 欄
   */
  const fieldElementOf = (field: ImportedField): DataElement =>
    DataElement.create(field.label, field.value, { [DataElementAttribute.ROLE]: DataElementRole.FIELD });

  it('中に置く見出しを、中の見出しの役割の要素として、今ある子の後ろに順に足し、項目は渡した関数で作る', () => {
    const parent = DataElement.create('架空の車', '', { [DataElementAttribute.ROLE]: DataElementRole.GROUP });
    parent.appendChild(DataElement.create('先にある項目'));
    appendImportedSubgroups(
      parent,
      [
        { label: '基本', settings: { popup: true }, fields: [{ label: 'スピード', value: '3', kind: 'text' }] },
        { label: '荷物', fields: [{ label: 'アイテム', value: '寝袋', kind: 'text' }] },
      ],
      fieldElementOf
    );
    expect(parent.children.map((child) => child.name)).toEqual(['先にある項目', '基本', '荷物']);
    const [, basic, cargo] = parent.children;
    expect([basic.fieldRole, cargo.fieldRole]).toEqual([DataElementRole.GROUP, DataElementRole.GROUP]);
    expect(basic.getAttribute(DataElementAttribute.POPUP)).toBe('true');
    expect(cargo.getAttribute(DataElementAttribute.POPUP)).toBe('');
    expect(basic.children.map((child) => `${child.name}=${child.value}`)).toEqual(['スピード=3']);
    expect(cargo.children.map((child) => `${child.name}=${child.value}`)).toEqual(['アイテム=寝袋']);
  });

  it('中に置く見出しの中に置く見出しも、同じに作る', () => {
    const parent = DataElement.create('乗物', '', { [DataElementAttribute.ROLE]: DataElementRole.GROUP });
    appendImportedSubgroups(
      parent,
      [
        {
          label: '架空の車',
          fields: [],
          groups: [{ label: '荷物', fields: [{ label: 'アイテム', value: 'a', kind: 'text' }] }],
        },
      ],
      fieldElementOf
    );
    const cargo = parent.children[0].children[0];
    expect([cargo.name, cargo.fieldRole, cargo.children[0].name]).toEqual(['荷物', DataElementRole.GROUP, 'アイテム']);
  });

  it('中に置く見出しがないときは、何も足さない', () => {
    const parent = DataElement.create('架空の車', '', { [DataElementAttribute.ROLE]: DataElementRole.GROUP });
    appendImportedSubgroups(parent, undefined, fieldElementOf);
    appendImportedSubgroups(parent, [], fieldElementOf);
    expect(parent.children).toEqual([]);
  });

  it('組み立ては、中の見出しの項目の後に、中に置く見出しと、その中の項目を、種類どおりの欄で作る', () => {
    const imported = createEmptyImportedCharacter('appspot');
    imported.sections = [
      {
        label: '乗物',
        groups: [
          {
            label: '架空の車',
            fields: [{ label: 'メモ', value: '先', kind: 'text' }],
            groups: [
              { label: '基本', fields: [{ label: 'スピード', value: 3, kind: 'number' }] },
              { label: '荷物', fields: [{ label: 'アイテム', value: '寝袋', kind: 'text' }] },
            ],
          },
        ],
      },
    ];
    const piece = ImportedCharacterFactory.create(imported, '');
    try {
      const car = DataElement.findElementByReference(piece.detailDataElement!, '乗物/架空の車')!;
      expect(car.children.map((child) => child.name)).toEqual(['メモ', '基本', '荷物']);
      const speed = DataElement.findElementByReference(piece.detailDataElement!, '乗物/架空の車/基本/スピード')!;
      expect(speed.fieldType).toBe(DataElementFieldType.NUMBER);
      expect(speed.value).toBe(3);
      const item = DataElement.findElementByReference(piece.detailDataElement!, '乗物/架空の車/荷物/アイテム')!;
      expect(item.value).toBe('寝袋');
    } finally {
      piece.destroy();
    }
  });
});
