/** 倉庫のサタスペのシートと同じ形の、架空のシート */
import { AppspotRecord } from '@axe/domain/character/import/appspot-record';
import { readAppspotSatasupeCharacter } from '@axe/domain/character/import/system-profiles/appspot-satasupe/appspot-satasupe-reader';
import type { SatasupeCharacter } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';
import { type SheetChange, type SheetData, sheetFrom } from '@axe/testing/sheet-import/sheet-changes';

/**
 * 架空のシートを作り、渡した関数で変える。項目の値は、取り違えに気付けるように、どれも違う値にする。
 * @param changes シートのデータを変える関数
 * @returns シートのデータ
 */
export function satasupeSheet(...changes: SheetChange[]): SheetData {
  const sheet: SheetData = {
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
        combat: { value: '5' },
      },
      gift: { body: { value: '7' }, mind: { value: '8' } },
      power: { initiative: '10', attack: '12', destroy: '13', total: { value: '9' } },
      emotion: '11',
      exp: { total: '0', use: '0', waste: '0', remain: '0' },
    },
    cond: {
      body: { value: '3' },
      mental: { value: '4' },
      wallet: { value: '1' },
      trauma: { value: '架空のトラウマ' },
      addiction: { value: '架空の嗜好品' },
      prisoner: { value: '架空の相手' },
      san: { value: '50' },
      cthulhu: { value: '51' },
    },
    home: { place: '架空の倉庫街', comfortable: '14', security: '15' },
    hobby: { totalbase: '3' },
    learned: [
      { id: null, judge: null },
      { id: 'hobby.6_6', judge: null },
      { id: 'hobby.1_2', judge: null },
    ],
    outfitstotal: { limit: '6', maintenance: null },
    weapons: [
      { place: null, name: '架空の拳銃', aim: '7', damage: '+5', range: '射撃', notes: '暗器、必殺12' },
      { place: '乗物', name: '架空のバット', aim: '8', damage: '+〔破壊力〕+1', range: '格闘', notes: null },
      { place: 'アジト', name: '架空の猟銃', aim: '9', damage: '6', range: '射撃', notes: null },
      { place: null, name: null, aim: null, damage: null, range: null, notes: null },
    ],
    outfits: [
      { place: null, name: '架空の携帯電話', use: '装備', effect: '連絡が取れる', notes: null },
      { place: '乗物', name: '架空の寝袋', use: null, effect: '野宿できる', notes: null },
      { place: 'アジト', name: '架空の金庫', use: null, effect: null, notes: '重い' },
      { place: null, name: null, use: null, effect: null, notes: null },
    ],
    vehicles: [
      { name: '架空のスクーター', speed: '3', frame: '1', burden: '4', notes: '身軽' },
      { name: null, speed: null, frame: null, burden: null, notes: null },
    ],
    karma: [
      {
        name: '架空のカルマ',
        talent: { name: '架空の異能', use: '常駐', target: '自分', judge: 'なし', effect: '架空の異能の効果' },
        price: { name: '架空の代償', use: '補助', target: '全員', judge: '〔精神〕', effect: '架空の代償の効果' },
      },
      {
        name: null,
        talent: { name: null, use: null, target: null, judge: null, effect: null },
        price: { name: null, use: null, target: null, judge: null, effect: null },
      },
    ],
    mode: '1',
    images: {},
  };
  return sheetFrom(sheet, ...changes);
}

/**
 * 架空のシートを変えて、サタスペのキャラクターに読み取る。
 * @param changes シートのデータを変える関数
 * @returns サタスペのキャラクター
 */
export function satasupeCharacter(...changes: SheetChange[]): SatasupeCharacter {
  return readAppspotSatasupeCharacter(new AppspotRecord(satasupeSheet(...changes)));
}
