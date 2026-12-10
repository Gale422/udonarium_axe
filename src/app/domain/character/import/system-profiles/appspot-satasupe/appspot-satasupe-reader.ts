/**
 * 倉庫のサタスペの読み手。
 *
 * 倉庫の記録からサタスペのキャラクターを読む。倉庫のデータの項目とキャラクターの値の対応を持ち、
 * 趣味の番号を趣味の表で名前に戻し、シートのアドレスを鍵から作る。表の行は全部読み、ほかの値は加工しない。
 * アックスの書き方と半角への読み替えは持たない。
 */
import type { AppspotRecord } from '@axe/domain/character/import/appspot-record';
import type { SheetImportRecord } from '@axe/domain/character/import/sheet-import-site-record';
import type {
  SatasupeCharacter,
  SatasupeKarma,
  SatasupeKarmaPart,
  SatasupeOutfit,
  SatasupeVehicle,
  SatasupeWeapon,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';

/** 倉庫の趣味の表。分野（1〜6）の行の、目（1〜6）の列の名前 */
const HOBBY_TABLE: readonly (readonly string[])[] = [
  ['イベント', 'アブノーマル', 'カワイイ', 'トンデモ', 'マニア', 'ヲタク'],
  ['音楽', '好きなタグ', 'トレンド', '読書', 'パフォーマンス', '美術'],
  ['アラサガシ', 'おせっかい', '好きなタグ', '家事', 'ガリ勉', '健康'],
  ['アウトドア', '工作', 'スポーツ', '同一のタグ', 'ハイソ', '旅行'],
  ['育成', 'サビシガリヤ', 'ヒマツブシ', '宗教', '同一のタグ', 'ワビサビ'],
  ['アダルト', '飲食', 'ギャンブル', 'ゴシップ', 'ファッション', 'ハプニング'],
];

/** 倉庫の趣味の番号（`hobby.<分野>_<目>`）ごとの趣味の名前 */
const HOBBY_NAMES: ReadonlyMap<string, string> = new Map(
  HOBBY_TABLE.flatMap((rolls, field) =>
    rolls.map((name, roll): [string, string] => [`hobby.${field + 1}_${roll + 1}`, name])
  )
);

/** 倉庫のサタスペのシートのアドレスの、鍵の前までの部分 */
const SHEET_URL_BEFORE_KEY = 'https://character-sheets.appspot.com/satasupe/edit.html?key=';

/**
 * 倉庫の記録からサタスペのキャラクターを読む。値は記録が返したまま持ち、表は全部の行を読む。
 * 趣味の番号は趣味の表で名前にし、表にない番号は空の文字にする。シートのアドレスは記録の鍵から作る。
 *
 * @param record 倉庫の記録
 * @returns サタスペのキャラクター
 */
export function readAppspotSatasupeCharacter(record: AppspotRecord): SatasupeCharacter {
  return {
    environments: {
      crime: record.text('base.abl.crime.value'),
      life: record.text('base.abl.life.value'),
      love: record.text('base.abl.love.value'),
      culture: record.text('base.abl.culture.value'),
      combat: record.text('base.abl.combat.value'),
    },
    gifts: { body: record.text('base.gift.body.value'), mind: record.text('base.gift.mind.value') },
    powers: {
      initiative: record.text('base.power.initiative'),
      attack: record.text('base.power.attack'),
      destroy: record.text('base.power.destroy'),
      total: record.text('base.power.total.value'),
    },
    emotion: record.text('base.emotion'),
    conditions: {
      trauma: record.text('cond.trauma.value'),
      addiction: record.text('cond.addiction.value'),
      prisoner: record.text('cond.prisoner.value'),
      san: record.text('cond.san.value'),
      cthulhu: record.text('cond.cthulhu.value'),
    },
    hideout: {
      place: record.text('home.place'),
      comfort: record.text('home.comfortable'),
      security: record.text('home.security'),
    },
    equipmentLimit: record.text('outfitstotal.limit'),
    weapons: record.rows('weapons').map(weaponOf),
    outfits: record.rows('outfits').map(outfitOf),
    vehicles: record.rows('vehicles').map(vehicleOf),
    karmas: record.rows('karma').map(karmaOf),
    hobbies: record.rows('learned').map((row) => hobbyOf(row.text('id'))),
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
    sheetUrl: sheetUrlOf(record.key()),
  };
}

/**
 * 武器の行を読む。保管は書かれたまま持つ。
 *
 * @param row 武器の行の記録
 * @returns 武器の表の行
 */
function weaponOf(row: SheetImportRecord): SatasupeWeapon {
  return {
    storage: row.text('place'),
    name: row.text('name'),
    accuracy: row.text('aim'),
    damage: row.text('damage'),
    range: row.text('range'),
    notes: row.text('notes'),
  };
}

/**
 * 一般装備の行を読む。保管は書かれたまま持つ。
 *
 * @param row 一般装備の行の記録
 * @returns 一般装備の表の行
 */
function outfitOf(row: SheetImportRecord): SatasupeOutfit {
  return { storage: row.text('place'), name: row.text('name') };
}

/**
 * 乗物の行を読む。
 *
 * @param row 乗物の行の記録
 * @returns 乗物の表の行
 */
function vehicleOf(row: SheetImportRecord): SatasupeVehicle {
  return {
    name: row.text('name'),
    speed: row.text('speed'),
    frame: row.text('frame'),
    burden: row.text('burden'),
    notes: row.text('notes'),
  };
}

/**
 * カルマの行を読む。
 *
 * @param row カルマの行の記録
 * @returns カルマ
 */
function karmaOf(row: SheetImportRecord): SatasupeKarma {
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
 * 趣味の番号を趣味の名前にする。
 *
 * @param id 趣味の番号
 * @returns 趣味の表にある番号なら趣味の名前。ほかの番号は空の文字
 */
function hobbyOf(id: string): string {
  return HOBBY_NAMES.get(id) ?? '';
}

/**
 * 鍵から倉庫のサタスペのシートのアドレスを作る。鍵は符号にして書く。
 *
 * @param key シートの鍵
 * @returns シートのアドレス。鍵が空の文字なら空の文字
 */
function sheetUrlOf(key: string): string {
  return key === '' ? '' : `${SHEET_URL_BEFORE_KEY}${encodeURIComponent(key)}`;
}
