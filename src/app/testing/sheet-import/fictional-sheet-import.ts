/**
 * テストの架空のサイトのゲームの取り込み。
 *
 * 平らなデータを項目の名前で引く架空のサイトの記録と、体力とメモと技とシートのアドレスを持つ架空のゲームの
 * キャラクターと、それらをつなぐサイトのゲームの取り込みと、パレットの見出しの並びの設定の組。
 * 架空のシートの土台も作る。
 */
import type { PaletteBlock } from '@axe/domain/character/import/imported-palette-blocks';
import { orderedPaletteHeadingsOf, type PaletteOrder } from '@axe/domain/character/import/sheet-import-palette-order';
import {
  notePieceFieldOf,
  numberPieceFieldOf,
  textPieceFieldOf,
} from '@axe/domain/character/import/sheet-import-piece-field';
import {
  type SheetImportSiteRecord,
  type SheetValueConversion,
  sheetValueOf,
} from '@axe/domain/character/import/sheet-import-site-record';
import type { SheetImportSiteGame } from '@axe/domain/character/import/system-profiles/sheet-import-dispatch';
import { SheetChange, SheetData, sheetFrom } from '@axe/testing/sheet-import/sheet-changes';

/** 架空のサイトの記録。平らなデータを項目の名前で引き、シートのアドレスは取ってきたアドレス */
export class FictionalRecord implements SheetImportSiteRecord<FictionalRecord> {
  /**
   * 架空のサイトのデータを記録として持つ。オブジェクトでないデータの記録は、どの項目にも値がない。
   *
   * @param raw 架空のサイトのデータ（JSON を読んだもの）。どんな値でもよい
   * @param fetchedUrl 取ってきたアドレス。ないときは undefined
   * @param conversion 取り出す値にかける読み替え。既定は読み替えない
   */
  constructor(
    private readonly raw: unknown,
    private readonly fetchedUrl: string | undefined,
    private readonly conversion: SheetValueConversion = (sheetValue) => sheetValue
  ) {}

  /**
   * 項目の名前でシートの値を取り出し、読み替えて返す。
   *
   * @param item 項目の名前
   * @returns 読み替えたシートの値。値がないときと文字でも有限の数でもないときは空の文字を読み替えたもの
   */
  text(item: string): string {
    return this.conversion(sheetValueOf(itemValueOf(this.raw, item)));
  }

  /**
   * シートのアドレスとして、取ってきたアドレスを読み替えて返す。
   *
   * @returns 読み替えたシートのアドレス。取ってきたアドレスがないときは空の文字を読み替えたもの
   */
  sheetUrl(): string {
    return this.conversion(this.fetchedUrl ?? '');
  }

  /**
   * 名前のシートの値として、項目「名前」の値を返す。
   *
   * @returns 項目「名前」の値を読み替えたもの
   */
  name(): string {
    return this.text('名前');
  }

  /**
   * 発言の色のシートの値として、項目「色」の値を返す。
   *
   * @returns 項目「色」の値を読み替えたもの
   */
  color(): string {
    return this.text('色');
  }

  /**
   * 同じデータと取ってきたアドレスから、取り出す値を全部読み替える記録を作る。読み替えはこの記録の読み替えに替える。
   *
   * @param conversion シートの値の読み替え
   * @returns 読み替えた値を返す記録
   */
  convertedBy(conversion: SheetValueConversion): FictionalRecord {
    return new FictionalRecord(this.raw, this.fetchedUrl, conversion);
  }
}

/** 架空のゲームのキャラクター */
export interface FictionalCharacter {
  /** 項目「体力」の値 */
  readonly power: string;
  /** 項目「メモ」の値 */
  readonly memo: string;
  /** 項目「技1」と「技2」のうち名前のある技とそのタイミング。シートの順 */
  readonly skills: readonly { readonly name: string; readonly timing: string }[];
  /** シートのアドレス */
  readonly sheetUrl: string;
}

/** 架空のゲームのパレットの見出しの並びの設定。並びをその場で書き換えて確かめられるように凍らせない */
export const FICTIONAL_PALETTE_ORDER: PaletteOrder = {
  paletteBlocks: ['判定', '技', '変数'],
  paletteGroups: { 技: ['【開始】', '【終了】'] },
};

/** 技の名前とタイミングの項目の名前。シートの順 */
const SKILL_ITEMS = [
  { name: '技1', timing: '技1タイミング' },
  { name: '技2', timing: '技2タイミング' },
] as const;

/** 架空のサイトの架空のゲームの取り込み。項目「ゲーム」が「架空のゲーム」のシートを見分ける */
export const FICTIONAL_SITE_GAME: SheetImportSiteGame<FictionalRecord, FictionalCharacter> = {
  sourceFormat: 'appspot',
  recordOf: (parsed, fetchedUrl) => new FictionalRecord(parsed, fetchedUrl),
  recognizes: (record) => record.text('ゲーム') === '架空のゲーム',
  read: (record) => ({
    power: record.text('体力'),
    memo: record.text('メモ'),
    skills: skillsOf(record),
    sheetUrl: record.sheetUrl(),
  }),
  build: (character) => ({
    dicebot: 'DiceBot',
    gameData: [
      {
        name: '能力',
        groups: [
          {
            name: '基本',
            fields: [
              numberPieceFieldOf('体力', character.power, { initial: '10' }),
              textPieceFieldOf('メモ', character.memo),
            ],
          },
        ],
      },
      {
        name: 'プロフィール',
        groups: [{ name: '基本', fields: [notePieceFieldOf('参照元', character.sheetUrl)] }],
      },
    ],
    paletteHeadings: orderedPaletteHeadingsOf(
      [
        { heading: '判定', lines: ['2D6+{体力}'] },
        ...skillHeadingsOf(character.skills),
        { heading: '変数', lines: ['//体力=10'] },
      ],
      FICTIONAL_PALETTE_ORDER
    ),
  }),
};

/**
 * 架空のゲームのシートの土台を作り、変える道具を順にかける。呼ぶたびに新しいデータを返す。
 * 土台は名前と色と体力とメモと、タイミングの違う 2 つの技を持つ。
 *
 * @param changes シートのデータを変える道具（かける順）
 * @returns シートのデータ
 */
export function fictionalSheet(...changes: SheetChange[]): SheetData {
  return sheetFrom(
    {
      ゲーム: '架空のゲーム',
      名前: '試しの者',
      色: '#123456',
      体力: '12',
      メモ: '架空のメモ',
      技1: '試しの突き',
      技1タイミング: '終了',
      技2: '試しの構え',
      技2タイミング: '開始',
    },
    ...changes
  );
}

/**
 * データの項目の値を引く。
 *
 * @param raw データ。どんな値でもよい
 * @param item 項目の名前
 * @returns 項目の値。データがオブジェクトでないときは undefined
 */
function itemValueOf(raw: unknown, item: string): unknown {
  return typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>)[item] : undefined;
}

/**
 * 記録から名前のある技を読む。
 *
 * @param record 架空のサイトの記録
 * @returns 名前のある技とそのタイミング。シートの順
 */
function skillsOf(record: FictionalRecord): FictionalCharacter['skills'] {
  const skills = SKILL_ITEMS.map((item) => ({ name: record.text(item.name), timing: record.text(item.timing) }));
  return skills.filter((skill) => skill.name !== '');
}

/**
 * 技があるときだけ見出し「技」を作る。見出しの中の見出しは技のタイミングごとに「【タイミング】」の名前で作り、
 * そのタイミングの技の行を持たせ、タイミングが初めて現れた順に並べる。
 *
 * @param skills 技とそのタイミング
 * @returns 見出し「技」を 1 つ持つ並び。技がなければ空の並び
 */
function skillHeadingsOf(skills: FictionalCharacter['skills']): PaletteBlock[] {
  const timings = [...new Set(skills.map((skill) => skill.timing))];
  if (timings.length === 0) return [];
  const groups = timings.map((timing) => ({
    heading: `【${timing}】`,
    lines: skills.filter((skill) => skill.timing === timing).map((skill) => `2D6+{体力} ≪${skill.name}≫`),
  }));
  return [{ heading: '技', lines: [], groups }];
}
