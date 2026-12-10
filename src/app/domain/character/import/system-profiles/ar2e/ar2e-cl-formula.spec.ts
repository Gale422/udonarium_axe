// アリアンロッド2E の CL の式のつなぎ方の単体テスト。
// 装備の表のうち項目ごとに決まった列と行の「CL」を含む欄を、行の順に式に直して項目の合計の後ろにつなぐ処理を確かめる。
import { ar2eClFormulaOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-cl-formula';
import { ar2eEquipment } from '@axe/testing/ar2e/ar2e-character-fixtures';

/** CL の式の組。名前と、期待値と、CL の式のつなぎ方へ渡す引数の並び */
interface ClFormulaCase {
  readonly name: string;
  readonly expected: string | null;
  readonly params: Parameters<typeof ar2eClFormulaOf>;
}

/**
 * 24 の欄のどれにも「CL」を書いた装備の表。欄の値は「CL+」の後ろに 2 桁の数を書く。
 * 十の位は列（1 は攻撃力、2 は物理防御、3 は魔法防御）で、一の位は仕様書の行の順（1 は右手、8 は他）
 */
const EVERY_CELL_WITH_CL = ar2eEquipment({
  right: { attack: 'CL+11', physicalDefense: 'CL+21', magicalDefense: 'CL+31' },
  left: { attack: 'CL+12', physicalDefense: 'CL+22', magicalDefense: 'CL+32' },
  head: { attack: 'CL+13', physicalDefense: 'CL+23', magicalDefense: 'CL+33' },
  body: { attack: 'CL+14', physicalDefense: 'CL+24', magicalDefense: 'CL+34' },
  support: { attack: 'CL+15', physicalDefense: 'CL+25', magicalDefense: 'CL+35' },
  accessory: { attack: 'CL+16', physicalDefense: 'CL+26', magicalDefense: 'CL+36' },
  skill: { attack: 'CL+17', physicalDefense: 'CL+27', magicalDefense: 'CL+37' },
  other: { attack: 'CL+18', physicalDefense: 'CL+28', magicalDefense: 'CL+38' },
});

/** 24 の欄のどれにも「CL」を書いた装備の表と同じ欄を、行の識別子を仕様書の行の逆の順に書いた装備の表 */
const EVERY_CELL_WITH_CL_REVERSED: typeof EVERY_CELL_WITH_CL = {
  other: EVERY_CELL_WITH_CL.other,
  skill: EVERY_CELL_WITH_CL.skill,
  accessory: EVERY_CELL_WITH_CL.accessory,
  support: EVERY_CELL_WITH_CL.support,
  body: EVERY_CELL_WITH_CL.body,
  head: EVERY_CELL_WITH_CL.head,
  left: EVERY_CELL_WITH_CL.left,
  right: EVERY_CELL_WITH_CL.right,
};

/** 仕様書の表の行ごとに、24 の欄のどれにも「CL」を書いた装備の表から項目の値を作る組（仕様書の表の順） */
const TARGET_CASES: ClFormulaCase[] = [
  {
    name: '右手攻撃力',
    expected: '10+{CL}+11+{CL}+13+{CL}+14+{CL}+15+{CL}+16+{CL}+17+{CL}+18',
    params: ['10', EVERY_CELL_WITH_CL, 'rightAttack'],
  },
  {
    name: '左手攻撃力',
    expected: '10+{CL}+12+{CL}+13+{CL}+14+{CL}+15+{CL}+16+{CL}+17+{CL}+18',
    params: ['10', EVERY_CELL_WITH_CL, 'leftAttack'],
  },
  {
    name: '攻撃力',
    expected: '10+{CL}+11+{CL}+12+{CL}+13+{CL}+14+{CL}+15+{CL}+16+{CL}+17+{CL}+18',
    params: ['10', EVERY_CELL_WITH_CL, 'attack'],
  },
  {
    name: '物理防御力',
    expected: '10+{CL}+21+{CL}+22+{CL}+23+{CL}+24+{CL}+25+{CL}+26+{CL}+27+{CL}+28',
    params: ['10', EVERY_CELL_WITH_CL, 'physicalDefense'],
  },
  {
    name: '魔法防御力',
    expected: '10+{CL}+31+{CL}+32+{CL}+33+{CL}+34+{CL}+35+{CL}+36+{CL}+37+{CL}+38',
    params: ['10', EVERY_CELL_WITH_CL, 'magicalDefense'],
  },
];

/**
 * 右手の攻撃力の欄だけに値を書いた装備の表を作る。
 *
 * @param cell 右手の攻撃力の欄の値
 * @returns 装備の表
 */
const rightAttackOnly = (cell: string) => ar2eEquipment({ right: { attack: cell } });

describe('キャラクター保管所の「CL」を含む装備の値（アリアンロッド2E の仕様書「キャラクター保管所の「CL」を含む装備の値」）', () => {
  it('当てる項目は仕様書の表の 5 つの項目を表の順に並べたもの', () => {
    expect(TARGET_CASES.map(({ params }) => params[2])).toEqual([
      'rightAttack',
      'leftAttack',
      'attack',
      'physicalDefense',
      'magicalDefense',
    ]);
  });

  it.each<ClFormulaCase>(TARGET_CASES)(
    '$name は、仕様書の表の列と行の「CL」を含む欄を行の順に合計の後ろにつなぐ（代表的な値）',
    ({ expected, params }) => {
      const actual = ar2eClFormulaOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<ClFormulaCase>([
    {
      name: '仕様書の例の、合計が「20」で右手の欄が「CL+8」で他の欄が「CL+20」の右手攻撃力',
      expected: '20+{CL}+8+{CL}+20',
      params: ['20', ar2eEquipment({ right: { attack: 'CL+8' }, other: { attack: 'CL+20' } }), 'rightAttack'],
    },
    {
      name: '欄が「2×CL÷3」の攻撃力',
      expected: '10+2*{CL}/3',
      params: ['10', rightAttackOnly('2×CL÷3'), 'attack'],
    },
  ])('$name の値は $expected（代表的な値）', ({ expected, params }) => {
    const actual = ar2eClFormulaOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<ClFormulaCase>([
    { name: '欄が「CL」だけの攻撃力', expected: '10+{CL}', params: ['10', rightAttackOnly('CL'), 'attack'] },
    { name: '合計が「0」の攻撃力', expected: '0+{CL}', params: ['0', rightAttackOnly('CL'), 'attack'] },
  ])('$name の値は $expected（境界値）', ({ expected, params }) => {
    const actual = ar2eClFormulaOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<ClFormulaCase>([
    { name: '欄が「{CL}」の攻撃力', expected: '10+{CL}', params: ['10', rightAttackOnly('{CL}'), 'attack'] },
    {
      name: '欄が「{CL}+CL」の攻撃力',
      expected: '10+{CL}+{CL}',
      params: ['10', rightAttackOnly('{CL}+CL'), 'attack'],
    },
    { name: '欄が「CL×2」の攻撃力', expected: '10+{CL}*2', params: ['10', rightAttackOnly('CL×2'), 'attack'] },
    { name: '欄が「CL÷2」の攻撃力', expected: '10+{CL}/2', params: ['10', rightAttackOnly('CL÷2'), 'attack'] },
    { name: '欄が「CLCL」の攻撃力', expected: '10+{CL}{CL}', params: ['10', rightAttackOnly('CLCL'), 'attack'] },
  ])(
    '$name の値は、「{CL}」の中にない「CL」を「{CL}」にし、「÷」を「/」に「×」を「*」にした $expected（特殊ケース）',
    ({ expected, params }) => {
      const actual = ar2eClFormulaOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<ClFormulaCase>([
    {
      name: '「CL」を含む欄と含まない欄のある攻撃力',
      expected: '10+{CL}+8',
      params: [
        '10',
        ar2eEquipment({
          right: { attack: 'CL+8' },
          head: { attack: '8' },
          body: { attack: 'cl' },
          support: { attack: 'Cl' },
          accessory: { attack: '×2' },
        }),
        'attack',
      ],
    },
    {
      name: '行の識別子を仕様書の行の逆の順に書いた装備の表の攻撃力',
      expected: '10+{CL}+11+{CL}+12+{CL}+13+{CL}+14+{CL}+15+{CL}+16+{CL}+17+{CL}+18',
      params: ['10', EVERY_CELL_WITH_CL_REVERSED, 'attack'],
    },
    { name: '合計が「+3」の攻撃力', expected: '+3+{CL}', params: ['+3', rightAttackOnly('CL'), 'attack'] },
  ])(
    '$name の値は、「CL」を含む欄だけを仕様書の行の順につなぎ、合計を書かれたまま先頭に置いた $expected（間違えやすいケース）',
    ({ expected, params }) => {
      const actual = ar2eClFormulaOf(...params);
      expect(actual).toBe(expected);
    }
  );

  it.each<ClFormulaCase>([
    // 「値に「CL」を含む」を破る（数だけ）
    { name: '欄が「8」だけの攻撃力', expected: null, params: ['10', rightAttackOnly('8'), 'attack'] },
    // 「値に「CL」を含む」を破る（小文字）
    { name: '欄が「cl」だけの攻撃力', expected: null, params: ['10', rightAttackOnly('cl'), 'attack'] },
    // 「値に「CL」を含む」を破る（大文字と小文字）
    { name: '欄が「Cl」だけの攻撃力', expected: null, params: ['10', rightAttackOnly('Cl'), 'attack'] },
    // 「値に「CL」を含む」を破る（式の記号だけ）
    { name: '欄が「×2」だけの攻撃力', expected: null, params: ['10', rightAttackOnly('×2'), 'attack'] },
    // 「項目の列」を破る
    {
      name: '攻撃力の列だけに「CL」のある物理防御力',
      expected: null,
      params: ['10', rightAttackOnly('CL'), 'physicalDefense'],
    },
    // 「項目の行」を破る
    {
      name: '左手の行だけに「CL」のある右手攻撃力',
      expected: null,
      params: ['10', ar2eEquipment({ left: { attack: 'CL' } }), 'rightAttack'],
    },
    // 「「CL」を含む欄がある」を破る（どの欄も空）
    { name: 'どの欄も空の攻撃力', expected: null, params: ['10', ar2eEquipment(), 'attack'] },
    // 「合計が 10 進の数」を破る（空の文字）
    { name: '合計が空の文字の攻撃力', expected: null, params: ['', EVERY_CELL_WITH_CL, 'attack'] },
    // 「合計が 10 進の数」を破る（数でない文字）
    { name: '合計が「試し」の攻撃力', expected: null, params: ['試し', EVERY_CELL_WITH_CL, 'attack'] },
  ])('定義の外の $name の値は、つながずに $expected（エラーケース）', ({ expected, params }) => {
    const actual = ar2eClFormulaOf(...params);
    expect(actual).toBe(expected);
  });
});
