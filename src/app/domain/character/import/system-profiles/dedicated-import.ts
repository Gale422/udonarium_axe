/**
 * 専用の取り込みの振り分け。
 *
 * 貼られたデータを、専用の取り込み（サイトとゲームの組ごとの見分けと組み立て）に決めた順に渡し、最初に見分けた
 * 取り込みが作った取り込みの中間の形を返す。どれも見分けなければ、なしを返す。個々の見分け方と読み方は持たない。
 */
import { ImportedCharacter } from '@axe/domain/character/import/imported-character';
import { buildAppspotSatasupeCharacter } from '@axe/domain/character/import/system-profiles/appspot-satasupe-profile';
import { buildCharasheetDedicatedCharacter } from '@axe/domain/character/import/system-profiles/charasheet-dedicated-profiles';
import { buildYtsheetAr2eCharacter } from '@axe/domain/character/import/system-profiles/ytsheet-ar2e-profile';

/** 専用の取り込み。見分けたデータは取り込みの中間の形にし、見分けなければ null を返す */
export const DEDICATED_IMPORTS: readonly ((parsed: unknown) => ImportedCharacter | null)[] = [
  buildCharasheetDedicatedCharacter,
  buildAppspotSatasupeCharacter,
  buildYtsheetAr2eCharacter,
];

/**
 * 貼られたデータを、専用の取り込みに決めた順に渡し、取り込みの中間の形にする。
 *
 * @param parsed 貼られたデータ（JSON を読んだもの）
 * @returns 最初に見分けた専用の取り込みが作った中間の形。どれも見分けなければ null
 */
export function parseDedicatedImport(parsed: unknown): ImportedCharacter | null {
  for (const build of DEDICATED_IMPORTS) {
    const imported = build(parsed);
    if (imported) return imported;
  }
  return null;
}
