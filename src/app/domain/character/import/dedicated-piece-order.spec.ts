// コマの中身の並びの設定の単体テスト。
// 欄、欄の中の見出し、パレットの見出しのかたまり、かたまりの中の見出しを、並びの設定の名前の順に並べて、コマの中身にする処理を確かめる。
import { orderedPieceContentsOf, PieceOrder } from '@axe/domain/character/import/dedicated-piece-order';
import { ImportedSection } from '@axe/domain/character/import/imported-character';
import { UnorderedPieceContents } from '@axe/domain/character/import/unordered-piece-contents';

/**
 * 中身のない欄を作る。
 *
 * @param label 欄の名前
 * @param groups 欄の中の見出しの名前
 * @returns 欄
 */
const section = (label: string, groups: readonly string[] = []): ImportedSection => ({
  label,
  groups: groups.map((group) => ({ label: group, fields: [] })),
});

/** 欄と見出しのかたまりが 2 つずつで、中の見出しを持つ欄とかたまりが 1 つずつの、並べる前のコマの中身 */
const UNORDERED: UnorderedPieceContents = {
  name: '架空のキャラクター',
  color: '#336699',
  dicebot: 'DiceBot',
  sections: [section('リソース'), section('能力値', ['環境値', '天分値', '自由'])],
  paletteBlocks: [
    { heading: '判定', lines: ['2D6 判定'] },
    {
      heading: '受動判定',
      lines: ['1D6 受動判定'],
      groups: [
        { heading: '【回避】', lines: ['回避'] },
        { heading: '【防御】', lines: ['防御'] },
        { heading: '【自由】', lines: ['自由'] },
      ],
    },
  ],
};

describe('取り込んだコマの中身の並びの設定（共通の仕様書「取り込んだコマの中身の並びの設定」）', () => {
  it('欄、欄の中の見出し、見出しのかたまり、かたまりの中の見出しを、それぞれの名前で、並びの設定の順に並べ、パレットの文にする。設定にない中の見出しは後ろに元の順', () => {
    const order: PieceOrder = {
      sections: ['能力値', 'リソース'],
      sectionGroups: { 能力値: ['天分値', '環境値'] },
      paletteBlocks: ['受動判定', '判定'],
      paletteGroups: { 受動判定: ['【防御】', '【回避】'] },
    };
    const contents = orderedPieceContentsOf(UNORDERED, order);
    expect(contents.sections.map((one) => one.label)).toEqual(['能力値', 'リソース']);
    expect(contents.sections[0].groups.map((group) => group.label)).toEqual(['天分値', '環境値', '自由']);
    expect(contents.commands).toBe(
      '//--- 受動判定\n1D6 受動判定\n//--- 【防御】\n防御\n\n//--- 【回避】\n回避\n\n//--- 【自由】\n自由\n\n//--- 判定\n2D6 判定'
    );
  });

  it('並びの設定を逆にすると、逆の順に並べる', () => {
    const order: PieceOrder = {
      sections: ['リソース', '能力値'],
      sectionGroups: { 能力値: ['環境値', '天分値'] },
      paletteBlocks: ['判定', '受動判定'],
      paletteGroups: { 受動判定: ['【回避】', '【防御】'] },
    };
    const contents = orderedPieceContentsOf(UNORDERED, order);
    expect(contents.sections.map((one) => one.label)).toEqual(['リソース', '能力値']);
    expect(contents.sections[1].groups.map((group) => group.label)).toEqual(['環境値', '天分値', '自由']);
    expect(contents.commands).toBe(
      '//--- 判定\n2D6 判定\n\n//--- 受動判定\n1D6 受動判定\n//--- 【回避】\n回避\n\n//--- 【防御】\n防御\n\n//--- 【自由】\n自由'
    );
  });

  it('欄の中の見出しの中の見出しは、並べ替えずに、作った順のまま', () => {
    const vehicle = {
      label: '車',
      fields: [],
      groups: ['基本', '荷物'].map((name) => ({ label: name, fields: [] })),
    };
    const order: PieceOrder = {
      sections: [],
      sectionGroups: { 乗物: ['車'], 車: ['荷物', '基本'] },
      paletteBlocks: [],
      paletteGroups: {},
    };
    const contents = orderedPieceContentsOf({ ...UNORDERED, sections: [{ label: '乗物', groups: [vehicle] }] }, order);
    expect(contents.sections[0].groups[0].groups?.map((group) => group.label)).toEqual(['基本', '荷物']);
  });

  it.each(['constructor', 'toString', 'hasOwnProperty', '__proto__'])(
    '欄やかたまりの名前が、並びの設定に書いていない「%s」でも、中の見出しは作った順のまま',
    (name) => {
      const order: PieceOrder = { sections: [], sectionGroups: {}, paletteBlocks: [], paletteGroups: {} };
      const contents = orderedPieceContentsOf(
        {
          ...UNORDERED,
          sections: [section(name, ['B', 'A'])],
          paletteBlocks: [
            {
              heading: name,
              lines: [],
              groups: [
                { heading: 'B', lines: ['b'] },
                { heading: 'A', lines: ['a'] },
              ],
            },
          ],
        },
        order
      );
      expect(contents.sections[0].groups.map((group) => group.label)).toEqual(['B', 'A']);
      expect(contents.commands).toBe(`//--- ${name}\n//--- B\nb\n\n//--- A\na`);
    }
  );

  it('コマの名前、発言の色、ダイスボットは、そのまま', () => {
    const contents = orderedPieceContentsOf(UNORDERED, {
      sections: [],
      sectionGroups: {},
      paletteBlocks: [],
      paletteGroups: {},
    });
    expect([contents.name, contents.color, contents.dicebot]).toEqual(['架空のキャラクター', '#336699', 'DiceBot']);
  });
});
