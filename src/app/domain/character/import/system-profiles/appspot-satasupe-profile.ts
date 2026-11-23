/**
 * 倉庫のサタスペの見分け。
 *
 * 貼られたデータが、キャラクターシート倉庫のサタスペのシートかを、サタスペにだけある項目で見分け、
 * 倉庫のサタスペの読み手でまとめたキャラクターから、サタスペのコマの中身の組み立てでコマの中身を作り、
 * 取り込みの中間の形にする。
 */
import { AppspotRecord } from '@axe/domain/character/import/appspot-record';
import { importedCharacterOf } from '@axe/domain/character/import/dedicated-piece-contents';
import { ImportedCharacter } from '@axe/domain/character/import/imported-character';
import { readAppspotSatasupeCharacter } from '@axe/domain/character/import/system-profiles/appspot-satasupe/appspot-satasupe-reader';
import { satasupePieceContentsOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-piece-contents';

/** 倉庫のサタスペのデータにだけある項目（天分値とサイフ） */
const SATASUPE_ONLY_PATHS = ['base.gift', 'cond.wallet'] as const;

/**
 * 貼られたデータが、倉庫のサタスペのシートかを見分ける。
 *
 * 天分値（`base.gift`）とサイフ（`cond.wallet`）が、どちらもオブジェクトのものを、サタスペのシートとする。
 *
 * @param parsed JSON を読んだもの
 * @returns 倉庫のサタスペのシートなら true
 */
export function isAppspotSatasupeCharacter(parsed: unknown): boolean {
  const record = new AppspotRecord(parsed);
  // 倉庫のサーバーは、アドレスのシステム名とデータを照らさないので、データの中身で見分ける
  return SATASUPE_ONLY_PATHS.every((path) => record.hasObjectAt(path));
}

/**
 * 倉庫のサタスペのシートを、倉庫のサタスペの読み手でサタスペのキャラクターにまとめ、
 * サタスペのコマの中身の組み立てで、取り込みの中間の形にする。
 *
 * @param parsed JSON を読んだもの
 * @returns 取り込みの中間の形。倉庫のサタスペのシートでなければ null
 */
export function buildAppspotSatasupeCharacter(parsed: unknown): ImportedCharacter | null {
  if (!isAppspotSatasupeCharacter(parsed)) return null;
  const character = readAppspotSatasupeCharacter(new AppspotRecord(parsed));
  return importedCharacterOf('appspot', satasupePieceContentsOf(character));
}
