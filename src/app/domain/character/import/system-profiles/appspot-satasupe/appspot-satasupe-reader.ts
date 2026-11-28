/**
 * 倉庫のサタスペの読み手。
 *
 * 倉庫の記録を、サタスペのキャラクターに読み替える。印の数から今の値を出し、保管を置き場所に、
 * 趣味の番号を名前にし、武器の特殊機能から必殺値を読み、中身のない表の行を除く。数は、全角の数字も読む。
 * 欄の並べ方と、アックスの書き方は持たない。
 */
import { toHalfWidth } from '@axe/core/util/string-util';
import { AppspotRecord } from '@axe/domain/character/import/appspot-record';
import { readSheetNumberOfAnyWidth } from '@axe/domain/character/import/sheet-number';
import {
  hobbyNameOf,
  SATASUPE_POINT_MAX,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-catalog';
import {
  SatasupeCharacter,
  SatasupeItemPlace,
  SatasupeKarma,
  SatasupeKarmaPart,
  SatasupeOutfit,
  SatasupePoints,
  SatasupeVehicle,
  SatasupeWeapon,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';

/** 倉庫の保管の値と、置き場所。ここにない値（空を含む）は、身に着けている */
const PLACES_BY_STORAGE: ReadonlyMap<string, SatasupeItemPlace> = new Map([
  ['アジト', 'hideout'],
  ['乗物', 'vehicle'],
]);

/** 倉庫の趣味の番号の形（`hobby.<分野>_<目>`） */
const HOBBY_ID = /^hobby\.([1-6])_([1-6])$/;

/** 特殊機能の文の中の、必殺値の書き方（例: 「必殺12」） */
const CRITICAL_NOTE = /必殺(\d+)/;

/**
 * 倉庫の記録を、サタスペのキャラクターに読み替える。
 *
 * @param record 倉庫のサタスペのシートの記録
 * @returns サタスペのキャラクター
 */
export function readAppspotSatasupeCharacter(record: AppspotRecord): SatasupeCharacter {
  const number = (path: string) => readSheetNumberOfAnyWidth(record.valueAt(path));
  const life = number('base.abl.life.value');
  return {
    name: record.text('base.name'),
    // 倉庫のサタスペのデータに、色の項目がないため
    color: '',
    environments: {
      crime: number('base.abl.crime.value'),
      life,
      love: number('base.abl.love.value'),
      culture: number('base.abl.culture.value'),
      combat: number('base.abl.combat.value'),
    },
    gifts: { body: number('base.gift.body.value'), mind: number('base.gift.mind.value') },
    powers: {
      initiative: number('base.power.initiative'),
      attack: number('base.power.attack'),
      destroy: number('base.power.destroy'),
      total: number('base.power.total.value'),
    },
    emotion: number('base.emotion'),
    bodyPoints: pointsOf(record, 'cond.body.value', SATASUPE_POINT_MAX),
    mentalPoints: pointsOf(record, 'cond.mental.value', SATASUPE_POINT_MAX),
    // 作成画面のサイフのマスは、生活の数まで
    wallet: pointsOf(record, 'cond.wallet.value', life),
    conditions: {
      trauma: record.text('cond.trauma.value'),
      addiction: record.text('cond.addiction.value'),
      prisoner: record.text('cond.prisoner.value'),
      san: record.text('cond.san.value'),
      cthulhu: record.text('cond.cthulhu.value'),
    },
    hideout: {
      place: record.text('home.place'),
      comfort: number('home.comfortable'),
      security: record.text('home.security'),
    },
    equipmentLimit: number('outfitstotal.limit'),
    weapons: filledRows(record, 'weapons').map(weaponOf),
    outfits: filledRows(record, 'outfits').map(outfitOf),
    vehicles: filledRows(record, 'vehicles').map(vehicleOf),
    karmas: filledRows(record, 'karma').map(karmaOf),
    hobbies: hobbiesOf(record),
    profile: {
      kana: record.text('base.nameKana'),
      player: record.text('base.player'),
      team: record.text('base.team'),
      surface: record.text('base.surface'),
      alliance: record.text('base.alliance'),
      hierarchy: record.text('base.hierarchy'),
      homeland: record.text('base.homeland'),
      sex: record.text('base.sex'),
      age: record.text('base.age'),
      style: record.text('base.style'),
      likes: record.text('base.likes'),
      dislikes: record.text('base.dislikes'),
      favorites: record.text('base.favorites'),
      movie: record.text('base.movie'),
      languages: record.text('base.langueges'),
      memo: record.text('base.memo'),
    },
  };
}

/**
 * 印を付けたマスの数から、今の値と最大値を出す。今の値は 最大値 − 印の数。
 *
 * @param record 倉庫の記録
 * @param path 印の数の項目の道筋。値がなければ、印は 0
 * @param max 最大値。ないときは null
 * @returns 今の値と最大値。印が数として読めないとき、最大値がないときは、今の値を null にする
 */
function pointsOf(record: AppspotRecord, path: string, max: number | null): SatasupePoints {
  // 新しいシートの印は 0 で、満タンを表す
  const marked = record.isMissing(path) ? 0 : readSheetNumberOfAnyWidth(record.valueAt(path));
  return { current: max === null || marked === null ? null : max - marked, max };
}

/**
 * 表の行のうち、値が全部空でない行を取り出す。
 *
 * @param record 倉庫の記録
 * @param path 表の項目の道筋
 * @returns 中身のある行の記録（表の順）
 */
function filledRows(record: AppspotRecord, path: string): AppspotRecord[] {
  // 倉庫は、空の表にも、値が全部空の行を残すため
  return record.rows(path).filter((row) => !row.isBlank());
}

/**
 * 保管の値を、置き場所にする。
 *
 * @param row 武器か一般装備の行の記録
 * @returns 置き場所。保管が「アジト」「乗物」でなければ（空、項目なしを含む）、身に着けている
 */
function placeOf(row: AppspotRecord): SatasupeItemPlace {
  // 書かれた文字で引くので、オブジェクトが元から持つ名前（`constructor` など）を引かない Map にする
  return PLACES_BY_STORAGE.get(row.text('place')) ?? 'worn';
}

/**
 * 武器の行を読む。
 *
 * @param row 武器の行の記録
 * @returns 武器
 */
function weaponOf(row: AppspotRecord): SatasupeWeapon {
  const notes = row.text('notes');
  return {
    place: placeOf(row),
    name: row.text('name'),
    accuracy: row.text('aim'),
    damage: row.text('damage'),
    range: row.text('range'),
    notes,
    critical: criticalOf(notes),
  };
}

/**
 * 特殊機能の文から、必殺値を読む。「必殺」の語のすぐ後の数字（全角も読む）を、最初の 1 つだけ読む。
 *
 * @param notes 特殊機能の文
 * @returns 必殺値。「必殺」のすぐ後に数字がなければ null
 */
function criticalOf(notes: string): number | null {
  const matched = CRITICAL_NOTE.exec(toHalfWidth(notes));
  return matched ? Number(matched[1]) : null;
}

/**
 * 一般装備の行を読む。
 *
 * @param row 一般装備の行の記録
 * @returns 一般装備
 */
function outfitOf(row: AppspotRecord): SatasupeOutfit {
  return { place: placeOf(row), name: row.text('name') };
}

/**
 * 乗物の行を読む。荷物は、書かれたままの文字と、数として読んだ積める物の数の両方を持つ。
 *
 * @param row 乗物の行の記録
 * @returns 乗物
 */
function vehicleOf(row: AppspotRecord): SatasupeVehicle {
  return {
    name: row.text('name'),
    speed: row.text('speed'),
    frame: row.text('frame'),
    burden: row.text('burden'),
    capacity: readSheetNumberOfAnyWidth(row.valueAt('burden')),
    notes: row.text('notes'),
  };
}

/**
 * カルマの行を読む。
 *
 * @param row カルマの行の記録
 * @returns カルマ
 */
function karmaOf(row: AppspotRecord): SatasupeKarma {
  const partOf = (key: string): SatasupeKarmaPart => ({
    name: row.text(`${key}.name`),
    use: row.text(`${key}.use`),
    target: row.text(`${key}.target`),
    check: row.text(`${key}.judge`),
    effect: row.text(`${key}.effect`),
  });
  return { name: row.text('name'), talent: partOf('talent'), price: partOf('price') };
}

/**
 * 習得した趣味の名前を、シートの順に読む。番号が `hobby.<分野>_<目>` の形なら趣味の表の名前にし、
 * ほかの空でない番号は書かれたまま読む。空の番号は読まない。
 *
 * @param record 倉庫の記録
 * @returns 趣味の名前の並び
 */
function hobbiesOf(record: AppspotRecord): string[] {
  return record
    .rows('learned')
    .map((row) => row.text('id'))
    .filter((id) => id !== '')
    .map((id) => {
      const matched = HOBBY_ID.exec(id);
      return (matched && hobbyNameOf(Number(matched[1]), Number(matched[2]))) ?? id;
    });
}
