// パレットのかたまりの組み方の単体テスト。
// 見出しのかたまりをパレットの文にする処理と、比べる相手の 2 組の見出しのかたまりを確かめる。
// パレットの文は、アックスのパレットの読み分けに通して確かめる。
import { TARGET_NUMBER } from '@axe/domain/character/import/axe-notation';
import { comparedBlocksOf, paletteTextOf } from '@axe/domain/character/import/imported-palette-blocks';
import { paletteVariableSite } from '@axe/domain/chat/chat-palette';
import { paletteRowsOf } from '@axe/domain/chat/palette-rows';

describe('パレットの見出しのかたまりの並べ方（仕様書「取り込んだコマのチャットパレット」）', () => {
  it('かたまりごとに見出しの行の下に行を並べ、かたまりの間を空の行で区切る。かたまりの中の空の行は残す', () => {
    const text = paletteTextOf([
      { heading: '判定', lines: ['2D6 判定'] },
      { heading: 'バフ操作', lines: ['&a- 外す', '', 't&a- 対象から外す'] },
      { heading: '表', lines: [] },
    ]);
    expect(text).toBe('//--- 判定\n2D6 判定\n\n//--- バフ操作\n&a- 外す\n\nt&a- 対象から外す\n\n//--- 表');
  });

  it('中の見出しのかたまりは、行の下に、小見出しの行の下に行を並べた形で並べ、中の見出しのかたまりの間も空の行で区切る', () => {
    const text = paletteTextOf([
      {
        heading: 'スキル',
        lines: [],
        groups: [
          { heading: '【メジャー】', lines: ['技1', '技2'] },
          { heading: '【パッシブ】', lines: ['技3'] },
        ],
      },
      { heading: '表', lines: ['表1'], groups: [{ heading: '中', lines: ['表2'] }] },
      { heading: 'バフ操作', lines: ['&a- 外す'], groups: [] },
    ]);
    expect(text).toBe(
      '//--- スキル\n■【メジャー】\n技1\n技2\n\n■【パッシブ】\n技3\n\n//--- 表\n表1\n■中\n表2\n\n//--- バフ操作\n&a- 外す'
    );
  });

  it('かたまりがなければ、空の文', () => {
    expect(paletteTextOf([])).toBe('');
  });
});

describe('見出しの中の見出しの小見出し（仕様書「取り込んだコマのチャットパレット」）', () => {
  it('アックスは、中の見出しの行を、その見出しの小見出しと読み、見出しの行を、どの見出しの下にもない見出しと読む', () => {
    const text = paletteTextOf([
      { heading: '判定', lines: ['2D6 判定'] },
      {
        heading: '技',
        lines: ['2D6 構え'],
        groups: [
          { heading: '【開始】', lines: ['技1', '技2'] },
          { heading: '【終了】', lines: ['技3'] },
        ],
      },
      { heading: '表', lines: ['表1'] },
    ]);
    const headings = paletteRowsOf(text.split('\n')).filter((row) => row.kind === 'heading');
    expect(headings.map((row) => [row.headingName?.trim(), row.parent?.headingName?.trim()])).toEqual([
      ['判定', undefined],
      ['技', undefined],
      ['【開始】', '技'],
      ['【終了】', '技'],
      ['表', undefined],
    ]);
  });
});

describe('比べる相手の 2 組の見出しのかたまり（仕様書「比べる相手の 2 組の見出しのかたまり」）', () => {
  it('比べる値を ? にしたかたまり、{目標値} にしたかたまりの順に、題に比べる相手ごとの文字を付けた見出しで作る。相手の値は、? の組では空', () => {
    const blocks = comparedBlocksOf('受動判定', (comparison) => [
      `2D6+{回避}>=${comparison.value} 回避判定`,
      `:HP-(${comparison.amount}-{防御})LZ 適用`,
    ]);
    expect(blocks).toEqual([
      { heading: '受動判定', lines: ['2D6+{回避}>=? 回避判定', ':HP-(-{防御})LZ 適用'] },
      {
        heading: '受動判定（目標値）',
        lines: [`2D6+{回避}>=${TARGET_NUMBER} 回避判定`, ':HP-({目標値}-{防御})LZ 適用'],
      },
    ]);
  });

  it('見出しの行は、アックスのパレットの変数の行として読まれない', () => {
    const text = paletteTextOf(comparedBlocksOf('判定', () => []));
    for (const line of text.split('\n')) expect(paletteVariableSite(line), line).toBeNull();
  });
});
