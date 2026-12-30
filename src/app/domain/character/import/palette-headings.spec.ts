import { headingsPerTargetOf, paletteTextOf } from '@axe/domain/character/import/palette-headings';
import { paletteRowsOf } from '@axe/domain/chat/palette-rows';

describe('パレットの見出し（仕様書「取り込んだコマのチャットパレット」）', () => {
  const TEXT = paletteTextOf([
    { name: '判定', lines: ['2D6 判定', '', '2D6 目標値'] },
    {
      name: '技',
      lines: ['2D6 構え'],
      subheadings: [
        { name: '【開始】', lines: ['技1', '技2'] },
        { name: '【終了】', lines: ['技3'] },
      ],
    },
    { name: '表', lines: [], subheadings: [] },
  ]);

  it('見出しの行の下に行と小見出しを並べ、見出しの間と小見出しの間を空の行で区切る', () => {
    expect(TEXT.split('\n')).toEqual([
      '◆判定',
      '2D6 判定',
      '',
      '2D6 目標値',
      '',
      '◆技',
      '2D6 構え',
      '■【開始】',
      '技1',
      '技2',
      '',
      '■【終了】',
      '技3',
      '',
      '◆表',
    ]);
  });

  it('アックスのパレットは、小見出しを、その見出しの下の見出しと読む', () => {
    const headings = paletteRowsOf(TEXT.split('\n')).filter((row) => row.kind === 'heading');
    expect(headings.map((row) => [row.headingName?.trim(), row.parent?.headingName?.trim()])).toEqual([
      ['判定', undefined],
      ['技', undefined],
      ['【開始】', '技'],
      ['【終了】', '技'],
      ['表', undefined],
    ]);
  });

  it('目標値を使う人が決める見出しと、チャットから取る見出しを作る', () => {
    expect(headingsPerTargetOf('受動判定', (compared, amount) => [`2D6>=${compared}`, `:HP-(${amount}-1)`])).toEqual([
      { name: '受動判定', lines: ['2D6>=?', ':HP-(-1)'] },
      { name: '受動判定（目標値）', lines: ['2D6>={目標値}', ':HP-({目標値}-1)'] },
    ]);
  });
});
