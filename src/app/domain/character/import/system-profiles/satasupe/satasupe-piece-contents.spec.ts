/** サタスペのコマの項目とパレットの行を、アックスの参照と計算と本物のダイスボットで確かめるテスト */
import { TestBed } from '@angular/core/testing';
import type { GameCharacter } from '@axe/domain/character/game-character';
import { satasupePieceContentsOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-piece-contents';
import { satasupeCharacter } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import {
  elementOf,
  fixedDice,
  lineStartingWith,
  paletteLinesOf,
  pieceOfContents,
  sendLine,
  unresolvedReferencesOf,
} from '@axe/testing/sheet-import/imported-piece';
import { type SheetChange, withValueAt } from '@axe/testing/sheet-import/sheet-changes';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';

/**
 * 架空のシートを変えて、コマを作る。
 * @param changes シートのデータを変える関数
 * @returns コマ
 */
const satasupePiece = (...changes: SheetChange[]) =>
  pieceOfContents(satasupePieceContentsOf(satasupeCharacter(...changes)));

/**
 * コマの肉体点と精神点の現在値を変える。
 * @param piece コマ
 * @param body 肉体点の現在値
 * @param mind 精神点の現在値
 */
function setPoints(piece: GameCharacter, body: number, mind: number): void {
  elementOf(piece, '肉体点').currentValue = body;
  elementOf(piece, '精神点').currentValue = mind;
}

/**
 * コマの肉体点と精神点とサイフの現在値を読む。
 * @param piece コマ
 * @returns 肉体点、精神点、サイフの順の現在値
 */
const pointsOf = (piece: GameCharacter) =>
  ['肉体点', '精神点', 'サイフ'].map((name) => Number(elementOf(piece, name).currentValue));

let piece: GameCharacter;

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [...TEST_PROVIDERS] });
  piece = satasupePiece();
});

describe('パレットの参照（サタスペの仕様書「チャットパレット」）', () => {
  it('パレットの参照は、変数の「重傷」のほかは、どれも 1 つの項目に当たる', () => {
    expect(new Set(unresolvedReferencesOf(piece))).toEqual(new Set(['重傷']));
  });
});

describe('ダイスを振る行（サタスペの仕様書「概要」「判定の見出し」「攻撃の見出し」「表の見出し」「変数の見出し」）', () => {
  it('リソース操作だけの行と変数の行のほかは、どの行も本物のダイスボットで結果が出る', async () => {
    const system = await fixedDice('Satasupe', 3);
    for (const line of paletteLinesOf(piece).filter((text) => !/^(:|\/\/)/.test(text))) {
      expect((await sendLine(piece, line, system)).roll, line).not.toBe('');
    }
  });

  it.each([
    [10, 10, '(3-0-0+0)R>=5[,1,13] 犯罪判定', '成功度3'],
    [6, 5, '(3-0-1+0)R>=5[,1,13] 犯罪判定', '成功度2'],
    [5, 6, '(3-1-0+0)R>=5[,1,13] 犯罪判定', '成功度2'],
    [0, 0, '(3-1-1+0)R>=5[,1,13] 犯罪判定', '成功度1'],
  ])('肉体点が %i で精神点が %i なら、犯罪判定は「%s」で振り、%s', async (body, mind, sent, result) => {
    setPoints(piece, body, mind);
    const answer = await sendLine(piece, lineStartingWith(piece, '({犯罪}'), await fixedDice('Satasupe', 3));
    expect(answer.sent).toBe(sent);
    expect(answer.roll).toMatch(new RegExp(`${result}$`));
  });

  it.each([
    ['SR{性業値}', 'SR11 性業値判定', '〔性業値〕11'],
    [
      '({攻撃力}{重傷}+0)R>={武器/架空のバット/命中}',
      '(12-0-0+0)R>=8[,1,13] ≪架空のバット≫命中判定（格闘）',
      '難易度8、ファンブル率1、必殺なし',
    ],
    [
      '({攻撃力}{重傷}+0)R>={武器/架空の拳銃/命中}[,{ファンブル率},{武器/架空の拳銃/必殺}]',
      '(12-0-0+0)R>=7[,1,12] ≪架空の拳銃≫命中判定（射撃・暗器、必殺12）',
      '成功度12',
    ],
    [
      '({攻撃力}{重傷}+0)R>={武器/架空の拳銃/命中}[,{ファンブル率},{武器/架空の拳銃/必殺}S]',
      '(12-0-0+0)R>=7[,1,12S] ≪架空の拳銃≫命中判定（射撃・暗器、必殺12）必殺で止める',
      '『必殺！』\n→ 成功度1',
    ],
    ['C({武器/架空のバット/ダメージ})', 'C(+13+1) ≪架空のバット≫ダメージ', '14'],
  ])('目がどれも 6 なら、「%s」の行は「%s」で振り、結果に「%s」が出る', async (start, sent, result) => {
    const answer = await sendLine(piece, lineStartingWith(piece, start), await fixedDice('Satasupe', 6));
    expect(answer.sent).toBe(sent);
    expect(answer.roll).toContain(result);
  });

  it('ダメージの行の C( の後ろに成功度を書き足すと、成功度を足す', async () => {
    const line = lineStartingWith(piece, 'C({武器/架空の拳銃/ダメージ})').replace('C(', 'C(2');
    expect((await sendLine(piece, line, await fixedDice('Satasupe', 3))).roll).toMatch(/7$/);
  });

  it('名称に改行のある同じ名前の武器も、番号を付けた名前の行で、それぞれの値を読む', async () => {
    const system = await fixedDice('Satasupe', 3);
    const rows = [
      { name: '試しの\n銃', aim: '7' },
      { name: '試しの\n銃', aim: '9' },
    ];
    const other = satasupePiece(withValueAt('weapons', rows));
    const sent = [];
    for (const line of paletteLinesOf(other).filter((text) => text.includes('≪試しの'))) {
      sent.push((await sendLine(other, line, system)).sent);
    }
    expect(sent).toEqual(['(12-0-0+0)R>=7[,1,13] ≪試しの 銃≫命中判定', '(12-0-0+0)R>=9[,1,13] ≪試しの 銃(2)≫命中判定']);
  });
});

describe('リソース操作（サタスペの仕様書「リソースのセクション」「リソース操作の見出し」）', () => {
  it.each([
    [':肉体点-LZ', '-LZ', '-3LZ', [10, 10], [7, 10, 2]],
    [':精神点-LZ', '-LZ', '-20LZ', [10, 10], [10, 0, 2]],
    [':サイフ-1LZ', '', '', [10, 10], [10, 10, 1]],
    [':精神点+({快適度}-0)LZ', '', '', [6, 0], [7, 10, 2]],
    [':精神点+({快適度}-0)LZ', '', '', [5, 0], [5, 10, 2]],
    [':精神点+({快適度}-0)LZ', '-0)', '-9)', [10, 0], [10, 5, 2]],
    [':精神点+1LZ', '', '', [10, 5], [10, 6, 2]],
    [':精神点+1LZ', '', '', [10, 10], [10, 10, 2]],
    [':精神点-1D6LZ', '', '', [10, 5], [10, 2, 2]],
    ['NPCT :精神点+1LZ', '', '', [10, 5], [10, 6, 2]],
  ])(
    '「%s」の行の「%s」を「%s」にして送ると、肉体点と精神点が %j のコマの肉体点と精神点とサイフは %j になる',
    async (start, written, edited, [body, mind], points) => {
      setPoints(piece, body, mind);
      const line = lineStartingWith(piece, start).replace(written, edited);
      await sendLine(piece, line, await fixedDice('Satasupe', 3));
      expect(pointsOf(piece)).toEqual(points);
    }
  );
});
