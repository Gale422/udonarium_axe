/** シートの取り込みの流れ。サイトのシートデータを読み取り、組み立て、出力する */
import type { ImportedCharacter, ImportSourceFormat } from '@axe/domain/character/import/imported-character';
import type { PieceContents } from '@axe/domain/character/import/sheet-import-piece-contents';
import { importedCharacterOfPiece } from '@axe/domain/character/import/sheet-import-piece-output';
import type { SheetImportSiteRecord } from '@axe/domain/character/import/sheet-import-site-record';

/** サイトとゲームの組の取り込み */
interface SheetImportSiteGame<SiteRecord extends SheetImportSiteRecord, Character> {
  readonly sourceFormat: ImportSourceFormat;
  /** 貼られたデータを、サイトのシートデータとして読む */
  readonly recordOf: (parsed: unknown, fetchedUrl?: string) => SiteRecord;
  /** このゲームのシートかを見る */
  readonly recognizes: (record: SiteRecord) => boolean;
  readonly read: (record: SiteRecord) => Character;
  readonly build: (character: Character) => PieceContents;
}

/** 貼られたデータを取り込む関数。取り込む対象のシートでなければ null を返す */
export type SheetImport = (parsed: unknown, fetchedUrl?: string) => ImportedCharacter | null;

/**
 * サイトとゲームの組から、シートのデータを読み取り、組み立て、出力する関数を作る。
 * @param siteGame サイトとゲームの組
 * @returns 取り込む関数
 */
export function sheetImportOf<SiteRecord extends SheetImportSiteRecord, Character>(
  siteGame: SheetImportSiteGame<SiteRecord, Character>
): SheetImport {
  return (parsed, fetchedUrl) => {
    const record = siteGame.recordOf(parsed, fetchedUrl);
    if (!siteGame.recognizes(record)) return null;
    const contents = siteGame.build(siteGame.read(record));
    return importedCharacterOfPiece(siteGame.sourceFormat, record.name(), record.color(), contents);
  };
}
