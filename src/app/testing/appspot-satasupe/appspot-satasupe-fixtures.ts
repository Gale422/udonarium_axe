/**
 * 倉庫のサタスペの架空のシート。
 *
 * 倉庫が出すサタスペのデータと同じ形（入れ子のオブジェクト、値は文字か null、空の表にも全部 null の行）の、
 * 架空のキャラクターの土台。本物のキャラクターのデータは使わない。
 * テストは、土台にシートを変える道具をかけて、書き方の組み合わせや境目の値を作る。
 */
import { AppspotRecord } from '@axe/domain/character/import/appspot-record';
import { readAppspotSatasupeCharacter } from '@axe/domain/character/import/system-profiles/appspot-satasupe/appspot-satasupe-reader';
import { SatasupeCharacter } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import { SheetChange, SheetData, sheetFrom } from '@axe/testing/sheet-import/sheet-changes';

/** 武器の、全部の値が null の行（倉庫が空の表に残す行） */
const BLANK_WEAPON = { place: null, name: null, aim: null, damage: null, range: null, notes: null };

/** 一般装備の、全部の値が null の行 */
const BLANK_OUTFIT = { place: null, name: null, use: null, effect: null, notes: null };

/** 乗物の、全部の値が null の行 */
const BLANK_VEHICLE = { name: null, speed: null, frame: null, burden: null, notes: null };

/** 異能か代償の、全部の値が null の形 */
const BLANK_KARMA_PART = { name: null, use: null, target: null, judge: null, effect: null };

/**
 * 架空の倉庫のサタスペのシートの土台を作る。呼ぶたびに新しいデータを返す。
 *
 * @returns シートのデータ
 */
export function satasupeBaseSheet(): SheetData {
  return {
    base: {
      name: '架空の運び屋',
      nameKana: 'かくうのはこびや',
      player: '架空のプレイヤー',
      homeland: '架空の島',
      sex: '女',
      age: '20',
      style: '架空の外見',
      team: '架空のチーム',
      surface: '架空の表の顔',
      alliance: '架空の盟約',
      hierarchy: '架空の階級',
      likes: '架空の好きなもの',
      dislikes: '架空の嫌いなもの',
      favorites: '架空の好みのタイプ',
      movie: '架空の映画',
      langueges: '日本語',
      memo: '架空のメモ1行目\n架空のメモ2行目',
      abl: {
        crime: { value: '3' },
        life: { value: '2' },
        love: { value: '1' },
        culture: { value: '4' },
        combat: { value: '2' },
      },
      gift: { body: { value: '4' }, mind: { value: '3' } },
      power: { initiative: '5', attack: '4', destroy: '2', total: { value: '8' } },
      emotion: '7',
      exp: { total: '0', use: '0', waste: '0', remain: '0' },
    },
    cond: {
      body: { value: '0' },
      mental: { value: '0' },
      wallet: { value: '0' },
      trauma: { value: null },
      addiction: { value: '架空の嗜好品' },
      prisoner: { value: null },
      san: { value: null },
      cthulhu: { value: null },
    },
    home: { place: '架空の倉庫街', comfortable: '10', security: '3' },
    hobby: { totalbase: '3' },
    learned: [
      { id: null, judge: null },
      { id: 'hobby.1_2', judge: null },
      { id: 'hobby.6_6', judge: null },
    ],
    outfitstotal: { limit: '7', maintenance: null },
    weapons: [
      { place: null, name: '架空の拳銃', aim: '7', damage: '+5', range: '射撃', notes: '暗器、必殺12' },
      { place: null, name: '架空のバット', aim: '8', damage: '+〔破壊力〕+1', range: '格闘', notes: null },
      { place: 'アジト', name: '架空の猟銃', aim: '9', damage: '6', range: '射撃', notes: null },
      { ...BLANK_WEAPON },
    ],
    outfits: [
      { place: null, name: '架空の携帯電話', use: '装備', effect: '連絡が取れる', notes: null },
      { place: '乗物', name: '架空の寝袋', use: null, effect: '野宿できる', notes: null },
      { place: 'アジト', name: '架空の金庫', use: null, effect: null, notes: '重い' },
      { ...BLANK_OUTFIT },
    ],
    vehicles: [{ name: '架空のスクーター', speed: '3', frame: '1', burden: '2', notes: '身軽' }, { ...BLANK_VEHICLE }],
    karma: [
      {
        name: '架空のカルマ',
        talent: { name: '架空の異能', use: '常駐', target: '自分', judge: 'なし', effect: '架空の異能の効果' },
        price: { name: '架空の代償', use: '常駐', target: '自分', judge: null, effect: '架空の代償の効果' },
      },
      { name: null, talent: { ...BLANK_KARMA_PART }, price: { ...BLANK_KARMA_PART } },
    ],
    history: [{ name: null, dd: null, date: null, speakeasy: null, exp: null, cost: null, comment: null }],
    outline: 'チーム：架空のチーム 性別：女 年齢：20 カルマ：架空のカルマ',
    mode: '1',
    display: null,
    images: {},
  };
}

/**
 * 架空の倉庫のサタスペのシートの土台に、変える道具を順にかけたシートを作る。
 *
 * @param changes 変える道具（かける順）
 * @returns シートのデータ
 */
export function satasupeSheet(...changes: SheetChange[]): SheetData {
  return sheetFrom(satasupeBaseSheet(), ...changes);
}

/**
 * 倉庫のサタスペのシートを、倉庫の記録にして、倉庫のサタスペの読み手でサタスペのキャラクターに読む。値は読み替えない。
 *
 * @param sheet シートのデータ
 * @param fetchedUrl 取ってきたアドレス。省くとアドレスなしで読む
 * @returns サタスペのキャラクター
 */
export function satasupeCharacterOf(sheet: SheetData, fetchedUrl?: string): SatasupeCharacter {
  return readAppspotSatasupeCharacter(new AppspotRecord(sheet, fetchedUrl));
}
