// 取り込んだコマの中身の単体テスト。
// ゲームデータのグループから、値を 1 つ持つ項目の値を名前で読む処理を確かめる。
import {
  fieldValueOf,
  PieceField,
  PieceGroup,
  PieceSingleValueField,
} from '@axe/domain/character/import/sheet-import-piece-contents';

/**
 * 項目を並べたグループを作る。
 *
 * @param fields 項目
 * @returns グループ
 */
const groupOf = (fields: readonly PieceField[]): PieceGroup => ({ name: '試しの剣', fields });

/**
 * テキストの項目を作る。
 *
 * @param name 項目の名前
 * @param value 値
 * @returns テキストの項目
 */
const textField = (name: string, value: string): PieceSingleValueField => ({
  kind: 'text',
  name,
  settings: {},
  initial: '',
  value,
});

/** 名前が「命中」のリソースの項目 */
const RESOURCE_FIELD: PieceField = {
  kind: 'resource',
  name: '命中',
  settings: {},
  initial: { current: '1', max: '1' },
  value: { current: '3', max: '3' },
};

/** 名前が「命中」の計算の項目 */
const CALC_FIELD: PieceField = { kind: 'calc', name: '命中', settings: { formula: '1+1' } };

/** 項目の値の読み方に当てる組。name はテストの名前に書くグループの説明 */
type FieldValueCase = { name: string; expected: string; params: Parameters<typeof fieldValueOf> };

describe('ゲームデータの項目の値の読み方（共通の仕様書「取り込んだコマのチャットパレット」）', () => {
  /** 値を 1 つ持つ項目の種別ごとの、名前が「命中」の項目。値は初期値と違う */
  const FIELDS_BY_KIND: Record<PieceSingleValueField['kind'], PieceSingleValueField> = {
    text: { kind: 'text', name: '命中', settings: {}, initial: '初期', value: '格闘' },
    note: { kind: 'note', name: '命中', settings: {}, initial: '初期', value: '1行目\n2行目' },
    number: { kind: 'number', name: '命中', settings: {}, initial: '初期', value: '12' },
  };

  it('当てた値を 1 つ持つ項目の種別は 3 つ', () => {
    expect(Object.keys(FIELDS_BY_KIND)).toHaveLength(3);
  });

  it.each<FieldValueCase>(
    Object.values(FIELDS_BY_KIND).map((field): FieldValueCase => ({
      name: `名前が同じ値を 1 つ持つ項目（${field.kind}）があるグループ`,
      expected: field.value,
      params: [groupOf([textField('射程', '近'), field]), '命中'],
    }))
  )('$name から名前「命中」でその項目の値を読む（代表的な値）', ({ expected, params }) => {
    const actual = fieldValueOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<FieldValueCase>([
    // 「名前が同じ」を破る
    {
      name: '名前の違う項目しかないグループ',
      expected: '',
      params: [groupOf([textField('射程', '近')]), '命中'],
    },
    // 「名前を書かれたまま比べて同じ」を前後の空白で破る
    {
      name: '名前の前後に空白だけが違う項目しかないグループ',
      expected: '',
      params: [groupOf([textField(' 命中 ', '格闘')]), '命中'],
    },
    // 「値を 1 つ持つ項目」を破る
    {
      name: '名前が同じリソースと計算の項目しかないグループ',
      expected: '',
      params: [groupOf([RESOURCE_FIELD, CALC_FIELD]), '命中'],
    },
  ])('$name から名前「命中」で読む値は「$expected」（エラーケース）', ({ expected, params }) => {
    const actual = fieldValueOf(...params);
    expect(actual).toBe(expected);
  });

  it('同じ名前の項目が 2 つあれば最初の項目の値を返す', () => {
    const group = groupOf([textField('命中', '格闘'), FIELDS_BY_KIND.number]);
    expect(fieldValueOf(group, '命中')).toBe('格闘');
  });

  it('名前が同じリソースと計算の項目が前にあっても値を 1 つ持つ項目の値を返す', () => {
    expect(fieldValueOf(groupOf([RESOURCE_FIELD, CALC_FIELD, textField('命中', '格闘')]), '命中')).toBe('格闘');
  });
});
