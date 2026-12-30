import { enclosed, filledTextOf, labeled } from '@axe/domain/character/import/sheet-import-filled-text';

describe('空の値を省いてつないだ文（仕様書「シートの取り込みの仕様書」）', () => {
  it('空でない値だけを区切りでつなぐ。空白だけの値は空とみなさない', () => {
    expect(filledTextOf(['', 'a', '', ' ', 'b', ''], '・')).toBe('a・ ・b');
    expect(filledTextOf(['', ''], '・')).toBe('');
  });

  it('値に付く名前と記号は、空の値と一緒に省く', () => {
    expect([enclosed('（', '格闘', '）'), enclosed('射程:', '近'), enclosed('（', '', '）')]).toEqual([
      '（格闘）',
      '射程:近',
      '',
    ]);
    expect([labeled('重量', '3'), labeled('重量', '')]).toEqual(['[重量:3]', '']);
  });
});
