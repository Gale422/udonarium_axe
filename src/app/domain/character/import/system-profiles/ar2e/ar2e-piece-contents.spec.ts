// アリアンロッド2E のコマの中身の組み立ての単体テスト。
// 欄とパレットの見出しのかたまりと、それぞれの中の見出し（スキルのタイミングの見出しも）が、アリアンロッド2E の並びの設定の順に並ぶことを確かめる。
import { AR2E_NONE_MARKS, AR2E_TIMINGS } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-catalog';
import { Ar2eCharacter } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { AR2E_SKILL_BLOCK_HEADING } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-palette';
import {
  ar2ePieceContentsOf,
  ar2eUnorderedPieceContentsOf,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-piece-contents';
import { AR2E_PIECE_ORDER } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-piece-order';
import { SKILL_SECTION_NAME } from '@axe/domain/character/import/system-profiles/ar2e/reference-names';
import { describePieceOrder, pieceNamesOf } from '@axe/testing/sheet-import/piece-order-cases';
import {
  ar2eCharacterOf,
  SheetRow,
  sheetWith,
  withRows,
  withSkills,
} from '@axe/testing/ytsheet-ar2e/ytsheet-ar2e-fixtures';

/** 欄のスキルの中の見出しの、並びの設定 */
const SECTION_SKILL_HEADINGS = AR2E_PIECE_ORDER.sectionGroups[SKILL_SECTION_NAME];

/** パレットのスキルの見出しのかたまりの中の見出しの、並びの設定 */
const PALETTE_SKILL_HEADINGS = AR2E_PIECE_ORDER.paletteGroups[AR2E_SKILL_BLOCK_HEADING];

/**
 * 決まった中の見出しを全部作るスキル。並びの設定と違う順になるよう、決まったタイミングを一覧の逆順に置き、
 * その後に、メイキングだけ（不明）と、「なし」の書き方を置く
 */
const ALL_FIXED_TIMING_SKILLS: SheetRow[] = [
  ...[...AR2E_TIMINGS].reverse().map((timing, index) => ({ Name: `技${index}`, Timing: timing })),
  { Name: '取得の技', Timing: 'メイキング' },
  ...[...AR2E_NONE_MARKS].map((mark, index) => ({ Name: `なしの技${index}`, Timing: mark })),
];

/** 並びの設定にない、書かれたままのタイミングのスキル */
const FREE_TIMING_SKILL: SheetRow = { Name: '自由の技', Timing: '自由' };

/**
 * 架空のシートのスキルを変え、誓約とコネクションを足して、全部の欄と見出しのかたまりを作るキャラクターを作る。
 *
 * @param skills スキルの行（1 番から順に）
 * @returns アリアンロッド2E のキャラクター
 */
const characterWith = (...skills: SheetRow[]): Ar2eCharacter =>
  ar2eCharacterOf(
    sheetWith(
      withSkills(...skills),
      withRows('geis', 'geisNum', [{ Name: '清貧', Cost: '5' }]),
      withRows('connection', 'connectionNum', [{ Name: 'ミナ' }])
    )
  );

/**
 * スキルの行から、欄のスキルの中の見出しの名前と、パレットのスキルの見出しのかたまりの中の見出しの名前を、上から取り出す。
 *
 * @param skills スキルの行（1 番から順に）
 * @returns 欄とパレットの、スキルのタイミングの見出しの名前
 */
const skillHeadingsOf = (...skills: SheetRow[]) => {
  const names = pieceNamesOf(ar2ePieceContentsOf(characterWith(...skills)), AR2E_PIECE_ORDER.paletteBlocks);
  return {
    section: names.sectionGroups[SKILL_SECTION_NAME] ?? [],
    palette: names.paletteGroups[AR2E_SKILL_BLOCK_HEADING] ?? [],
  };
};

describePieceOrder({
  game: 'アリアンロッド2E',
  order: AR2E_PIECE_ORDER,
  unorderedContentsOf: ar2eUnorderedPieceContentsOf,
  contentsOf: ar2ePieceContentsOf,
  fullCharacter: () => characterWith(...ALL_FIXED_TIMING_SKILLS),
  sparseCharacter: () => ar2eCharacterOf(sheetWith(withSkills())),
  absentSections: [SKILL_SECTION_NAME, '誓約', 'コネクション'],
  absentBlocks: [AR2E_SKILL_BLOCK_HEADING],
  rowGroupSections: ['誓約', 'コネクション'],
});

describe('アリアンロッド2E のスキルのタイミングの見出し', () => {
  it('欄のスキルの中の見出しと、パレットのスキルの見出しのかたまりの中の見出しは、同じ名前（パレットでは【】で囲む）', () => {
    const headings = skillHeadingsOf(...ALL_FIXED_TIMING_SKILLS, FREE_TIMING_SKILL);
    expect([...headings.palette].sort()).toEqual(headings.section.map((name) => `【${name}】`).sort());
  });

  it('並びの設定にない、書かれたままのタイミングの見出しは、欄でもパレットでも、設定の名前の見出しの後に、出てきた順で並ぶ', () => {
    const headings = skillHeadingsOf(FREE_TIMING_SKILL, ...ALL_FIXED_TIMING_SKILLS, {
      Name: '別の技',
      Timing: '別の書き方',
    });
    expect(headings.section).toEqual([...SECTION_SKILL_HEADINGS, '自由', '別の書き方']);
    expect(headings.palette).toEqual([...PALETTE_SKILL_HEADINGS, '【自由】', '【別の書き方】']);
  });

  it('作らなかった見出しは飛ばす。書かれたままのタイミングも、直した名前が決まった中の見出しの名前と同じなら、その見出しにまとまり、設定の位置に並ぶ', () => {
    const merged = ['DRの直前', '不明', '―'];
    const headings = skillHeadingsOf(
      FREE_TIMING_SKILL,
      { Name: 'なしの技', Timing: '―' },
      { Name: '書いた不明の技', Timing: '不明' },
      { Name: '全角の技', Timing: 'ＤＲの直前' }
    );
    const mergedInPalette = merged.map((name) => `【${name}】`);
    expect(headings.section).toEqual([...SECTION_SKILL_HEADINGS.filter((name) => merged.includes(name)), '自由']);
    expect(headings.palette).toEqual([
      ...PALETTE_SKILL_HEADINGS.filter((name) => mergedInPalette.includes(name)),
      '【自由】',
    ]);
  });
});
