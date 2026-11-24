/**
 * 専用の取り込みのコマの中身の並びの設定のテスト一式。
 *
 * どのゲームの組み立ても同じに答える、欄と、欄の中の見出しと、パレットの見出しのかたまりと、かたまりの中の見出しの
 * 並びのテストを、ゲームごとの違いを受けて作る。見出しのかたまりの見出しの名前は、並べる前のコマの中身から取る。
 */
import { DedicatedPieceContents } from '@axe/domain/character/import/dedicated-piece-contents';
import { PieceOrder } from '@axe/domain/character/import/dedicated-piece-order';
import { UnorderedPieceContents } from '@axe/domain/character/import/unordered-piece-contents';
import { paletteHeadingsOf } from '@axe/testing/sheet-import/palette-block-texts';

/** 1 つのゲームの組み立てと、その並びの設定と、テストに使うキャラクター */
export interface PieceOrderSubject<Character> {
  /** ゲームの名前 */
  readonly game: string;
  /** そのゲームの並びの設定 */
  readonly order: PieceOrder;
  /** キャラクターから、並べる前のコマの中身を作る */
  readonly unorderedContentsOf: (character: Character) => UnorderedPieceContents;
  /** キャラクターから、コマの中身を作る */
  readonly contentsOf: (character: Character) => DedicatedPieceContents;
  /**
   * 全部の欄と見出しのかたまりを作り、並びの設定に書く決まった中の見出しも全部作るキャラクター。
   * 並びの設定に書いた欄とかたまりの中には、決まった中の見出しだけを作る
   */
  readonly fullCharacter: () => Character;
  /** 作らない欄や見出しのかたまりのあるキャラクター */
  readonly sparseCharacter: () => Character;
  /** 作らない欄の名前 */
  readonly absentSections: readonly string[];
  /** 作らない見出しのかたまりの見出しの名前 */
  readonly absentBlocks: readonly string[];
  /** シートの行ごとに中の見出しを作る欄の名前 */
  readonly rowGroupSections: readonly string[];
}

/** コマの中身の、上から並んだ名前 */
export interface PieceNames {
  /** 欄の名前 */
  readonly sections: readonly string[];
  /** 欄の名前ごとの、欄の中の見出しの名前 */
  readonly sectionGroups: Readonly<Record<string, readonly string[]>>;
  /** パレットの見出しのかたまりの見出しの名前 */
  readonly paletteBlocks: readonly string[];
  /** パレットの見出しのかたまりの見出しの名前ごとの、かたまりの中の見出しの名前 */
  readonly paletteGroups: Readonly<Record<string, readonly string[]>>;
}

/**
 * コマの中身から、欄と、欄の中の見出しと、パレットの見出しのかたまりと、かたまりの中の見出しの名前を、上から取り出す。
 *
 * @param contents コマの中身
 * @param blockHeadings パレットの見出しのかたまりの見出しの名前。ほかの見出しは、すぐ上のかたまりの中の見出しとみなし、
 *   最初のかたまりより前の見出しは、空の名前のかたまりの中の見出しとみなす
 * @returns 上から並んだ名前
 */
export function pieceNamesOf(contents: DedicatedPieceContents, blockHeadings: readonly string[]): PieceNames {
  const paletteBlocks: string[] = [];
  const paletteGroups = new Map<string, string[]>();
  let groups: string[] = [];
  paletteGroups.set('', groups);
  for (const heading of paletteHeadingsOf(contents.commands)) {
    if (blockHeadings.includes(heading)) {
      paletteBlocks.push(heading);
      groups = [];
      paletteGroups.set(heading, groups);
    } else {
      groups.push(heading);
    }
  }
  return {
    sections: contents.sections.map((section) => section.label),
    sectionGroups: Object.fromEntries(
      contents.sections.map((section) => [section.label, section.groups.map((group) => group.label)])
    ),
    paletteBlocks,
    paletteGroups: Object.fromEntries(
      [...paletteGroups].filter(([heading, names]) => heading !== '' || names.length > 0)
    ),
  };
}

/**
 * 名前の並びを、その場で逆にして確かめを流し、流し終えたら（確かめが失敗しても）元の並びに戻す。
 *
 * @param lists 逆にする名前の並び
 * @param check 逆にしている間に流す確かめ
 */
function withReversed(lists: readonly (readonly string[])[], check: () => void): void {
  const reversed: string[][] = [];
  try {
    for (const list of lists as string[][]) {
      list.reverse();
      reversed.push(list);
    }
    check();
  } finally {
    for (const list of reversed) list.reverse();
  }
}

/**
 * 並びの設定のテスト一式を作る。
 *
 * @param subject ゲームの組み立てと、その並びの設定と、テストに使うキャラクター
 */
export function describePieceOrder<Character>(subject: PieceOrderSubject<Character>): void {
  const { game, order } = subject;
  const namesOf = (character: Character): PieceNames =>
    pieceNamesOf(
      subject.contentsOf(character),
      subject.unorderedContentsOf(character).paletteBlocks.map((block) => block.heading)
    );
  const expectOrdered = (names: PieceNames) => {
    expect(names.sections).toEqual(order.sections);
    expect(names.sectionGroups).toEqual(expect.objectContaining(order.sectionGroups));
    expect(names.paletteBlocks).toEqual(order.paletteBlocks);
    expect(names.paletteGroups).toEqual(expect.objectContaining(order.paletteGroups));
  };

  describe(`コマの中身の並びの設定（${game}、共通の仕様書「取り込んだコマの中身の並びの設定」）`, () => {
    it('全部を作るキャラクターの欄、パレットの見出しのかたまりと、それぞれの中の見出しは、並びの設定とちょうど同じ並び（書き漏らし、余分な名前、重なった名前がない）', () => {
      expectOrdered(namesOf(subject.fullCharacter()));
    });

    it('並びの設定に書いていない欄と見出しのかたまりは、決まった中の見出しを 1 つまでしか作らない（シートの行ごとに中の見出しを作る欄を除く）', () => {
      expect(order.sections).toEqual(expect.arrayContaining([...subject.rowGroupSections]));
      // かたまりの中の見出しは、パレットの文から数え、かたまりの行の中に直に書いた見出しの行も数に入れる
      const names = namesOf(subject.fullCharacter());
      for (const [section, groups] of Object.entries(names.sectionGroups)) {
        if (Object.hasOwn(order.sectionGroups, section) || subject.rowGroupSections.includes(section)) continue;
        expect(groups.length, section).toBeLessThanOrEqual(1);
      }
      for (const [block, groups] of Object.entries(names.paletteGroups)) {
        if (Object.hasOwn(order.paletteGroups, block)) continue;
        expect(groups.length, block).toBeLessThanOrEqual(1);
      }
    });

    it('並びの設定に書いた中の見出しの並びは、どれも 2 つ以上の名前を持ち、シートの行ごとに中の見出しを作る欄のものでない', () => {
      for (const [name, list] of [...Object.entries(order.sectionGroups), ...Object.entries(order.paletteGroups)]) {
        expect(list.length, name).toBeGreaterThanOrEqual(2);
      }
      for (const section of subject.rowGroupSections) {
        expect(Object.hasOwn(order.sectionGroups, section), section).toBe(false);
      }
    });

    it('並びの設定を書き換えると、その順に並べる（欄、パレットの見出しのかたまりと、それぞれの中の見出しの並びを逆にして確かめ、元に戻す）', () => {
      // 組み立てが読む並びの設定そのものを書き換え、作った順と設定の順がたまたま同じでも、設定を使っているかを見分ける
      const lists = [
        order.sections,
        order.paletteBlocks,
        ...Object.values(order.sectionGroups),
        ...Object.values(order.paletteGroups),
      ];
      withReversed(lists, () => expectOrdered(namesOf(subject.fullCharacter())));
    });

    it('作らなかったものは飛ばし、ほかは並びの設定の順', () => {
      const names = namesOf(subject.sparseCharacter());
      expect(names.sections).toEqual(order.sections.filter((name) => !subject.absentSections.includes(name)));
      expect(names.paletteBlocks).toEqual(order.paletteBlocks.filter((name) => !subject.absentBlocks.includes(name)));
    });
  });
}
