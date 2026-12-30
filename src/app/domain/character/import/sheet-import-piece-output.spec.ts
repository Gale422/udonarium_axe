import '@axe/domain/character/import/imported-character-extension';

import { GameCharacter } from '@axe/domain/character/game-character';
import { createEmptyImportedCharacter, type ImportedGroup } from '@axe/domain/character/import/imported-character';
import type { PieceContents, PieceField } from '@axe/domain/character/import/sheet-import-piece-contents';
import {
  calcField,
  noteField,
  numberField,
  resourceField,
  textField,
} from '@axe/domain/character/import/sheet-import-piece-field';
import { importedCharacterOfPiece } from '@axe/domain/character/import/sheet-import-piece-output';
import { DataElement, DataElementAttribute } from '@axe/domain/data/data-element';
import { evaluateCalcElement } from '@axe/domain/data/data-element-calc-env';
import { drawsAsTable } from '@axe/domain/data/table-layout';
import { elementOf, pieceOf, pieceOfContents } from '@axe/testing/sheet-import/imported-piece';
import { onTestFinished } from 'vitest';

/**
 * 渡した値のほかが空の、コマの中身を作る。
 * @param changes 上書きする値
 * @returns コマの中身
 */
const contentsOf = (changes: Partial<PieceContents>): PieceContents => ({
  dicebot: 'DiceBot',
  gameData: [],
  paletteHeadings: [],
  ...changes,
});

/**
 * 項目を 1 つだけ持つコマを作り、その項目を取り出す。
 * @param field 項目
 * @returns コマの項目の要素
 */
function elementMadeOf(field: PieceField): DataElement {
  const gameData = [{ name: '能力', groups: [{ name: '基本', fields: [field] }] }];
  return elementOf(pieceOfContents(contentsOf({ gameData })), `能力/基本/${field.name}`);
}

/**
 * 要素の、識別子を除いた属性と値を取り出す。
 * @param element 要素
 * @returns 属性と値
 */
function attributesAndValueOf(element: DataElement) {
  const { identifier: _identifier, ...attributes } = element.toAttributes();
  return { ...attributes, value: String(element.value) };
}

describe('項目の出力（仕様書「シートの取り込みの仕様書」）', () => {
  it.each<[string, PieceField, Record<string, string>]>([
    ['テキスト', textField('装備', '架空の剣'), { fieldType: 'text', value: '架空の剣' }],
    ['長文', noteField('経歴', '1行目\n2行目'), { fieldType: 'longText', type: 'note', value: '1行目\n2行目' }],
    [
      '数値',
      numberField('移動力', ' 8 ', { unit: 'm', min: 0 }),
      { fieldType: 'number', unit: 'm', min: '0', value: ' 8 ' },
    ],
    [
      'リソース',
      resourceField('HP', '3', ' 78', { minBase: 0, changeEffect: true }),
      {
        fieldType: 'resource',
        type: 'numberResource',
        currentValue: '3',
        'min-base': '0',
        'cs-change-effect': 'true',
        value: ' 78',
      },
    ],
    ['計算', calcField('合計', '体力+知力'), { fieldType: 'calc', formula: '体力+知力', value: '' }],
  ])('%sの項目は、アックスの画面の設定欄と同じ属性になる', (_, field, expected) => {
    expect(attributesAndValueOf(elementMadeOf(field))).toEqual({ name: field.name, role: 'field', ...expected });
  });

  it('リソースの項目は、アックスが自分で作るリソースと同じ属性になる', () => {
    const statuses = [{ label: 'HP', value: 30, max: 78 }];
    const byAxe = pieceOf({ ...createEmptyImportedCharacter('ccfolia'), statuses });
    expect(attributesAndValueOf(elementMadeOf(resourceField('HP', '30', '78')))).toEqual(
      attributesAndValueOf(elementOf(byAxe, 'HP'))
    );
  });

  it('計算の項目は、アックスの新しいキャラクターの計算の項目と同じ属性になり、同じコマの今の値から計算する', () => {
    const template = GameCharacter.create('サンプル', 1, '');
    onTestFinished(() => template.destroy());
    const sample = elementOf(template, '能力合計');
    const formula = sample.getAttribute(DataElementAttribute.FORMULA);
    expect(attributesAndValueOf(elementMadeOf(calcField('能力合計', formula)))).toEqual(attributesAndValueOf(sample));

    const fields = [resourceField('肉体点', '5', '10'), calcField('残り', '肉体点+1')];
    const piece = pieceOfContents(contentsOf({ gameData: [{ name: '能力', groups: [{ name: '基本', fields }] }] }));
    expect(evaluateCalcElement(elementOf(piece, '残り'))).toBe('6');
  });
});

describe('セクションとグループの出力（仕様書「シートの取り込みの仕様書」）', () => {
  const field = textField('メモ', 'a');

  it('中身のないセクションとグループは作らず、残りは並びのままにする', () => {
    const { sections } = importedCharacterOfPiece(
      'appspot',
      '',
      '',
      contentsOf({
        gameData: [
          { name: '空のセクション', groups: [{ name: '空', fields: [], groups: [{ name: '空', fields: [] }] }] },
          {
            name: '乗物',
            groups: [
              { name: '船', fields: [], groups: [{ name: '荷物', fields: [field] }] },
              { name: '空', fields: [] },
              {
                name: '車',
                fields: [field],
                groups: [
                  { name: '空', fields: [] },
                  { name: '基本', fields: [field] },
                ],
              },
            ],
          },
          { name: '能力', groups: [{ name: '基本', fields: [field] }] },
        ],
      })
    );
    const namesOf = (groups: ImportedGroup[]): unknown[] =>
      groups.map((group) => [group.label, namesOf(group.groups ?? [])]);
    expect(sections.map((section) => [section.label, namesOf(section.groups)])).toEqual([
      [
        '乗物',
        [
          ['船', [['荷物', []]]],
          ['車', [['基本', []]]],
        ],
      ],
      ['能力', [['基本', []]]],
    ]);
  });

  it('グループの中のグループは項目の後に置く。ポップアップ表示とテーブル表示は、決めた所だけに付く', () => {
    const piece = pieceOfContents(
      contentsOf({
        gameData: [
          {
            name: '乗物',
            groups: [{ name: '車', fields: [field], groups: [{ name: '基本', popup: true, fields: [field] }] }],
          },
          {
            name: '武器',
            table: true,
            groups: [
              { name: '剣', fields: [field] },
              { name: '槍', fields: [field] },
            ],
          },
        ],
      })
    );
    const car = elementOf(piece, '乗物/車');
    expect(car.children.map((child) => [child.name, child.fieldRole])).toEqual([
      ['メモ', 'field'],
      ['基本', 'group'],
    ]);
    expect(car.children.concat(car).map((group) => group.getAttribute(DataElementAttribute.POPUP))).toEqual([
      '',
      'true',
      '',
    ]);
    expect(['乗物', '武器'].map((name) => drawsAsTable(elementOf(piece, name)))).toEqual([false, true]);
  });
});

describe('取り込んだコマの基本の項目（仕様書「取り込んだコマの基本の項目」「取り込んだコマのチャットパレット」）', () => {
  it.each([
    ['ＡＢＣ', '#123456', 'ＡＢＣ', '#123456'],
    ['', '', 'インポートキャラクター', '#000000'],
  ])('シートの名前が %j、発言の色が %j なら、コマの名前は %s、発言の色は %s', (name, color, pieceName, pieceColor) => {
    const piece = pieceOf(importedCharacterOfPiece('ytsheet', name, color, contentsOf({})));
    expect([piece.name, piece.chatColorCode[0], piece.chatPalette?.dicebot]).toEqual([
      pieceName,
      pieceColor,
      'DiceBot',
    ]);
  });

  it('パレットのパスで書く参照は、書かれたまま残る', () => {
    const gameData = [{ name: '能力', groups: [{ name: '基本', fields: [textField('メモ', 'a')] }] }];
    const paletteHeadings = [{ name: '技', lines: ['{能力/基本/メモ}'] }];
    const piece = pieceOfContents(contentsOf({ gameData, paletteHeadings }));
    expect(piece.chatPalette?.getPalette()).toEqual(['◆技', '{能力/基本/メモ}']);
  });
});
