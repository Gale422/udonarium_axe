// 値を並べた文の単体テスト。
// 空でない値だけを、値に付けた名前と区切りと一緒に並べた文にする処理を確かめる。
import { FilledText, filledTextOf, FilledTextValue } from '@axe/domain/character/import/sheet-import-filled-text';

/**
 * 重量の値を作る。前に名前を後ろに区切りを付ける。
 *
 * @param value 値
 * @returns 名前と区切りを付けた値
 */
const weightOf = (value: string): FilledTextValue => ({ label: '[重量:', value, suffix: ']' });

describe('値を並べた文（共通の仕様書「シートの取り込みの仕様書」）', () => {
  it('空でない値を区切りでつなぎ、値の前に名前を後ろに区切りを付ける', () => {
    const text: FilledText = [
      {
        values: ['試しの剣', weightOf('3'), { label: '射程:', value: '近' }, { value: '2', suffix: '発' }],
        separator: ' ',
      },
    ];
    expect(filledTextOf(text)).toBe('試しの剣 [重量:3] 射程:近 2発');
  });

  it('空の値は名前と区切りごと省く', () => {
    expect(filledTextOf([{ values: ['試しの剣', weightOf('')], separator: ' ' }])).toBe('試しの剣');
  });

  it('区切りは残った値の間にだけ置く', () => {
    expect(filledTextOf([{ values: ['', 'a', '', 'b', ''], separator: '・' }])).toBe('a・b');
  });

  it('残る値のない行は作らない', () => {
    const text: FilledText = [{ values: ['a'] }, { values: ['', weightOf('')], separator: ' ' }, { values: ['b'] }];
    expect(filledTextOf(text)).toBe('a\nb');
  });

  it.each<[string, FilledText]>([
    ['行がない', []],
    ['値のない行だけ', [{ values: [] }]],
    ['空の値だけの行だけ', [{ values: ['', weightOf('')], separator: ' ' }, { values: [''] }]],
  ])('全部空なら空の文字（%s）', (_case, text) => {
    expect(filledTextOf(text)).toBe('');
  });

  it('空白だけの値は空とみなさない', () => {
    const text: FilledText = [{ values: [' ', { label: '[', value: '　', suffix: ']' }], separator: '/' }];
    expect(filledTextOf(text)).toBe(' /[　]');
  });

  it('区切りを渡さない行は値を区切りなしでつなぐ', () => {
    const text: FilledText = [
      {
        values: [
          { label: '≪', value: '試しの技', suffix: '≫' },
          { label: '[取得元:', value: '試し', suffix: ']' },
        ],
      },
    ];
    expect(filledTextOf(text)).toBe('≪試しの技≫[取得元:試し]');
  });

  it.each([
    ['格闘', '', '（格闘）'],
    ['', '必殺12', '（必殺12）'],
    ['格闘', '必殺12', '（格闘・必殺12）'],
    ['', '', ''],
  ])('入れ子の文は文字にしてから 1 つの値として扱う（%j と %j は %j）', (first, second, expected) => {
    const text: FilledText = [
      { values: [{ label: '（', value: [{ values: [first, second], separator: '・' }], suffix: '）' }] },
    ];
    expect(filledTextOf(text)).toBe(expected);
  });
});
