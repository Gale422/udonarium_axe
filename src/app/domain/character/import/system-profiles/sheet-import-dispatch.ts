/**
 * シートの取り込みの振り分け。
 *
 * 貼られたデータと取ってきたアドレスを、取り込みを試す関数に決めた順に渡し、最初に見分けた取り込みが作った
 * 中間の形を返す。どれも見分けなければなしを返す。サイトのゲームの取り込みの形と、それを試す関数の作り方も持つ。
 * 個々の見分け方と読み方は持たない。
 */
import type { ImportedCharacter, ImportSourceFormat } from '@axe/domain/character/import/imported-character';
import { importedCharacterThroughFlow } from '@axe/domain/character/import/sheet-import-flow';
import type { GamePieceContents } from '@axe/domain/character/import/sheet-import-piece-contents';
import type { SheetImportSiteRecord } from '@axe/domain/character/import/sheet-import-site-record';
import { APPSPOT_SATASUPE_IMPORT } from '@axe/domain/character/import/system-profiles/appspot-satasupe/appspot-satasupe-profile';
import { CHARASHEET_AR2E_IMPORT } from '@axe/domain/character/import/system-profiles/charasheet-ar2e/charasheet-ar2e-profile';
import { CHARASHEET_KAMIGAKARI_IMPORT } from '@axe/domain/character/import/system-profiles/charasheet-kamigakari/charasheet-kamigakari-profile';
import { YTSHEET_AR2E_IMPORT } from '@axe/domain/character/import/system-profiles/ytsheet-ar2e/ytsheet-ar2e-profile';

/** 取り込みを試す関数。見分けたデータは中間の形にし、見分けなければ null を返す */
export type SheetImportAttempt = (parsed: unknown, fetchedUrl?: string) => ImportedCharacter | null;

/**
 * サイトのゲームの取り込み。どのサイトから来たかとサイトの記録の作り方とゲームのシートの見分けとゲームの読み手と
 * ゲームのコマの中身の組み立ての組
 */
export interface SheetImportSiteGame<SiteRecord extends SheetImportSiteRecord<SiteRecord>, Character> {
  /** どのサイトから来たか */
  readonly sourceFormat: ImportSourceFormat;
  /** 貼られたデータと取ってきたアドレスからサイトの記録を作る。どんなデータにも投げない */
  readonly recordOf: (parsed: unknown, fetchedUrl: string | undefined) => SiteRecord;
  /** サイトの記録がこのゲームのシートかを見る */
  readonly recognizes: (record: SiteRecord) => boolean;
  /** ゲームの読み手 */
  readonly read: (record: SiteRecord) => Character;
  /** ゲームのコマの中身の組み立て */
  readonly build: (character: Character) => GamePieceContents;
}

/**
 * サイトのゲームの取り込みを試す関数を作る。作った関数はサイトの記録を作り、見分けたら流れに通した中間の形を返し、
 * 見分けなければ null を返す。
 *
 * @param siteGame サイトのゲームの取り込み
 * @returns 取り込みを試す関数
 */
export function sheetImportAttemptOf<SiteRecord extends SheetImportSiteRecord<SiteRecord>, Character>(
  siteGame: SheetImportSiteGame<SiteRecord, Character>
): SheetImportAttempt {
  return (parsed, fetchedUrl) => {
    const record = siteGame.recordOf(parsed, fetchedUrl);
    return siteGame.recognizes(record)
      ? importedCharacterThroughFlow(siteGame.sourceFormat, record, siteGame.read, siteGame.build)
      : null;
  };
}

/** 取り込みを試す関数。この順に試す */
export const SHEET_IMPORT_ATTEMPTS: readonly SheetImportAttempt[] = [
  sheetImportAttemptOf(CHARASHEET_AR2E_IMPORT),
  sheetImportAttemptOf(CHARASHEET_KAMIGAKARI_IMPORT),
  sheetImportAttemptOf(APPSPOT_SATASUPE_IMPORT),
  sheetImportAttemptOf(YTSHEET_AR2E_IMPORT),
];

/**
 * 貼られたデータと取ってきたアドレスを取り込みを試す関数に決めた順に渡し、取り込みの中間の形にする。
 *
 * @param parsed 貼られたデータ（JSON を読んだもの）
 * @param fetchedUrl 取ってきたアドレス。データが貼られた時はない
 * @returns 最初に見分けた取り込みが作った中間の形。どれも見分けなければ null
 */
export function parseSheetImport(parsed: unknown, fetchedUrl?: string): ImportedCharacter | null {
  return firstSheetImportOf(SHEET_IMPORT_ATTEMPTS, parsed, fetchedUrl);
}

/**
 * 貼られたデータと取ってきたアドレスを取り込みを試す関数に並びの順に渡し、最初に見分けた取り込みが作った中間の形を返す。
 * 見分けた取り込みより後ろの関数は呼ばない。
 *
 * @param attempts 取り込みを試す関数の並び
 * @param parsed 貼られたデータ（JSON を読んだもの）
 * @param fetchedUrl 取ってきたアドレス。データが貼られた時はない
 * @returns 最初に見分けた取り込みが作った中間の形。どれも見分けなければ null
 */
export function firstSheetImportOf(
  attempts: readonly SheetImportAttempt[],
  parsed: unknown,
  fetchedUrl?: string
): ImportedCharacter | null {
  for (const attempt of attempts) {
    const imported = attempt(parsed, fetchedUrl);
    if (imported) return imported;
  }
  return null;
}
