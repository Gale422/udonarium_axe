/** サタスペの持ち物と、持ち物を置く枠のテスト */
import {
  belongingsOf,
  satasupeSlotsOf,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-belongings';

/**
 * 名称と保管のほかが空の武器を作る。
 * @param name 名称
 * @param storage 保管
 * @returns 武器
 */
const weapon = (name: string, storage = '') => ({ name, storage, accuracy: '', damage: '', range: '', notes: '' });
/**
 * 一般装備を作る。
 * @param name 名称
 * @param storage 保管
 * @returns 一般装備
 */
const outfit = (name: string, storage = '') => ({ name, storage });
/**
 * 名称と荷物のほかが空の乗物を作る。
 * @param name 名称
 * @param burden 荷物
 * @returns 乗物
 */
const vehicle = (name: string, burden = '0') => ({ name, burden, speed: '', frame: '', notes: '' });

describe('持ち物の枠（サタスペの仕様書「持ち物の枠」「名称の改行と番号」）', () => {
  it('名称のある行だけを持ち物にし、名称の改行を半角の空白にする', () => {
    const rows = [outfit('銃\r\nの\n箱\r大'), outfit(''), outfit('服')];
    expect(belongingsOf(rows)).toEqual([outfit('銃 の 箱 大'), outfit('服')]);
  });

  it('保管で決まる置き場所に、武器、一般装備、乗物、空の枠の順に並べる', () => {
    expect(
      satasupeSlotsOf(
        [weapon('銃'), weapon('刀', '乗物'), weapon('弓', 'アジト'), weapon('槍', '背中')],
        [outfit('服'), outfit('箱', '乗物'), outfit('金庫', 'アジト')],
        [vehicle('車', '3'), vehicle('船', '1')],
        '6'
      )
    ).toEqual({
      worn: ['銃', '槍', '服', '車', '船', ''],
      cargo: [['刀', '箱', ''], ['']],
      hideout: ['弓', '金庫', '', '', '', '', '', '', '', ''],
    });
  });

  it('乗物がなければ、保管が「乗物」の持ち物を「身に着けている」に置く', () => {
    const { worn, cargo } = satasupeSlotsOf([weapon('刀', '乗物')], [outfit('服')], [], '0');
    expect([worn, cargo]).toEqual([['刀', '服'], []]);
  });

  it.each([
    ['3', 3],
    ['2', 2],
    ['1', 2],
    ['', 2],
    ['-3', 2],
    ['3.5', 2],
    ['三', 2],
  ])('持ち物が 2 つで上限が「%s」なら、枠は %i つ', (limit, count) => {
    expect(satasupeSlotsOf([weapon('銃'), weapon('刀')], [], [], limit).worn).toHaveLength(count);
  });
});
