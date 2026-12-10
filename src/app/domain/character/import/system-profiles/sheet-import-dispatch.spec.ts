// シートの取り込みの振り分けの単体テスト。
// 貼られたデータと取ってきたアドレスを、取り込みを試す関数に順に渡し、見分けた取り込みの中間の形を返す処理と、
// サイトのゲームの取り込みを試す関数の作り方を確かめる。
import { createEmptyImportedCharacter, ImportedCharacter } from '@axe/domain/character/import/imported-character';
import {
  firstSheetImportOf,
  parseSheetImport,
  SHEET_IMPORT_ATTEMPTS,
  SheetImportAttempt,
  sheetImportAttemptOf,
} from '@axe/domain/character/import/system-profiles/sheet-import-dispatch';
import { satasupeSheet } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import { baseCharasheet } from '@axe/testing/charasheet-ar2e/charasheet-ar2e-fixtures';
import { kamigakariCharasheet } from '@axe/testing/charasheet-kamigakari/charasheet-kamigakari-fixtures';
import { FICTIONAL_SITE_GAME, fictionalSheet } from '@axe/testing/sheet-import/fictional-sheet-import';
import { withValues } from '@axe/testing/sheet-import/sheet-changes';
import { baseSheet } from '@axe/testing/ytsheet-ar2e/ytsheet-ar2e-fixtures';

/** 架空の取ってきたアドレス */
const FETCHED_URL = 'https://example.invalid/sheet';

/** 倉庫から、架空の鍵 test0001 のサタスペのシートのデータを取ってきたアドレス */
const APPSPOT_DATA_URL = 'https://character-sheets.appspot.com/satasupe/display?ajax=1&base64Image=1&key=test0001';

/** 架空の鍵 test0001 の、倉庫のサタスペのシートのアドレス */
const APPSPOT_SHEET_URL = 'https://character-sheets.appspot.com/satasupe/edit.html?key=test0001';

/**
 * 中間の形のセクション「プロフィール」のグループ「基本」から項目「参照元」の値を読む。
 *
 * @param imported 取り込みの中間の形
 * @returns 参照元の値。中間の形か項目がなければ undefined
 */
const referenceOf = (imported: ImportedCharacter | null) => {
  const profile = imported?.sections.find((section) => section.label === 'プロフィール');
  return profile?.groups[0].fields.find((field) => field.label === '参照元')?.value;
};

/**
 * 中間の形の取り込み元の形式とダイスボットを読む。
 *
 * @param imported 取り込みの中間の形
 * @returns 取り込み元の形式とダイスボットの組。中間の形がなければどちらも undefined
 */
const formatAndDicebotOf = (imported: ImportedCharacter | null) => [imported?.sourceFormat, imported?.dicebot];

describe('シートの取り込みの振り分け（共通の仕様書「シートの取り込みの仕様書」）', () => {
  /** 取り込みを試す関数ごとの、架空のシートと、できる中間の形の取り込み元の形式とダイスボット（取り込みを試す関数 1 つにつき 1 つ） */
  const SHEETS = [
    ['キャラクター保管所のアリアンロッド2E', 'charasheet', 'Arianrhod', baseCharasheet],
    ['キャラクター保管所の神我狩', 'charasheet', 'Kamigakari', () => kamigakariCharasheet()],
    ['キャラクターシート倉庫のサタスペ', 'appspot', 'Satasupe', () => satasupeSheet()],
    ['ゆとシートのアリアンロッド2E', 'ytsheet', 'Arianrhod', baseSheet],
  ] as const;

  /** 振り分けの組。期待値は中間の形の取り込み元の形式とダイスボットの組 */
  type DispatchCase = { name: string; expected: [string | undefined, string | undefined]; params: [unknown] };

  /** 取り込みを試す関数ごとの架空のシートの振り分けの組 */
  const SHEET_CASES = SHEETS.map(([name, format, dicebot, sheet]): DispatchCase => ({
    name,
    expected: [format, dicebot],
    params: [sheet()],
  }));

  it.each(SHEET_CASES)(
    '$name を振り分けた中間の形の形式とダイスボットは $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = formatAndDicebotOf(parseSheetImport(...params));
      expect(actual).toEqual(expected);
    }
  );

  it.each<DispatchCase>([
    // 「どれかの取り込みが見分けるデータ」を破る、どの取り込みも見分けないシステムのシート
    {
      name: 'キャラクター保管所のほかのシステムのシート',
      expected: [undefined, undefined],
      params: [kamigakariCharasheet(withValues({ game: 'dx3' }))],
    },
    // 「どれかの取り込みが見分けるデータ」を破る、オブジェクトでないデータ
    { name: 'null', expected: [undefined, undefined], params: [null] },
  ])(
    '$name は、どの取り込みも見分けず、振り分けた中間の形の形式とダイスボットは $expected（エラーケース）',
    ({ expected, params }) => {
      const actual = formatAndDicebotOf(parseSheetImport(...params));
      expect(actual).toEqual(expected);
    }
  );

  it('取り込みを試す関数の全部を確かめる（どの取り込みも、上のシートのちょうど 1 つを見分ける）', () => {
    expect(SHEETS.length).toBe(SHEET_IMPORT_ATTEMPTS.length);
    for (const attempt of SHEET_IMPORT_ATTEMPTS) {
      expect(SHEETS.filter(([, , , sheet]) => attempt(sheet()) !== null)).toHaveLength(1);
    }
  });

  /** 取ってきたアドレスを渡す振り分けの組。期待値は取ってきたアドレスを渡さずに振り分けた中間の形 */
  type FetchedUrlCase = { name: string; expected: ImportedCharacter | null; params: [unknown, string] };

  /** 取り込み元が倉庫でない架空のシートに、取ってきたアドレスを渡す組 */
  const NON_APPSPOT_CASES = SHEETS.filter(([, format]) => format !== 'appspot').map(
    ([name, , , sheet]): FetchedUrlCase => ({
      name,
      expected: parseSheetImport(sheet()),
      params: [sheet(), FETCHED_URL],
    })
  );

  it.each(NON_APPSPOT_CASES)(
    '$name は、取り込み元が倉庫でなく、取ってきたアドレスを渡しても、渡さない時と同じ中間の形にする（代表的な値）',
    ({ expected, params }) => {
      const actual = parseSheetImport(...params);
      expect(actual).toStrictEqual(expected);
    }
  );

  it('取ってきたアドレスを取り込みを試す関数に渡す（倉庫のサタスペのシートは、鍵から作ったシートのアドレスを参照元にする）', () => {
    expect(referenceOf(parseSheetImport(satasupeSheet(), APPSPOT_DATA_URL))).toBe(APPSPOT_SHEET_URL);
  });

  it('取り込みを試す関数に並びの順に渡し、最初に見分けた取り込みの結果を返して、後ろの関数は呼ばない', () => {
    const data = { 架空: 'データ' };
    const firstResult = createEmptyImportedCharacter('appspot');
    const none = vi.fn<SheetImportAttempt>(() => null);
    const first = vi.fn<SheetImportAttempt>(() => firstResult);
    const second = vi.fn<SheetImportAttempt>(() => createEmptyImportedCharacter('ytsheet'));
    expect(firstSheetImportOf([none, first, second], data, FETCHED_URL)).toBe(firstResult);
    expect(none).toHaveBeenCalledExactlyOnceWith(data, FETCHED_URL);
    expect(first).toHaveBeenCalledExactlyOnceWith(data, FETCHED_URL);
    expect(second).not.toHaveBeenCalled();
  });

  /** 並びに渡す組。引数は取り込みを試す関数の並びと貼られたデータと取ってきたアドレス */
  type AttemptsCase = { name: string; expected: null; params: [SheetImportAttempt[], unknown, string] };

  it.each<AttemptsCase>([
    // 「データを見分ける関数がある」を破る、見分けない関数だけの並び
    { name: '見分けない関数だけの並び', expected: null, params: [[() => null, () => null], {}, FETCHED_URL] },
    // 「データを見分ける関数がある」を破る、空の並び
    { name: '空の並び', expected: null, params: [[], {}, FETCHED_URL] },
  ])('$name は、どの関数も見分けないので、取り込みの結果は $expected（エラーケース）', ({ expected, params }) => {
    const actual = firstSheetImportOf(...params);
    expect(actual).toBe(expected);
  });
});

describe('サイトのゲームの取り込みを試す関数（共通の仕様書「シートの取り込みの仕様書」）', () => {
  const attempt = sheetImportAttemptOf(FICTIONAL_SITE_GAME);

  /** 試す関数の組。期待値は中間の形の取り込み元の形式とダイスボットの組と、読み手と組み立てを呼んだ回数の組 */
  type AttemptCase = {
    name: string;
    expected: { 形式とダイスボット: (string | undefined)[]; 呼んだ回数: number[] };
    params: [unknown];
  };

  /**
   * 読み手と組み立てを見張った架空のサイトのゲームの取り込みを試す関数にデータを渡し、結果と呼んだ回数を読む。
   *
   * @param data 貼られたデータ
   * @returns 中間の形の取り込み元の形式とダイスボットの組と、読み手と組み立てを呼んだ回数の組
   */
  const watchedAttemptOf = (data: unknown) => {
    const read = vi.fn(FICTIONAL_SITE_GAME.read);
    const build = vi.fn(FICTIONAL_SITE_GAME.build);
    const imported = sheetImportAttemptOf({ ...FICTIONAL_SITE_GAME, read, build })(data);
    return {
      形式とダイスボット: formatAndDicebotOf(imported),
      呼んだ回数: [read.mock.calls.length, build.mock.calls.length],
    };
  };

  it.each<AttemptCase>([
    {
      name: '架空のシート',
      expected: { 形式とダイスボット: ['appspot', 'DiceBot'], 呼んだ回数: [1, 1] },
      params: [fictionalSheet()],
    },
  ])(
    '$name は、見分けて、読み手と組み立てを 1 回ずつ呼んで流れに通した中間の形にする（代表的な値）',
    ({ expected, params }) => {
      const actual = watchedAttemptOf(...params);
      expect(actual).toEqual(expected);
    }
  );

  it.each<AttemptCase>([
    // 「項目「ゲーム」が「架空のゲーム」」を破る
    {
      name: 'ゲームの違う架空のシート',
      expected: { 形式とダイスボット: [undefined, undefined], 呼んだ回数: [0, 0] },
      params: [fictionalSheet(withValues({ ゲーム: '別の架空のゲーム' }))],
    },
  ])('$name は、見分けず、読み手と組み立てを呼ばずに、なしにする（エラーケース）', ({ expected, params }) => {
    const actual = watchedAttemptOf(...params);
    expect(actual).toEqual(expected);
  });

  /** 参照元の組。引数は取ってきたアドレス */
  type ReferenceCase = { name?: string; expected: string; params: [string | undefined] };

  it.each<ReferenceCase>([{ expected: FETCHED_URL, params: [FETCHED_URL] }])(
    '取ってきたアドレス $params を記録の作り方に渡すと、参照元は $expected（代表的な値）',
    ({ expected, params }) => {
      const actual = referenceOf(attempt(fictionalSheet(), ...params));
      expect(actual).toBe(expected);
    }
  );

  it.each<ReferenceCase>([{ name: 'データを貼った時', expected: '', params: [undefined] }])(
    '$name は、取ってきたアドレスがないので、参照元は $expected（特殊ケース）',
    ({ expected, params }) => {
      const actual = referenceOf(attempt(fictionalSheet(), ...params));
      expect(actual).toBe(expected);
    }
  );
});
