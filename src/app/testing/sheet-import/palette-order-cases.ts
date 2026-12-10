/**
 * パレットの見出しの並びのテスト一式。
 *
 * どのゲームのコマの中身の組み立ても同じに答える、パレットの見出しと見出しの中の見出しの並びのテストを、
 * ゲームごとの違いを受けて作る。名前は組み立てが作ったパレットの見出しをパレットの文にしてから上から読み、
 * どれが見出しの名前かはパレットの見出しから取る。
 */
import { paletteTextOf } from '@axe/domain/character/import/imported-palette-blocks';
import type { PaletteOrder } from '@axe/domain/character/import/sheet-import-palette-order';
import type { GamePieceContents } from '@axe/domain/character/import/sheet-import-piece-contents';
import { paletteHeadingsOf } from '@axe/testing/sheet-import/palette-block-texts';

/** 1 つのゲームの組み立てとその並びの設定とテストに使うキャラクター */
export interface PaletteOrderSubject<Character> {
  /** ゲームの名前 */
  readonly game: string;
  /** そのゲームの並びの設定 */
  readonly order: PaletteOrder;
  /** キャラクターからゲームのコマの中身を作る */
  readonly contentsOf: (character: Character) => GamePieceContents;
  /** 全部の見出しを作り設定に書いた見出しの中の見出しも全部作るキャラクター */
  readonly fullCharacter: () => Character;
  /** 作らない見出しのあるキャラクター */
  readonly sparseCharacter: () => Character;
  /** 作らない見出しの名前 */
  readonly absentBlocks: readonly string[];
}

/** パレットの見出しの上から並んだ名前 */
export interface PaletteNames {
  /** 見出しの名前 */
  readonly paletteBlocks: readonly string[];
  /** 見出しの名前ごとの見出しの中の見出しの名前 */
  readonly paletteGroups: Readonly<Record<string, readonly string[]>>;
}

/**
 * コマの中身のパレットの見出しと見出しの中の見出しの名前を、パレットの文から上から取り出す。
 * パレットの見出しの名前に当たる見出しの行を見出しとし、ほかの見出しの行はすぐ上の見出しの中の見出しとする。
 * 最初の見出しより前の見出しの行は、空の名前の見出しの中の見出しとする。
 *
 * @param contents ゲームのコマの中身
 * @returns 上から並んだ名前
 */
export function paletteNamesOf(contents: GamePieceContents): PaletteNames {
  const blockHeadings = contents.paletteHeadings.map((block) => block.heading);
  const paletteBlocks: string[] = [];
  const paletteGroups = new Map<string, string[]>();
  let groups: string[] = [];
  paletteGroups.set('', groups);
  // 行の中に直に書いた見出しの行も数えるため、パレットの文にしてから読む
  for (const heading of paletteHeadingsOf(paletteTextOf(contents.paletteHeadings))) {
    if (blockHeadings.includes(heading)) {
      paletteBlocks.push(heading);
      groups = [];
      paletteGroups.set(heading, groups);
    } else {
      groups.push(heading);
    }
  }
  return {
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
 * パレットの見出しの並びの設定のテスト一式を作る。
 *
 * @param subject ゲームの組み立てとその並びの設定とテストに使うキャラクター
 */
export function describePaletteOrder<Character>(subject: PaletteOrderSubject<Character>): void {
  const { game, order } = subject;
  const namesOf = (character: Character): PaletteNames => paletteNamesOf(subject.contentsOf(character));
  const expectOrdered = (names: PaletteNames) => {
    expect(names.paletteBlocks).toEqual(order.paletteBlocks);
    expect(names.paletteGroups).toEqual(expect.objectContaining(order.paletteGroups));
  };

  describe(`パレットの見出しの並びの設定（${game}、共通の仕様書「取り込んだコマのチャットパレット」）`, () => {
    it('全部を作るキャラクターの見出しと見出しの中の見出しは設定とちょうど同じ並び（書き漏らしと余分な名前と重なった名前がない）', () => {
      expectOrdered(namesOf(subject.fullCharacter()));
    });

    it('設定に見出しの中の見出しの並びのない見出しは見出しの中の見出しを 1 つまでしか作らない', () => {
      // 見出しの中の見出しはパレットの文から数え、見出しの行の中に直に書いた見出しの行も数に入れる
      for (const [block, groups] of Object.entries(namesOf(subject.fullCharacter()).paletteGroups)) {
        if (Object.hasOwn(order.paletteGroups, block)) continue;
        expect(groups.length, block).toBeLessThanOrEqual(1);
      }
    });

    it('設定に書いた見出しの中の見出しの並びはどれも 2 つ以上の名前を持つ', () => {
      for (const [block, list] of Object.entries(order.paletteGroups)) {
        expect(list.length, block).toBeGreaterThanOrEqual(2);
      }
    });

    it('設定を逆にするとその順に並べる（見出しと見出しの中の見出しの並びを逆にして確かめた後に元に戻す）', () => {
      // 組み立てが読む並びの設定そのものを書き換え、作った順と設定の順がたまたま同じでも、設定を使っているかを見分ける
      withReversed([order.paletteBlocks, ...Object.values(order.paletteGroups)], () =>
        expectOrdered(namesOf(subject.fullCharacter()))
      );
    });

    it('作らなかった見出しは飛ばしほかは設定の順', () => {
      const names = namesOf(subject.sparseCharacter());
      expect(names.paletteBlocks).toEqual(order.paletteBlocks.filter((name) => !subject.absentBlocks.includes(name)));
    });
  });
}
